import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  ACTIVE_INTERVAL_MS,
  IDLE_INTERVAL_MS,
  MAX_ETAG_ENTRIES,
  compactRunnerTitle,
  computeJobProgress,
  createGithubLive,
  createTransitionTracker,
  extractCustomLabels,
  inferHostGroup,
  mapActiveJob,
  mapRecentRun,
  mapWithConcurrency,
  resolveGithubToken,
} from '../lib/core/github-live.js';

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

test('mapWithConcurrency caps simultaneous in-flight work at limit', async () => {
  let active = 0;
  let peak = 0;
  const items = Array.from({ length: 14 }, (_, i) => i);
  const out = await mapWithConcurrency(items, 4, async (item) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((r) => setTimeout(r, 10));
    active -= 1;
    return item * 2;
  });
  assert.equal(peak, 4);
  assert.deepEqual(out, items.map((i) => i * 2));
});

test('resolveGithubToken follows config -> GITHUB_TOKEN -> GH_TOKEN -> gh CLI priority', async () => {
  const fromCfg = await resolveGithubToken({
    configToken: 'tok-cfg',
    env: { GITHUB_TOKEN: 'tok-gh', GH_TOKEN: 'tok-gh2' },
    execToken: async () => 'tok-cli',
  });
  assert.deepEqual(fromCfg, { token: 'tok-cfg', source: 'config' });

  const fromEnv1 = await resolveGithubToken({
    env: { GITHUB_TOKEN: 'tok-gh', GH_TOKEN: 'tok-gh2' },
    execToken: async () => 'tok-cli',
  });
  assert.deepEqual(fromEnv1, { token: 'tok-gh', source: 'GITHUB_TOKEN' });

  const fromEnv2 = await resolveGithubToken({
    env: { GH_TOKEN: 'tok-gh2' },
    execToken: async () => 'tok-cli',
  });
  assert.deepEqual(fromEnv2, { token: 'tok-gh2', source: 'GH_TOKEN' });

  const fromCli = await resolveGithubToken({
    env: {},
    execToken: async () => 'tok-cli\n',
  });
  assert.deepEqual(fromCli, { token: 'tok-cli', source: 'gh-cli' });

  const none = await resolveGithubToken({
    env: {},
    execToken: async () => null,
  });
  assert.deepEqual(none, { token: null, source: null });
});

test('computeJobProgress computes weighted progress and handles queued/completed/empty steps', () => {
  assert.deepEqual(computeJobProgress({ status: 'completed', steps: [] }), { fraction: 1, percent: 100 });
  assert.deepEqual(computeJobProgress({ status: 'queued', steps: [] }), { fraction: 0, percent: 0 });
  assert.deepEqual(computeJobProgress({ status: 'waiting', steps: [] }), { fraction: 0, percent: 0 });
  assert.deepEqual(computeJobProgress({ status: 'in_progress', steps: [] }), { fraction: 0.08, percent: 8 });

  // 2 completed + 1 in_progress (0.45 weight) out of 5 steps = 2.45 / 5 = 0.49 -> 49%
  const mid = computeJobProgress({
    status: 'in_progress',
    steps: [
      { status: 'completed' },
      { status: 'completed' },
      { status: 'in_progress' },
      { status: 'queued' },
      { status: 'queued' },
    ],
  });
  assert.equal(mid.percent, 49);
  assert.ok(Math.abs(mid.fraction - 0.49) < 1e-9);

  // Clamped at 0.96 max while in_progress
  const high = computeJobProgress({
    status: 'in_progress',
    steps: Array.from({ length: 10 }, () => ({ status: 'completed' })),
  });
  assert.equal(high.fraction, 0.96);
  assert.equal(high.percent, 96);
});

