import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  getBadgeSnapshot,
  isAppVisible,
  markAppVisible,
  publishBadgeFromStatus,
  resetBadgeStore,
  resolveNativeTabVisible,
  startBadgeHeartbeat,
  subscribeBadge,
} from '../src/badge-store.ts';
import { CSS } from '../src/styles.ts';
import {
  alertKindLabel,
  alertMessage,
  alertSeverity,
  compactRunnerTitle,
  computeSummary,
  filterRunners,
  isGithubOnlyRunner,
  toggleSetItem,
} from '../src/types.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('resolveNativeTabVisible calls hook unconditionally and defaults to true when absent', () => {
  let calls = 0;
  assert.equal(
    resolveNativeTabVisible(() => {
      calls += 1;
      return { tab: { visible: false } };
    }),
    false,
  );
  assert.equal(calls, 1);
  assert.equal(resolveNativeTabVisible(() => ({ tab: { visible: true } })), true);
  assert.equal(resolveNativeTabVisible(() => ({})), true);
  assert.equal(resolveNativeTabVisible(undefined), true);
});

test('badge store tracks app visibility, deduplicates updates, and gates 60s heartbeat', async () => {
  resetBadgeStore();
  let notifications = 0;
  const unsub = subscribeBadge(() => {
    notifications += 1;
  });

  try {
    assert.equal(isAppVisible(), false);
    const releaseA = markAppVisible();
    const releaseB = markAppVisible();
    assert.equal(isAppVisible(), true);
    releaseA();
    assert.equal(isAppVisible(), true);
    releaseA(); // idempotent
    assert.equal(isAppVisible(), true);
    releaseB();
    assert.equal(isAppVisible(), false);

    const payload = {
      runners: [
        { id: 'r1', label: 'gpu-1', state: 'busy', github: { status: 'online', busy: true } },
        { id: 'r2', label: 'mac-1', state: 'idle', github: { status: 'online', busy: false } },
      ],
      active_jobs: [{ id: 10, job_name: 'build' }],
    };
    publishBadgeFromStatus(payload);
    assert.equal(notifications, 1);
    assert.equal(getBadgeSnapshot().online, 2);
    assert.equal(getBadgeSnapshot().total, 2);
    assert.equal(getBadgeSnapshot().activeJobs, 1);
    assert.equal(getBadgeSnapshot().tone, 'running');

    // Identical state does not re-emit
    publishBadgeFromStatus(payload);
    assert.equal(notifications, 1);

    // Heartbeat skips when RunnerWatcherApp is mounted & visible
    resetBadgeStore();
    let fetchCount = 0;
    const mockFetch = async () => {
      fetchCount += 1;
      return {
        ok: true,
        json: async () => payload,
      };
    };

    const holdVisible = markAppVisible();
    const stopHiddenCheck = startBadgeHeartbeat({ intervalMs: 60_000, fetchImpl: mockFetch });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(fetchCount, 0, 'heartbeat must skip while app is mounted and visible');
    stopHiddenCheck();
    holdVisible();

    // Heartbeat polls immediately when app is NOT mounted/visible, and clears on dispose
    const stopBg = startBadgeHeartbeat({ intervalMs: 60_000, fetchImpl: mockFetch });
    await new Promise((r) => setTimeout(r, 25));
    assert.equal(fetchCount, 1, 'heartbeat fetches once before tab is opened');
    assert.equal(getBadgeSnapshot().loaded, true);
    assert.equal(getBadgeSnapshot().online, 2);
    stopBg();
  } finally {
    unsub();
    resetBadgeStore();
  }
});

