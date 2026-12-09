import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createAlertsEngine } from '../lib/core/alerts-engine.js';
import {
  createOpsService,
  redactSecrets,
  validateSystemdUnit,
  validateWorkDirPath,
} from '../lib/core/ops.js';
import { openSession } from '../lib/core/session.js';
import {
  createSettingsStore,
  maskWebhookUrl,
  toPublicSettings,
  validateWebhookUrl,
} from '../lib/core/settings.js';
import { apply, DASHBOARD_PATH } from '../lib/index.js';

function createMockCtx() {
  const tools = new Map();
  const routes = [];
  const effects = [];
  const ctx = {
    logger: { info: () => {}, warn: () => {}, error: () => {} },
    tools: {
      register(definition) {
        tools.set(definition.name, definition);
        return () => tools.delete(definition.name);
      },
    },
    effect(fn, label) {
      effects.push({ label, dispose: fn() });
      return () => {};
    },
    inject(_deps, callback) {
      const webCtx = {
        logger: ctx.logger,
        effect: ctx.effect,
        webServer: {
          protocol: 'http:',
          getOrigin: () => 'http://127.0.0.1:3080',
          register(route) {
            routes.push(route);
            return () => {};
          },
        },
      };
      callback(webCtx);
      return {};
    },
  };
  return { ctx, tools, routes, effects };
}

function invokeHandler(
  handler,
  {
    url,
    method = 'GET',
    remoteAddress = '127.0.0.1',
    headers = { host: '127.0.0.1:3080' },
    body,
    peer = { principal: { kind: 'owner' }, signal: { aborted: false } },
  },
) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 0,
      headers: null,
      body: '',
      writeHead(code, hdrs) {
        this.statusCode = code;
        this.headers = hdrs;
      },
      end(chunk) {
        this.body = chunk ?? '';
        resolve(this);
      },
      on() {},
    };
    const req = {
      url,
      method,
      headers,
      socket: remoteAddress == null ? undefined : { remoteAddress },
      ...(body !== undefined ? { body } : {}),
    };
    Promise.resolve(handler(req, res, peer)).catch(reject);
  });
}