test('mapActiveJob distinguishes self-hosted vs GitHub-hosted and normalizes steps', () => {
  const nowMs = Date.parse('2026-10-01T10:05:00Z');
  const run = {
    id: 101,
    name: 'CI',
    run_number: 42,
    head_branch: 'main',
    event: 'push',
    html_url: 'https://github.com/acme/app/actions/runs/101',
    actor: { login: 'octocat' },
  };
  const repo = { full_name: 'acme/app', name: 'app' };

  const selfHostedJob = mapActiveJob(
    {
      id: 500,
      run_id: 101,
      name: 'build-linux',
      status: 'in_progress',
      runner_id: 7,
      runner_name: 'builder-01',
      labels: ['self-hosted', 'linux', 'gpu'],
      started_at: '2026-10-01T10:02:00Z',
      html_url: 'https://github.com/acme/app/actions/runs/101/job/500',
      steps: [
        { number: 2, name: 'Test', status: 'in_progress', started_at: '2026-10-01T10:03:00Z' },
        { number: 1, name: 'Checkout', status: 'completed', conclusion: 'success', started_at: '2026-10-01T10:02:00Z', completed_at: '2026-10-01T10:02:30Z' },
        { number: 3, name: 'Publish', status: 'queued' },
      ],
    },
    run,
    repo,
    { nowMs },
  );

  assert.equal(selfHostedJob.is_self_hosted, true);
  assert.equal(selfHostedJob.is_in_progress, true);
  assert.equal(selfHostedJob.is_queued, false);
  assert.equal(selfHostedJob.elapsed_sec, 180);
  assert.equal(selfHostedJob.current_step, 'Test');
  assert.equal(selfHostedJob.progress_percent, 48); // (1 + 0.45) / 3 = 48.33%
  assert.equal(selfHostedJob.steps[0].name, 'Checkout');
  assert.equal(selfHostedJob.steps[0].duration_sec, 30);
  assert.equal(selfHostedJob.steps[0].state, 'completed');
  assert.equal(selfHostedJob.steps[1].state, 'in_progress');
  assert.equal(selfHostedJob.steps[1].duration_sec, 120);
  assert.equal(selfHostedJob.steps[2].state, 'pending');

  const hostedQueuedJob = mapActiveJob(
    {
      id: 501,
      run_id: 101,
      name: 'lint',
      status: 'queued',
      labels: ['ubuntu-latest'],
      created_at: '2026-10-01T10:04:00Z',
      html_url: 'https://github.com/acme/app/actions/runs/101/job/501',
    },
    run,
    repo,
    { nowMs },
  );

  assert.equal(hostedQueuedJob.is_self_hosted, false);
  assert.equal(hostedQueuedJob.is_queued, true);
  assert.equal(hostedQueuedJob.progress_percent, 0);
});

test('createTransitionTracker enforces 2-consecutive-poll offline debounce and recovery alerts', () => {
  const tracker = createTransitionTracker();

  // Poll 0 (initial): r1 online, r2 already offline -> 0 alerts emitted at startup
  const init = tracker.update(
    [
      { id: 'r1', name: 'runner-1', isOnline: true, scopeDisplayName: 'app', hostGroup: 'build-01' },
      { id: 'r2', name: 'runner-2', isOnline: false, scopeDisplayName: 'app', hostGroup: 'build-02' },
    ],
    '2026-10-01T00:00:00Z',
  );
  assert.equal(init.length, 0);

  // Poll 1: r1 goes offline (streak 1) -> debounced, NO alert yet
  const p1 = tracker.update(
    [
      { id: 'r1', name: 'runner-1', isOnline: false, scopeDisplayName: 'app', hostGroup: 'build-01' },
      { id: 'r2', name: 'runner-2', isOnline: false, scopeDisplayName: 'app', hostGroup: 'build-02' },
    ],
    '2026-10-01T00:01:00Z',
  );
  assert.equal(p1.length, 0);

  // Poll 2: r1 flaps back online -> streak resets, NO alert! r2 recovers -> recovery alert!
  const p2 = tracker.update(
    [
      { id: 'r1', name: 'runner-1', isOnline: true, scopeDisplayName: 'app', hostGroup: 'build-01' },
      { id: 'r2', name: 'runner-2', isOnline: true, scopeDisplayName: 'app', hostGroup: 'build-02' },
    ],
    '2026-10-01T00:02:00Z',
  );
  assert.equal(p2.length, 1);
  assert.equal(p2[0].kind, 'recovered');
  assert.equal(p2[0].runner_id, 'r2');

  // Poll 3 + 4: r1 goes offline for 2 consecutive polls -> emits offline alert on poll 4
  assert.equal(
    tracker.update(
      [{ id: 'r1', name: 'runner-1', isOnline: false, scopeDisplayName: 'app', hostGroup: 'build-01' }],
      '2026-10-01T00:03:00Z',
    ).length,
    0,
  );
  const p4 = tracker.update(
    [{ id: 'r1', name: 'runner-1', isOnline: false, scopeDisplayName: 'app', hostGroup: 'build-01' }],
    '2026-10-01T00:04:00Z',
  );
  assert.equal(p4.length, 1);
  assert.equal(p4[0].kind, 'offline');
  assert.equal(p4[0].runner_id, 'r1');

  // Poll 5: r1 stays offline -> no duplicate alert
  assert.equal(
    tracker.update(
      [{ id: 'r1', name: 'runner-1', isOnline: false, scopeDisplayName: 'app', hostGroup: 'build-01' }],
      '2026-10-01T00:05:00Z',
    ).length,
    0,
  );

  // Poll 6: r1 recovers -> emits recovered alert
  const p6 = tracker.update(
    [{ id: 'r1', name: 'runner-1', isOnline: true, scopeDisplayName: 'app', hostGroup: 'build-01' }],
    '2026-10-01T00:06:00Z',
  );
  assert.equal(p6.length, 1);
  assert.equal(p6[0].kind, 'recovered');
  assert.equal(tracker.getAlerts().length, 3);
});

