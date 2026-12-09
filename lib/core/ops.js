/**
 * Operational actions for `dsh-runner-watcher`:
 *   - GitHub Actions workflow run controls (`cancel`, `rerun`, job step inspection)
 *   - Self-hosted runner ops (`logs` with secret redaction, `restart`, safe
 *     bounded `clean-work`, Markdown `troubleshoot` summary)
 *   - UI Registry CRUD (`add` with `bindRunnerId` upgrade, `remove`, `discover`, `adopt`)
 *
 * @module dsh-runner-watcher/core/ops
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { readRunnerConfig } from './discover.js';
import { repoOf, resolveGithubToken } from './github-live.js';
import { RUNNER_NAME_RE, WORKER_NAME_RE } from './parse.js';
import { findRunner } from './registry.js';
import { isValidRepoFullName } from './settings.js';
import { normalizeTransportSpec, shq } from './transport.js';
import { formatBytes, formatDuration, pathInCommand } from './util.js';

const API_BASE = 'https://api.github.com';
const GITHUB_TIMEOUT_MS = 12_000;
const MAX_LOG_LINES = 500;
const DEFAULT_LOG_LINES = 120;
const MAX_LOCAL_TAIL_READ_BYTES = 1024 * 1024;
const MAX_RESTART_OUTPUT_CHARS = 4000;

const SAFE_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const SAFE_UNIT_RE = /^[A-Za-z0-9][A-Za-z0-9@._:-]*\.service$/;
const SAFE_LAUNCHD_LABEL_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const ALLOWED_TRANSPORT_KINDS = new Set(['local', 'wsl', 'ssh', 'docker']);

export function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

/** Validate `owner/repo` string (throws 400 if malformed). */
export function validateRepo(raw) {
  if (typeof raw !== 'string') throw httpError(400, 'repo must be a string in "owner/repo" format');
  const repo = raw.trim();
  if (!isValidRepoFullName(repo)) {
    throw httpError(400, `invalid repo "${repo}" (must match owner/repo)`);
  }
  return repo;
}

/** Validate a positive safe integer (throws 400 otherwise). */
export function validatePositiveSafeInt(raw, fieldName = 'runId', { allowNumericString = false } = {}) {
  let n;
  if (typeof raw === 'number') {
    n = raw;
  } else if (allowNumericString && typeof raw === 'string' && /^[1-9]\d*$/.test(raw.trim())) {
    n = Number(raw.trim());
  } else {
    throw httpError(400, `${fieldName} must be a positive safe integer`);
  }
  if (!Number.isSafeInteger(n) || n <= 0) {
    throw httpError(400, `${fieldName} must be a positive safe integer`);
  }
  return n;
}

/** Validate a systemd unit name before shell interpolation. */
export function validateSystemdUnit(unit) {
  const s = String(unit ?? '').trim();
  if (!s || !SAFE_UNIT_RE.test(s) || s.includes('..')) {
    throw httpError(400, `invalid systemd unit name: "${s}"`);
  }
  return s;
}

/** Validate distro/container names to prevent shell metacharacter injection. */
export function validateSafeIdentifier(value, fieldName) {
  const s = String(value ?? '').trim();
  if (!s || !SAFE_NAME_RE.test(s)) {
    throw httpError(400, `invalid ${fieldName}: "${s}"`);
  }
  return s;
}

/**
 * Redact tokens, credentials, Authorization headers, CLI secret flags, and
 * sensitive key=value pairs from diagnostic logs or command output.
 */