async function withTempEnv(fn) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'rw-ops-test-'));
  const dataDir = path.join(root, 'data');
  const install = path.join(root, 'actions-runner');
  await fs.mkdir(path.join(install, '_diag'), { recursive: true });
  await fs.mkdir(path.join(install, '_work'), { recursive: true });
  await fs.writeFile(
    path.join(install, '.runner'),
    JSON.stringify({
      agentId: 42,
      agentName: 'ops-runner',
      poolName: 'Default',
      gitHubUrl: 'https://github.com/acme/demo',
      workFolder: '_work',
    }),
    'utf8',
  );
  try {
    return await fn({ root, dataDir, install });
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

// ── 1) Settings & SSRF Guard ────────────────────────────────────────────────

test('settings store merges config, persists to disk, masks webhook URL, and enforces SSRF guard', async () => {
  await withTempEnv(async ({ dataDir }) => {
    let appliedUpdates = [];
    const store = createSettingsStore({
      dataDir,
      config: {
        pinnedRepos: ['acme/base'],
        alerts: { queueStuckMin: 8 },
      },
      onUpdate: (next) => appliedUpdates.push(next),
    });

    await store.load();
    const initial = store.getPublic();
    assert.deepEqual(initial.pinnedRepos, ['acme/base']);
    assert.equal(initial.alerts.queueStuckMin, 8);
    assert.equal(initial.alerts.hungJobMultiplier, 2);
    assert.equal(initial.alerts.workDirMaxGb, 20);
    assert.equal(initial.alerts.restartSpikeThreshold, 3);
    assert.equal(initial.alerts.webhookUrl, undefined);
    assert.equal(initial.alerts.webhookConfigured, false);
    assert.equal(initial.alerts.webhookUrlMasked, '');

    // Update settings including webhook secret
    const secretUrl = 'https://hooks.slack.com/services/T000/B000/SUPER_SECRET_TOKEN?api_key=xyz';
    const { publicSettings } = await store.update({
      pinnedRepos: ['acme/demo', 'acme/demo'],
      hostGroupRules: [{ match: '/^gpu-/i', group: 'GPU Cluster' }],
      selfHostedLabelPatterns: ['gpu-runner'],
      alerts: {
        queueStuckMin: 10,
        hungJobMultiplier: 3,
        workDirMaxGb: 50,
        restartSpikeThreshold: 5,
        webhookUrl: secretUrl,
      },
    });

    assert.deepEqual(publicSettings.pinnedRepos, ['acme/demo']);
    assert.deepEqual(publicSettings.hostGroupRules, [{ match: '/^gpu-/i', group: 'GPU Cluster' }]);
    assert.equal(publicSettings.alerts.webhookUrl, undefined);
    assert.equal(publicSettings.alerts.webhookConfigured, true);
    assert.equal(publicSettings.alerts.webhookUrlMasked, 'https://hooks.slack.com/***');
    assert.ok(!JSON.stringify(publicSettings).includes('SUPER_SECRET_TOKEN'));
    assert.ok(!JSON.stringify(publicSettings).includes('api_key'));

    // Partial update without webhookUrl preserves stored secret
    const partial = await store.update({ alerts: { queueStuckMin: 12 } });
    assert.equal(partial.publicSettings.alerts.queueStuckMin, 12);
    assert.equal(partial.publicSettings.alerts.webhookConfigured, true);
    assert.equal(store.get().alerts.webhookUrl, secretUrl);

    // Reload from disk in a fresh store instance
    const reloaded = createSettingsStore({ dataDir });
    await reloaded.load();
    assert.equal(reloaded.get().alerts.webhookUrl, secretUrl);
    assert.equal(reloaded.getPublic().alerts.webhookUrl, undefined);
    assert.equal(reloaded.getPublic().alerts.webhookUrlMasked, 'https://hooks.slack.com/***');

    // Explicitly clearing webhook works
    const cleared = await store.update({ alerts: { webhookUrl: '' } });
    assert.equal(cleared.publicSettings.alerts.webhookConfigured, false);
    assert.equal(cleared.publicSettings.alerts.webhookUrlMasked, '');

    // Valid loopback HTTP webhooks allowed
    assert.equal(validateWebhookUrl('http://127.0.0.1:8787/hook'), 'http://127.0.0.1:8787/hook');
    assert.equal(validateWebhookUrl('http://localhost:9000/alert'), 'http://localhost:9000/alert');
    assert.equal(validateWebhookUrl('http://[::1]:8080/hook'), 'http://[::1]:8080/hook');
    assert.equal(maskWebhookUrl('https://user:pass@example.com/secret/path?k=1'), 'https://example.com/***');

    // SSRF-blocked URLs rejected with 400
    const blockedUrls = [
      'http://169.254.169.254/latest/meta-data/',
      'http://10.0.0.1/webhook',
      'http://192.168.1.50:8080/hook',
      'http://172.16.0.5/hook',
      'http://example.com/hook',
      'http://0.0.0.0:8080/hook',
      'https://169.254.169.254/secret',
      'https://metadata.google.internal/computeMetadata/v1/',
      'file:///etc/passwd',
      'ftp://example.com/hook',
      'javascript:alert(1)',
    ];
    for (const bad of blockedUrls) {
      assert.throws(
        () => validateWebhookUrl(bad),
        (err) => err?.status === 400,
        `expected SSRF 400 for ${bad}`,
      );
    }

    // Invalid schema fields rejected with 400
    await assert.rejects(() => store.update({ pinnedRepos: ['not-a-repo'] }), (e) => e?.status === 400);
    await assert.rejects(() => store.update({ pinnedRepos: ['../escape'] }), (e) => e?.status === 400);
    await assert.rejects(
      () => store.update({ hostGroupRules: [{ match: '/[invalid/', group: 'X' }] }),
      (e) => e?.status === 400,
    );
    await assert.rejects(() => store.update({ alerts: { queueStuckMin: 0 } }), (e) => e?.status === 400);
    await assert.rejects(() => store.update({ alerts: { hungJobMultiplier: 0.5 } }), (e) => e?.status === 400);
    await assert.rejects(() => store.update({ alerts: { workDirMaxGb: -5 } }), (e) => e?.status === 400);
    await assert.rejects(() => store.update({ alerts: { restartSpikeThreshold: 1.5 } }), (e) => e?.status === 400);
    assert.ok(appliedUpdates.length >= 3);
  });
});

// ── 2) Persistent Alerts Engine & Webhook Delivery ──────────────────────────

test('alerts engine absorbs GitHub alerts, evaluates all 4 rules, dedupes, persists max 50, and posts webhooks', async () => {
  await withTempEnv(async ({ dataDir }) => {
    const webhookCalls = [];
    const mockFetch = async (url, init) => {
      webhookCalls.push({ url, method: init.method, redirect: init.redirect, body: JSON.parse(init.body) });
      return { ok: true, status: 200 };
    };

    let nowMs = Date.parse('2026-12-09T05:00:00Z');
    const settings = {
      alerts: {
        queueStuckMin: 5,
        hungJobMultiplier: 2,
        workDirMaxGb: 20,
        restartSpikeThreshold: 3,
        webhookUrl: 'http://127.0.0.1:9999/alert-hook',
      },
    };

    const engine = createAlertsEngine({
      dataDir,
      getSettings: () => settings,
      fetchImpl: mockFetch,
      now: () => nowMs,
      cooldownMs: 30 * 60_000,
    });

    const ghAlerts = [
      {
        id: 'al_1',
        seq: 1,
        kind: 'offline',
        runner_id: 'rn_1',
        runner_name: 'build-01',
        scope: 'demo',
        host_group: 'Prod',
        at: '2026-12-09T04:55:00Z',
      },
    ];
    const activeJobs = [
      {
        id: 101,
        repo_full_name: 'acme/demo',
        repo_short_name: 'demo',
        job_name: 'Queued Build',
        status: 'queued',
        is_queued: true,
        is_in_progress: false,
        created_at: '2026-12-09T04:50:00Z', // 10 min queued >= 5m
      },
      {
        id: 202,
        repo_full_name: 'acme/demo',
        repo_short_name: 'demo',
        job_name: 'Hung Deploy',
        status: 'in_progress',
        is_queued: false,
        is_in_progress: true,
        runner_id: 42,
        runner_name: 'ops-runner',
        started_at: '2026-12-09T04:20:00Z', // 40 min = 2400s >= max(900, 1000*2)=2000s
      },
    ];
    const runners = [
      {
        id: 'rn_ops',
        label: 'ops-runner',
        scope: { display_name: 'demo' },
        host_group: 'Prod',
        work_bytes: 25 * 1024 ** 3, // 25 GB >= 20 GB
        n_restarts: 4, // >= 3
      },
    ];

    const first = await engine.evaluate({
      runners,
      activeJobs,
      githubAlerts: ghAlerts,
      p95ByJobName: { 'Hung Deploy': 1000 },
      nowMs,
    });
    await engine.flushWebhooks();

    assert.equal(first.emitted.length, 5);
    const kinds = new Set(first.emitted.map((a) => a.kind));
    assert.deepEqual(kinds, new Set(['offline', 'queue_stuck', 'job_hung', 'work_dir_full', 'restart_spike']));
    for (const a of first.emitted) {
      assert.ok(a.id && typeof a.seq === 'number');
      assert.ok(['info', 'warn', 'error'].includes(a.severity));
      assert.ok(typeof a.message === 'string' && a.message.length > 0);
      assert.ok(a.at);
    }

    // Webhook posted non-blocking with { text, alert } and redirect: 'error'
    assert.equal(webhookCalls.length, 5);
    assert.equal(webhookCalls[0].url, 'http://127.0.0.1:9999/alert-hook');
    assert.equal(webhookCalls[0].method, 'POST');
    assert.equal(webhookCalls[0].redirect, 'error');
    assert.ok(webhookCalls[0].body.text && webhookCalls[0].body.alert);

    // Repeat evaluation within cooldown produces ZERO duplicate alerts
    nowMs += 60_000;
    const second = await engine.evaluate({
      runners,
      activeJobs,
      githubAlerts: ghAlerts,
      p95ByJobName: { 'Hung Deploy': 1000 },
      nowMs,
    });
    assert.equal(second.emitted.length, 0);

    // Restart spike re-triggers when n_restarts jumps by another >= threshold
    nowMs += 60_000;
    const spikeAgain = await engine.evaluate({
      runners: [{ ...runners[0], n_restarts: 8 }],
      activeJobs,
      githubAlerts: ghAlerts,
      p95ByJobName: { 'Hung Deploy': 1000 },
      nowMs,
    });
    assert.equal(spikeAgain.emitted.length, 1);
    assert.equal(spikeAgain.emitted[0].kind, 'restart_spike');

    // Persisted alerts reload cleanly
    const reloaded = createAlertsEngine({ dataDir, getSettings: () => settings, fetchImpl: mockFetch });
    await reloaded.load();
    assert.equal(reloaded.getAlerts().length, 6);

    // Clear removes all alerts and prevents old GitHub alerts from resurrecting
    await engine.clear();
    assert.deepEqual(engine.getAlerts(), []);
    const afterClear = await engine.evaluate({
      runners: [{ ...runners[0], work_bytes: 100, n_restarts: 0 }],
      activeJobs: [],
      githubAlerts: ghAlerts,
      nowMs: nowMs + 1000,
    });
    assert.equal(afterClear.emitted.length, 0);
    assert.deepEqual(engine.getAlerts(), []);

    // Cap at 50 persisted alerts
    const bulkGh = Array.from({ length: 65 }, (_, i) => ({
      id: `bulk_${i}`,
      kind: i % 2 === 0 ? 'offline' : 'recovered',
      runner_id: `r_${i}`,
      runner_name: `runner-${i}`,
      at: new Date(nowMs + 5000 + i * 1000).toISOString(),
    }));
    await engine.evaluate({ githubAlerts: bulkGh, nowMs: nowMs + 100_000 });
    assert.equal(engine.getAlerts().length, 50);
  });
});

// ── 3) Secret Redaction, Actions Controls, Runner Ops & Safety Guards ───────

test('redactSecrets strips GitHub tokens, Authorization/Bearer headers, CLI flags, and env secrets', () => {
  const sample = [
    'token1=ghp_1234567890abcdef token2=ghs_server987654 token3=gho_oauth112233',
    'fine=github_pat_11ABCDEF_xyz987654',
    'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.secret',
    'Authorization: Basic dXNlcjpwYXNz',
    'raw Bearer mySecretToken_1234',
    './config.sh --url https://github.com/a/b --token SUPER_SECRET --password "my pass"',
    'ACTIONS_RUNTIME_TOKEN=tok123 MY_SECRET=sec456 DB_PASSWORD=pw789',
    'https://alice:topsecret@git.example.com/repo.git',
  ].join('\n');

  const redacted = redactSecrets(sample);
  for (const leaked of [
    '1234567890abcdef',
    'server987654',
    'oauth112233',
    '11ABCDEF_xyz987654',
    'eyJhbGciOiJIUzI1NiJ9',
    'dXNlcjpwYXNz',
    'mySecretToken_1234',
    'SUPER_SECRET',
    'my pass',
    'tok123',
    'sec456',
    'pw789',
    'topsecret',
  ]) {
    assert.ok(!redacted.includes(leaked), `secret was not redacted: ${leaked}`);
  }
  assert.match(redacted, /\[REDACTED\]/);
});

test('GitHub Actions cancel & rerun validate inputs and retry once on 401', async () => {
  let tokenCalls = 0;
  const fetchCalls = [];
  const ops = createOpsService({
    env: {},
    execToken: async () => {
      tokenCalls += 1;
      return tokenCalls === 1 ? 'expired-tok' : 'fresh-tok';
    },
    fetchImpl: async (url, init) => {
      fetchCalls.push({ url, method: init.method, auth: init.headers.Authorization });
      if (init.headers.Authorization === 'Bearer expired-tok') {
        return { status: 401, text: async () => JSON.stringify({ message: 'Bad credentials' }) };
      }
      return { status: 202, text: async () => '' };
    },
  });

  const cancelled = await ops.cancelWorkflowRun({ repo: 'acme/demo', runId: 12345 });
  assert.deepEqual(cancelled, { ok: true, action: 'cancel', repo: 'acme/demo', runId: 12345 });
  assert.equal(fetchCalls.length, 2, '401 triggers one token refresh retry');
  assert.equal(fetchCalls[1].url, 'https://api.github.com/repos/acme/demo/actions/runs/12345/cancel');
  assert.equal(fetchCalls[1].auth, 'Bearer fresh-tok');

  const rerunAll = await ops.rerunWorkflowRun({ repo: 'acme/demo', runId: 12345 });
  assert.deepEqual(rerunAll, { ok: true, action: 'rerun', repo: 'acme/demo', runId: 12345 });
  assert.equal(fetchCalls[2].url, 'https://api.github.com/repos/acme/demo/actions/runs/12345/rerun');

  const rerunFailed = await ops.rerunWorkflowRun({ repo: 'acme/demo', runId: 12345, failedOnly: true });
  assert.deepEqual(rerunFailed, { ok: true, action: 'rerun-failed', repo: 'acme/demo', runId: 12345 });
  assert.equal(fetchCalls[3].url, 'https://api.github.com/repos/acme/demo/actions/runs/12345/rerun-failed-jobs');

  // Strict validation rejects bad repo & bad runId with 400
  await assert.rejects(() => ops.cancelWorkflowRun({ repo: '../evil', runId: 1 }), (e) => e?.status === 400);
  await assert.rejects(() => ops.cancelWorkflowRun({ repo: 'noslash', runId: 1 }), (e) => e?.status === 400);
  await assert.rejects(() => ops.cancelWorkflowRun({ repo: 'a/b/c', runId: 1 }), (e) => e?.status === 400);
  await assert.rejects(() => ops.cancelWorkflowRun({ repo: 'acme/demo', runId: 0 }), (e) => e?.status === 400);
  await assert.rejects(() => ops.cancelWorkflowRun({ repo: 'acme/demo', runId: -5 }), (e) => e?.status === 400);
  await assert.rejects(() => ops.cancelWorkflowRun({ repo: 'acme/demo', runId: 1.5 }), (e) => e?.status === 400);
  await assert.rejects(() => ops.cancelWorkflowRun({ repo: 'acme/demo', runId: '123' }), (e) => e?.status === 400);
});

test('validateWorkDirPath and validateSystemdUnit enforce strict path & shell bounds', () => {
  assert.deepEqual(validateWorkDirPath('/opt/actions-runner', '_work'), {
    installDir: '/opt/actions-runner',
    workDir: '/opt/actions-runner/_work',
  });
  assert.throws(() => validateWorkDirPath('/', '_work'), (e) => e?.status === 400);
  assert.throws(() => validateWorkDirPath('/opt/runner', '..'), (e) => e?.status === 400);
  assert.throws(() => validateWorkDirPath('/opt/runner', '../other'), (e) => e?.status === 400);
  assert.throws(() => validateWorkDirPath('/opt/runner', '.'), (e) => e?.status === 400);
  assert.throws(() => validateWorkDirPath('/opt/runner', '/etc'), (e) => e?.status === 400);
  assert.throws(() => validateWorkDirPath('relative/runner', '_work'), (e) => e?.status === 400);

  assert.equal(validateSystemdUnit('actions.runner.acme-demo.build-01.service'), 'actions.runner.acme-demo.build-01.service');
  assert.throws(() => validateSystemdUnit('-leading-dash.service'), (e) => e?.status === 400);
  assert.throws(() => validateSystemdUnit('bad; rm -rf /.service'), (e) => e?.status === 400);
  assert.throws(() => validateSystemdUnit('../evil.service'), (e) => e?.status === 400);
});

test('runner ops: redacted logs, busy 409 guard, symlink rejection, _tool preservation, svc.sh restart, and github-only 400', async () => {
  await withTempEnv(async ({ root, dataDir, install }) => {
    const diagDir = path.join(install, '_diag');
    const workDir = path.join(install, '_work');
    await fs.writeFile(
      path.join(diagDir, 'Runner_20261209-010000-utc.log'),
      [
        'line 1 ok',
        'Authorization: Bearer secret_listener_tok',
        'line 3 ghp_listenerSecret999',
        'line 4 done',
      ].join('\n'),
      'utf8',
    );
    await fs.writeFile(
      path.join(diagDir, 'Worker_20261209-010100-utc.log'),
      ['step 1 TOKEN=abc12345', 'step 2 --password hunter2', 'step 3 failed'].join('\n'),
      'utf8',
    );

    // Create _work files + _tool + outside target referenced via child symlink
    const outsideDir = path.join(root, 'outside-secret');
    await fs.mkdir(outsideDir, { recursive: true });
    await fs.writeFile(path.join(outsideDir, 'keep.txt'), 'must survive', 'utf8');
    await fs.mkdir(path.join(workDir, '_tool'), { recursive: true });
    await fs.writeFile(path.join(workDir, '_tool', 'node.bin'), 'tool-cache-bytes', 'utf8');
    await fs.mkdir(path.join(workDir, 'build-dir'), { recursive: true });
    await fs.writeFile(path.join(workDir, 'build-dir', 'artifact.bin'), 'x'.repeat(2048), 'utf8');
    await fs.symlink(outsideDir, path.join(workDir, 'symlink-to-outside'));

    // Create mock svc.sh for restart test
    const svcScript = path.join(install, 'svc.sh');
    await fs.writeFile(
      svcScript,
      '#!/bin/sh\necho "svc $1 ok TOKEN=topsecret123"\nexit 0\n',
      { encoding: 'utf8', mode: 0o755 },
    );

    const session = await openSession({ dataDir });
    const { runner } = await session.addRunner({ transport: { kind: 'local', path: install } });

    // Add a github-only runner too
    session.registry.runners.push({
      id: 'rn_gh_only',
      label: 'gh-only-runner',
      transport: { kind: 'local', path: '' },
      identity: { agentId: 99, agentName: 'gh-only-runner', githubUrl: 'https://github.com/acme/demo' },
      enabled: false,
      addedBy: 'github-scan',
      tags: ['github-only'],
    });
    await session.save();

    let busyFlag = false;
    const ops = createOpsService({
      getRunnerStatus: () => (busyFlag ? { state: 'busy', github: { busy: true } } : { state: 'idle' }),
      getAlerts: () => [
        {
          id: 'al_1',
          seq: 1,
          kind: 'work_dir_full',
          severity: 'warn',
          runner_id: runner.id,
          runner_name: runner.label,
          message: '_work large',
          at: '2026-12-09T04:00:00Z',
        },
      ],
    });

    // 1) Logs read + truncation + redaction
    const logs = await ops.readRunnerLogs(session, { id: runner.id, lines: 2 });
    assert.equal(logs.ok, true);
    assert.equal(logs.id, runner.id);
    assert.equal(logs.truncated, true);
    assert.equal(logs.files.length, 2);
    assert.equal(logs.files[0].kind, 'listener');
    assert.equal(logs.files[1].kind, 'worker');
    assert.equal(logs.files[0].lines.length, 2);
    assert.ok(!JSON.stringify(logs).includes('listenerSecret999'));
    assert.ok(!JSON.stringify(logs).includes('hunter2'));

    // 2) github-only rejected with 400 for logs/restart/clean-work
    await assert.rejects(() => ops.readRunnerLogs(session, { id: 'rn_gh_only' }), (e) => e?.status === 400);
    await assert.rejects(() => ops.restartRunner(session, { id: 'rn_gh_only' }), (e) => e?.status === 400);
    await assert.rejects(() => ops.cleanRunnerWorkDir(session, { id: 'rn_gh_only' }), (e) => e?.status === 400);

    // 3) Restart via svc.sh (redacts output secrets!)
    if (process.platform !== 'win32') {
      const restarted = await ops.restartRunner(session, { id: runner.id });
      assert.equal(restarted.ok, true);
      assert.equal(restarted.method, 'svc.sh');
      assert.match(restarted.output, /svc start ok/);
      assert.ok(!restarted.output.includes('topsecret123'));
    }

    // 4) Clean _work refused with 409 while busy
    busyFlag = true;
    await assert.rejects(() => ops.cleanRunnerWorkDir(session, { id: runner.id }), (e) => e?.status === 409);
    busyFlag = false;

    // 5) Clean _work preserves _tool & does not delete symlink target outside _work
    const cleaned = await ops.cleanRunnerWorkDir(session, { id: runner.id, includeTool: false });
    assert.equal(cleaned.ok, true);
    assert.ok(cleaned.beforeBytes >= 2048);
    assert.ok(cleaned.freedBytes >= 2048);
    assert.ok(cleaned.afterBytes > 0, '_tool bytes preserved');
    await fs.access(path.join(workDir, '_tool', 'node.bin'));
    assert.equal(await fs.readFile(path.join(outsideDir, 'keep.txt'), 'utf8'), 'must survive');

    // 6) Clean _work with includeTool: true deletes _tool too
    const cleanedAll = await ops.cleanRunnerWorkDir(session, { id: runner.id, includeTool: true });
    assert.equal(cleanedAll.ok, true);
    assert.equal(cleanedAll.afterBytes, 0);

    // 7) Symlinked _work directory itself is rejected with 400
    await fs.rm(workDir, { recursive: true, force: true });
    await fs.symlink(outsideDir, workDir);
    await assert.rejects(() => ops.cleanRunnerWorkDir(session, { id: runner.id }), (e) => e?.status === 400);
    assert.equal(await fs.readFile(path.join(outsideDir, 'keep.txt'), 'utf8'), 'must survive');

    // 8) Troubleshoot returns Markdown aiSummary with redacted logs + alerts
    const trouble = await ops.buildTroubleshootSummary(session, { id: runner.id });
    assert.equal(trouble.ok, true);
    assert.match(trouble.aiSummary, /# Runner Troubleshoot Summary: ops-runner/);
    assert.match(trouble.aiSummary, /work_dir_full/);
    assert.ok(!trouble.aiSummary.includes('listenerSecret999'));
    assert.ok(!trouble.aiSummary.includes('abc12345'));
  });
});

// ── 4) End-to-End HTTP Routes, Security Boundaries, Bind Upgrade & AI Tools ─

test('HTTP routes enforce loopback + peer checks + method guards and support full Batch 3 CRUD + AI tools', async () => {
  await withTempEnv(async ({ dataDir, install }) => {
    await fs.writeFile(
      path.join(install, '_diag', 'Worker_20261209-020000-utc.log'),
      'ERR build failed with Bearer secret_xyz_999\nProcess exit code 1\n',
      'utf8',
    );

    const ghCalls = [];
    const mockFetch = async (url, init) => {
      ghCalls.push({ url, method: init.method });
      if (url.endsWith('/cancel') || url.endsWith('/rerun') || url.endsWith('/rerun-failed-jobs')) {
        return { status: 202, text: async () => '' };
      }
      if (url.includes('/actions/jobs/777')) {
        return {
          status: 200,
          json: async () => ({
            id: 777,
            name: 'CI Test',
            status: 'completed',
            conclusion: 'failure',
            runner_name: 'ops-runner',
            html_url: 'https://github.com/acme/demo/actions/runs/555/job/777',
            steps: [
              { number: 1, name: 'Checkout', status: 'completed', conclusion: 'success' },
              { number: 2, name: 'Unit Tests', status: 'completed', conclusion: 'failure' },
            ],
          }),
        };
      }
      return { status: 200, json: async () => ({}), text: async () => '{}' };
    };

    const { ctx, tools, routes } = createMockCtx();
    apply(ctx, {
      dataDir,
      githubLive: false,
      githubToken: 'ghp_test_token_123456',
      fetchImpl: mockFetch,
    });

    const handler = routes[0].handler;

    // 1) Security checks on new Batch 3 routes (non-loopback 403, aborted 401, guest 403, malformed 503)
    const remoteBlocked = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/settings`,
      remoteAddress: '10.0.0.5',
    });
    assert.equal(remoteBlocked.statusCode, 403);

    const abortedBlocked = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/actions/cancel`,
      method: 'POST',
      body: { repo: 'acme/demo', runId: 10 },
      peer: { principal: { kind: 'owner' }, signal: { aborted: true } },
    });
    assert.equal(abortedBlocked.statusCode, 401);

    const guestBlocked = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/registry/add`,
      method: 'POST',
      body: { kind: 'local', path: install },
      peer: { principal: { kind: 'guest' }, signal: { aborted: false } },
    });
    assert.equal(guestBlocked.statusCode, 403);

    const malformedBlocked = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/alerts`,
      peer: { bad: 1 },
    });
    assert.equal(malformedBlocked.statusCode, 503);

    // 2) Method enforcement (405)
    assert.equal(
      (await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/settings`, method: 'POST' })).statusCode,
      405,
    );
    assert.equal(
      (await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/alerts/clear`, method: 'GET' })).statusCode,
      405,
    );
    assert.equal(
      (await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/actions/cancel`, method: 'GET' })).statusCode,
      405,
    );
    assert.equal(
      (await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/runners/logs`, method: 'POST' })).statusCode,
      405,
    );

    // 3) Settings GET / PATCH + SSRF 400 + never leaks webhookUrl
    const getSettingsRes = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/settings` });
    assert.equal(getSettingsRes.statusCode, 200);
    assert.equal(JSON.parse(getSettingsRes.body).settings.alerts.queueStuckMin, 5);

    const ssrfRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/settings`,
      method: 'PATCH',
      body: { alerts: { webhookUrl: 'http://169.254.169.254/latest/meta-data' } },
    });
    assert.equal(ssrfRes.statusCode, 400);

    const patchRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/settings`,
      method: 'PATCH',
      body: {
        pinnedRepos: ['acme/demo'],
        hostGroupRules: [{ match: 'ops-', group: 'Ops Fleet' }],
        alerts: {
          workDirMaxGb: 10,
          webhookUrl: 'https://hooks.example.com/hook/secret-path-999',
        },
      },
    });
    assert.equal(patchRes.statusCode, 200);
    const patchBody = JSON.parse(patchRes.body);
    assert.equal(patchBody.ok, true);
    assert.equal(patchBody.settings.alerts.webhookConfigured, true);
    assert.equal(patchBody.settings.alerts.webhookUrlMasked, 'https://hooks.example.com/***');
    assert.ok(!patchRes.body.includes('secret-path-999'));

    // 4) Seed a github-only runner, then upgrade it via POST api/registry/add with bindRunnerId
    const s = await openSession({ dataDir });
    s.registry.runners.push({
      id: 'rn_gh_acme_demo_42',
      label: 'ops-runner',
      transport: { kind: 'local', path: '' },
      identity: { agentId: 42, agentName: 'ops-runner', githubUrl: 'https://github.com/acme/demo' },
      enabled: false,
      addedBy: 'github-scan',
      tags: ['github-only'],
      state: 'present',
    });
    await s.save();

    const bindRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/registry/add`,
      method: 'POST',
      body: { kind: 'local', path: install, bindRunnerId: 'rn_gh_acme_demo_42' },
    });
    assert.equal(bindRes.statusCode, 200);
    const bindBody = JSON.parse(bindRes.body);
    assert.equal(bindBody.ok, true);
    assert.equal(bindBody.created, false);
    assert.equal(bindBody.probed, true);
    assert.equal(bindBody.runner.id, 'rn_gh_acme_demo_42');
    assert.equal(bindBody.runner.enabled, true);
    assert.equal(bindBody.runner.transport.path, install);
    assert.equal(bindBody.runner.identity.agentId, 42);
    assert.equal(bindBody.runner.identity.githubUrl, 'https://github.com/acme/demo');
    assert.ok(!bindBody.runner.tags.includes('github-only'));

    // GET api/status immediately reflects hostGroupRules from PATCH settings & bound probe
    const statusRes = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/status` });
    assert.equal(statusRes.statusCode, 200);
    const statusBody = JSON.parse(statusRes.body);
    assert.equal(statusBody.runners[0].host_group, 'Ops Fleet');
    assert.equal(statusBody.runners[0].probe.configured, true);

    // 5) Actions cancel & rerun via HTTP
    const cancelRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/actions/cancel`,
      method: 'POST',
      body: { repo: 'acme/demo', runId: 555 },
    });
    assert.equal(cancelRes.statusCode, 200);
    assert.deepEqual(JSON.parse(cancelRes.body), { ok: true, action: 'cancel', repo: 'acme/demo', runId: 555 });

    const rerunRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/actions/rerun`,
      method: 'POST',
      body: { repo: 'acme/demo', runId: 555, failedOnly: true },
    });
    assert.equal(rerunRes.statusCode, 200);
    assert.deepEqual(JSON.parse(rerunRes.body), {
      ok: true,
      action: 'rerun-failed',
      repo: 'acme/demo',
      runId: 555,
    });

    // 6) Logs & Troubleshoot via HTTP
    const logsRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/runners/logs?id=rn_gh_acme_demo_42&lines=50`,
    });
    assert.equal(logsRes.statusCode, 200);
    const logsBody = JSON.parse(logsRes.body);
    assert.equal(logsBody.ok, true);
    assert.ok(!logsRes.body.includes('secret_xyz_999'));

    const troubleRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/runners/troubleshoot?id=rn_gh_acme_demo_42`,
    });
    assert.equal(troubleRes.statusCode, 200);
    assert.match(JSON.parse(troubleRes.body).aiSummary, /Runner Troubleshoot Summary/);

    // 7) Alerts GET & POST clear via HTTP
    const alertsRes = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/alerts` });
    assert.equal(alertsRes.statusCode, 200);
    assert.ok(Array.isArray(JSON.parse(alertsRes.body).alerts));

    const clearRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/alerts/clear`,
      method: 'POST',
    });
    assert.equal(clearRes.statusCode, 200);
    assert.deepEqual(JSON.parse(clearRes.body), { ok: true });

    // 8) Discover, Adopt (targeted synthetic pending entry), and verify AI tools before removal
    const discRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/registry/discover`,
      method: 'POST',
      body: { transports: ['local'], extraPaths: [install], adopt: false },
    });
    assert.equal(discRes.statusCode, 200);
    const discBody = JSON.parse(discRes.body);
    assert.equal(discBody.ok, true);
    assert.ok(Array.isArray(discBody.candidates));
    assert.ok(discBody.association);

    // Seed a deterministic pending candidate and adopt only that selector (hermetic on any host)
    const s2 = await openSession({ dataDir });
    s2.registry.pending = [
      {
        id: 'rn_pending_demo',
        label: 'pending-demo',
        path: `${install}-pending`,
        transport: { kind: 'local', path: `${install}-pending` },
        identity: { agentId: 108, agentName: 'pending-demo', githubUrl: 'https://github.com/acme/demo' },
        via: 'scan',
      },
    ];
    await s2.save();

    const adoptRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/registry/adopt`,
      method: 'POST',
      body: { selectors: ['rn_pending_demo'] },
    });
    assert.equal(adoptRes.statusCode, 200);
    const adoptBody = JSON.parse(adoptRes.body);
    assert.equal(adoptBody.ok, true);
    assert.equal(adoptBody.adopted.length, 1);
    assert.equal(adoptBody.adopted[0].label, 'pending-demo');

    // 9) New AI Tools: runner_watcher_live & runner_watcher_job_log
    assert.ok(tools.has('runner_watcher_live'));
    assert.ok(tools.has('runner_watcher_job_log'));

    const liveOut = await tools.get('runner_watcher_live').execute({}, {});
    assert.match(liveOut, /runners: total=2/);
    assert.match(liveOut, /ops-runner/);
    assert.match(liveOut, /pending-demo/);
    assert.match(liveOut, /active_jobs/);
    assert.match(liveOut, /alerts/);

    const jobLogOut = await tools.get('runner_watcher_job_log').execute(
      { runner: 'ops-runner', repo: 'acme/demo', jobId: 777, lines: 50 },
      {},
    );
    assert.match(jobLogOut, /Worker_20261209-020000-utc\.log/);
    assert.match(jobLogOut, /Unit Tests/);
    assert.match(jobLogOut, /\[failure\]/);
    assert.ok(!jobLogOut.includes('secret_xyz_999'), 'AI tool output must redact secrets');

    // Remove runner via HTTP
    const rmRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/registry/remove`,
      method: 'POST',
      body: { selector: 'rn_gh_acme_demo_42' },
    });
    assert.equal(rmRes.statusCode, 200);
    assert.equal(JSON.parse(rmRes.body).removed.id, 'rn_gh_acme_demo_42');
    assert.ok(ghCalls.length >= 3);
  });
});

