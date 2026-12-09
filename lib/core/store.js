/**
 * JSONL job store.
 *
 * Jobs are keyed so that repeated `collect` runs update a job in place instead
 * of appending duplicates: the runner's own `Job ID` when the worker log was
 * seen, otherwise `runner | name | started`. The store is append-only for
 * snapshots (a pure time series) and rewrite-in-place for jobs (a keyed set).
 * @module dsh-runner-watcher/core/store
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { mergeJob } from './parse.js';
import { scoreJobs } from './score.js';

const MAX_STORE_CACHE_ENTRIES = 64;
const jsonlCache = new Map(); // resolvedPath -> { mtimeMs, size, rows }
const jobsCache = new Map(); // resolvedPath -> { mtimeMs, size, rows }
const cacheStats = { jsonlHits: 0, jsonlMisses: 0, jobsHits: 0, jobsMisses: 0 };

function setBounded(map, key, value) {
  if (map.has(key)) map.delete(key);
  while (map.size >= MAX_STORE_CACHE_ENTRIES) {
    map.delete(map.keys().next().value);
  }
  map.set(key, value);
}

function cloneRows(rows) {
  return rows.map((row) => (row && typeof row === 'object' ? { ...row } : row));
}

function parseJsonlText(text) {
  const rows = [];
  for (const line of String(text ?? '').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      rows.push(JSON.parse(trimmed));
    } catch {
      // A torn last line from a concurrent writer is expected; skip it.
    }
  }
  return rows;
}

function invalidateFileCache(file) {
  const key = path.resolve(file);
  jsonlCache.delete(key);
  jobsCache.delete(key);
}

/** Return in-memory cache hit/miss counters (useful for diagnostics & tests). */
export function getStoreCacheStats() {
  return {
    ...cacheStats,
    jsonlEntries: jsonlCache.size,
    jobsEntries: jobsCache.size,
  };
}

/** Clear in-memory JSONL / scored jobs caches and reset stats. */
export function clearStoreCache() {
  jsonlCache.clear();
  jobsCache.clear();
  cacheStats.jsonlHits = 0;
  cacheStats.jsonlMisses = 0;
  cacheStats.jobsHits = 0;
  cacheStats.jobsMisses = 0;
}

export function jobsPath(dataDir) {
  return path.join(dataDir, 'jobs.jsonl');
}

export function snapshotsPath(dataDir) {
  return path.join(dataDir, 'snapshots.jsonl');
}

export function jobKey(job) {
  if (job?.id) return `id:${job.id}`;
  return `${job?.runner ?? ''}|${job?.name ?? ''}|${job?.started ?? ''}`;
}

export async function loadJsonl(file) {
  const key = path.resolve(file);
  let stat;
  try {
    stat = await fs.stat(key);
  } catch {
    jsonlCache.delete(key);
    jobsCache.delete(key);
    return [];
  }
  const cached = jsonlCache.get(key);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    cacheStats.jsonlHits += 1;
    return cloneRows(cached.rows);
  }
  cacheStats.jsonlMisses += 1;
  let fh;
  let text;
  let actualStat = stat;
  try {
    fh = await fs.open(key, 'r');
    actualStat = await fh.stat();
    text = await fh.readFile('utf8');
  } catch {
    jsonlCache.delete(key);
    jobsCache.delete(key);
    return [];
  } finally {
    await fh?.close().catch(() => {});
  }
  const rows = parseJsonlText(text);
  setBounded(jsonlCache, key, { mtimeMs: actualStat.mtimeMs, size: actualStat.size, rows });
  return cloneRows(rows);
}

export async function writeJsonl(file, rows) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  invalidateFileCache(file);
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  const body = rows.map((row) => JSON.stringify(row)).join('\n');
  await fs.writeFile(tmp, body ? `${body}\n` : '', 'utf8');
  await fs.rename(tmp, file);
  invalidateFileCache(file);
}

export async function appendJsonl(file, row) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.appendFile(file, `${JSON.stringify(row)}\n`, 'utf8');
  invalidateFileCache(file);
}

/**
 * Merge incoming jobs into the store, re-score everything, newest first.
 * @returns the full stored set
 */