export function redactSecrets(input) {
  let text = String(input ?? '');
  if (!text) return '';
  // GitHub tokens: ghp_, ghs_, gho_, ghu_, ghr_, github_pat_
  text = text.replace(/\b(gh[psour]_|github_pat_)[A-Za-z0-9_]{4,}\b/g, '$1[REDACTED]');
  // Authorization headers (preserving optional scheme)
  text = text.replace(
    /(Authorization\s*:\s*)(?:(Bearer|Basic|Token)\s+)?([^\s,'"`\r\n;]+)/gi,
    (_m, prefix, scheme) => `${prefix}${scheme ? `${scheme} ` : ''}[REDACTED]`,
  );
  // Standalone Bearer tokens
  text = text.replace(/(\bBearer\s+)([A-Za-z0-9._~+/=-]{4,})/gi, '$1[REDACTED]');
  // CLI flags: --token / --password (space or = separated, optional quotes)
  text = text.replace(
    /(--(?:token|password))(\s*=\s*|\s+)(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s\r\n]+)/gi,
    '$1$2[REDACTED]',
  );
  // Key=value pairs ending in TOKEN=, SECRET=, PASSWORD=
  text = text.replace(
    /(\b[A-Za-z0-9_]*(?:TOKEN|SECRET|PASSWORD)\s*=\s*)(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s,'"`;\r\n]+)/gi,
    '$1[REDACTED]',
  );
  // Embedded URL credentials: https://user:pass@host
  text = text.replace(/(https?:\/\/)([^:\s/@]+:[^@\s/]+@)/gi, '$1[REDACTED]@');
  return text;
}

/** Check whether a registry runner entry is github-only (no probe transport path). */
export function isGithubOnlyRunner(runner) {
  if (!runner || typeof runner !== 'object') return true;
  const hasPath = Boolean(runner.transport?.path && String(runner.transport.path).trim());
  const tagged = Array.isArray(runner.tags) && runner.tags.includes('github-only');
  return !hasPath || tagged;
}

/** Resolve a runner by selector and reject `github-only` entries with 400. */
export function resolveOperableRunner(session, selector) {
  const needle = String(selector ?? '').trim();
  if (!needle) throw httpError(400, 'runner id is required');
  const runner = findRunner(session.registry, needle);
  if (!runner) throw httpError(404, `runner not found: "${needle}"`);
  if (isGithubOnlyRunner(runner)) {
    throw httpError(
      400,
      `runner "${runner.label}" is github-only (no transport.path); bind a local/SSH/WSL/Docker transport first`,
    );
  }
  return runner;
}

/**
 * Strictly validate that `workDir` resolves strictly inside `installDir`
 * (never `/`, never `..`, never equal to `installDir`, never outside `installDir`).
 */
export function validateWorkDirPath(installDir, workFolder = '_work', { isWin32 = false } = {}) {
  const pathApi = isWin32 ? path.win32 : path.posix;
  const sep = isWin32 ? '\\' : '/';
  const rawInstall = String(installDir ?? '').trim();
  const rawWork = String(workFolder ?? '_work').trim();

  if (!rawInstall || rawInstall.includes('\0')) {
    throw httpError(400, 'invalid runner install directory');
  }
  if (!rawWork || rawWork.includes('\0')) {
    throw httpError(400, 'invalid runner workFolder');
  }

  const normalizedInstall = pathApi.resolve(rawInstall);
  const root = pathApi.parse(normalizedInstall).root;
  if (!pathApi.isAbsolute(rawInstall) || normalizedInstall === root || normalizedInstall === '/') {
    throw httpError(400, `refusing unsafe installDir: "${rawInstall}"`);
  }

  // Reject explicit traversal segments (`..`) or `.`
  const workSegments = rawWork.split(/[\\/]+/).filter(Boolean);
  if (!workSegments.length || workSegments.includes('..') || rawWork === '.') {
    throw httpError(400, `refusing unsafe workFolder: "${rawWork}"`);
  }

  const normalizedWork = pathApi.resolve(normalizedInstall, rawWork);
  const installPrefix = normalizedInstall.endsWith(sep) ? normalizedInstall : `${normalizedInstall}${sep}`;
  const cmpInstallPrefix = isWin32 ? installPrefix.toLowerCase() : installPrefix;
  const cmpWork = isWin32 ? normalizedWork.toLowerCase() : normalizedWork;

  if (
    normalizedWork === root ||
    normalizedWork === '/' ||
    normalizedWork === normalizedInstall ||
    !cmpWork.startsWith(cmpInstallPrefix)
  ) {
    throw httpError(400, `workDir "${normalizedWork}" escapes installDir "${normalizedInstall}"`);
  }

  return { installDir: normalizedInstall, workDir: normalizedWork };
}

function clampLogLines(raw) {
  if (raw === undefined || raw === null || raw === '') return DEFAULT_LOG_LINES;
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isFinite(n) || n < 1) {
    throw httpError(400, 'lines must be an integer between 1 and 500');
  }
  return Math.min(MAX_LOG_LINES, Math.max(1, Math.floor(n)));
}

async function readLocalTail(filePath, maxLines) {
  const stat = await fs.stat(filePath);
  let text;
  let truncatedBySize = false;
  if (stat.size <= MAX_LOCAL_TAIL_READ_BYTES) {
    text = await fs.readFile(filePath, 'utf8');
  } else {
    truncatedBySize = true;
    const fh = await fs.open(filePath, 'r');
    try {
      const buf = Buffer.allocUnsafe(MAX_LOCAL_TAIL_READ_BYTES);
      const offset = Math.max(0, stat.size - MAX_LOCAL_TAIL_READ_BYTES);
      const res = await fh.read(buf, 0, MAX_LOCAL_TAIL_READ_BYTES, offset);
      text = buf.subarray(0, res.bytesRead).toString('utf8');
      // Drop potentially partial leading line when seeking mid-file.
      const firstNl = text.indexOf('\n');
      if (firstNl >= 0) text = text.slice(firstNl + 1);
    } finally {
      await fh.close();
    }
  }
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rawLines = clean.replace(/\r\n/g, '\n').split('\n');
  if (rawLines.length && rawLines[rawLines.length - 1] === '') rawLines.pop();
  const truncated = truncatedBySize || rawLines.length > maxLines;
  const sliced = rawLines.slice(-maxLines).map(redactSecrets);
  return { lines: sliced, truncated };
}

async function readRemoteTail(transport, filePath, maxLines) {
  const res = await transport.runScript(`tail -n ${maxLines + 1} -- ${shq(filePath)} 2>/dev/null`);
  let text = res.code === 0 ? res.stdout : null;
  if (text == null) {
    text = await transport.readText(filePath);
  }
  if (text == null) return null;
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rawLines = clean.replace(/\r\n/g, '\n').split('\n');
  if (rawLines.length && rawLines[rawLines.length - 1] === '') rawLines.pop();
  const truncated = rawLines.length > maxLines;
  const sliced = rawLines.slice(-maxLines).map(redactSecrets);
  return { lines: sliced, truncated };
}

async function localDirBytes(dir) {
  let total = 0;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    const child = path.join(dir, entry.name);
    let st;
    try {
      st = await fs.lstat(child);
    } catch {
      continue;
    }
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) {
      total += await localDirBytes(child);
    } else if (st.isFile()) {
      total += st.size;
    }
  }
  return total;
}

/**
 * Create the operations service bound to plugin config & dependencies.
 */