test('remote transport restart uses shq-escaped systemctl and remote clean-work enforces realpath guard', async () => {
  await withTempEnv(async ({ dataDir }) => {
    const scripts = [];
    const fakeTransport = {
      kind: 'ssh',
      isLocal: false,
      describe: () => 'ssh:ci@host:/opt/runner',
      async readJson() {
        return { agentId: 11, agentName: 'remote-01', workFolder: '_work' };
      },
      async exists() {
        return false;
      },
      async runScript(script) {
        scripts.push(script);
        if (script.includes('ps -eo args')) return { code: 0, stdout: '', stderr: '' };
        if (script.includes('systemctl restart')) return { code: 0, stdout: 'restarted ok', stderr: '' };
        if (script.includes('RW_CLEAN:')) return { code: 0, stdout: 'RW_CLEAN:4096:1024\n', stderr: '' };
        return { code: 0, stdout: '', stderr: '' };
      },
    };
    const fakeSession = {
      registry: {
        runners: [
          {
            id: 'rn_remote_1',
            label: 'remote-01',
            unit: 'actions.runner.acme-demo.remote-01.service',
            transport: { kind: 'ssh', host: 'host', user: 'ci', path: '/opt/runner' },
            identity: { agentId: 11, agentName: 'remote-01', workFolder: '_work' },
            enabled: true,
            tags: [],
          },
        ],
      },
      pool: { get: () => fakeTransport },
    };

    const ops = createOpsService({ getRunnerStatus: () => ({ state: 'idle' }) });

    const restarted = await ops.restartRunner(fakeSession, { id: 'rn_remote_1' });
    assert.equal(restarted.ok, true);
    assert.equal(restarted.method, 'systemd');
    assert.ok(
      scripts.some((s) => s.includes("systemctl restart -- 'actions.runner.acme-demo.remote-01.service'")),
      'systemctl restart must use -- and shq-quoted unit',
    );

    // Without preset unit, systemd unit discovery must use whole-line -x grep
    const discoveryScripts = [];
    const noUnitSession = {
      registry: {
        runners: [
          {
            id: 'rn_remote_2',
            label: 'remote-02',
            transport: { kind: 'ssh', host: 'host', user: 'ci', path: '/opt/runner' },
            identity: { agentId: 12, agentName: 'remote-02' },
            enabled: true,
            tags: [],
          },
        ],
      },
      pool: {
        get: () => ({
          kind: 'ssh',
          isLocal: false,
          async exists() { return false; },
          async runScript(script) {
            discoveryScripts.push(script);
            if (script.includes('WorkingDirectory=')) {
              return { code: 0, stdout: '/etc/systemd/system/actions.runner.acme-demo.remote-02.service\n', stderr: '' };
            }
            if (script.includes('systemctl restart')) return { code: 0, stdout: 'ok', stderr: '' };
            return { code: 0, stdout: '', stderr: '' };
          },
        }),
      },
    };
    const restartedByDiscover = await ops.restartRunner(noUnitSession, { id: 'rn_remote_2' });
    assert.equal(restartedByDiscover.method, 'systemd');
    assert.ok(
      discoveryScripts.some((s) => s.includes("grep -l -F -x -- 'WorkingDirectory=/opt/runner'")),
      'systemd WorkingDirectory grep must use -x whole-line match',
    );

    const cleaned = await ops.cleanRunnerWorkDir(fakeSession, { id: 'rn_remote_1', includeTool: false });
    assert.deepEqual(cleaned, {
      ok: true,
      id: 'rn_remote_1',
      label: 'remote-01',
      freedBytes: 3072,
      beforeBytes: 4096,
      afterBytes: 1024,
    });
    assert.ok(
      scripts.some(
        (s) =>
          s.includes('if [ -L ') &&
          s.includes('"$real_install"/*') &&
          s.includes('if du -sb "$1" >/dev/null 2>&1; then'),
      ),
      'remote clean-work must check symlinks, realpath containment, and BSD/macOS-safe du fallback',
    );

    // Execute the exact remote clean-work POSIX script via real /bin/sh on a temp dir to prove BSD/macOS du works
    if (process.platform !== 'win32') {
      const { execCapture } = await import('../lib/core/transport.js');
      const realTmp = await fs.mkdtemp(path.join(os.tmpdir(), 'rw-remote-clean-'));
      try {
        const fakeWork = path.join(realTmp, '_work');
        await fs.mkdir(path.join(fakeWork, '_tool'), { recursive: true });
        await fs.writeFile(path.join(fakeWork, '_tool', 'keep.bin'), 't'.repeat(8192), 'utf8');
        await fs.writeFile(path.join(fakeWork, 'trash.bin'), 'x'.repeat(16384), 'utf8');
        const realShellSession = {
          registry: {
            runners: [
              {
                id: 'rn_posix_sim',
                label: 'posix-sim',
                transport: { kind: 'ssh', host: 'host', path: realTmp },
                identity: { workFolder: '_work' },
                enabled: true,
                tags: [],
              },
            ],
          },
          pool: {
            get: () => ({
              kind: 'ssh',
              isLocal: false,
              async readJson() { return { workFolder: '_work' }; },
              async runScript(script, opts) {
                return execCapture('/bin/sh', ['-c', script], opts);
              },
            }),
          },
        };
        const simCleaned = await ops.cleanRunnerWorkDir(realShellSession, { id: 'rn_posix_sim', includeTool: false });
        assert.ok(simCleaned.beforeBytes > 0, 'beforeBytes must be > 0 on macOS/Linux');
        assert.ok(simCleaned.freedBytes > 0, 'freedBytes must be > 0 after deleting trash.bin');
        assert.ok(simCleaned.afterBytes > 0, '_tool bytes preserved');
      } finally {
        await fs.rm(realTmp, { recursive: true, force: true });
      }
    }

    // Reject shell injection and leading-dash option injection in SSH/WSL/Docker registry add
    const realSession = await openSession({ dataDir });
    await assert.rejects(
      () => ops.registryAdd(realSession, { kind: 'wsl', distro: 'Ubuntu;id', path: '/opt/runner' }),
      (e) => e?.status === 400,
    );
    await assert.rejects(
      () => ops.registryAdd(realSession, { kind: 'docker', container: 'c1$(whoami)', path: '/opt/runner' }),
      (e) => e?.status === 400,
    );
    await assert.rejects(
      () => ops.registryAdd(realSession, { kind: 'ssh', host: 'h1', wslDistro: 'Ubuntu|id', path: '/opt/runner' }),
      (e) => e?.status === 400,
    );
    await assert.rejects(
      () => ops.registryAdd(realSession, { kind: 'ssh', host: '-oProxyCommand=id', path: '/opt/runner' }),
      (e) => e?.status === 400,
    );
    await assert.rejects(
      () => ops.registryAdd(realSession, { kind: 'docker', container: 'c1', host: '-oBad', path: '/opt/runner' }),
      (e) => e?.status === 400,
    );
    await assert.rejects(
      () => ops.registryAdd(realSession, { kind: 'ssh', host: 'h1', identityFile: '-oBad', path: '/opt/runner' }),
      (e) => e?.status === 400,
    );
    await assert.rejects(
      () => ops.registryDiscover(realSession, { transports: ['{bad-json'] }),
      (e) => e?.status === 400,
    );
    await assert.rejects(
      () => ops.registryDiscover(realSession, { transports: ['ssh:'] }),
      (e) => e?.status === 400,
    );
  });
});

