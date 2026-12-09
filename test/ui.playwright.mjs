#!/usr/bin/env node
/**
 * Playwright Visual & Functional Regression Suite for dsh-runner-watcher.
 *
 * Mounts the real built `lib/client.js` bundle inside React.StrictMode against a
 * local mock HTTP API server and verifies:
 *  - Light & Dark dual-theme rendering, contrast >= 4.5:1, 0 console/page errors
 *  - Zero horizontal overflow at 420x780 and narrow 300x780
 *  - Visibility gating (useTabInfo().tab.visible) and single-fetch manual refresh
 *  - Search, status filter chips, persistent group collapse, multi-expand
 *  - Instant React hover chart tooltips
 *  - Persistent alerts history drawer + clear
 *  - Runner ops (logs, 2-step restart, busy-disabled clean-work, AI troubleshoot, bind probe)
 *  - Actions cancel/rerun 2-step confirm, Registry CRUD, Settings + masked webhook
 *  - Dual-theme standalone `lib/dashboard.html.tpl`
 */

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOT_DIR = process.env.RW_SCREENSHOT_DIR || path.join(os.tmpdir(), 'rw-playwright-shots');

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    return await import('/Users/xzb/Documents/sd-swarm-integration/node_modules/playwright/index.mjs');
  }
}