export function createOpsService({
  configToken = null,
  env = process.env,
  execToken,
  fetchImpl = globalThis.fetch,
  getRunnerStatus = null,
  getAlerts = null,
  onRunnerAdded = null,
  onRunnerRemoved = null,
} = {}) {
  let cachedToken = null;

  async function resolveToken(forceRefresh = false) {
    if (!forceRefresh && cachedToken) return cachedToken;
    const resolved = await resolveGithubToken({
      configToken,
      env,
      ...(execToken ? { execToken } : {}),
    });
    cachedToken = resolved.token;
    return cachedToken;
  }

  async function githubRequest(apiPath, { method = 'GET', expectJson = true } = {}) {
    if (typeof fetchImpl !== 'function') {
      throw httpError(500, 'fetch is unavailable in this Node runtime');
    }
    const url = `${API_BASE}${apiPath}`;

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const token = await resolveToken(attempt > 1);
      if (!token) {
        throw httpError(401, 'GitHub token is not configured (set GITHUB_TOKEN / GH_TOKEN or sign in with gh CLI)');
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), GITHUB_TIMEOUT_MS);
      timer.unref?.();
      let res;
      try {
        res = await fetchImpl(url, {
          method,
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'dsh-runner-watcher',
          },
          signal: ctrl.signal,
        });
      } catch (err) {
        throw httpError(502, `GitHub API network error: ${String(err?.message ?? err)}`);
      } finally {
        clearTimeout(timer);
      }

      if (res.status === 401 && attempt === 1) {
        cachedToken = null;
        continue;
      }

      if (res.status < 200 || res.status >= 300) {
        let message = `GitHub API returned HTTP ${res.status}`;
        try {
          const text = await res.text();
          if (text) {
            try {
              const parsed = JSON.parse(text);
              if (parsed?.message) message = `GitHub API (${res.status}): ${parsed.message}`;
            } catch {
              message = `GitHub API (${res.status}): ${text.slice(0, 160)}`;
            }
          }
        } catch {
          /* ignore body read error */
        }
        const mappedStatus = res.status >= 400 && res.status < 500 ? res.status : 502;
        throw httpError(mappedStatus, message);
      }

      if (!expectJson || res.status === 202 || res.status === 204) {
        return null;
      }
      try {
        return await res.json();
      } catch {
        return null;
      }
    }

    throw httpError(401, 'GitHub API authentication failed after token refresh');
  }

  // ── 1) GitHub Actions Controls ─────────────────────────────────────────────

  async function cancelWorkflowRun({ repo, runId } = {}) {
    const validRepo = validateRepo(repo);
    const validRunId = validatePositiveSafeInt(runId, 'runId');
    await githubRequest(`/repos/${validRepo}/actions/runs/${validRunId}/cancel`, {
      method: 'POST',
      expectJson: false,
    });
    return { ok: true, action: 'cancel', repo: validRepo, runId: validRunId };
  }

  async function rerunWorkflowRun({ repo, runId, failedOnly = false } = {}) {
    const validRepo = validateRepo(repo);
    const validRunId = validatePositiveSafeInt(runId, 'runId');
    if (failedOnly !== undefined && typeof failedOnly !== 'boolean') {
      throw httpError(400, 'failedOnly must be a boolean');
    }
    const onlyFailed = failedOnly === true;
    const suffix = onlyFailed ? 'rerun-failed-jobs' : 'rerun';
    await githubRequest(`/repos/${validRepo}/actions/runs/${validRunId}/${suffix}`, {
      method: 'POST',
      expectJson: false,
    });
    return {
      ok: true,
      action: onlyFailed ? 'rerun-failed' : 'rerun',
      repo: validRepo,
      runId: validRunId,
    };
  }

  async function fetchGithubJobOrRunJobs({ repo, jobId, runId } = {}) {
    const validRepo = validateRepo(repo);
    if (jobId != null) {
      const validJobId = validatePositiveSafeInt(jobId, 'jobId', { allowNumericString: true });
      try {
        const job = await githubRequest(`/repos/${validRepo}/actions/jobs/${validJobId}`);
        if (job) return { kind: 'job', jobs: [job] };
      } catch (err) {
        // If caller passed a workflow run id in `jobId`, fall back to run jobs on 404.
        if (err?.status !== 404) throw err;
        const runJobs = await githubRequest(`/repos/${validRepo}/actions/runs/${validJobId}/jobs?per_page=30`);
        return { kind: 'run', jobs: Array.isArray(runJobs?.jobs) ? runJobs.jobs : [] };
      }
    }
    if (runId != null) {
      const validRunId = validatePositiveSafeInt(runId, 'runId', { allowNumericString: true });
      const runJobs = await githubRequest(`/repos/${validRepo}/actions/runs/${validRunId}/jobs?per_page=30`);
      return { kind: 'run', jobs: Array.isArray(runJobs?.jobs) ? runJobs.jobs : [] };
    }
    return { kind: 'none', jobs: [] };
  }

  // ── 2) Self-Hosted Runner Ops ──────────────────────────────────────────────

  async function readRunnerLogs(session, { id, lines } = {}) {
    const runner = resolveOperableRunner(session, id);
    const limit = clampLogLines(lines);
    const transport = session.pool.get(runner.transport);
    const installDir = String(runner.transport.path).trim();
    const isWinLocal = transport.isLocal && process.platform === 'win32';
    const joiner = isWinLocal ? path.win32.join : path.posix.join;
    const diagDir = joiner(installDir, '_diag');

    const entries = await transport.readDir(diagDir);
    const pickLatest = (strictRe, fallbackRe) => {
      const strict = entries.filter((f) => strictRe.test(f)).sort();
      if (strict.length) return strict[strict.length - 1];
      const loose = entries.filter((f) => fallbackRe.test(f)).sort();
      return loose.length ? loose[loose.length - 1] : null;
    };

    const latestListener = pickLatest(RUNNER_NAME_RE, /^Runner_.*\.log$/);
    const latestWorker = pickLatest(WORKER_NAME_RE, /^Worker_.*\.log$/);

    const targets = [];
    if (latestListener) targets.push({ name: latestListener, kind: 'listener' });
    if (latestWorker) targets.push({ name: latestWorker, kind: 'worker' });

    const files = [];
    let anyTruncated = false;

    for (const target of targets) {
      const fullPath = joiner(diagDir, target.name);
      try {
        const res = transport.isLocal
          ? await readLocalTail(fullPath, limit)
          : await readRemoteTail(transport, fullPath, limit);
        if (!res) continue;
        if (res.truncated) anyTruncated = true;
        files.push({
          name: target.name,
          kind: target.kind,
          lines: res.lines,
        });
      } catch {
        /* skip unreadable file */
      }
    }

    return {
      ok: true,
      id: runner.id,
      label: runner.label,
      files,
      truncated: anyTruncated,
    };
  }

  async function discoverSystemdUnitForInstall(transport, runner, installDir) {
    if (runner.unit) {
      return validateSystemdUnit(runner.unit);
    }
    if (transport.isLocal && process.platform === 'win32') return null;
    const script =
      `grep -l -F -x -- ${shq(`WorkingDirectory=${installDir}`)} /etc/systemd/system/actions.runner.*.service 2>/dev/null | head -1`;
    const r = await transport.runScript(script);
    const found = r.stdout.trim();
    if (!found) return null;
    const base = path.posix.basename(found);
    return SAFE_UNIT_RE.test(base) ? base : null;
  }

  async function restartRunner(session, { id } = {}) {
    const runner = resolveOperableRunner(session, id);
    const transport = session.pool.get(runner.transport);
    const installDir = String(runner.transport.path).trim();
    const isWinLocal = transport.isLocal && process.platform === 'win32';
    const joiner = isWinLocal ? path.win32.join : path.posix.join;

    // 1) systemd unit (Linux)
    const unit = await discoverSystemdUnitForInstall(transport, runner, installDir);
    if (unit) {
      const safeUnit = validateSystemdUnit(unit);
      const qUnit = shq(safeUnit);
      const script = [
        `if systemctl restart -- ${qUnit} 2>&1; then`,
        '  exit 0',
        'else',
        '  rc=$?',
        '  if command -v sudo >/dev/null 2>&1; then',
        `    sudo -n systemctl restart -- ${qUnit} 2>&1`,
        '    exit $?',
        '  fi',
        '  exit $rc',
        'fi',
      ].join('\n');
      const r = await transport.runScript(script, { timeoutMs: 30_000 });
      const output = redactSecrets(`${r.stdout ?? ''}${r.stderr ? `\n${r.stderr}` : ''}`).trim().slice(0, MAX_RESTART_OUTPUT_CHARS);
      if (r.code !== 0 || r.failed) {
        throw httpError(502, `systemd restart failed for ${safeUnit}: ${output || `exit ${r.code}`}`);
      }
      return { ok: true, id: runner.id, label: runner.label, method: 'systemd', output };
    }

    // 2) svc.sh (macOS launchd or Linux manual runner script)
    const svcPath = joiner(installDir, 'svc.sh');
    if (!isWinLocal && (await transport.exists(svcPath))) {
      const script = `cd -- ${shq(installDir)} && (./svc.sh stop 2>&1 || true) && ./svc.sh start 2>&1`;
      const r = await transport.runScript(script, { timeoutMs: 30_000 });
      const output = redactSecrets(`${r.stdout ?? ''}${r.stderr ? `\n${r.stderr}` : ''}`).trim().slice(0, MAX_RESTART_OUTPUT_CHARS);
      if (r.code !== 0 || r.failed) {
        throw httpError(502, `svc.sh restart failed: ${output || `exit ${r.code}`}`);
      }
      return { ok: true, id: runner.id, label: runner.label, method: 'svc.sh', output };
    }

    // 3) macOS launchctl fallback
    if (!isWinLocal) {
      const osCheck = await transport.runScript('uname -s 2>/dev/null');
      if (osCheck.stdout.trim() === 'Darwin') {
        const findPlist = await transport.runScript(
          `grep -l -F -- ${shq(`<string>${installDir}</string>`)} "$HOME"/Library/LaunchAgents/actions.runner.*.plist /Library/LaunchDaemons/actions.runner.*.plist 2>/dev/null | head -1`,
        );
        const plistPath = findPlist.stdout.trim();
        if (plistPath) {
          const base = path.posix.basename(plistPath).replace(/\.plist$/, '');
          if (!SAFE_LAUNCHD_LABEL_RE.test(base)) {
            throw httpError(400, `unsafe launchd service label: "${base}"`);
          }
          const qLabel = shq(base);
          const r = await transport.runScript(
            `uid=$(id -u); launchctl kickstart -k "gui/$uid/"${qLabel} 2>&1 || (launchctl stop ${qLabel} 2>&1 || true; launchctl start ${qLabel} 2>&1)`,
            { timeoutMs: 30_000 },
          );
          const output = redactSecrets(`${r.stdout ?? ''}${r.stderr ? `\n${r.stderr}` : ''}`).trim().slice(0, MAX_RESTART_OUTPUT_CHARS);
          if (r.code !== 0 || r.failed) {
            throw httpError(502, `launchctl restart failed for ${base}: ${output || `exit ${r.code}`}`);
          }
          return { ok: true, id: runner.id, label: runner.label, method: 'launchctl', output };
        }
      }
    }

    throw httpError(
      400,
      `no systemd unit, svc.sh, or launchd service found for runner "${runner.label}" at ${installDir}`,
    );
  }

  async function isRunnerBusyNow(runner, transport, installDir) {
    if (typeof getRunnerStatus === 'function') {
      const live = await getRunnerStatus(runner);
      if (live) {
        if (
          live.state === 'busy' ||
          live.github?.busy === true ||
          live.worker_running === true ||
          live.current_job != null
        ) {
          return true;
        }
      }
    }
    if (runner.state === 'busy') return true;

    // Live process check so stale caches cannot cause _work deletion during an active job.
    if (!(transport.isLocal && process.platform === 'win32')) {
      try {
        const r = await transport.runScript('ps -eo args 2>/dev/null', { timeoutMs: 5000 });
        if (r.code === 0 && r.stdout) {
          for (const line of r.stdout.split('\n')) {
            if (line.includes('Runner.Worker') && pathInCommand(installDir, line)) {
              return true;
            }
          }
        }
      } catch {
        /* best-effort process probe */
      }
    }
    return false;
  }

  async function cleanRunnerWorkDir(session, { id, includeTool = false } = {}) {
    if (includeTool !== undefined && typeof includeTool !== 'boolean') {
      throw httpError(400, 'includeTool must be a boolean');
    }
    const runner = resolveOperableRunner(session, id);
    const transport = session.pool.get(runner.transport);
    const rawInstallDir = String(runner.transport.path).trim();
    const isWinLocal = transport.isLocal && process.platform === 'win32';

    // 1) Refuse with 409 if runner is currently busy.
    if (await isRunnerBusyNow(runner, transport, rawInstallDir)) {
      throw httpError(409, `cannot clean _work while runner "${runner.label}" is busy`);
    }

    // 2) Resolve workFolder from `.runner` (or fallback to stored identity / `_work`) and validate bounds.
    let probedIdentity = null;
    try {
      probedIdentity = await readRunnerConfig(transport, rawInstallDir);
    } catch {
      probedIdentity = null;
    }
    const workFolder = probedIdentity?.workFolder ?? runner.identity?.workFolder ?? '_work';
    const { installDir, workDir } = validateWorkDirPath(rawInstallDir, workFolder, { isWin32: isWinLocal });

    // 3) Perform bounded cleanup (strictly inside installDir, refusing symlinks).
    if (transport.isLocal) {
      let realInstall;
      try {
        realInstall = await fs.realpath(installDir);
      } catch {
        throw httpError(400, `installDir does not exist: "${installDir}"`);
      }
      const root = path.parse(realInstall).root;
      if (realInstall === root || realInstall === '/') {
        throw httpError(400, `refusing unsafe real installDir: "${realInstall}"`);
      }

      let workLstat;
      try {
        workLstat = await fs.lstat(workDir);
      } catch (err) {
        if (err?.code === 'ENOENT') {
          return { ok: true, id: runner.id, label: runner.label, freedBytes: 0, beforeBytes: 0, afterBytes: 0 };
        }
        throw httpError(400, `cannot stat workDir: ${String(err?.message ?? err)}`);
      }
      if (workLstat.isSymbolicLink()) {
        throw httpError(400, 'refusing to clean _work because workDir is a symbolic link');
      }
      if (!workLstat.isDirectory()) {
        throw httpError(400, 'workDir is not a directory');
      }

      const realWork = await fs.realpath(workDir);
      const sep = path.sep;
      const prefix = realInstall.endsWith(sep) ? realInstall : `${realInstall}${sep}`;
      const cmpPrefix = isWinLocal ? prefix.toLowerCase() : prefix;
      const cmpWork = isWinLocal ? realWork.toLowerCase() : realWork;
      if (realWork === realInstall || realWork === root || realWork === '/' || !cmpWork.startsWith(cmpPrefix)) {
        throw httpError(400, 'refusing to clean _work: resolved path escapes installDir');
      }

      const beforeBytes = await localDirBytes(realWork);
      const children = await fs.readdir(realWork, { withFileTypes: true });
      const workPrefix = realWork.endsWith(sep) ? realWork : `${realWork}${sep}`;
      for (const entry of children) {
        if (!includeTool && entry.name === '_tool') continue;
        const childPath = path.join(realWork, entry.name);
        if (!childPath.startsWith(workPrefix)) continue;
        await fs.rm(childPath, { recursive: true, force: true });
      }
      const afterBytes = await localDirBytes(realWork);
      const freedBytes = Math.max(0, beforeBytes - afterBytes);
      return { ok: true, id: runner.id, label: runner.label, freedBytes, beforeBytes, afterBytes };
    }

    // Remote POSIX cleanup with realpath + symlink guards on the remote host.
    const qInstall = shq(installDir);
    const qWork = shq(workDir);
    const skipToolGuard = includeTool ? '' : 'if [ "$name" = "_tool" ]; then continue; fi; ';
    const script = [
      'set -eu',
      `real_install=$(cd -- ${qInstall} 2>/dev/null && pwd -P) || exit 41`,
      'if [ -z "$real_install" ] || [ "$real_install" = "/" ]; then exit 41; fi',
      `if [ -L ${qWork} ]; then exit 43; fi`,
      `if [ ! -e ${qWork} ]; then echo "RW_CLEAN:0:0"; exit 0; fi`,
      `if [ ! -d ${qWork} ]; then exit 44; fi`,
      `real_work=$(cd -- ${qWork} 2>/dev/null && pwd -P) || exit 42`,
      'case "$real_work" in "$real_install"/*) ;; *) exit 42 ;; esac',
      'measure_dir() { if du -sb "$1" >/dev/null 2>&1; then du -sb "$1" 2>/dev/null | cut -f1; else du -sk "$1" 2>/dev/null | awk \'{print $1 * 1024}\' || echo 0; fi; }',
      'before=$(measure_dir "$real_work")',
      `for entry in "$real_work"/* "$real_work"/.[!.]* "$real_work"/..?*; do`,
      '  [ -e "$entry" ] || [ -L "$entry" ] || continue',
      '  name=${entry##*/}',
      `  ${skipToolGuard}rm -rf -- "$entry"`,
      'done',
      'after=$(measure_dir "$real_work")',
      'printf "RW_CLEAN:%s:%s\\n" "${before:-0}" "${after:-0}"',
    ].join('\n');

    const r = await transport.runScript(script, { timeoutMs: 60_000 });
    if (r.code === 41) throw httpError(400, `installDir invalid or missing on host: "${installDir}"`);
    if (r.code === 42) throw httpError(400, 'refusing to clean _work: resolved path escapes installDir');
    if (r.code === 43) throw httpError(400, 'refusing to clean _work because workDir is a symbolic link');
    if (r.code === 44) throw httpError(400, 'workDir is not a directory');
    if (r.code !== 0 || r.failed) {
      throw httpError(502, `remote _work cleanup failed: ${redactSecrets(r.stderr || r.stdout || `exit ${r.code}`).slice(0, 300)}`);
    }
    const m = /RW_CLEAN:(\d+):(\d+)/.exec(r.stdout ?? '');
    const beforeBytes = m ? Number(m[1]) : 0;
    const afterBytes = m ? Number(m[2]) : 0;
    const freedBytes = Math.max(0, beforeBytes - afterBytes);
    return { ok: true, id: runner.id, label: runner.label, freedBytes, beforeBytes, afterBytes };
  }

  async function buildTroubleshootSummary(session, { id, runId } = {}) {
    const needle = String(id ?? '').trim();
    if (!needle) throw httpError(400, 'runner id is required');
    const runner = findRunner(session.registry, needle);
    if (!runner) throw httpError(404, `runner not found: "${needle}"`);

    const validRunId =
      runId !== undefined && runId !== null && String(runId).trim() !== ''
        ? validatePositiveSafeInt(runId, 'runId', { allowNumericString: true })
        : null;

    const liveStatus = typeof getRunnerStatus === 'function' ? await getRunnerStatus(runner) : null;
    const state = liveStatus?.state ?? runner.state ?? 'unknown';
    const repoFull = liveStatus?.scope?.full_name || repoOf(runner.identity?.githubUrl);
    const sections = [];

    sections.push(`# Runner Troubleshoot Summary: ${runner.label}`);
    sections.push('');
    sections.push('## Runner State & Probe Metrics');
    sections.push(`- **ID**: \`${runner.id}\``);
    sections.push(`- **Label**: ${runner.label}`);
    sections.push(`- **State**: ${state}`);
    sections.push(`- **Scope**: ${repoFull ?? liveStatus?.scope?.display_name ?? '-'}`);
    sections.push(`- **Host Group**: ${liveStatus?.host_group ?? '-'}`);
    sections.push(`- **Transport**: ${runner.transport?.kind ?? 'local'}${runner.transport?.path ? `:${runner.transport.path}` : ' (github-only)'}`);
    if (liveStatus?.unit || runner.unit) {
      sections.push(`- **Unit**: ${liveStatus?.unit ?? runner.unit} (restarts=${liveStatus?.n_restarts ?? 0})`);
    }
    if (liveStatus) {
      sections.push(
        `- **Resources**: mem=${formatBytes(liveStatus.memory_current_bytes ?? 0)} (peak ${formatBytes(liveStatus.memory_peak_bytes ?? 0)}), cpu=${((liveStatus.cpu_usage_sec ?? 0) / 60).toFixed(1)}m, _work=${formatBytes(liveStatus.work_bytes ?? 0)}`,
      );
      if (liveStatus.current_job) {
        sections.push(
          `- **Current Job**: ${liveStatus.current_job.name} (step: ${liveStatus.current_job.current_step ?? '-'}, elapsed: ${formatDuration(liveStatus.current_job.elapsed_sec)})`,
        );
      }
      if (liveStatus.error) {
        sections.push(`- **Probe Error**: ${redactSecrets(liveStatus.error)}`);
      }
    }

    // Recent Alerts
    const allAlerts = typeof getAlerts === 'function' ? getAlerts() : [];
    const matchedAlerts = (allAlerts ?? [])
      .filter((a) => {
        if (!a) return false;
        if (a.runner_id && String(a.runner_id) === String(runner.id)) return true;
        if (a.runner_name && a.runner_name.toLowerCase() === String(runner.label ?? '').toLowerCase()) return true;
        if (repoFull && a.scope && (a.scope === repoFull || repoFull.endsWith(`/${a.scope}`))) return true;
        return false;
      })
      .slice(0, 10);

    sections.push('', '## Recent Alerts');
    if (matchedAlerts.length) {
      for (const a of matchedAlerts) {
        sections.push(`- [${String(a.severity ?? 'info').toUpperCase()}] \`${a.kind}\` (${a.at}): ${redactSecrets(a.message ?? '')}`);
      }
    } else {
      sections.push('- None');
    }

    // Latest failure steps (from local job store + optional GitHub runId)
    sections.push('', '## Latest Failure Steps');
    let failureLines = [];
    try {
      const jobs = await session.jobs({ hours: 168 });
      const runnerJobs = jobs.filter(
        (j) =>
          j.runner === runner.label ||
          (runner.identity?.agentName && j.runner === runner.identity.agentName),
      );
      const latestFailed = runnerJobs.find((j) => j.result === 'Failed' || (j.failed_steps ?? 0) > 0);
      if (latestFailed) {
        failureLines.push(
          `- Local job **${latestFailed.name}** (${latestFailed.result}, ${formatDuration(latestFailed.duration_sec)}, started ${latestFailed.started ?? '-'})`,
        );
        for (const st of latestFailed.steps ?? []) {
          const isBad = st.result && st.result !== 'Succeeded' && st.result !== 'Success' && st.result !== 'Skipped';
          if (isBad || (latestFailed.steps.length <= 8)) {
            failureLines.push(`  - [${st.result ?? st.state ?? '-'}] ${st.name} (${formatDuration(st.duration_sec)})`);
          }
        }
      }
    } catch {
      /* ignore store read error */
    }

    if (validRunId && repoFull) {
      try {
        const gh = await fetchGithubJobOrRunJobs({ repo: repoFull, runId: validRunId });
        for (const job of gh.jobs) {
          const badSteps = (job.steps ?? []).filter(
            (s) => s.conclusion === 'failure' || s.conclusion === 'timed_out' || s.conclusion === 'cancelled',
          );
          if (job.conclusion === 'failure' || badSteps.length) {
            failureLines.push(
              `- GitHub Run #${validRunId} job **${job.name}** (status=${job.status}, conclusion=${job.conclusion ?? '-'}, runner=${job.runner_name ?? '-'})`,
            );
            for (const st of badSteps) {
              failureLines.push(`  - Step #${st.number} [${st.conclusion}] ${st.name}`);
            }
          }
        }
      } catch (err) {
        failureLines.push(`- GitHub run #${validRunId} lookup unavailable: ${redactSecrets(err?.message ?? err)}`);
      }
    }

    if (failureLines.length) {
      sections.push(...failureLines);
    } else {
      sections.push('- No recent failed job steps recorded.');
    }

    // Redacted _diag log tail
    sections.push('', '## Redacted Diagnostic Log Tail');
    if (isGithubOnlyRunner(runner)) {
      sections.push('_Unavailable: runner is github-only without a bound local/SSH probe transport._');
    } else {
      try {
        const logRes = await readRunnerLogs(session, { id: runner.id, lines: 80 });
        if (!logRes.files.length) {
          sections.push('_No Runner_*.log or Worker_*.log files found in `_diag`._');
        } else {
          for (const f of logRes.files) {
            sections.push(`### ${f.name} (${f.kind})`);
            sections.push('```text');
            sections.push(...f.lines.slice(-60));
            sections.push('```');
          }
        }
      } catch (err) {
        sections.push(`_Unable to read _diag logs: ${redactSecrets(err?.message ?? err)}_`);
      }
    }

    return {
      ok: true,
      id: runner.id,
      label: runner.label,
      aiSummary: sections.join('\n'),
    };
  }

  // ── 3) UI Registry Management ──────────────────────────────────────────────

  function parseRegistryTransportBody(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw httpError(400, 'request body must be a JSON object');
    }
    const kind = String(body.kind ?? '').trim().toLowerCase();
    if (!ALLOWED_TRANSPORT_KINDS.has(kind)) {
      throw httpError(400, `kind must be one of: local, wsl, ssh, docker`);
    }
    const installPath = typeof body.path === 'string' ? body.path.trim() : '';
    if (!installPath || installPath.includes('\0')) {
      throw httpError(400, 'path must be a non-empty string');
    }

    const spec = { kind, path: installPath };
    if (kind === 'wsl') {
      spec.distro = validateSafeIdentifier(body.distro, 'distro');
      if (body.user !== undefined && body.user !== '') {
        spec.user = validateSafeIdentifier(body.user, 'user');
      }
    } else if (kind === 'ssh') {
      const host = typeof body.host === 'string' ? body.host.trim() : '';
      if (!host || host.startsWith('-') || /[\s\0;&|`$<>]/.test(host)) {
        throw httpError(400, 'ssh transport requires a valid host');
      }
      spec.host = host;
      if (body.user !== undefined && body.user !== '') {
        spec.user = validateSafeIdentifier(body.user, 'user');
      }
      if (body.port !== undefined && body.port !== '' && body.port !== null) {
        const port = Number(body.port);
        if (!Number.isInteger(port) || port < 1 || port > 65535) {
          throw httpError(400, 'ssh port must be an integer between 1 and 65535');
        }
        spec.port = port;
      }
      if (body.identityFile !== undefined && body.identityFile !== '') {
        const keyPath = String(body.identityFile).trim();
        if (keyPath.startsWith('-') || keyPath.includes('\0')) throw httpError(400, 'invalid identityFile');
        spec.identityFile = keyPath;
      }
      if (body.wslDistro !== undefined && body.wslDistro !== '') {
        spec.wslDistro = validateSafeIdentifier(body.wslDistro, 'wslDistro');
      }
    } else if (kind === 'docker') {
      spec.container = validateSafeIdentifier(body.container, 'container');
      if (body.host !== undefined && body.host !== '') {
        const host = String(body.host).trim();
        if (host.startsWith('-') || /[\s\0;&|`$<>]/.test(host)) throw httpError(400, 'invalid docker host');
        spec.host = host;
      }
      if (body.user !== undefined && body.user !== '') {
        spec.user = validateSafeIdentifier(body.user, 'user');
      }
    }

    return normalizeTransportSpec(spec);
  }

  async function registryAdd(session, body = {}) {
    const transport = parseRegistryTransportBody(body);
    const label = typeof body.label === 'string' && body.label.trim() ? body.label.trim() : undefined;
    const bindRunnerId =
      typeof body.bindRunnerId === 'string' && body.bindRunnerId.trim() ? body.bindRunnerId.trim() : null;

    if (bindRunnerId) {
      const existing =
        (session.registry.runners ?? []).find((r) => r.id === bindRunnerId) ??
        findRunner(session.registry, bindRunnerId);
      if (!existing) {
        throw httpError(404, `runner to bind not found: "${bindRunnerId}"`);
      }

      let probedIdentity = null;
      try {
        probedIdentity = await readRunnerConfig(session.pool.get(transport), transport.path);
      } catch {
        probedIdentity = null;
      }

      const prevIdentity = existing.identity ?? {};
      existing.transport = transport;
      existing.enabled = true;
      existing.tags = (Array.isArray(existing.tags) ? existing.tags : []).filter((t) => t !== 'github-only');
      // Preserve existing GitHub identity while enriching workFolder/poolName from probe.
      existing.identity = {
        ...(probedIdentity ?? {}),
        ...prevIdentity,
        ...(probedIdentity?.workFolder ? { workFolder: probedIdentity.workFolder } : {}),
        ...(probedIdentity?.poolName && !prevIdentity.poolName ? { poolName: probedIdentity.poolName } : {}),
      };
      if (label) existing.label = label;
      existing.state = 'present';
      existing.lastSeenAt = new Date().toISOString();
      delete existing.missingSince;

      await session.save();
      onRunnerAdded?.(existing);
      return { ok: true, created: false, probed: probedIdentity != null, runner: existing };
    }

    const { runner, created, probed } = await session.addRunner({ transport, label });
    // If identity-matching updated a previously github-only runner, promote it to enabled & remove tag.
    if (!created && runner.transport?.path && (runner.enabled === false || runner.tags?.includes('github-only'))) {
      runner.enabled = true;
      runner.tags = (Array.isArray(runner.tags) ? runner.tags : []).filter((t) => t !== 'github-only');
      if (label) runner.label = label;
      await session.save();
    }
    onRunnerAdded?.(runner);
    return { ok: true, created, probed, runner };
  }

  async function registryRemove(session, body = {}) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw httpError(400, 'request body must be a JSON object');
    }
    const selector = String(body.selector ?? '').trim();
    if (!selector) throw httpError(400, 'selector is required');
    const removed = await session.removeRunner(selector);
    if (!removed) throw httpError(404, `no registered runner matches "${selector}"`);
    onRunnerRemoved?.(removed);
    return { ok: true, removed };
  }

  async function registryDiscover(session, body = {}) {
    if (body !== undefined && (typeof body !== 'object' || body === null || Array.isArray(body))) {
      throw httpError(400, 'request body must be a JSON object');
    }
    const { transports, adopt, extraPaths } = body ?? {};
    if (transports !== undefined && !Array.isArray(transports)) {
      throw httpError(400, 'transports must be an array');
    }
    if (adopt !== undefined && typeof adopt !== 'boolean') {
      throw httpError(400, 'adopt must be a boolean');
    }
    if (extraPaths !== undefined && !Array.isArray(extraPaths)) {
      throw httpError(400, 'extraPaths must be an array of strings');
    }
    let result;
    try {
      result = await session.discover({
        transports: transports?.length ? transports : undefined,
        adopt: adopt !== undefined ? adopt : null,
        extraPaths: extraPaths ?? [],
      });
    } catch (err) {
      if (err instanceof TypeError) {
        throw httpError(400, err.message);
      }
      throw err;
    }
    for (const r of result.association?.adopted ?? []) onRunnerAdded?.(r);
    for (const link of result.association?.linked ?? []) onRunnerAdded?.(link.runner);
    return {
      ok: true,
      candidates: result.candidates,
      association: result.association,
      errors: result.errors,
    };
  }

  async function registryAdopt(session, body = {}) {
    if (body !== undefined && (typeof body !== 'object' || body === null || Array.isArray(body))) {
      throw httpError(400, 'request body must be a JSON object');
    }
    const { selectors } = body ?? {};
    if (selectors !== undefined && !Array.isArray(selectors)) {
      throw httpError(400, 'selectors must be an array of strings');
    }
    const adopted = await session.adoptPending(selectors ?? []);
    for (const r of adopted) onRunnerAdded?.(r);
    return { ok: true, adopted };
  }

  return {
    cancelWorkflowRun,
    rerunWorkflowRun,
    fetchGithubJobOrRunJobs,
    readRunnerLogs,
    restartRunner,
    cleanRunnerWorkDir,
    buildTroubleshootSummary,
    registryAdd,
    registryRemove,
    registryDiscover,
    registryAdopt,
  };
}