test('GET api/status merges persistent alerts evaluated from runner & job state', async () => {
  await withTempEnv(async ({ dataDir }) => {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(
      path.join(dataDir, 'last_state.json'),
      JSON.stringify({
        ts: '2026-12-09T05:00:00Z',
        runners: [
          {
            id: 'rn_heavy',
            label: 'heavy-runner',
            transport: { kind: 'local', path: '/opt/heavy' },
            state: 'idle',
            work_bytes: 30 * 1024 ** 3,
            n_restarts: 5,
          },
        ],
        active_jobs: [
          {
            id: 901,
            repo_full_name: 'acme/demo',
            repo_short_name: 'demo',
            job_name: 'Slow Queue',
            status: 'queued',
            is_queued: true,
            is_in_progress: false,
            created_at: new Date(Date.now() - 15 * 60_000).toISOString(),
          },
        ],
        recent_runs: [],
        alerts: [],
      }),
      'utf8',
    );

    const { ctx, routes } = createMockCtx();
    apply(ctx, { dataDir, githubLive: false });
    const handler = routes[0].handler;

    const statusRes = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/status` });
    assert.equal(statusRes.statusCode, 200);
    const statusBody = JSON.parse(statusRes.body);
    const kinds = new Set((statusBody.alerts ?? []).map((a) => a.kind));
    assert.ok(kinds.has('work_dir_full'));
    assert.ok(kinds.has('restart_spike'));
    assert.ok(kinds.has('queue_stuck'));

    const alertsRes = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/alerts` });
    assert.equal(alertsRes.statusCode, 200);
    assert.equal(JSON.parse(alertsRes.body).alerts.length, statusBody.alerts.length);

    // Clear alerts via HTTP
    await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/alerts/clear`, method: 'POST' });
    const afterClear = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/alerts` });
    assert.deepEqual(JSON.parse(afterClear.body).alerts, []);
  });
});