export async function upsertJobs(dataDir, incoming) {
  const file = jobsPath(dataDir);
  const existing = await loadJsonl(file);
  const byKey = new Map(existing.map((job) => [jobKey(job), job]));
  for (const job of incoming) {
    const key = jobKey(job);
    byKey.set(key, byKey.has(key) ? mergeJob(byKey.get(key), job) : job);
  }
  const rows = [...byKey.values()].sort((a, b) =>
    String(b.started ?? '').localeCompare(String(a.started ?? '')),
  );
  scoreJobs(rows);
  await writeJsonl(file, rows);
  try {
    const stat = await fs.stat(file);
    const key = path.resolve(file);
    setBounded(jsonlCache, key, { mtimeMs: stat.mtimeMs, size: stat.size, rows: cloneRows(rows) });
    setBounded(jobsCache, key, { mtimeMs: stat.mtimeMs, size: stat.size, rows: cloneRows(rows) });
  } catch {
    /* leave cache invalidated if stat fails */
  }
  return rows;
}

/** Load stored jobs, re-scoring them so a model change applies retroactively. */
export async function loadJobs(dataDir) {
  const file = jobsPath(dataDir);
  const key = path.resolve(file);
  let stat;
  try {
    stat = await fs.stat(key);
  } catch {
    jsonlCache.delete(key);
    jobsCache.delete(key);
    return [];
  }
  const cached = jobsCache.get(key);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    cacheStats.jobsHits += 1;
    return cloneRows(cached.rows);
  }
  cacheStats.jobsMisses += 1;
  let fh;
  let text;
  let actualStat = stat;
  try {
    fh = await fs.open(key, 'r');
    actualStat = await fh.stat();
    text = await fh.readFile('utf8');
  } catch {
    jsonlCache.delete(key);
    jobsCache.delete(key);
    return [];
  } finally {
    await fh?.close().catch(() => {});
  }
  const rows = parseJsonlText(text);
  setBounded(jsonlCache, key, { mtimeMs: actualStat.mtimeMs, size: actualStat.size, rows: cloneRows(rows) });
  scoreJobs(rows);
  setBounded(jobsCache, key, { mtimeMs: actualStat.mtimeMs, size: actualStat.size, rows });
  return cloneRows(rows);
}

/**
 * Compact `snapshots.jsonl` by dropping entries older than `maxAgeDays` and
 * keeping at most the newest `maxRows` entries. Skips rewriting when already
 * within bounds.
 */
export async function compactSnapshots(
  dataDir,
  { maxRows = 2000, maxAgeDays = 30, now = Date.now() } = {},
) {
  const file = snapshotsPath(dataDir);
  const rows = await loadJsonl(file);
  if (!rows.length) {
    return { compacted: false, before: 0, after: 0, dropped: 0 };
  }
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const ageDays = Number(maxAgeDays);
  const cutoffMs = Number.isFinite(ageDays) && ageDays > 0 ? nowMs - ageDays * 24 * 3600 * 1000 : null;

  let kept = rows;
  if (cutoffMs != null) {
    kept = kept.filter((row) => {
      if (!row?.ts) return true;
      const ts = Date.parse(String(row.ts));
      return Number.isFinite(ts) ? ts >= cutoffMs : true;
    });
  }

  const rowLimit = Math.floor(Number(maxRows));
  if (Number.isFinite(rowLimit) && rowLimit > 0 && kept.length > rowLimit) {
    kept = kept.slice(-rowLimit);
  }

  if (kept.length === rows.length) {
    return { compacted: false, before: rows.length, after: kept.length, dropped: 0 };
  }

  await writeJsonl(file, kept);
  return {
    compacted: true,
    before: rows.length,
    after: kept.length,
    dropped: rows.length - kept.length,
  };
}

/** Keep only jobs inside the trailing window (hours <= 0 means "everything"). */
export function filterWindow(jobs, hours, now = Date.now()) {
  if (!hours || hours <= 0) return jobs;
  const cutoff = now - hours * 3600 * 1000;
  return jobs.filter((job) => {
    const ts = Date.parse(job.finished ?? job.started ?? '');
    return Number.isFinite(ts) ? ts >= cutoff : false;
  });
}
