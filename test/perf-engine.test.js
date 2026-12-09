import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { collectCachePath, collectRunners } from '../lib/core/collect.js';
import { createGithubLive, MAX_ETAG_ENTRIES } from '../lib/core/github-live.js';
import {
  buildLiveStatusScript,
  collectLiveStatus,
  createLiveBackoffTracker,
  LIVE_STATUS_CONCURRENCY,
} from '../lib/core/livestatus.js';
import { openSession, resetSnapshotCompactThrottle } from '../lib/core/session.js';
import {
  appendJsonl,
  clearStoreCache,
  compactSnapshots,
  getStoreCacheStats,
  jobsPath,
  loadJobs,
  loadJsonl,
  snapshotsPath,
  upsertJobs,
  writeJsonl,
} from '../lib/core/store.js';
import {
  buildDockerArgs,
  buildSshArgs,
  createTransport,
  DEFAULT_MAX_STDOUT_BYTES,
  execCapture,
  normalizeTransportSpec,
  shq,
  sshMuxArgs,
  validateContainerName,
  validateWslDistro,
  wrapWslScript,
} from '../lib/core/transport.js';

async function withTempDir(prefix, fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  try {
    return await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

function makeHeaders(map = {}) {
  const lower = new Map(Object.entries(map).map(([k, v]) => [k.toLowerCase(), String(v)]));
  return { get: (k) => lower.get(String(k).toLowerCase()) ?? null };
}

function makeResponse(status, body, headers = {}) {
  return {
    status,
    headers: makeHeaders(headers),
    json: async () => body,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

// ---------------------------------------------------------------------------
// 1. transport.js: maxStdoutBytes, quoting/validation, SSH multiplexing
// ---------------------------------------------------------------------------

test('execCapture enforces maxStdoutBytes with truncated flag and 16 MiB default', async () => {
  assert.equal(DEFAULT_MAX_STDOUT_BYTES, 16 * 1024 * 1024);

  const small = await execCapture(process.execPath, ['-e', "process.stdout.write('hello-world')"], {
    maxStdoutBytes: 1024,
  });
  assert.equal(small.code, 0);
  assert.equal(small.failed, false);
  assert.equal(small.truncated, false);
  assert.equal(small.stdout, 'hello-world');

  const large = await execCapture(process.execPath, ['-e', "process.stdout.write('A'.repeat(10000))"], {
    maxStdoutBytes: 512,
  });
  assert.equal(large.code, 0);
  assert.equal(large.failed, false);
  assert.equal(large.truncated, true);
  assert.equal(large.stdoutBuffer.length, 512);
  assert.equal(large.stdout, 'A'.repeat(512));
});

test('validateWslDistro, wrapWslScript, and docker container validation reject shell metacharacters', () => {
  assert.equal(validateWslDistro('Ubuntu-22.04'), 'Ubuntu-22.04');
  assert.equal(validateWslDistro('Debian_12'), 'Debian_12');
  assert.equal(validateContainerName('ci-runner_01.prod'), 'ci-runner_01.prod');

  const hostileDistros = [
    'Ubuntu; rm -rf /',
    'Ubuntu && whoami',
    '$(id)',
    '`id`',
    '-d',
    'Ubuntu 22',
    "Ubuntu'test",
    'Ubuntu\nwhoami',
  ];
  for (const bad of hostileDistros) {
    assert.throws(() => wrapWslScript('echo ok', bad), TypeError, `should reject distro ${JSON.stringify(bad)}`);
    assert.throws(() => normalizeTransportSpec({ kind: 'wsl', distro: bad }), TypeError);
    assert.throws(() => normalizeTransportSpec({ kind: 'ssh', host: 'win', wslDistro: bad }), TypeError);
  }
  assert.throws(() => wrapWslScript('echo ok', ''), TypeError);
  assert.throws(() => normalizeTransportSpec({ kind: 'wsl', distro: '' }), TypeError);
  assert.equal(normalizeTransportSpec({ kind: 'ssh', host: 'win', wslDistro: '' }).wslDistro, undefined);

  const hostileContainers = ['app; id', '$(whoami)', '--privileged', 'my container', "a'b", ''];
  for (const bad of hostileContainers) {
    assert.throws(() => normalizeTransportSpec({ kind: 'docker', container: bad }), TypeError);
    assert.throws(() => buildDockerArgs({ kind: 'docker', container: bad }, 'echo hi'), TypeError);
  }

  const [remoteCmd, remoteArgs] = buildDockerArgs(
    { kind: 'docker', host: 'build-01', container: 'runner_1', noMux: true },
    'echo hi',
  );
  assert.equal(remoteCmd, 'ssh');
  const remoteExec = remoteArgs[remoteArgs.length - 1];
  assert.equal(remoteExec, `docker exec ${shq('runner_1')} bash -lc ${shq('echo hi')}`);

  const [localCmd, localArgs] = buildDockerArgs({ kind: 'docker', container: 'runner_1' }, 'echo hi');
  assert.equal(localCmd, 'docker');
  assert.deepEqual(localArgs, ['exec', 'runner_1', 'bash', '-lc', 'echo hi']);
});

test('OpenSSH multiplexing creates 0700 per-user ControlPath and honors opt-outs and Windows', async () => {
  const muxEnabled = sshMuxArgs(
    { kind: 'ssh', host: 'build-01', user: 'ci', port: 2222 },
    { platform: 'darwin', env: {} },
  );
  assert.ok(muxEnabled.includes('ControlMaster=auto'));
  assert.ok(muxEnabled.includes('ControlPersist=60'));
  const cpArg = muxEnabled.find((a) => a.startsWith('ControlPath='));
  assert.ok(cpArg, 'ControlPath option present');
  const cpPath = cpArg.slice('ControlPath='.length);
  assert.ok(Buffer.byteLength(cpPath, 'utf8') <= 86, `ControlPath fits macOS sun_path: ${cpPath}`);
  const dirStat = await fs.stat(path.dirname(cpPath));
  assert.equal(dirStat.mode & 0o777, 0o700, 'ControlPath parent dir must be mode 0700');

  // Opt-out via environment variable
  assert.deepEqual(
    sshMuxArgs({ kind: 'ssh', host: 'build-01' }, { platform: 'linux', env: { DSH_RUNNER_WATCHER_NO_SSH_MUX: '1' } }),
    [],
  );

  // Opt-out via spec.noMux
  const [, noMuxSshArgs] = buildSshArgs(
    { kind: 'ssh', host: 'build-01', noMux: true },
    'echo ok',
    { platform: 'linux', env: {} },
  );
  assert.ok(!noMuxSshArgs.some((a) => a.includes('ControlMaster')));

  // Disabled on Windows
  assert.deepEqual(sshMuxArgs({ kind: 'ssh', host: 'build-01' }, { platform: 'win32', env: {} }), []);
});

// ---------------------------------------------------------------------------
// 2. livestatus.js: single ps capture, bounded concurrency, backoff tracker
// ---------------------------------------------------------------------------

test('buildLiveStatusScript captures ps once per host and guards systemctl show', () => {
  const script = buildLiveStatusScript(['/opt/r1', '/opt/r2', '/opt/r3']);
  const psMatches = script.match(/ps -eo args/g) ?? [];
  assert.equal(psMatches.length, 1, 'ps -eo args must be captured once per host, not 2N times');
  assert.match(script, /ps_out=\$\(ps -eo args 2>\/dev\/null\)/);
  assert.match(script, /if \[ -n "\$u" \]; then st=\$\(systemctl show .*-- "\$u"/);
});

test('collectLiveStatus parallelizes host groups with concurrency capped at 6', async () => {
  assert.equal(LIVE_STATUS_CONCURRENCY, 6);
  let active = 0;
  let peak = 0;
  const hostCount = 12;
  const runners = Array.from({ length: hostCount }, (_, i) => ({
    id: `r${i}`,
    label: `runner-${i}`,
    enabled: true,
    transport: { kind: 'ssh', host: `host-${i}`, path: `/opt/runner-${i}` },
  }));

  const session = {
    listRunners: () => runners,
    pool: {
      get: (spec) => ({
        runScript: async () => {
          active += 1;
          peak = Math.max(peak, active);
          await new Promise((r) => setTimeout(r, 20));
          active -= 1;
          return {
            code: 0,
            stdout: `RW1\u001f${spec.path}\u001f\u001f\u001f1\u001f0\u001f\n`,
          };
        },
      }),
    },
  };

  const result = await collectLiveStatus(session, { now: new Date('2026-10-01T00:00:00Z') });
  assert.equal(peak, 6, 'concurrency must parallelize up to cap 6');
  assert.equal(result.runners.length, hostCount);
  assert.deepEqual(result.runners.map((r) => r.id), runners.map((r) => r.id));
  assert.deepEqual(result.errors, []);
});

test('createLiveBackoffTracker applies exponential backoff and resets immediately on success', async () => {
  const backoff = createLiveBackoffTracker({ baseMs: 15_000, maxMs: 300_000 });
  const key = 'ssh:flaky-host';
  let t = 1_000_000;

  // Exponential schedule: 15s -> 30s -> 60s -> 120s -> 240s -> 300s (capped)
  const expectedDelays = [15_000, 30_000, 60_000, 120_000, 240_000, 300_000, 300_000];
  for (const expected of expectedDelays) {
    const rec = backoff.recordFailure(key, t, 'connection refused');
    assert.equal(rec.delayMs, expected);
    assert.equal(backoff.shouldSkip(key, t + expected - 1), true);
    assert.equal(backoff.shouldSkip(key, t + expected), false);
    t += expected;
  }
  backoff.recordSuccess(key);
  assert.equal(backoff.shouldSkip(key, t), false);
  assert.equal(backoff.getState(key), null);

  // End-to-end with collectLiveStatus
  const liveBackoff = createLiveBackoffTracker({ baseMs: 15_000, maxMs: 300_000 });
  let shouldFail = true;
  let scriptCalls = 0;
  const session = {
    listRunners: () => [
      { id: 'r1', label: 'flaky', enabled: true, transport: { kind: 'ssh', host: 'flaky', path: '/opt/r1' } },
    ],
    pool: {
      get: () => ({
        runScript: async () => {
          scriptCalls += 1;
          if (shouldFail) return { code: 255, failed: true, stdout: '', stderr: 'Connection refused' };
          return { code: 0, failed: false, stdout: 'RW1\u001f/opt/r1\u001f\u001f\u001f1\u001f0\u001f\n' };
        },
      }),
    },
  };

  const baseNow = Date.parse('2026-10-01T10:00:00Z');
  // Attempt 1: fails -> enters 15s backoff
  const r1 = await collectLiveStatus(session, { now: new Date(baseNow), backoff: liveBackoff });
  assert.equal(scriptCalls, 1);
  assert.equal(r1.errors.length, 1);
  assert.equal(r1.skipped.length, 0);

  // Attempt 2 at +5s: skipped by backoff (zero SSH call)
  const r2 = await collectLiveStatus(session, { now: new Date(baseNow + 5_000), backoff: liveBackoff });
  assert.equal(scriptCalls, 1, 'must skip backed-off host');
  assert.equal(r2.errors.length, 0);
  assert.equal(r2.skipped.length, 1);

  // Attempt 3 at +15s: retries and fails again -> enters 30s backoff
  await collectLiveStatus(session, { now: new Date(baseNow + 15_000), backoff: liveBackoff });
  assert.equal(scriptCalls, 2);
  assert.equal(liveBackoff.getState('ssh:flaky').delayMs, 30_000);

  // Attempt 4 at +45s: host recovers -> backoff resets immediately
  shouldFail = false;
  const r4 = await collectLiveStatus(session, { now: new Date(baseNow + 45_000), backoff: liveBackoff });
  assert.equal(scriptCalls, 3);
  assert.equal(r4.runners.length, 1);
  assert.equal(r4.runners[0].state, 'idle');
  assert.equal(liveBackoff.getState('ssh:flaky'), null, 'backoff must reset immediately on success');
});

// ---------------------------------------------------------------------------
// 3. collect.js: incremental _diag cache, host ps dedup, shq(unit)
// ---------------------------------------------------------------------------

test('collectRunners caches unchanged historical _diag logs, always re-reads newest, and detects modifications', async () => {
  await withTempDir('rw-incr-collect-', async (root) => {
    const install = path.join(root, 'runner-a');
    const diag = path.join(install, '_diag');
    const dataDir = path.join(root, 'data');
    await fs.mkdir(diag, { recursive: true });
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(
      path.join(install, '.runner'),
      JSON.stringify({ agentId: 1, agentName: 'incr-runner', gitHubUrl: 'https://github.com/acme/app' }),
      'utf8',
    );

    const r1Name = 'Runner_20260910-010000-utc.log';
    const r2Name = 'Runner_20260911-010000-utc.log';
    const w1Name = 'Worker_20260910-010100-utc.log';
    const w2Name = 'Worker_20260910-020100-utc.log';
    const w3Name = 'Worker_20260911-010100-utc.log';

    await fs.writeFile(
      path.join(diag, r1Name),
      [
        '[2026-09-10 01:01:00Z INFO Terminal] WRITE LINE: 2026-09-10 01:01:00Z: Running job: Job One',
        '[2026-09-10 01:02:00Z INFO Terminal] WRITE LINE: 2026-09-10 01:02:00Z: Job Job One completed with result: Succeeded',
        '[2026-09-10 02:01:00Z INFO Terminal] WRITE LINE: 2026-09-10 02:01:00Z: Running job: Job Two',
        '[2026-09-10 02:02:00Z INFO Terminal] WRITE LINE: 2026-09-10 02:02:00Z: Job Job Two completed with result: Succeeded',
      ].join('\n'),
      'utf8',
    );
    await fs.writeFile(
      path.join(diag, r2Name),
      [
        '[2026-09-11 01:01:00Z INFO Terminal] WRITE LINE: 2026-09-11 01:01:00Z: Running job: Job Three',
        '[2026-09-11 01:02:00Z INFO Terminal] WRITE LINE: 2026-09-11 01:02:00Z: Job Job Three completed with result: Succeeded',
      ].join('\n'),
      'utf8',
    );
    const makeWorkerLog = (uuid, displayName, startIso, endIso, extraStep = '') =>
      [
        `[${startIso} INFO JobRunner] Job ID ${uuid}`,
        `  "jobDisplayName": "${displayName}",`,
        `[${startIso} INFO StepsRunner] Processing step: DisplayName='Checkout'`,
        `[${startIso} INFO StepsRunner] No need for updating job result with current step result 'Succeeded'.`,
        extraStep,
        `[${endIso} INFO JobRunner] Job result after all job steps finish: Succeeded`,
      ]
        .filter(Boolean)
        .join('\n');

    await fs.writeFile(
      path.join(diag, w1Name),
      makeWorkerLog('11111111-1111-1111-1111-111111111111', 'Job One', '2026-09-10 01:01:00Z', '2026-09-10 01:02:00Z'),
      'utf8',
    );
    await fs.writeFile(
      path.join(diag, w2Name),
      makeWorkerLog('22222222-2222-2222-2222-222222222222', 'Job Two', '2026-09-10 02:01:00Z', '2026-09-10 02:02:00Z'),
      'utf8',
    );
    await fs.writeFile(
      path.join(diag, w3Name),
      makeWorkerLog('33333333-3333-3333-3333-333333333333', 'Job Three', '2026-09-11 01:01:00Z', '2026-09-11 01:02:00Z'),
      'utf8',
    );

    const readBatches = [];
    const baseTransport = createTransport({ kind: 'local', path: install });
    const spyTransport = {
      ...baseTransport,
      readTexts: async (targets) => {
        readBatches.push(targets.map((p) => path.basename(p)).sort());
        return baseTransport.readTexts(targets);
      },
    };
    const pool = { get: () => spyTransport };
    const registry = {
      runners: [{ id: 'rn_incr', label: 'incr-runner', enabled: true, transport: { kind: 'local', path: install } }],
    };

    // Pass 1 (cold): reads all 5 log files
    const pass1 = await collectRunners(registry, { dataDir, pool, skipWorkSize: true });
    assert.equal(pass1.jobs.length, 3);
    assert.deepEqual(readBatches[0], [r1Name, r2Name, w1Name, w2Name, w3Name].sort());

    const cacheJson = JSON.parse(await fs.readFile(collectCachePath(dataDir), 'utf8'));
    assert.ok(cacheJson.runners.rn_incr.files[w1Name].size > 0);
    assert.ok(cacheJson.runners.rn_incr.files[w1Name].mtimeMs > 0);

    // Pass 2 (warm, unchanged): ONLY newest listener + newest worker are read
    const pass2 = await collectRunners(registry, { dataDir, pool, skipWorkSize: true });
    assert.deepEqual(readBatches[1], [r2Name, w3Name].sort(), 'unchanged historical logs must be skipped');
    assert.equal(pass2.jobs.length, 3, 'all jobs including cached historical records preserved');
    assert.ok(pass2.jobs.some((j) => j.id === '11111111-1111-1111-1111-111111111111'));
    assert.ok(pass2.jobs.some((j) => j.id === '22222222-2222-2222-2222-222222222222'));

    // Pass 3 (modify historical W1): re-reads W1 + newest R2 & W3, still skips R1 & W2
    await fs.writeFile(
      path.join(diag, w1Name),
      makeWorkerLog(
        '11111111-1111-1111-1111-111111111111',
        'Job One',
        '2026-09-10 01:01:00Z',
        '2026-09-10 01:02:00Z',
        "[2026-09-10 01:01:30Z INFO StepsRunner] Processing step: DisplayName='Test'\n[2026-09-10 01:01:50Z INFO StepsRunner] No need for updating job result with current step result 'Succeeded'.",
      ),
      'utf8',
    );
    const pass3 = await collectRunners(registry, { dataDir, pool, skipWorkSize: true });
    assert.deepEqual(readBatches[2], [r2Name, w1Name, w3Name].sort(), 'changed historical log must be re-read');
    const updatedJob1 = pass3.jobs.find((j) => j.id === '11111111-1111-1111-1111-111111111111');
    assert.equal(updatedJob1.step_count, 2);
  });
});

test('collectRunners deduplicates listProcesses per host and uses shq(unit) in systemctl show', async () => {
  const psCallsByHost = new Map();
  const systemctlScripts = [];

  const makeMockTransport = (spec) => {
    const hostKey = `${spec.kind}:${spec.host}`;
    return {
      kind: spec.kind,
      spec,
      isLocal: false,
      describe: () => `${hostKey}:${spec.path}`,
      readJson: async () => ({ agentId: 1, agentName: path.posix.basename(spec.path), workFolder: '_work' }),
      readDirWithStats: async () => [],
      readDir: async () => [],
      readTexts: async () => new Map(),
      dirSize: async () => 0,
      runScript: async (script) => {
        if (script.includes('ps -eo pid,etime')) {
          psCallsByHost.set(hostKey, (psCallsByHost.get(hostKey) ?? 0) + 1);
          return {
            code: 0,
            stdout: `  101 00:10:00  0.1  0.5 10240 50000 ${spec.path}/bin/Runner.Listener run\n`,
          };
        }
        if (script.startsWith('systemctl show')) {
          systemctlScripts.push(script);
          return { code: 0, stdout: 'ActiveState=active\nSubState=running\n' };
        }
        return { code: 0, stdout: '' };
      },
    };
  };

  const pool = { get: (spec) => makeMockTransport(spec) };
  const hostileUnit = "actions.runner.acme.r1$(id)'evil.service";
  const registry = {
    runners: [
      { id: 'h1a', label: 'h1a', enabled: true, unit: hostileUnit, transport: { kind: 'ssh', host: 'box-1', path: '/opt/r1' } },
      { id: 'h1b', label: 'h1b', enabled: true, transport: { kind: 'ssh', host: 'box-1', path: '/opt/r2' } },
      { id: 'h1c', label: 'h1c', enabled: true, transport: { kind: 'ssh', host: 'box-1', path: '/opt/r3' } },
      { id: 'h2a', label: 'h2a', enabled: true, transport: { kind: 'ssh', host: 'box-2', path: '/opt/r1' } },
      { id: 'h2b', label: 'h2b', enabled: true, transport: { kind: 'ssh', host: 'box-2', path: '/opt/r2' } },
    ],
  };

  const res = await collectRunners(registry, { pool, skipWorkSize: true });
  assert.equal(res.snapshots.length, 5);
  assert.equal(psCallsByHost.get('ssh:box-1'), 1, 'listProcesses must run once for box-1 across 3 runners');
  assert.equal(psCallsByHost.get('ssh:box-2'), 1, 'listProcesses must run once for box-2 across 2 runners');

  assert.equal(systemctlScripts.length, 1);
  assert.ok(
    systemctlScripts[0].includes(`-- ${shq(hostileUnit)}`),
    `systemctl show must single-quote unit with shq(): got ${systemctlScripts[0]}`,
  );
  assert.ok(!systemctlScripts[0].includes(`"${hostileUnit}"`), 'must not double-quote unit');
});

// ---------------------------------------------------------------------------
// 4. store.js & session.js: mtime/size cache & compactSnapshots
// ---------------------------------------------------------------------------

test('loadJobs and loadJsonl cache by (mtimeMs, size) and auto-invalidate on writes or disk changes', async () => {
  await withTempDir('rw-store-cache-', async (dir) => {
    clearStoreCache();
    const baseJob = {
      id: 'job-1',
      runner: 'r1',
      name: 'Build',
      result: 'Succeeded',
      started: '2026-10-01T00:00:00Z',
      finished: '2026-10-01T00:01:00Z',
      duration_sec: 60,
      step_count: 2,
      process_elapsed_sec: 45,
      log_bytes: 2048,
      err_count: 0,
      failed_steps: 0,
      process_nonzero_exit: 0,
    };

    // Write directly to disk -> first loadJobs is a miss, next 2 are cache hits
    await fs.writeFile(jobsPath(dir), `${JSON.stringify(baseJob)}\n`, 'utf8');
    const a = await loadJobs(dir);
    assert.equal(a.length, 1);
    assert.ok(a[0].job_score != null);
    const s1 = getStoreCacheStats();
    assert.equal(s1.jobsMisses, 1);
    assert.equal(s1.jobsHits, 0);

    // Mutate returned copy -> must NOT poison cache
    a[0].name = 'MUTATED';
    const b = await loadJobs(dir);
    const c = await loadJobs(dir);
    assert.equal(b[0].name, 'Build');
    assert.equal(c[0].name, 'Build');
    const s2 = getStoreCacheStats();
    assert.equal(s2.jobsMisses, 1, 'repeated loadJobs must not re-read disk');
    assert.equal(s2.jobsHits, 2);

    // External disk modification invalidates cache automatically
    await fs.writeFile(
      jobsPath(dir),
      `${JSON.stringify(baseJob)}\n${JSON.stringify({ ...baseJob, id: 'job-2', name: 'Test' })}\n`,
      'utf8',
    );
    const d = await loadJobs(dir);
    assert.equal(d.length, 2);
    assert.equal(getStoreCacheStats().jobsMisses, 2);

    // upsertJobs refreshes cache so immediate loadJobs hits cache
    await upsertJobs(dir, [{ ...baseJob, id: 'job-3', name: 'Deploy' }]);
    const missesBefore = getStoreCacheStats().jobsMisses;
    const e = await loadJobs(dir);
    assert.equal(e.length, 3);
    assert.equal(getStoreCacheStats().jobsMisses, missesBefore);

    // loadJsonl caching + writeJsonl / appendJsonl invalidation
    const customFile = path.join(dir, 'custom.jsonl');
    await writeJsonl(customFile, [{ k: 1 }]);
    const j1 = await loadJsonl(customFile);
    const j2 = await loadJsonl(customFile);
    assert.equal(j1.length, 1);
    assert.equal(j2.length, 1);
    assert.ok(getStoreCacheStats().jsonlHits >= 1);

    await appendJsonl(customFile, { k: 2 });
    const j3 = await loadJsonl(customFile);
    assert.equal(j3.length, 2, 'appendJsonl must invalidate jsonlCache');
  });
});

test('compactSnapshots drops expired and excess rows and session.collect runs throttled compaction', async () => {
  await withTempDir('rw-compact-', async (dir) => {
    const nowMs = Date.parse('2026-10-31T00:00:00Z');
    const oldTs = '2026-09-01T00:00:00Z'; // > 30 days old
    const recentRows = Array.from({ length: 10 }, (_, i) => ({
      ts: new Date(nowMs - (10 - i) * 60_000).toISOString(),
      seq: i,
    }));
    await writeJsonl(snapshotsPath(dir), [{ ts: oldTs, seq: -1 }, ...recentRows]);

    const res1 = await compactSnapshots(dir, { maxRows: 5, maxAgeDays: 30, now: nowMs });
    assert.equal(res1.compacted, true);
    assert.equal(res1.before, 11);
    assert.equal(res1.after, 5);
    assert.equal(res1.dropped, 6);

    const remaining = await loadJsonl(snapshotsPath(dir));
    assert.deepEqual(remaining.map((r) => r.seq), [5, 6, 7, 8, 9]);

    // Second call with already-within-bounds file does not rewrite
    const res2 = await compactSnapshots(dir, { maxRows: 5, maxAgeDays: 30, now: nowMs });
    assert.equal(res2.compacted, false);
    assert.equal(res2.dropped, 0);

    // Verify session.collect triggers compaction when snapshots.jsonl exceeds > 1 MB
    resetSnapshotCompactThrottle(dir);
    const install = path.join(dir, 'runner');
    await fs.mkdir(path.join(install, '_diag'), { recursive: true });
    await fs.writeFile(
      path.join(install, '.runner'),
      JSON.stringify({ agentId: 5, agentName: 'compact-runner', gitHubUrl: 'https://github.com/acme/repo' }),
      'utf8',
    );
    const dataDir = path.join(dir, 'data');
    await fs.mkdir(dataDir, { recursive: true });
    const bigPad = 'x'.repeat(2048);
    const oldExpiredRows = Array.from({ length: 600 }, (_, i) => ({
      ts: '2020-01-01T00:00:00Z',
      seq: i,
      pad: bigPad,
    }));
    await writeJsonl(snapshotsPath(dataDir), oldExpiredRows);
    const beforeStat = await fs.stat(snapshotsPath(dataDir));
    assert.ok(beforeStat.size > 1024 * 1024, 'fixture snapshots.jsonl starts > 1 MB');

    const session = await openSession({ dataDir, settings: { skipWorkSize: true, autoDiscover: false } });
    await session.addRunner({ transport: { kind: 'local', path: install } });
    await session.collect({ autoDiscover: false });

    const afterRows = await loadJsonl(snapshotsPath(dataDir));
    assert.equal(afterRows.length, 1, 'session.collect must compact expired rows out of snapshots.jsonl');
  });
});

// ---------------------------------------------------------------------------
// 5. github-live.js: persisted ETag cache, dirty-check lastState, hot config
// ---------------------------------------------------------------------------

test('createGithubLive persists bounded ETag cache across restarts and skips dirty writes on no-op polls', async () => {
  await withTempDir('rw-gh-perf-', async (dir) => {
    let fakeNow = Date.parse('2026-10-01T12:00:00Z');
    const fixedReset = String(Math.floor(fakeNow / 1000) + 3600);
    let busyMode = false;
    const seenIfNoneMatch = [];

    const mockFetch = async (url, init) => {
      const u = new URL(url);
      const key = `${u.pathname}${u.search}`;
      if (init.headers['If-None-Match']) {
        seenIfNoneMatch.push({ key, etag: init.headers['If-None-Match'] });
      }
      const rlHeaders = {
        'X-RateLimit-Limit': '5000',
        'X-RateLimit-Remaining': '4950',
        'X-RateLimit-Reset': fixedReset,
      };
      if (key === '/user') {
        if (init.headers['If-None-Match'] === '"u-etag"') return makeResponse(304, null, rlHeaders);
        return makeResponse(200, { login: 'octo' }, { ...rlHeaders, ETag: '"u-etag"' });
      }
      if (key === '/user/orgs?per_page=100') {
        if (init.headers['If-None-Match'] === '"orgs-etag"') return makeResponse(304, null, rlHeaders);
        return makeResponse(200, [], { ...rlHeaders, ETag: '"orgs-etag"' });
      }
      if (key.startsWith('/user/repos?')) {
        if (init.headers['If-None-Match'] === '"repos-etag"') return makeResponse(304, null, rlHeaders);
        return makeResponse(
          200,
          [{ full_name: 'acme/app', name: 'app', archived: false, disabled: false, pushed_at: '2026-10-01T10:00:00Z' }],
          { ...rlHeaders, ETag: '"repos-etag"' },
        );
      }
      if (key === '/repos/acme/app/actions/runners?per_page=100') {
        const etag = busyMode ? '"runners-busy"' : '"runners-idle"';
        if (init.headers['If-None-Match'] === etag) return makeResponse(304, null, rlHeaders);
        return makeResponse(
          200,
          {
            runners: [
              {
                id: 42,
                name: 'gpu-node-1',
                os: 'Linux',
                status: 'online',
                busy: busyMode,
                labels: [{ name: 'self-hosted' }, { name: 'Linux' }, { name: 'gpu-a100' }],
              },
            ],
          },
          { ...rlHeaders, ETag: etag },
        );
      }
      if (key === '/repos/acme/app/actions/runs?per_page=3') {
        if (init.headers['If-None-Match'] === '"runs-etag"') return makeResponse(304, null, rlHeaders);
        return makeResponse(
          200,
          {
            workflow_runs: [
              {
                id: 500,
                name: 'CI',
                display_title: 'chore: build',
                run_number: 10,
                head_branch: 'main',
                event: 'push',
                status: 'completed',
                conclusion: 'success',
                created_at: '2026-10-01T11:00:00Z',
                updated_at: '2026-10-01T11:01:00Z',
                html_url: 'https://github.com/acme/app/actions/runs/500',
              },
            ],
          },
          { ...rlHeaders, ETag: '"runs-etag"' },
        );
      }
      if (key === '/repos/acme/pinned-extra/actions/runners?per_page=100') {
        return makeResponse(
          200,
          {
            runners: [
              {
                id: 99,
                name: 'pinned-runner',
                os: 'Linux',
                status: 'online',
                busy: false,
                labels: [{ name: 'self-hosted' }],
              },
            ],
          },
          { ...rlHeaders, ETag: '"pinned-runners"' },
        );
      }
      if (key === '/repos/acme/pinned-extra/actions/runs?per_page=3') {
        return makeResponse(200, { workflow_runs: [] }, rlHeaders);
      }
      return makeResponse(404, { message: 'not found' }, rlHeaders);
    };

    // Instance 1: cold start
    const live1 = createGithubLive({
      dataDir: dir,
      config: { githubToken: 'tok-1' },
      fetchImpl: mockFetch,
      now: () => fakeNow,
    });
    assert.equal(live1.getCachedState(), null, 'getCachedState returns null before first hydration');

    await live1.syncOnce();
    const cached1 = live1.getCachedState();
    assert.ok(cached1, 'getCachedState populated after syncOnce');
    assert.equal(cached1.runners.length, 1);

    // .github_etag.json persisted on disk
    const etagFile = JSON.parse(await fs.readFile(live1.etagCachePath, 'utf8'));
    assert.equal(etagFile.version, 1);
    assert.ok(etagFile.entries.length >= 3);
    assert.ok(etagFile.entries.length <= MAX_ETAG_ENTRIES);

    // Record mtime of last_state.json and .github_etag.json
    const stateStat1 = await fs.stat(live1.statePath);
    const etagStat1 = await fs.stat(live1.etagCachePath);

    // Wait slightly so a write would visibly bump mtimeMs
    await new Promise((r) => setTimeout(r, 20));
    fakeNow += 60_000;

    // Second identical no-op poll: must skip writing BOTH last_state.json and .github_etag.json
    await live1.syncOnce();
    const stateStat2 = await fs.stat(live1.statePath);
    const etagStat2 = await fs.stat(live1.etagCachePath);
    assert.equal(stateStat2.mtimeMs, stateStat1.mtimeMs, 'no-op poll must skip redundant last_state.json write');
    assert.equal(etagStat2.mtimeMs, etagStat1.mtimeMs, '304-only poll must skip redundant .github_etag.json write');
    assert.equal(live1.getCachedState().ts, new Date(fakeNow).toISOString(), 'in-memory cached state tracks latest ts');

    // Instance 2 (simulated restart on same dataDir): hydrates .github_etag.json BEFORE first request!
    seenIfNoneMatch.length = 0;
    const live2 = createGithubLive({
      dataDir: dir,
      config: { githubToken: 'tok-1' },
      fetchImpl: mockFetch,
      now: () => fakeNow,
    });
    assert.equal(live2.getCachedState(), null);
    await live2.syncOnce();
    assert.ok(
      seenIfNoneMatch.some((x) => x.key === '/repos/acme/app/actions/runners?per_page=100' && x.etag === '"runners-idle"'),
      'restarted instance must hydrate persisted ETag and send If-None-Match on first poll',
    );
    const etagStatAfterRestart = await fs.stat(live2.etagCachePath);
    assert.equal(etagStatAfterRestart.mtimeMs, etagStat1.mtimeMs, 'all-304 restart poll must not rewrite .github_etag.json');

    // Hot-apply runtime config via updateRuntimeConfig (no restart!)
    const updatedCfg = live2.updateRuntimeConfig({
      hostGroupRules: [{ match: 'gpu-a100', group: 'GPU Farm' }],
      pinnedRepos: ['acme/pinned-extra'],
      selfHostedLabelPatterns: ['custom-sh'],
    });
    assert.deepEqual(updatedCfg.pinnedRepos, ['acme/pinned-extra']);
    assert.equal(
      live2.getCachedState().runners.find((r) => r.label === 'gpu-node-1').host_group,
      'GPU Farm',
      'updateRuntimeConfig must immediately re-evaluate host_group on cached runners',
    );

    // Next syncOnce picks up newly pinned repo without restart (bypassing stale discovery cache)
    fakeNow += 60_000;
    await live2.syncOnce();
    const afterPin = live2.getCachedState();
    assert.ok(
      afterPin.runners.some((r) => r.label === 'pinned-runner'),
      'newly pinned repo discovered on next poll after updateRuntimeConfig',
    );
    assert.equal(
      afterPin.runners.find((r) => r.label === 'gpu-node-1').host_group,
      'GPU Farm',
    );

    // State change (idle -> busy) triggers disk write of last_state.json
    const stateBeforeBusy = await fs.stat(live2.statePath);
    await new Promise((r) => setTimeout(r, 20));
    busyMode = true;
    fakeNow += 15_000;
    await live2.syncOnce();
    const stateAfterBusy = await fs.stat(live2.statePath);
    assert.notEqual(stateAfterBusy.mtimeMs, stateBeforeBusy.mtimeMs, 'state change must persist last_state.json');
    const persistedBusy = JSON.parse(await fs.readFile(live2.statePath, 'utf8'));
    assert.equal(persistedBusy.runners.find((r) => r.label === 'gpu-node-1').state, 'busy');

    // External update to last_state.json (e.g., from session.collect) is detected and preserved
    await new Promise((r) => setTimeout(r, 20));
    const ext = JSON.parse(await fs.readFile(live2.statePath, 'utf8'));
    const targetRow = ext.runners.find((r) => r.label === 'gpu-node-1');
    targetRow.work_bytes = 123_456_789;
    await fs.writeFile(live2.statePath, `${JSON.stringify(ext, null, 2)}\n`, 'utf8');
    fakeNow += 15_000;
    await live2.syncOnce();
    assert.equal(
      live2.getCachedState().runners.find((r) => r.label === 'gpu-node-1').work_bytes,
      123_456_789,
      'external last_state.json telemetry update must be preserved across github sync',
    );
  });
});

test('buildLiveStatusScript executes cleanly under /bin/sh and extracts jobDisplayName', async () => {
  await withTempDir('rw-live-sh-', async (dir) => {
    const install = path.join(dir, 'actions-runner');
    const diag = path.join(install, '_diag');
    await fs.mkdir(diag, { recursive: true });
    await fs.writeFile(
      path.join(diag, 'Worker_20261001-120000-utc.log'),
      '  "jobDisplayName": "Build macOS Artifact",\n',
      'utf8',
    );
    const script = buildLiveStatusScript([install]);
    const r = await execCapture('/bin/sh', ['-c', script]);
    assert.equal(r.code, 0);
    assert.ok(r.stdout.includes(`RW1\u001f${install}\u001f`));
    assert.ok(r.stdout.includes('Build macOS Artifact'));
  });
});

test('createGithubLive caps persisted .github_etag.json to MAX_ETAG_ENTRIES (120)', async () => {
  await withTempDir('rw-etag-cap-', async (dir) => {
    // Seed 130 entries on disk, ensure hydration & persistence bound strictly to 120
    const seeded = Array.from({ length: 130 }, (_, i) => [
      `https://api.github.com/item/${i}`,
      { etag: `"e-${i}"`, data: { i } },
    ]);
    const etagFile = path.join(dir, '.github_etag.json');
    await fs.writeFile(etagFile, JSON.stringify({ version: 1, entries: seeded }), 'utf8');

    const live = createGithubLive({
      dataDir: dir,
      config: { githubToken: 'tok-cap' },
      fetchImpl: async (url) => {
        const u = new URL(url);
        const h = { ETag: `"fresh-${u.pathname}"` };
        if (u.pathname === '/user') return makeResponse(200, { login: 'cap-bot' }, h);
        return makeResponse(200, [], h);
      },
    });
    await live.syncOnce();
    assert.equal(live.info().etag_entries, MAX_ETAG_ENTRIES);
    const persisted = JSON.parse(await fs.readFile(etagFile, 'utf8'));
    assert.equal(persisted.entries.length, MAX_ETAG_ENTRIES);
  });
});