test('POST api/registry/remove immediately hides removed runner from GET api/status even with stale last_state.json', async () => {
  await withTempEnv(async ({ dataDir, install }) => {
    const s = await openSession({ dataDir });
    const { runner } = await s.addRunner({ transport: { kind: 'local', path: install } });

    await fs.writeFile(
      path.join(dataDir, 'last_state.json'),
      JSON.stringify({
        ts: '2026-12-09T05:00:00Z',
        runners: [
          {
            id: runner.id,
            label: runner.label,
            transport: runner.transport,
            state: 'idle',
          },
        ],
        active_jobs: [],
        recent_runs: [],
        alerts: [],
      }),
      'utf8',
    );

    const { ctx, routes } = createMockCtx();
    apply(ctx, { dataDir, githubLive: false });
    const handler = routes[0].handler;

    const before = JSON.parse((await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/status` })).body);
    assert.equal(before.runners.length, 1);

    const rmRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/registry/remove`,
      method: 'POST',
      body: { selector: runner.id },
    });
    assert.equal(rmRes.statusCode, 200);

    const after = JSON.parse((await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/status` })).body);
    assert.equal(after.runners.length, 0, 'removed runner must disappear from api/status immediately');

    // Re-adding the same runner restores it immediately
    const reAdd = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/registry/add`,
      method: 'POST',
      body: { kind: 'local', path: install },
    });
    assert.equal(reAdd.statusCode, 200);

    const restored = JSON.parse((await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/status` })).body);
    assert.equal(restored.runners.length, 1, 're-added runner must reappear immediately');
  });
});

test('integrated perf+ops wiring: PATCH api/settings hot-applies githubLive.updateRuntimeConfig and api/status uses getCachedState', async () => {
  await withTempEnv(async ({ dataDir }) => {
    const core = await import('../lib/core/index.js');
    assert.equal(typeof core.createSettingsStore, 'function');
    assert.equal(typeof core.createAlertsEngine, 'function');
    assert.equal(typeof core.createOpsService, 'function');
    assert.equal(typeof core.createOpsRouter, 'function');
    assert.equal(typeof core.createLiveBackoffTracker, 'function');
    assert.equal(typeof core.compactSnapshots, 'function');

    const mockFetch = async (url) => {
      const okJson = (data) => ({
        status: 200,
        headers: new Headers({ 'x-ratelimit-limit': '5000', 'x-ratelimit-remaining': '4990' }),
        json: async () => data,
        text: async () => JSON.stringify(data),
      });
      if (url.endsWith('/user')) return okJson({ login: 'octocat' });
      if (url.endsWith('/user/orgs?per_page=100')) return okJson([]);
      if (url.includes('/user/repos')) {
        return okJson([{ full_name: 'acme/demo', name: 'demo', archived: false, disabled: false, pushed_at: new Date().toISOString() }]);
      }
      if (url.includes('/actions/runners')) {
        return okJson({
          runners: [
            {
              id: 77,
              name: 'gpu-box-01',
              os: 'Linux',
              status: 'online',
              busy: false,
              labels: [{ name: 'self-hosted' }, { name: 'linux' }, { name: 'custom-gpu' }],
            },
          ],
        });
      }
      if (url.includes('/actions/runs')) {
        return okJson({ workflow_runs: [] });
      }
      return okJson({});
    };

    const { ctx, routes } = createMockCtx();
    apply(ctx, {
      dataDir,
      githubLive: true,
      githubToken: 'ghp_integration_tok_1234',
      fetchImpl: mockFetch,
    });
    const handler = routes[0].handler;

    // Initial manual refresh populates githubLive cachedState
    const refreshRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/refresh`,
      method: 'POST',
      body: { forceDiscovery: true },
    });
    assert.equal(refreshRes.statusCode, 200);
    const initial = JSON.parse(refreshRes.body);
    assert.equal(initial.account_login, 'octocat');
    assert.equal(initial.runners.length, 1);

    // Hot-apply new hostGroupRules + pinnedRepos + selfHostedLabelPatterns via PATCH api/settings
    const patchRes = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/settings`,
      method: 'PATCH',
      body: {
        pinnedRepos: ['acme/pinned-repo'],
        hostGroupRules: [{ match: 'gpu-box', group: 'AI GPU Farm' }],
        selfHostedLabelPatterns: ['custom-gpu'],
      },
    });
    assert.equal(patchRes.statusCode, 200);

    // GET api/status immediately reflects the hot-applied hostGroupRules from in-memory cachedState
    const statusRes = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/status` });
    assert.equal(statusRes.statusCode, 200);
    const status = JSON.parse(statusRes.body);
    assert.equal(status.runners[0].host_group, 'AI GPU Farm');
  });
});