function findCachedChromium(chromium) {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH && existsSync(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  try {
    const def = chromium.executablePath();
    if (def && existsSync(def)) return def;
  } catch {
    /* scan cache */
  }
  const cacheDir = path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright');
  if (!existsSync(cacheDir)) return undefined;
  const entries = readdirSync(cacheDir).sort().reverse();
  const candidates = [];
  for (const name of entries) {
    if (name.startsWith('chromium-')) {
      candidates.push(
        path.join(cacheDir, name, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
        path.join(cacheDir, name, 'chrome-mac', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
        path.join(cacheDir, name, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
      );
    } else if (name.startsWith('chromium_headless_shell-')) {
      candidates.push(
        path.join(cacheDir, name, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell'),
        path.join(cacheDir, name, 'chrome-headless-shell-mac', 'chrome-headless-shell'),
      );
    }
  }
  return candidates.find((p) => existsSync(p));
}

function buildMockFixture() {
  const nowIso = new Date().toISOString();
  const minsAgo = (m) => new Date(Date.now() - m * 60_000).toISOString();

  const state = {
    statusCalls: 0,
    refreshCalls: 0,
    calls: [],
    runners: [
      {
        id: 'rn_prod_gpu',
        label: 'gpu-a100-01',
        state: 'busy',
        host_group: 'Linux-GPU',
        os: 'Linux',
        source: 'ssh:ci@gpu-01:/opt/actions-runner',
        transport: { kind: 'ssh', host: 'gpu-01', user: 'ci', path: '/opt/actions-runner' },
        identity: { agentName: 'gpu-a100-01', agentId: 101, githubUrl: 'https://github.com/acme/inference', poolName: 'GPU' },
        scope: {
          kind: 'repo',
          full_name: 'acme/inference',
          display_name: 'inference',
          runners_url: 'https://github.com/acme/inference/settings/actions/runners',
          actions_url: 'https://github.com/acme/inference/actions',
        },
        labels: ['self-hosted', 'Linux', 'X64', 'gpu-a100', 'cuda-12'],
        custom_labels: ['gpu-a100', 'cuda-12'],
        github: { id: 101, name: 'gpu-a100-01', status: 'online', busy: true, repo: 'acme/inference' },
        probe: {
          configured: true,
          connected: true,
          source: 'ssh',
          unit: 'actions.runner.acme-inference.gpu-a100-01.service',
          memory_current_bytes: 3.2 * 1024 ** 3,
          memory_peak_bytes: 4.8 * 1024 ** 3,
          cpu_usage_sec: 2550,
          listener: true,
          worker: true,
        },
        unit: 'actions.runner.acme-inference.gpu-a100-01.service',
        n_restarts: 0,
        memory_current_bytes: 3.2 * 1024 ** 3,
        memory_peak_bytes: 4.8 * 1024 ** 3,
        cpu_usage_sec: 2550,
        work_bytes: 12.4 * 1024 ** 3,
        listener_running: true,
        worker_running: true,
      },
      {
        id: 'rn_mac_build',
        label: 'mac-studio-arm',
        state: 'idle',
        host_group: 'Mac-Studio',
        os: 'macOS',
        source: 'local:/Users/ci/actions-runner',
        transport: { kind: 'local', path: '/Users/ci/actions-runner' },
        identity: { agentName: 'mac-studio-arm', agentId: 102, githubUrl: 'https://github.com/acme/desktop', poolName: 'Default' },
        scope: {
          kind: 'repo',
          full_name: 'acme/desktop',
          display_name: 'desktop',
          runners_url: 'https://github.com/acme/desktop/settings/actions/runners',
          actions_url: 'https://github.com/acme/desktop/actions',
        },
        labels: ['self-hosted', 'macOS', 'ARM64', 'arm64', 'xcode'],
        custom_labels: ['arm64', 'xcode'],
        github: { id: 102, name: 'mac-studio-arm', status: 'online', busy: false, repo: 'acme/desktop' },
        probe: {
          configured: true,
          connected: true,
          source: 'local',
          memory_current_bytes: 640 * 1024 ** 2,
          memory_peak_bytes: 1.4 * 1024 ** 3,
          cpu_usage_sec: 910,
          listener: true,
          worker: false,
        },
        n_restarts: 0,
        memory_current_bytes: 640 * 1024 ** 2,
        memory_peak_bytes: 1.4 * 1024 ** 3,
        cpu_usage_sec: 910,
        work_bytes: 4.2 * 1024 ** 3,
        listener_running: true,
        worker_running: false,
      },
      {
        id: 'rn_cloud_off',
        label: 'rn-cloud-off',
        state: 'offline',
        host_group: 'Cloud-Pool',
        os: 'Linux',
        tags: ['github-only'],
        identity: { agentName: 'rn-cloud-off', agentId: 103, githubUrl: 'https://github.com/acme/web', poolName: 'Cloud' },
        scope: {
          kind: 'repo',
          full_name: 'acme/web',
          display_name: 'web',
          runners_url: 'https://github.com/acme/web/settings/actions/runners',
          actions_url: 'https://github.com/acme/web/actions',
        },
        labels: ['self-hosted', 'Linux', 'staging'],
        custom_labels: ['staging'],
        github: { id: 103, name: 'rn-cloud-off', status: 'offline', busy: false, repo: 'acme/web' },
        probe: { configured: false, connected: false, source: 'github-only' },
      },
    ],
    pending: [
      {
        id: 'pend_1',
        label: 'edge-runner-02',
        path: '/srv/actions-runner',
        via: 'systemd',
        foundAt: minsAgo(4),
        transport: { kind: 'local', path: '/srv/actions-runner' },
        identity: { agentName: 'edge-runner-02', agentId: 104, githubUrl: 'https://github.com/acme/edge' },
      },
    ],
    active_jobs: [
      {
        id: 5001,
        run_id: 901,
        repo_full_name: 'acme/inference',
        repo_short_name: 'inference',
        workflow_name: 'Train & Eval',
        run_number: 412,
        head_branch: 'main',
        event: 'push',
        actor_login: 'alice',
        job_name: 'benchmark-fp16',
        status: 'in_progress',
        conclusion: null,
        is_queued: false,
        is_in_progress: true,
        is_self_hosted: true,
        runner_id: 101,
        runner_name: 'gpu-a100-01',
        labels: ['self-hosted', 'gpu-a100'],
        started_at: minsAgo(3),
        completed_at: null,
        created_at: minsAgo(3),
        elapsed_sec: 180,
        progress_fraction: 0.65,
        progress_percent: 65,
        current_step: 'Run pytest benchmark suite',
        step_index: 3,
        step_total: 5,
        html_url: 'https://github.com/acme/inference/actions/runs/901',
        steps: [
          { number: 1, name: 'Checkout code', state: 'completed', duration_sec: 12 },
          { number: 2, name: 'Prepare CUDA env', state: 'completed', duration_sec: 48 },
          { number: 3, name: 'Run pytest benchmark suite', state: 'in_progress', duration_sec: null },
          { number: 4, name: 'Upload artifacts', state: 'pending', duration_sec: null },
          { number: 5, name: 'Post cleanup', state: 'pending', duration_sec: null },
        ],
      },
      {
        id: 5002,
        run_id: 902,
        repo_full_name: 'acme/web',
        repo_short_name: 'web',
        workflow_name: 'E2E Deploy',
        run_number: 208,
        head_branch: 'release/v2',
        event: 'workflow_dispatch',
        actor_login: 'bob',
        job_name: 'playwright-smoke',
        status: 'queued',
        conclusion: null,
        is_queued: true,
        is_in_progress: false,
        is_self_hosted: true,
        runner_id: null,
        runner_name: null,
        labels: ['self-hosted', 'staging'],
        started_at: null,
        completed_at: null,
        created_at: minsAgo(6),
        elapsed_sec: 360,
        progress_fraction: 0,
        progress_percent: 0,
        current_step: null,
        step_index: 0,
        step_total: 4,
        html_url: 'https://github.com/acme/web/actions/runs/902',
        steps: [],
      },
    ],
    recent_runs: [
      {
        id: 901,
        repo_full_name: 'acme/inference',
        repo_short_name: 'inference',
        workflow_name: 'Train & Eval',
        display_title: 'Optimize kernel tiling',
        run_number: 412,
        head_branch: 'main',
        event: 'push',
        status: 'in_progress',
        conclusion: null,
        is_active: true,
        created_at: minsAgo(3),
        updated_at: minsAgo(1),
        run_started_at: minsAgo(3),
        duration_sec: 180,
        html_url: 'https://github.com/acme/inference/actions/runs/901',
      },
      {
        id: 880,
        repo_full_name: 'acme/web',
        repo_short_name: 'web',
        workflow_name: 'CI Verify',
        display_title: 'Fix SSR hydration race',
        run_number: 207,
        head_branch: 'fix/ssr',
        event: 'pull_request',
        status: 'completed',
        conclusion: 'failure',
        is_active: false,
        created_at: minsAgo(25),
        updated_at: minsAgo(18),
        run_started_at: minsAgo(25),
        duration_sec: 410,
        html_url: 'https://github.com/acme/web/actions/runs/880',
      },
      {
        id: 879,
        repo_full_name: 'acme/desktop',
        repo_short_name: 'desktop',
        workflow_name: 'Build macOS DMG',
        display_title: 'Bump Electron runtime',
        run_number: 94,
        head_branch: 'main',
        event: 'push',
        status: 'completed',
        conclusion: 'success',
        is_active: false,
        created_at: minsAgo(60),
        updated_at: minsAgo(52),
        run_started_at: minsAgo(60),
        duration_sec: 485,
        html_url: 'https://github.com/acme/desktop/actions/runs/879',
      },
    ],
    alerts: [
      {
        id: 'al-4',
        seq: 4,
        kind: 'offline',
        severity: 'error',
        message: 'rn-cloud-off（acme/web）连续 2 次检测离线',
        runner_id: 'rn_cloud_off',
        runner_name: 'rn-cloud-off',
        scope: 'acme/web',
        host_group: 'Cloud-Pool',
        at: minsAgo(4),
      },
      {
        id: 'al-3',
        seq: 3,
        kind: 'job_hung',
        severity: 'error',
        message: 'gpu-a100-01 任务运行超过 2×P95 阈值',
        runner_id: 'rn_prod_gpu',
        runner_name: 'gpu-a100-01',
        scope: 'acme/inference',
        host_group: 'Linux-GPU',
        at: minsAgo(11),
      },
      {
        id: 'al-2',
        seq: 2,
        kind: 'work_dir_full',
        severity: 'warn',
        message: 'gpu-a100-01 _work 目录 22.4 GB 超出 20 GB 上限',
        runner_id: 'rn_prod_gpu',
        runner_name: 'gpu-a100-01',
        host_group: 'Linux-GPU',
        at: minsAgo(28),
      },
      {
        id: 'al-1',
        seq: 1,
        kind: 'recovered',
        severity: 'info',
        message: 'mac-studio-arm（acme/desktop）已恢复在线',
        runner_id: 'rn_mac_build',
        runner_name: 'mac-studio-arm',
        scope: 'acme/desktop',
        host_group: 'Mac-Studio',
        at: minsAgo(46),
      },
    ],
    settings: {
      pinnedRepos: ['acme/inference', 'acme/desktop'],
      hostGroupRules: [{ match: 'gpu', group: 'Linux-GPU' }],
      selfHostedLabelPatterns: ['gpu-*', 'arm64'],
      alerts: {
        queueStuckMin: 5,
        hungJobMultiplier: 2,
        workDirMaxGb: 20,
        restartSpikeThreshold: 3,
        webhookConfigured: true,
        webhookUrlMasked: 'https://hooks.example.com/***',
      },
    },
    analysis: {
      windowHours: 168,
      completed: 42,
      success: 39,
      failed: 3,
      success_rate: 39 / 42,
      rps: { score: 87.4, grade: 'A', reliability: 93, speed: 84, efficiency: 81, stability: 92 },
      by_runner: {
        'gpu-a100-01': { count: 22, rps: 91.2, grade: 'S', success_rate: 0.955, duration_p50: 195, reliability: 96, speed_score: 88, efficiency_avg: 86, stability: 95 },
        'mac-studio-arm': { count: 14, rps: 84.6, grade: 'A', success_rate: 0.929, duration_p50: 260, reliability: 93, speed_score: 80, efficiency_avg: 78, stability: 90 },
        'rn-cloud-off': { count: 6, rps: 62.0, grade: 'C', success_rate: 0.667, duration_p50: 340, reliability: 67, speed_score: 62, efficiency_avg: 60, stability: 65 },
      },
    },
    insights: {
      hours: 168,
      totals: { count: 42, ok: 39, fail: 3, busy_sec: 11240, p50: 215, p95: 480, runners_active: 3 },
      days: [
        { day: '2026-12-02', ok: 5, fail: 0, other: 0, busy: 1200, p50: 210 },
        { day: '2026-12-03', ok: 6, fail: 1, other: 0, busy: 1750, p50: 240 },
        { day: '2026-12-04', ok: 7, fail: 0, other: 0, busy: 1600, p50: 205 },
        { day: '2026-12-05', ok: 4, fail: 1, other: 0, busy: 1320, p50: 265 },
        { day: '2026-12-06', ok: 6, fail: 0, other: 0, busy: 1490, p50: 195 },
        { day: '2026-12-07', ok: 5, fail: 1, other: 0, busy: 1910, p50: 230 },
        { day: '2026-12-08', ok: 6, fail: 0, other: 0, busy: 1970, p50: 215 },
      ],
      heat: Array.from({ length: 7 }, (_, r) =>
        Array.from({ length: 24 }, (_, c) => ((r + c) % 5 === 0 ? ((r * 3 + c) % 7) + 1 : 0)),
      ),
      failing: [
        { name: 'CI Verify / ssr-test', count: 10, failed: 2, last_failed: minsAgo(18) },
        { name: 'Train & Eval / quantized', count: 8, failed: 1, last_failed: minsAgo(140) },
      ],
      heavy: [],
      steps: [
        { name: 'Run pytest benchmark suite', count: 22, total: 4200, max: 310, failed: 1, avg: 191 },
        { name: 'Build macOS universal DMG', count: 14, total: 3100, max: 290, failed: 0, avg: 221 },
      ],
      runners: {
        'gpu-a100-01': {
          count: 22, ok: 21, fail: 1, busy_sec: 5400, util: 0.34, p50: 195, p95: 320, max: 350, streak: 6,
          daily: [3, 4, 3, 2, 4, 3, 3],
          recent: [
            { k: 'ok', d: 185, n: 'benchmark-fp16', t: minsAgo(180), s: 92 },
            { k: 'fail', d: 290, n: 'quantized-eval', t: minsAgo(140), s: 44 },
            { k: 'ok', d: 190, n: 'benchmark-fp16', t: minsAgo(90), s: 91 },
            { k: 'ok', d: 205, n: 'benchmark-fp16', t: minsAgo(45), s: 90 },
          ],
          last_failure: { name: 'quantized-eval', started: minsAgo(140), step: 'Run CUDA kernel check' },
          steps: [{ name: 'Run pytest benchmark suite', count: 22, total: 4200, max: 310, failed: 1, avg: 191 }],
        },
        'mac-studio-arm': {
          count: 14, ok: 13, fail: 1, busy_sec: 3600, util: 0.22, p50: 260, p95: 410, max: 460, streak: 4,
          daily: [2, 2, 3, 2, 1, 2, 2],
          recent: [
            { k: 'ok', d: 240, n: 'Build DMG', t: minsAgo(220), s: 86 },
            { k: 'ok', d: 255, n: 'Build DMG', t: minsAgo(110), s: 85 },
            { k: 'ok', d: 230, n: 'Sign & notarize', t: minsAgo(52), s: 88 },
          ],
          last_failure: null,
          steps: [{ name: 'Build macOS universal DMG', count: 14, total: 3100, max: 290, failed: 0, avg: 221 }],
        },
      },
    },
    nowIso,
  };

  return state;
}

function buildStatusPayload(state) {
  return {
    ts: state.nowIso,
    github_synced_at: state.nowIso,
    account_login: 'meyaomiao',
    scanned_repo_count: 12,
    watched_repo_count: 5,
    runners: state.runners,
    active_jobs: state.active_jobs,
    recent_runs: state.recent_runs,
    alerts: state.alerts,
    rate_limit: { limit: 5000, remaining: 4862, reset_at: new Date(Date.now() + 30 * 60_000).toISOString() },
    sync: { enabled: true, running: false, mode: 'github+probe', token_available: true, last_error: null },
  };
}

function buildDashboardPayload(state) {
  return {
    generated: state.nowIso,
    hours: 168,
    dataDir: '/tmp/rw-test',
    liveIntervalSec: 0,
    snap: {
      host: {
        hostname: 'build-master-01',
        cpus: 16,
        loadavg: [1.42, 1.18, 0.94],
        memory: { total_kb: 32 * 1024 * 1024, available_kb: 21 * 1024 * 1024 },
        disk_root: { used_bytes: 140 * 1024 ** 3, size_bytes: 512 * 1024 ** 3 },
      },
      runners: state.runners.slice(0, 2),
    },
    stats: {
      ...state.analysis,
      job_score_avg: 86.2,
    },
    rps: state.analysis.rps,
    score_model: { rollingWindow: 6, weights: { reliability: 0.4, speed: 0.25, efficiency: 0.2, stability: 0.15 } },
    registry: { runners: state.runners, pending: state.pending },
    score_series: [
      { ts: new Date(Date.now() - 4 * 3600_000).toISOString(), score: 82.5, grade: 'A', reliability: 90, speed: 80, efficiency: 78, stability: 85, job_score: 84, job: 'Build DMG', result: 'Succeeded', duration_sec: 240, runner: 'mac-studio-arm', n: 6 },
      { ts: new Date(Date.now() - 2 * 3600_000).toISOString(), score: 85.1, grade: 'A', reliability: 92, speed: 83, efficiency: 80, stability: 89, job_score: 88, job: 'benchmark-fp16', result: 'Succeeded', duration_sec: 195, runner: 'gpu-a100-01', n: 6 },
      { ts: new Date(Date.now() - 3600_000).toISOString(), score: 87.4, grade: 'A', reliability: 93, speed: 84, efficiency: 81, stability: 92, job_score: 91, job: 'benchmark-fp16', result: 'Succeeded', duration_sec: 190, runner: 'gpu-a100-01', n: 6 },
    ],
    score_by_runner: {},
    job_names: [
      { name: 'benchmark-fp16', count: 22, rps: 91.2, grade: 'S', success_rate: 0.955, duration_p50: 195, duration_p95: 320, job_score_avg: 89.4, difficulty_avg: 64 },
      { name: 'Build DMG', count: 14, rps: 84.6, grade: 'A', success_rate: 0.929, duration_p50: 260, duration_p95: 410, job_score_avg: 84.1, difficulty_avg: 58 },
    ],
    jobs: [
      { started: new Date(Date.now() - 3600_000).toISOString(), runner: 'gpu-a100-01', name: 'benchmark-fp16', result: 'Succeeded', duration_sec: 190, job_score: 91, job_grade: 'S', reliability: 100, speed_score: 90, efficiency: 86, stability: 95, difficulty: 64 },
    ],
  };
}

/** Programmatic WCAG 2.1 contrast check (>= 4.5:1) accounting for alpha compositing. */
async function auditContrast(page, selector = '.rw-root') {
  return page.evaluate((sel) => {
    const parseRgba = (str) => {
      if (!str || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
      const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/i);
      if (!m) return null;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
    };
    const blend = (fg, bg) => {
      const a = fg.a;
      return {
        r: fg.r * a + bg.r * (1 - a),
        g: fg.g * a + bg.g * (1 - a),
        b: fg.b * a + bg.b * (1 - a),
        a: 1,
      };
    };
    const relLum = ({ r, g, b }) => {
      const ch = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const contrast = (c1, c2) => {
      const l1 = relLum(c1);
      const l2 = relLum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const effectiveBg = (el) => {
      const layers = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const bg = parseRgba(getComputedStyle(cur).backgroundColor);
        if (bg && bg.a > 0) layers.push(bg);
        cur = cur.parentElement;
      }
      let base = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i -= 1) {
        base = blend(layers[i], base);
      }
      return base;
    };

    const root = document.querySelector(sel);
    if (!root) return { checked: 0, failures: [{ text: 'ROOT_MISSING', ratio: 0 }] };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const failures = [];
    let checked = 0;
    let minRatio = 21;
    let node;
    while ((node = walker.nextNode())) {
      const text = (node.nodeValue || '').trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) < 0.5) continue;
      // Ignore intentionally disabled controls (WCAG 1.4.3 exempts inactive UI controls)
      if (el.closest('button:disabled, input:disabled')) continue;
      const fgRaw = parseRgba(style.color);
      if (!fgRaw) continue;
      const bg = effectiveBg(el);
      const fg = fgRaw.a < 1 ? blend(fgRaw, bg) : fgRaw;
      const ratio = contrast(fg, bg);
      checked += 1;
      if (ratio < minRatio) minRatio = ratio;
      if (ratio < 4.5) {
        failures.push({
          text: text.slice(0, 40),
          className: String(el.className || ''),
          color: style.color,
          bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`,
          ratio: Number(ratio.toFixed(2)),
        });
      }
    }
    return { checked, minRatio: Number(minRatio.toFixed(2)), failures };
  }, selector);
}

async function checkNoHorizontalOverflow(page, selector = '.rw-root') {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return { ok: false, reason: 'missing root' };
    const rootRect = root.getBoundingClientRect();
    const docOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    const rootOverflow = root.scrollWidth > root.clientWidth + 1;
    const scrollEl = root.querySelector('.rw-scroll');
    const scrollOverflow = scrollEl ? scrollEl.scrollWidth > scrollEl.clientWidth + 1 : false;
    const drawerBody = root.querySelector('.rw-drawer-body');
    const drawerOverflow = drawerBody ? drawerBody.scrollWidth > drawerBody.clientWidth + 1 : false;
    return {
      ok: !docOverflow && !rootOverflow && !scrollOverflow && !drawerOverflow,
      width: Math.round(rootRect.width),
      docOverflow,
      rootOverflow,
      scrollOverflow,
      drawerOverflow,
    };
  }, selector);
}

async function main() {
  await fs.mkdir(SHOT_DIR, { recursive: true });
  const { chromium } = await loadPlaywright();
  const executablePath = findCachedChromium(chromium);

  // Bundle React + ReactDOM for the host page so lib/client.js loads verbatim via __ModuleLoader__
  const reactHostBuild = await build({
    stdin: {
      contents: `
        import * as React from 'react';
        import { createRoot } from 'react-dom/client';
        window.__REACT_HOST__ = { React, createRoot };
      `,
      resolveDir: ROOT,
      loader: 'js',
    },
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'iife',
    define: { 'process.env.NODE_ENV': '"development"' },
  });
  const reactHostJs = reactHostBuild.outputFiles[0].text;
  const clientBundleJs = await fs.readFile(path.join(ROOT, 'lib', 'client.js'), 'utf8');
  const dashboardTpl = await fs.readFile(path.join(ROOT, 'lib', 'dashboard.html.tpl'), 'utf8');

  let state = buildMockFixture();

  const readJson = (req) =>
    new Promise((resolve) => {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
        } catch {
          resolve({});
        }
      });
    });

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = url.pathname;
    const method = req.method || 'GET';

    const json = (code, body) => {
      res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(JSON.stringify(body));
    };

    if (pathname === '/react-host.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(reactHostJs);
      return;
    }
    if (pathname === '/client.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(clientBundleJs);
      return;
    }
    if (pathname === '/') {
      const theme = url.searchParams.get('theme') === 'light' ? 'light' : 'dark';
      const initVisible = url.searchParams.get('visible') !== '0';
      const html = `<!DOCTYPE html>
<html lang="zh-CN" data-theme="${theme}" class="${theme}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Runner Watcher Test Harness</title>
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
    background: ${theme === 'light' ? '#ffffff' : '#0f1115'};
    color: ${theme === 'light' ? '#1f2328' : '#e6edf3'};
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .shell { display: flex; flex-direction: column; width: 100%; height: 100%; }
  .tabbar { display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 5px 10px; font-size: 11.5px; border-bottom: 1px solid ${theme === 'light' ? 'rgba(31,35,40,.14)' : 'rgba(148,163,184,.2)'};
    background: ${theme === 'light' ? '#f6f8fa' : '#16181d'}; flex: none; }
  #body-slot { flex: 1; min-height: 0; min-width: 0; display: flex; }
</style>
</head>
<body>
<div class="shell">
  <div class="tabbar"><div id="title-slot"></div><span style="opacity:.65;font-size:10px">DSH Sidebar</span></div>
  <div id="body-slot"></div>
</div>
<script src="/react-host.js"></script>
<script>
  let clientMod = null;
  window.__ModuleLoader__ = {
    load({ factory }) {
      clientMod = factory((id) => {
        if (id === 'react') return window.__REACT_HOST__.React;
        return {};
      });
    },
  };
</script>
<script src="/client.js"></script>
<script>
  const { React, createRoot } = window.__REACT_HOST__;
  const slots = new Map();
  let cleanup = null;
  clientMod.apply({
    slots: {
      inject(_name, fn) { return fn(); },
      register(spec, comp) { slots.set(spec.name, comp); return () => {}; },
    },
    inject(_names, cb) {
      const d = cb({
        get(name) {
          if (name === 'sidebarRightTabs') return { register: () => () => {} };
          if (name === 'sidebarRight') return { openTab() {} };
          return undefined;
        },
      });
      return { dispose: () => d && d() };
    },
    plugin() { return { dispose: () => {} }; },
    effect(fn) { cleanup = fn(); },
  });

  const NativeBody = slots.get('sidebar.right.pane.tab');
  const NativeTitle = slots.get('sidebar.right.pane.tab.title');
  const titleRoot = createRoot(document.getElementById('title-slot'));
  const bodyRoot = createRoot(document.getElementById('body-slot'));

  let currentVisible = ${initVisible ? 'true' : 'false'};
  const visListeners = new Set();
  function useTabInfo() {
    const v = React.useSyncExternalStore(
      (cb) => { visListeners.add(cb); return () => visListeners.delete(cb); },
      () => currentVisible,
      () => currentVisible,
    );
    return { tab: { visible: v } };
  }
  window.__setTabVisible = (v) => {
    currentVisible = Boolean(v);
    for (const cb of visListeners) cb();
  };
  window.__disposePlugin = () => cleanup && cleanup();

  titleRoot.render(React.createElement(React.StrictMode, null, React.createElement(NativeTitle)));
  bodyRoot.render(React.createElement(React.StrictMode, null, React.createElement(NativeBody, { useTabInfo })));
</script>
</body>
</html>`;
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    if (pathname === '/dsh-runner-watcher' || pathname === '/dsh-runner-watcher/') {
      const payload = JSON.stringify(buildDashboardPayload(state)).replace(/</g, '\\u003c');
      const rendered = dashboardTpl
        .replace('__REFRESH_META__', '')
        .replace('__PAYLOAD__', payload);
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(rendered);
      return;
    }

    if (pathname === '/dsh-runner-watcher/api/status') {
      state.statusCalls += 1;
      return json(200, buildStatusPayload(state));
    }
    if (pathname === '/dsh-runner-watcher/api/refresh' && method === 'POST') {
      state.refreshCalls += 1;
      state.calls.push({ route: 'refresh', body: await readJson(req) });
      return json(200, buildStatusPayload(state));
    }
    if (pathname === '/dsh-runner-watcher/api/analyze') {
      return json(200, state.analysis);
    }
    if (pathname === '/dsh-runner-watcher/api/jobs') {
      return json(200, { jobs: [] });
    }
    if (pathname === '/dsh-runner-watcher/api/insights') {
      return json(200, state.insights);
    }
    if (pathname === '/dsh-runner-watcher/api/origin') {
      return json(200, { origin: `http://127.0.0.1:${server.address().port}` });
    }
    if (pathname === '/dsh-runner-watcher/api/alerts/clear' && method === 'POST') {
      state.calls.push({ route: 'alerts/clear' });
      state.alerts = [];
      return json(200, { ok: true });
    }
    if (pathname === '/dsh-runner-watcher/api/actions/cancel' && method === 'POST') {
      const body = await readJson(req);
      state.calls.push({ route: 'actions/cancel', body });
      return json(200, { ok: true, action: 'cancel', repo: body.repo, runId: body.runId });
    }
    if (pathname === '/dsh-runner-watcher/api/actions/rerun' && method === 'POST') {
      const body = await readJson(req);
      state.calls.push({ route: 'actions/rerun', body });
      return json(200, { ok: true, action: body.failedOnly ? 'rerun-failed' : 'rerun', repo: body.repo, runId: body.runId });
    }
    if (pathname === '/dsh-runner-watcher/api/runners/logs') {
      const id = url.searchParams.get('id');
      state.calls.push({ route: 'runners/logs', id, lines: url.searchParams.get('lines') });
      return json(200, {
        ok: true,
        id,
        label: id,
        truncated: false,
        files: [
          {
            name: 'Runner_20261208-180000-utc.log',
            kind: 'listener',
            lines: [
              '[2026-12-08 18:00:01Z INFO Listener] Version: 2.337.0',
              '[2026-12-08 18:10:12Z INFO Terminal] Listening for Jobs',
              '[2026-12-08 18:12:04Z INFO Auth] Authorization: Bearer [REDACTED]',
            ],
          },
          {
            name: 'Worker_20261208-181210-utc.log',
            kind: 'worker',
            lines: [
              '[2026-12-08 18:12:10Z INFO JobRunner] Running job: Build macOS DMG',
              '[2026-12-08 18:16:02Z INFO Worker] Job completed: Succeeded',
            ],
          },
        ],
      });
    }
    if (pathname === '/dsh-runner-watcher/api/runners/restart' && method === 'POST') {
      const body = await readJson(req);
      state.calls.push({ route: 'runners/restart', body });
      return json(200, { ok: true, id: body.id, label: body.id, method: 'launchctl', output: 'restarted' });
    }
    if (pathname === '/dsh-runner-watcher/api/runners/clean-work' && method === 'POST') {
      const body = await readJson(req);
      state.calls.push({ route: 'runners/clean-work', body });
      const target = state.runners.find((r) => r.id === body.id);
      if (target?.github?.busy) return json(409, { error: 'runner is currently busy' });
      return json(200, { ok: true, id: body.id, label: body.id, freedBytes: 3.8 * 1024 ** 3, beforeBytes: 4.2 * 1024 ** 3, afterBytes: 0.4 * 1024 ** 3 });
    }
    if (pathname === '/dsh-runner-watcher/api/runners/troubleshoot') {
      const id = url.searchParams.get('id');
      state.calls.push({ route: 'runners/troubleshoot', id });
      return json(200, {
        ok: true,
        id,
        label: id,
        aiSummary: `# Runner Troubleshoot: ${id}\n- state: idle\n- recent alerts: 0\n- log tail: redacted ok`,
      });
    }
    if (pathname === '/dsh-runner-watcher/api/registry') {
      return json(200, { runners: state.runners, pending: state.pending });
    }
    if (pathname === '/dsh-runner-watcher/api/registry/add' && method === 'POST') {
      const body = await readJson(req);
      state.calls.push({ route: 'registry/add', body });
      return json(200, { ok: true, created: !body.bindRunnerId, probed: true, runner: { id: body.bindRunnerId || 'rn_new', label: body.label || 'bound-runner' } });
    }
    if (pathname === '/dsh-runner-watcher/api/registry/discover' && method === 'POST') {
      const body = await readJson(req);
      state.calls.push({ route: 'registry/discover', body });
      return json(200, { ok: true, candidates: state.pending, association: { linked: [], adopted: [], pending: state.pending, missing: [] }, errors: [] });
    }
    if (pathname === '/dsh-runner-watcher/api/registry/adopt' && method === 'POST') {
      const body = await readJson(req);
      state.calls.push({ route: 'registry/adopt', body });
      const adopted = state.pending.splice(0);
      return json(200, { ok: true, adopted });
    }
    if (pathname === '/dsh-runner-watcher/api/registry/remove' && method === 'POST') {
      const body = await readJson(req);
      state.calls.push({ route: 'registry/remove', body });
      return json(200, { ok: true, removed: { id: body.selector, label: body.selector } });
    }
    if (pathname === '/dsh-runner-watcher/api/settings' && method === 'GET') {
      return json(200, { settings: state.settings });
    }
    if (pathname === '/dsh-runner-watcher/api/settings' && method === 'PATCH') {
      const body = await readJson(req);
      state.calls.push({ route: 'settings/patch', body });
      state.settings = {
        ...state.settings,
        pinnedRepos: body.pinnedRepos ?? state.settings.pinnedRepos,
        hostGroupRules: body.hostGroupRules ?? state.settings.hostGroupRules,
        selfHostedLabelPatterns: body.selfHostedLabelPatterns ?? state.settings.selfHostedLabelPatterns,
        alerts: {
          ...state.settings.alerts,
          ...(body.alerts ?? {}),
          webhookUrl: undefined,
          webhookConfigured: body.alerts?.webhookUrl === '' ? false : state.settings.alerts.webhookConfigured || Boolean(body.alerts?.webhookUrl),
          webhookUrlMasked: body.alerts?.webhookUrl === '' ? '' : state.settings.alerts.webhookUrlMasked,
        },
      };
      return json(200, { ok: true, settings: state.settings });
    }

    json(404, { error: `unhandled mock route ${pathname}` });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });

  let passed = 0;
  const runCase = async (name, fn) => {
    state = buildMockFixture();
    await fn();
    passed += 1;
    console.log(`✓ ${name}`);
  };

  async function openHarness(theme, { width = 420, height = 780, visible = true } = {}) {
    const context = await browser.newContext({
      viewport: { width, height },
      colorScheme: theme,
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });
    await page.goto(`${baseUrl}/?theme=${theme}&visible=${visible ? '1' : '0'}`);
    if (visible) {
      await page.locator('.rw-card').first().waitFor();
    }
    return { context, page, errors };
  }

  try {
    // 1) Light theme: 420x780 & narrow 300x780, contrast >= 4.5:1, NativeTitle live badge
    await runCase('Light theme (420x780 & 300x780): contrast >= 4.5:1, zero overflow, live tab badge', async () => {
      const { context, page, errors } = await openHarness('light', { width: 420, height: 780 });
      try {
        const titleText = await page.locator('#title-slot').textContent();
        assert.match(titleText, /Runner 2\/3 ▶2/);

        const overflow420 = await checkNoHorizontalOverflow(page);
        assert.equal(overflow420.ok, true, `Light 420px overflow: ${JSON.stringify(overflow420)}`);

        const contrast = await auditContrast(page);
        assert.ok(contrast.checked > 20, 'contrast check must audit visible text nodes');
        assert.deepEqual(contrast.failures, [], `Light contrast failures: ${JSON.stringify(contrast.failures)}`);

        await page.screenshot({ path: path.join(SHOT_DIR, 'rw-sidebar-light.png') });

        // Narrow 300x780 check
        await page.setViewportSize({ width: 300, height: 780 });
        await page.waitForTimeout(80);
        const overflow300 = await checkNoHorizontalOverflow(page);
        assert.equal(overflow300.ok, true, `Light 300px overflow: ${JSON.stringify(overflow300)}`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });

    // 2) Dark theme + Multi-expand + Instant chart tooltip + narrow 300x780
    await runCase('Dark theme (420x780 & 300x780): contrast >= 4.5:1, multi-expand, instant SVG tooltips', async () => {
      const { context, page, errors } = await openHarness('dark', { width: 420, height: 780 });
      try {
        // Multi-expand two runner cards simultaneously
        await page.getByTestId('rw-expand-rn_prod_gpu').click();
        await page.getByTestId('rw-expand-rn_mac_build').click();
        assert.equal(await page.locator('.rw-card-expanded').count(), 2, 'both runner cards must stay expanded');

        const overflow420 = await checkNoHorizontalOverflow(page);
        assert.equal(overflow420.ok, true, `Dark 420px overflow: ${JSON.stringify(overflow420)}`);

        const contrast = await auditContrast(page);
        assert.deepEqual(contrast.failures, [], `Dark contrast failures: ${JSON.stringify(contrast.failures)}`);

        await page.screenshot({ path: path.join(SHOT_DIR, 'rw-sidebar-dark.png') });

        // Open RPS Insights and hover DailyChart to verify instant React hover tooltip
        await page.getByRole('button', { name: /RPS 洞察/ }).click();
        const barGroup = page.locator('.rw-chart-box svg g').first();
        await barGroup.hover();
        await page.locator('.rw-chart-tip').first().waitFor();
        const tipBox = await page.locator('.rw-chart-tip').first().boundingBox();
        assert.ok(tipBox && tipBox.x >= 0 && tipBox.x + tipBox.width <= 421, `tooltip within viewport: ${JSON.stringify(tipBox)}`);

        // Narrow 300x780 check
        await page.setViewportSize({ width: 300, height: 780 });
        await page.waitForTimeout(80);
        const overflow300 = await checkNoHorizontalOverflow(page);
        assert.equal(overflow300.ok, true, `Dark 300px overflow: ${JSON.stringify(overflow300)}`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });

    // 3) Visibility gating (useTabInfo().tab.visible) + Single-fetch manual refresh
    await runCase('Visibility gating pauses polling when hidden & manual refresh avoids double /api/status', async () => {
      const { context, page, errors } = await openHarness('dark', { visible: false });
      try {
        // Note: mountRunnerWatcher starts the 60s background heartbeat which makes 1 initial quiet fetch
        // while the tab is hidden; let's wait briefly and verify RunnerWatcherApp did not render cards yet
        // or poll repeatedly.
        await page.waitForTimeout(250);
        const callsWhileHidden = state.statusCalls;
        assert.ok(callsWhileHidden <= 1, `expected at most 1 background heartbeat fetch while hidden, got ${callsWhileHidden}`);

        // Become visible -> RunnerWatcherApp fetches immediately
        await page.evaluate(() => window.__setTabVisible(true));
        await page.locator('.rw-card').first().waitFor();
        const callsAfterOpen = state.statusCalls;
        assert.equal(callsAfterOpen, callsWhileHidden + 1, 'opening tab triggers initial status load');

        // Trigger manual refresh -> calls POST /api/refresh and does NOT double-fetch GET /api/status
        await page.getByTestId('rw-refresh-btn').click();
        await page.waitForTimeout(150);
        assert.equal(state.refreshCalls, 1);
        assert.equal(state.statusCalls, callsAfterOpen, 'manual refresh must apply response directly without re-fetching /api/status');
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });

    // 4) Search, quick status filters & persistent group collapse
    await runCase('Search, status filter chips, and localStorage-persisted group collapse', async () => {
      const { context, page, errors } = await openHarness('light');
      try {
        // Search by custom label
        await page.getByTestId('rw-search-input').fill('xcode');
        assert.equal(await page.locator('.rw-card').count(), 1);
        assert.match(await page.locator('.rw-card').first().textContent(), /mac-studio-arm/);
        await page.getByLabel('清空搜索').click();
        assert.equal(await page.locator('.rw-card').count(), 3);

        // Status chips
        await page.getByTestId('rw-filter-running').click();
        assert.equal(await page.locator('.rw-card').count(), 1);
        await page.getByTestId('rw-filter-offline').click();
        assert.equal(await page.locator('.rw-card').count(), 1);
        assert.match(await page.locator('.rw-card').first().textContent(), /rn-cloud-off/);
        await page.getByTestId('rw-filter-all').click();
        assert.equal(await page.locator('.rw-card').count(), 3);

        // Collapse Linux-GPU group and verify persistence across reload
        await page.getByRole('button', { name: /Linux-GPU/ }).click();
        assert.equal(await page.locator('.rw-card').count(), 2);
        await page.reload();
        await page.locator('.rw-card').first().waitFor();
        assert.equal(await page.locator('.rw-card').count(), 2, 'collapsed group must persist via localStorage');
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });

    // 5) Persistent Alerts History Drawer (Light theme screenshot + clear)
    await runCase('Persistent Alerts History Drawer renders all severities, passes contrast, and clears via POST api/alerts/clear', async () => {
      const { context, page, errors } = await openHarness('light');
      try {
        await page.getByTestId('rw-alerts-btn').click();
        const drawer = page.getByTestId('rw-alerts-drawer');
        await drawer.waitFor();
        assert.equal(await drawer.locator('.rw-alert-item').count(), 4);
        assert.match(await drawer.textContent(), /排队|卡死|离线|恢复|_work/);

        const overflow = await checkNoHorizontalOverflow(page);
        assert.equal(overflow.ok, true, `Alerts drawer overflow: ${JSON.stringify(overflow)}`);
        const contrast = await auditContrast(page);
        assert.deepEqual(contrast.failures, [], `Alerts drawer contrast: ${JSON.stringify(contrast.failures)}`);

        await page.screenshot({ path: path.join(SHOT_DIR, 'rw-alerts-light.png') });

        await drawer.getByRole('button', { name: '清空记录' }).click();
        await drawer.getByText('暂无历史告警记录').waitFor();
        assert.ok(state.calls.some((c) => c.route === 'alerts/clear'));
        assert.equal(await page.getByTestId('rw-alerts-btn').textContent(), '0');
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });

    // 6) Runner Ops: inline log viewer, 2-step confirm restart/clean-work, busy disable, troubleshoot, Actions cancel/rerun
    await runCase('Runner Ops, inline log viewer, 2-step confirms, busy guard, and Actions cancel/rerun', async () => {
      const { context, page, errors } = await openHarness('dark');
      try {
        // Busy runner: clean-work must be disabled
        await page.getByTestId('rw-expand-rn_prod_gpu').click();
        assert.equal(await page.getByTestId('rw-runner-clean-rn_prod_gpu').isDisabled(), true, 'clean _work must be disabled while busy');

        // Idle runner: logs + 2-step confirm restart + clean-work + troubleshoot
        await page.getByTestId('rw-expand-rn_mac_build').click();
        await page.getByTestId('rw-runner-logs-rn_mac_build').click();
        const logViewer = page.getByTestId('rw-log-viewer-rn_mac_build');
        await logViewer.waitFor();
        assert.match(await logViewer.textContent(), /REDACTED/);

        // Step 1 arm restart (should NOT call API yet)
        await page.getByTestId('rw-runner-restart-rn_mac_build').click();
        await page.getByTestId('rw-runner-restart-rn_mac_build-confirm').waitFor();
        assert.equal(state.calls.some((c) => c.route === 'runners/restart'), false);

        // Scroll card nicely into view & capture screenshot of ops bar + log viewer + live 2-step confirm
        await page.locator('[data-runner-id="rn_mac_build"]').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(SHOT_DIR, 'rw-ops-logs-dark.png') });

        // Step 2 confirm restart
        await page.getByTestId('rw-runner-restart-rn_mac_build-confirm').click();
        await page.getByText(/已触发重启/).waitFor();
        assert.ok(state.calls.some((c) => c.route === 'runners/restart' && c.body.id === 'rn_mac_build'));

        // Clean _work 2-step confirm
        await page.getByTestId('rw-runner-clean-rn_mac_build').click();
        await page.getByTestId('rw-runner-clean-rn_mac_build-confirm').click();
        await page.getByText(/清理 _work 完成/).waitFor();
        assert.ok(state.calls.some((c) => c.route === 'runners/clean-work' && c.body.id === 'rn_mac_build'));

        // Troubleshoot AI copy
        await page.getByTestId('rw-runner-ai-rn_mac_build').click();
        await page.getByText(/已复制排障摘要/).waitFor();
        assert.ok(state.calls.some((c) => c.route === 'runners/troubleshoot' && c.id === 'rn_mac_build'));

        // Active job 2-step cancel
        await page.getByTestId('rw-active-cancel-5001').click();
        await page.getByTestId('rw-active-cancel-5001-confirm').click();
        await page.getByText(/已请求取消 acme\/inference #901/).waitFor();
        assert.ok(state.calls.some((c) => c.route === 'actions/cancel' && c.body.repo === 'acme/inference' && c.body.runId === 901));

        // Recent runs 2-step rerun failed
        await page.getByRole('button', { name: /最近任务/ }).click();
        await page.getByTestId('rw-run-rerun-failed-880').click();
        await page.getByTestId('rw-run-rerun-failed-880-confirm').click();
        await page.getByText(/已触发重跑失败任务/).waitFor();
        assert.ok(state.calls.some((c) => c.route === 'actions/rerun' && c.body.runId === 880 && c.body.failedOnly === true));

        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });

    // 7) Bind probe on github-only card + Registry discover/adopt/remove + Settings drawer
    await runCase('Bind probe shortcut, Registry CRUD, and Settings drawer with masked webhook', async () => {
      const { context, page, errors } = await openHarness('dark');
      try {
        // Expand github-only card and click 绑定探针
        await page.getByTestId('rw-expand-rn_cloud_off').click();
        await page.getByTestId('rw-bind-probe-rn_cloud_off').click();

        const drawer = page.getByTestId('rw-ops-drawer');
        await drawer.waitFor();
        assert.match(await drawer.getByTestId('rw-bind-banner').textContent(), /rn-cloud-off/);

        // Submit bind probe form
        await drawer.getByPlaceholder('/opt/actions-runner', { exact: true }).fill('/opt/actions-runner');
        await drawer.getByPlaceholder('build-01', { exact: true }).fill('cloud-01');
        await drawer.getByRole('button', { name: '确认绑定探针' }).click();
        await drawer.getByText(/已将探针绑定到/).waitFor();
        assert.ok(state.calls.some((c) => c.route === 'registry/add' && c.body.bindRunnerId === 'rn_cloud_off' && c.body.path === '/opt/actions-runner'));

        // Discover & Adopt
        await drawer.getByRole('button', { name: '开始扫描' }).click();
        await drawer.getByText(/发现 1 个安装/).waitFor();
        await drawer.getByRole('button', { name: '全部接入' }).click();
        await drawer.getByText(/已接入 1 个待确认/).waitFor();
        assert.ok(state.calls.some((c) => c.route === 'registry/adopt'));

        // 2-step confirm Remove
        await drawer.getByTestId('rw-reg-remove-rn_cloud_off').click();
        await drawer.getByTestId('rw-reg-remove-rn_cloud_off-confirm').click();
        await drawer.getByText(/已移除/).waitFor();
        assert.ok(state.calls.some((c) => c.route === 'registry/remove' && c.body.selector === 'rn_cloud_off'));

        // Switch to Settings tab
        await drawer.getByRole('tab', { name: '配置与告警' }).click();
        await drawer.getByText(/https:\/\/hooks\.example\.com\/\*\*\*/).waitFor();
        const whStatus = await drawer.getByTestId('rw-webhook-status').textContent();
        assert.match(whStatus, /https:\/\/hooks\.example\.com\/\*\*\*/);

        const overflow = await checkNoHorizontalOverflow(page);
        assert.equal(overflow.ok, true, `Settings drawer overflow: ${JSON.stringify(overflow)}`);
        const contrast = await auditContrast(page);
        assert.deepEqual(contrast.failures, [], `Settings drawer contrast: ${JSON.stringify(contrast.failures)}`);

        await page.screenshot({ path: path.join(SHOT_DIR, 'rw-settings-dark.png') });

        // Save settings (verify webhookUrl omitted so existing masked secret stays intact)
        await drawer.getByLabel('排队超时（分钟）').fill('8');
        await drawer.getByTestId('rw-settings-save').click();
        await drawer.getByText(/配置已保存并热生效/).waitFor();
        const patch = state.calls.find((c) => c.route === 'settings/patch');
        assert.ok(patch, 'PATCH /api/settings called');
        assert.equal(patch.body.alerts.queueStuckMin, 8);
        assert.equal(patch.body.alerts.webhookUrl, undefined, 'untouched webhook must not overwrite saved secret');
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });

    // 8) Dual-theme standalone dashboard.html.tpl (Light & Dark + toggle)
    await runCase('Standalone dashboard.html.tpl supports ?theme=light, Light contrast, and live Dark toggle', async () => {
      const context = await browser.newContext({ viewport: { width: 420, height: 780 }, colorScheme: 'light' });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
      });
      try {
        await page.goto(`${baseUrl}/dsh-runner-watcher?theme=light`);
        await page.locator('#trend').waitFor();
        assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'light');
        const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        assert.match(lightBg, /rgb\(246,\s*248,\s*250\)/, `expected light bg, got ${lightBg}`);

        const lightContrast = await auditContrast(page, 'body');
        assert.deepEqual(lightContrast.failures, [], `Dashboard light contrast failures: ${JSON.stringify(lightContrast.failures)}`);

        await page.screenshot({ path: path.join(SHOT_DIR, 'rw-dashboard-light.png') });

        // Toggle to dark theme via in-page button
        await page.locator('#themeToggle').click();
        assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'dark');
        const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        assert.match(darkBg, /rgb\(11,\s*16,\s*32\)/, `expected dark bg, got ${darkBg}`);

        const darkContrast = await auditContrast(page, 'body');
        assert.deepEqual(darkContrast.failures, [], `Dashboard dark contrast failures: ${JSON.stringify(darkContrast.failures)}`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });

    console.log(`\nPLAYWRIGHT UI SUITE OK: ${passed}/8 tests passed (screenshots in ${SHOT_DIR})`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('PLAYWRIGHT UI SUITE FAILED:', err);
  process.exit(1);
});