test('filterRunners matches search queries across name, repo, host group, and custom labels plus status chips', () => {
  const runners = [
    {
      id: 'r1',
      label: 'gpu-a100-01',
      state: 'busy',
      host_group: 'Linux-GPU',
      os: 'Linux',
      scope: { kind: 'repo', full_name: 'acme/inference', display_name: 'inference' },
      custom_labels: ['cuda-12', 'a100'],
      github: { status: 'online', busy: true },
      transport: { kind: 'ssh', path: '/opt/runner' },
    },
    {
      id: 'r2',
      label: 'mac-mini-arm',
      state: 'idle',
      host_group: 'Mac-Studio',
      os: 'macOS',
      scope: { kind: 'repo', full_name: 'acme/desktop', display_name: 'desktop' },
      custom_labels: ['arm64', 'xcode'],
      github: { status: 'online', busy: false },
      transport: { kind: 'local', path: '/Users/ci/runner' },
    },
    {
      id: 'r3',
      label: 'cloud-staging',
      state: 'offline',
      host_group: 'Cloud-Pool',
      os: 'Linux',
      scope: { kind: 'repo', full_name: 'acme/web', display_name: 'web' },
      custom_labels: ['staging'],
      github: { status: 'offline', busy: false },
      probe: { configured: false, connected: false, source: 'github-only' },
    },
  ];

  assert.equal(filterRunners(runners, '', 'all').length, 3);
  assert.deepEqual(filterRunners(runners, '', 'running').map((r) => r.id), ['r1']);
  assert.deepEqual(filterRunners(runners, '', 'offline').map((r) => r.id), ['r3']);
  assert.deepEqual(filterRunners(runners, 'cuda-12', 'all').map((r) => r.id), ['r1']);
  assert.deepEqual(filterRunners(runners, 'Mac-Studio', 'all').map((r) => r.id), ['r2']);
  assert.deepEqual(filterRunners(runners, 'acme/web', 'all').map((r) => r.id), ['r3']);
  assert.equal(isGithubOnlyRunner(runners[0]), false);
  assert.equal(isGithubOnlyRunner(runners[2]), true);
  assert.equal(compactRunnerTitle(runners[0], 'byHost'), 'gpu-a100-01 (inference)');
  assert.equal(computeSummary(runners, []).offline, 1);
});

test('toggleSetItem is pure and supports independent multi-expand', () => {
  const s0 = new Set(['a']);
  const s1 = toggleSetItem(s0, 'b');
  assert.deepEqual([...s0], ['a'], 'original Set must not be mutated');
  assert.deepEqual([...s1].sort(), ['a', 'b']);
  const s2 = toggleSetItem(s1, 'a');
  assert.deepEqual([...s2], ['b']);
});

test('alert helpers support all 6 persistent alert kinds and custom backend messages', () => {
  const kinds = ['offline', 'recovered', 'queue_stuck', 'job_hung', 'work_dir_full', 'restart_spike'];
  for (const kind of kinds) {
    const rec = { id: `al-${kind}`, seq: 1, kind, runner_name: 'gpu-1', scope: 'acme/api', at: '2026-12-08T10:00:00Z' };
    assert.ok(alertKindLabel(kind).length > 0);
    assert.ok(alertMessage(rec).includes('gpu-1'));
    assert.ok(['info', 'warn', 'error'].includes(alertSeverity(rec)));
  }
  assert.equal(
    alertMessage({ id: 'x', seq: 2, kind: 'work_dir_full', severity: 'warn', message: 'gpu-1 _work 24.5 GB >= 20 GB', at: '2026-12-08T10:00:00Z' }),
    'gpu-1 _work 24.5 GB >= 20 GB',
  );
  assert.equal(alertSeverity({ id: 'y', seq: 3, kind: 'recovered', severity: 'info', at: '2026-12-08T10:00:00Z' }), 'info');
});