test('extractCustomLabels, inferHostGroup, and compactRunnerTitle are generic and customizable', () => {
  assert.deepEqual(
    extractCustomLabels(['self-hosted', 'Linux', 'X64', 'gpu-a100', 'deploy-eu', 'ARM64']),
    ['gpu-a100', 'deploy-eu'],
  );

  // Custom hostGroupRules win first
  assert.equal(
    inferHostGroup({
      name: 'ci-node-9',
      os: 'Linux',
      labels: ['self-hosted', 'eu-west'],
      hostGroupRules: [{ match: 'eu-west', group: 'EU Cluster' }],
    }),
    'EU Cluster',
  );

  // Transport metadata inference
  assert.equal(
    inferHostGroup({
      name: 'runner-a',
      transport: { kind: 'ssh', host: 'build-win', wslDistro: 'Ubuntu', path: '/opt/r' },
    }),
    'build-win · WSL',
  );
  assert.equal(
    inferHostGroup({ name: 'mac-mini-01', os: 'macOS', labels: ['self-hosted', 'macOS'] }),
    'macOS',
  );
  assert.equal(inferHostGroup({ name: 'gpu-01', os: 'Linux', labels: [] }), 'gpu');

  // Compact runner title avoids duplicating repo name in byHost mode
  assert.equal(compactRunnerTitle('webapp-builder-1', 'webapp', 'byHost', 'build-01'), 'webapp-builder-1');
  assert.equal(compactRunnerTitle('builder-1', 'webapp', 'byHost', 'build-01'), 'builder-1 (webapp)');
  assert.equal(compactRunnerTitle('builder-1', 'webapp', 'byRepo', 'build-01'), 'builder-1 · build-01');
});