test('styles.ts provides complete Light & Dark tokens without hardcoded dark-only pastel text rules', () => {
  assert.match(CSS, /--dsw-alias-bg-base/);
  assert.match(CSS, /prefers-color-scheme:\s*light/);
  assert.match(CSS, /\[data-theme="light"\]/);
  assert.match(CSS, /\[data-theme="dark"\]/);
  assert.match(CSS, /\.light\s+\.rw-root/);
  assert.match(CSS, /\.dark\s+\.rw-root/);
  assert.doesNotMatch(CSS, /background:\s*#0b1020/i, 'embedded board frame must use theme var, not hardcoded dark hex');

  // Verify after the variable definitions, component CSS uses tokens rather than dark-only pastels
  const rulesSection = CSS.slice(CSS.indexOf('/* 内嵌完整看板浮层 */'));
  for (const pastel of ['#fca5a5', '#6ee7b7', '#34d399', '#fbbf24', '#38bdf8', '#93c5fd', '#c4b5fd']) {
    assert.equal(rulesSection.includes(pastel), false, `component CSS must not hardcode dark pastel ${pastel}`);
  }
});

test('source files contain zero scattered UI emoji glyphs', async () => {
  const srcDir = path.join(ROOT, 'src');
  const files = (await fs.readdir(srcDir)).filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));
  const forbidden = ['🔔', '🔕', '⚠️', '✅', '↗', '✕'];
  for (const file of files) {
    const content = await fs.readFile(path.join(srcDir, file), 'utf8');
    for (const emoji of forbidden) {
      assert.equal(content.includes(emoji), false, `src/${file} must not contain emoji "${emoji}"`);
    }
  }
});

test('dashboard.html.tpl supports Light & Dark dual-theme with query param, prefers-color-scheme, and toggle', async () => {
  const tpl = await fs.readFile(path.join(ROOT, 'lib', 'dashboard.html.tpl'), 'utf8');
  assert.match(tpl, /__PAYLOAD__/);
  assert.match(tpl, /__REFRESH_META__/);
  assert.match(tpl, /prefers-color-scheme:\s*light/);
  assert.match(tpl, /:root\[data-theme="light"\]/);
  assert.match(tpl, /id="themeToggle"/);
  assert.match(tpl, /params\.get\('theme'\)/);
  assert.match(tpl, /canvas id="trend"/);
});

test('built lib/client.js wires NativeBody(useTabInfo) and NativeTitle with live badge text', async () => {
  const bundle = await fs.readFile(path.join(ROOT, 'lib', 'client.js'), 'utf8');
  let clientMod = null;
  const fakeWindow = {
    __ModuleLoader__: {
      load({ factory }) {
        clientMod = factory((reqId) => {
          if (reqId === 'react') return React;
          return {};
        });
      },
    },
  };
  vm.runInNewContext(bundle, {
    window: fakeWindow,
    globalThis: fakeWindow,
    console,
    setInterval,
    clearInterval,
    setTimeout,
    clearTimeout,
  });

  const registered = new Map();
  let cleanup = null;
  clientMod.apply({
    slots: {
      inject(_name, fn) {
        return fn();
      },
      register(spec, comp) {
        registered.set(spec.name, comp);
        return () => {};
      },
    },
    inject(_names, cb) {
      const disp = cb({
        get(name) {
          if (name === 'sidebarRightTabs') return { register: () => () => {} };
          if (name === 'sidebarRight') return { openTab() {} };
          return undefined;
        },
      });
      return { dispose: () => disp?.() };
    },
    plugin() {
      return { dispose: () => {} };
    },
    effect(fn) {
      cleanup = fn();
    },
  });

  try {
    const NativeBody = registered.get('sidebar.right.pane.tab');
    const NativeTitle = registered.get('sidebar.right.pane.tab.title');
    assert.equal(typeof NativeBody, 'function');
    assert.equal(typeof NativeTitle, 'function');

    // NativeBody calls useTabInfo unconditionally and forwards visible=false
    let tabHookCalls = 0;
    const bodyEl = NativeBody({
      useTabInfo: () => {
        tabHookCalls += 1;
        return { tab: { visible: false } };
      },
    });
    assert.equal(tabHookCalls, 1);
    assert.equal(bodyEl.props.visible, false);

    // NativeTitle renders cleanly with React SSR
    const titleHtml = renderToStaticMarkup(React.createElement(NativeTitle));
    assert.match(titleHtml, /rw-tab-title/);
    assert.match(titleHtml, /Runner/);
  } finally {
    cleanup?.();
  }
});