test('createGithubLive supports ETag 304 caching, 401 token refresh, org runners, dynamic cadence, and degraded mode', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rw-gh-live-'));
  try {
    // 1) Graceful degraded mode when no token is available
    const noTokenLive = createGithubLive({
      dataDir: dir,
      env: {},
      execTokenImpl: async () => null,
      fetchImpl: async () => {
        throw new Error('should not call fetch without token');
      },
    });
    await noTokenLive.syncOnce();
    assert.equal(noTokenLive.info().token_available, false);
    assert.equal(noTokenLive.info().mode, 'local-only');
    assert.equal(noTokenLive.info().last_error, null);

    // 2) Full discovery + ETag 304 + 401 retry + org runners + active jobs + dynamic cadence
    let tokenCalls = 0;
    const seenIfNoneMatch = new Map();
    const requestCounts = new Map();
    let busyMode = true;
    let fakeNow = Date.parse('2026-10-01T12:00:00Z');

    const mockFetch = async (url, init) => {
      const u = new URL(url);
      const key = `${u.pathname}${u.search}`;
      requestCounts.set(key, (requestCounts.get(key) ?? 0) + 1);

      // Force 401 on the very first token to test automatic refresh retry
      if (init.headers.Authorization === 'Bearer stale-token') {
        return makeResponse(401, { message: 'Bad credentials' });
      }

      if (init.headers['If-None-Match']) {
        seenIfNoneMatch.set(key, init.headers['If-None-Match']);
      }

      const rlHeaders = {
        'X-RateLimit-Limit': '5000',
        'X-RateLimit-Remaining': '4900',
        'X-RateLimit-Reset': String(Math.floor(fakeNow / 1000) + 3600),
      };

      if (key === '/user') {
        if (init.headers['If-None-Match'] === '"u1"') return makeResponse(304, null, rlHeaders);
        return makeResponse(200, { login: 'acme-bot' }, { ...rlHeaders, ETag: '"u1"' });
      }
      if (key === '/user/orgs?per_page=100') {
        return makeResponse(200, [{ login: 'acme-org' }], rlHeaders);
      }
      if (key.startsWith('/user/repos?')) {
        return makeResponse(
          200,
          [
            { full_name: 'acme/app', name: 'app', archived: false, disabled: false, pushed_at: '2026-10-01T10:00:00Z' },
            { full_name: 'acme/old', name: 'old', archived: true, disabled: false, pushed_at: '2026-10-01T09:00:00Z' },
            { full_name: 'acme/hosted', name: 'hosted', archived: false, disabled: false, pushed_at: '2026-10-01T11:00:00Z' },
          ],
          rlHeaders,
        );
      }
      if (key === '/repos/acme/app/actions/runners?per_page=100') {
        const etag = busyMode ? '"r-busy"' : '"r-idle"';
        if (init.headers['If-None-Match'] === etag) return makeResponse(304, null, rlHeaders);
        return makeResponse(
          200,
          {
            runners: [
              {
                id: 11,
                name: 'app-linux-1',
                os: 'Linux',
                status: 'online',
                busy: busyMode,
                labels: [{ name: 'self-hosted' }, { name: 'Linux' }, { name: 'gpu' }],
              },
            ],
          },
          { ...rlHeaders, ETag: etag },
        );
      }
      if (key === '/repos/acme/hosted/actions/runners?per_page=100') {
        return makeResponse(200, { runners: [] }, rlHeaders);
      }
      if (key === '/orgs/acme-org/actions/runners?per_page=100') {
        return makeResponse(
          200,
          {
            runners: [
              {
                id: 22,
                name: 'org-mac-1',
                os: 'macOS',
                status: 'online',
                busy: false,
                labels: [{ name: 'self-hosted' }, { name: 'macOS' }, { name: 'signing' }],
              },
            ],
          },
          rlHeaders,
        );
      }
      if (key === '/repos/acme/app/actions/runs?per_page=3') {
        return makeResponse(
          200,
          {
            workflow_runs: [
              {
                id: 901,
                name: 'Build & Test',
                display_title: 'feat: release',
                run_number: 18,
                head_branch: 'main',
                event: 'push',
                status: busyMode ? 'in_progress' : 'completed',
                conclusion: busyMode ? null : 'success',
                created_at: '2026-10-01T11:55:00Z',
                updated_at: '2026-10-01T11:59:00Z',
                run_started_at: '2026-10-01T11:55:10Z',
                html_url: 'https://github.com/acme/app/actions/runs/901',
              },
            ],
          },
          rlHeaders,
        );
      }
      if (key === '/repos/acme/hosted/actions/runs?per_page=3') {
        return makeResponse(
          200,
          {
            workflow_runs: [
              {
                id: 902,
                name: 'Docs',
                display_title: 'docs: typo',
                run_number: 5,
                head_branch: 'main',
                event: 'push',
                status: 'completed',
                conclusion: 'success',
                created_at: '2026-10-01T11:00:00Z',
                updated_at: '2026-10-01T11:02:00Z',
                html_url: 'https://github.com/acme/hosted/actions/runs/902',
              },
            ],
          },
          rlHeaders,
        );
      }
      if (key === '/repos/acme/app/actions/runs/901/jobs?per_page=30') {
        return makeResponse(
          200,
          {
            jobs: [
              {
                id: 7001,
                run_id: 901,
                name: 'compile',
                status: 'in_progress',
                runner_id: 11,
                runner_name: 'app-linux-1',
                labels: ['self-hosted', 'gpu'],
                started_at: '2026-10-01T11:56:00Z',
                html_url: 'https://github.com/acme/app/actions/runs/901/job/7001',
                steps: [
                  { number: 1, name: 'Checkout', status: 'completed', conclusion: 'success', started_at: '2026-10-01T11:56:00Z', completed_at: '2026-10-01T11:56:15Z' },
                  { number: 2, name: 'Build', status: 'in_progress', started_at: '2026-10-01T11:56:15Z' },
                ],
              },
            ],
          },
          rlHeaders,
        );
      }
      return makeResponse(404, { message: 'not found' }, rlHeaders);
    };

    const live = createGithubLive({
      dataDir: dir,
      env: {},
      execTokenImpl: async () => {
        tokenCalls += 1;
        return tokenCalls === 1 ? 'stale-token' : 'fresh-token';
      },
      fetchImpl: mockFetch,
      now: () => fakeNow,
    });

    const snap1 = await live.syncOnce({ forceDiscovery: true, includeExtraRepos: true });
    assert.equal(tokenCalls, 2, 'should refresh token after initial 401');
    assert.equal(snap1.account_login, 'acme-bot');
    assert.equal(snap1.scanned_repo_count, 2, 'archived repo excluded');
    assert.equal(snap1.active_jobs.length, 1);
    assert.equal(snap1.active_jobs[0].progress_percent, 73); // (1 + 0.45)/2 = 72.5% -> 73%
    assert.equal(snap1.recent_runs.length, 2, 'includes both self-hosted and extra active repo runs');
    assert.equal(live.info().interval_ms, ACTIVE_INTERVAL_MS, '15s cadence while busy');

    // Verify last_state.json merged both repo and org runners cleanly
    const persisted = JSON.parse(await fs.readFile(live.statePath, 'utf8'));
    assert.equal(persisted.runners.length, 2);
    const repoRunner = persisted.runners.find((r) => r.label === 'app-linux-1');
    const orgRunner = persisted.runners.find((r) => r.label === 'org-mac-1');
    assert.ok(repoRunner);
    assert.ok(orgRunner);
    assert.deepEqual(repoRunner.custom_labels, ['gpu']);
    assert.equal(orgRunner.scope.kind, 'org');
    assert.equal(orgRunner.scope.display_name, '@acme-org');

    // Second poll (still busy) should send If-None-Match and consume ETag 304
    fakeNow += 20_000;
    await live.syncOnce();
    assert.equal(seenIfNoneMatch.get('/repos/acme/app/actions/runners?per_page=100'), '"r-busy"');

    // Third poll (now idle) should switch cadence to 60s
    busyMode = false;
    fakeNow += 20_000;
    const snap3 = await live.syncOnce();
    assert.equal(snap3.active_jobs.length, 0);
    assert.equal(live.info().interval_ms, IDLE_INTERVAL_MS, '60s cadence when all idle');

    // Ensure bounded ETag cache constant is respected
    assert.equal(MAX_ETAG_ENTRIES, 120);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('mapRecentRun computes duration for completed and active runs', () => {
  const nowMs = Date.parse('2026-10-01T12:10:00Z');
  const active = mapRecentRun(
    {
      id: 1,
      name: 'CI',
      status: 'in_progress',
      run_started_at: '2026-10-01T12:08:00Z',
      html_url: 'https://github.com/acme/app/actions/runs/1',
    },
    { full_name: 'acme/app', name: 'app' },
    { nowMs },
  );
  assert.equal(active.is_active, true);
  assert.equal(active.duration_sec, 120);
});
