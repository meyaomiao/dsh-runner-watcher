import { createElement, useEffect, useRef, useState, type ReactNode } from 'react';
import { publishBadgeFromStatus } from './badge-store.ts';
import { Overview, RunnerDetail, Section, StepTimeline, type Insights } from './charts.tsx';
import { ensureStyles } from './styles.ts';
import {
  compactRunnerTitle,
  computeSummary,
  formatBytes,
  formatClock,
  formatDuration,
  formatRelativeTime,
  groupRunners,
  isRunnerBusy,
  isRunnerOnline,
  type ActiveJobRecord,
  type AlertRecord,
  type AnalysisData,
  type GroupMode,
  type JobRecord,
  type RateLimitInfo,
  type RecentRunRecord,
  type RunnerInfo,
  type StatusPayload,
  type StepInfo,
  type SyncInfo,
  type TimeRange,
} from './types.ts';

const LS_GROUP_MODE = 'dsh-runner-watcher.groupMode';
const LS_NOTIFY_ENABLED = 'dsh-runner-watcher.notificationsEnabled';

function readStoredGroupMode(): GroupMode {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_GROUP_MODE) : null;
    return raw === 'byRepo' ? 'byRepo' : 'byHost';
  } catch {
    return 'byHost';
  }
}

function readStoredNotify(): boolean {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_NOTIFY_ENABLED) : null;
    if (raw == null) return true;
    return raw === '1' || raw === 'true';
  } catch {
    return true;
  }
}

function stepGlyph(step: StepInfo): { icon: string; cls: string } {
  const st = String(step.state ?? '').toLowerCase();
  const res = String(step.result ?? '').toLowerCase();
  if (st === 'in_progress') return { icon: '▶', cls: 'rw-step-run' };
  if (st === 'failed' || res === 'failed' || res === 'failure') return { icon: '✗', cls: 'rw-step-fail' };
  if (st === 'skipped' || res === 'skipped') return { icon: '−', cls: 'rw-step-skip' };
  if (st === 'cancelled' || res === 'cancelled' || res === 'canceled') return { icon: '■', cls: 'rw-step-skip' };
  if (st === 'completed' || res === 'succeeded' || res === 'success') return { icon: '✓', cls: 'rw-step-ok' };
  if (step.result == null && !st) return { icon: '▶', cls: 'rw-step-run' };
  return { icon: '○', cls: 'rw-step-skip' };
}

function runGlyph(run: RecentRunRecord): { icon: string; cls: string } {
  if (run.is_active) {
    return run.status === 'in_progress'
      ? { icon: '▶', cls: 'rw-step-run' }
      : { icon: '●', cls: 'rw-step-queued' };
  }
  switch (run.conclusion) {
    case 'success':
      return { icon: '✓', cls: 'rw-step-ok' };
    case 'failure':
    case 'timed_out':
      return { icon: '✗', cls: 'rw-step-fail' };
    case 'cancelled':
      return { icon: '■', cls: 'rw-step-skip' };
    case 'skipped':
      return { icon: '−', cls: 'rw-step-skip' };
    default:
      return { icon: '○', cls: 'rw-step-skip' };
  }
}

function StepRow(props: { step: StepInfo }): ReactNode {
  const { step } = props;
  const { icon, cls } = stepGlyph(step);
  const running = step.state === 'in_progress';
  const dur = step.duration_sec != null ? formatDuration(step.duration_sec) : (running ? '运行中' : '');

  return createElement(
    'div',
    { className: 'rw-history-row' },
    createElement(
      'span',
      { className: 'rw-step-name', title: step.name },
      createElement('span', { className: `rw-step-icon ${cls}` }, icon),
      step.name,
    ),
    createElement('span', { className: 'rw-step-dur' }, dur),
  );
}

function ActiveJobCard(props: { job: ActiveJobRecord; nowMs: number }): ReactNode {
  const { job, nowMs } = props;
  const [stepsOpen, setStepsOpen] = useState(false);

  const startMs = Date.parse(job.started_at ?? job.created_at ?? '');
  const liveElapsed =
    Number.isFinite(startMs) && !job.completed_at
      ? Math.max(0, Math.round((nowMs - startMs) / 1000))
      : job.elapsed_sec;

  const rightBadge = job.is_queued
    ? '排队中'
    : `${job.progress_percent}%${liveElapsed != null ? ` · ${formatDuration(liveElapsed)}` : ''}`;

  const runnerText = job.runner_name || (job.is_self_hosted ? '等待自托管 Runner' : 'GitHub 托管');

  return createElement(
    'div',
    { className: `rw-active-card ${job.is_queued ? 'rw-active-queued' : ''}` },
    createElement(
      'div',
      { className: 'rw-active-top' },
      createElement(
        'div',
        { className: 'rw-active-title', title: `${job.repo_full_name} / ${job.job_name}` },
        createElement('span', { className: `rw-status-dot ${job.is_queued ? 'rw-dot-queued' : 'rw-dot-active'}` }),
        `${job.repo_short_name} / ${job.job_name}`,
      ),
      createElement(
        'span',
        { className: `rw-pill ${job.is_queued ? 'rw-pill-queued' : 'rw-pill-running'}` },
        rightBadge,
      ),
    ),
    createElement(
      'div',
      { className: 'rw-active-sub' },
      createElement('span', { className: job.is_self_hosted ? 'rw-chip-self' : 'rw-chip-hosted' },
        job.is_self_hosted ? '自托管' : 'GitHub 托管',
      ),
      createElement('span', null, `${job.workflow_name} #${job.run_number}`),
      job.head_branch && createElement('span', null, job.head_branch),
      createElement('span', null, runnerText),
      job.html_url &&
        createElement(
          'a',
          {
            className: 'rw-link',
            href: job.html_url,
            target: '_blank',
            rel: 'noopener noreferrer',
            style: { marginLeft: 'auto' },
          },
          '查看日志 ↗',
        ),
    ),
    createElement(
      'div',
      { className: 'rw-progress-bar' },
      createElement('div', {
        className: `rw-progress-fill ${job.is_queued ? 'rw-progress-queued' : ''}`,
        style: { width: `${job.is_queued ? 15 : job.progress_percent}%` },
      }),
    ),
    job.steps.length > 1 &&
      createElement(StepTimeline, { steps: job.steps, current: job.current_step }),
    job.current_step &&
      createElement(
        'div',
        { className: 'rw-job-step' },
        createElement('span', { className: 'rw-step-icon rw-step-run' }, '▶'),
        createElement('span', { style: { fontWeight: 500 } }, job.current_step),
      ),
    job.steps.length > 0 &&
      createElement(
        'div',
        null,
        createElement(
          'div',
          { className: 'rw-history-toggle', onClick: () => setStepsOpen(!stepsOpen) },
          createElement(
            'span',
            null,
            stepsOpen
              ? `收起步骤明细 (${job.step_index}/${job.step_total}) ▲`
              : `展开步骤明细 (${job.step_index}/${job.step_total}) ▼`,
          ),
        ),
        stepsOpen &&
          createElement(
            'div',
            { className: 'rw-history-list' },
            job.steps.map((st, idx) => createElement(StepRow, { key: `${st.number ?? idx}-${st.name}`, step: st })),
          ),
      ),
  );
}

export function RunnerWatcherApp(props: { visible?: boolean }): ReactNode {
  ensureStyles();

  const [range, setRange] = useState<TimeRange>('168');
  const [groupMode, setGroupMode] = useState<GroupMode>(() => readStoredGroupMode());
  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(() => readStoredNotify());

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [rescanning, setRescanning] = useState(false);

  const [runners, setRunners] = useState<RunnerInfo[]>([]);
  const [activeJobs, setActiveJobs] = useState<ActiveJobRecord[]>([]);
  const [recentRuns, setRecentRuns] = useState<RecentRunRecord[]>([]);
  const [accountLogin, setAccountLogin] = useState<string | null>(null);
  const [scannedRepoCount, setScannedRepoCount] = useState<number>(0);
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);
  const [syncInfo, setSyncInfo] = useState<SyncInfo | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<AlertRecord[]>([]);

  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [recentJobs, setRecentJobs] = useState<Record<string, JobRecord>>({});
  const [insights, setInsights] = useState<Insights | null>(null);
  const [expandedRunner, setExpandedRunner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [boardOpen, setBoardOpen] = useState(false);
  const [boardNonce, setBoardNonce] = useState(0);
  const [copied, setCopied] = useState(false);
  const [serverOrigin, setServerOrigin] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const inflight = useRef(false);
  const lastSlowAt = useRef(0);
  const slowRange = useRef<string | null>(null);
  const seenAlertSeq = useRef<number>(-1);
  const notifyEnabledRef = useRef<boolean>(notifyEnabled);
  notifyEnabledRef.current = notifyEnabled;

  const fireBrowserNotification = (alert: AlertRecord) => {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission !== 'granted') return;
    const title = alert.kind === 'offline' ? '⚠️ GitHub Runner 离线' : '✅ Runner 恢复在线';
    const scopeSuffix = alert.scope ? `（${alert.scope}）` : '';
    const body =
      alert.kind === 'offline'
        ? `${alert.runner_name}${scopeSuffix} 已离线`
        : `${alert.runner_name}${scopeSuffix} 已重新上线`;
    try {
      new Notification(title, { body });
    } catch {
      /* ignore notification permission/runtime errors */
    }
  };

  const applyStatusPayload = (resStatus: StatusPayload | null) => {
    if (!resStatus) return;
    publishBadgeFromStatus(resStatus);
    if (resStatus.sync) setSyncInfo(resStatus.sync);
    setError(resStatus.sync?.last_error || null);
    if (resStatus.account_login !== undefined) setAccountLogin(resStatus.account_login ?? null);
    if (resStatus.scanned_repo_count != null) setScannedRepoCount(resStatus.scanned_repo_count);
    if (resStatus.rate_limit !== undefined) setRateLimit(resStatus.rate_limit ?? null);
    if (resStatus.github_synced_at || resStatus.ts) {
      setUpdatedAt(resStatus.github_synced_at || resStatus.ts || null);
    }
    if (Array.isArray(resStatus.runners)) setRunners(resStatus.runners);
    if (Array.isArray(resStatus.active_jobs)) setActiveJobs(resStatus.active_jobs);
    if (Array.isArray(resStatus.recent_runs)) setRecentRuns(resStatus.recent_runs);

    // Handle debounced offline / recovery transition alerts
    const alerts = Array.isArray(resStatus.alerts) ? resStatus.alerts : [];
    if (seenAlertSeq.current < 0) {
      // Initial mount: record current max seq so historical alerts do not re-fire
      seenAlertSeq.current = alerts.reduce((m, a) => Math.max(m, Number(a.seq ?? 0)), 0);
    } else if (alerts.length > 0) {
      const fresh = alerts.filter((a) => Number(a.seq ?? 0) > seenAlertSeq.current);
      if (fresh.length > 0) {
        seenAlertSeq.current = fresh.reduce((m, a) => Math.max(m, Number(a.seq ?? 0)), seenAlertSeq.current);
        if (notifyEnabledRef.current) {
          setToasts((prev) => [...fresh, ...prev].slice(0, 5));
          for (const al of fresh) fireBrowserNotification(al);
        }
      }
    }
  };

  const fetchWithTimeout = (url: string, ms = 8000, init?: RequestInit) => {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), ms);
    return fetch(url, { cache: 'no-store', ...init, signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .finally(() => clearTimeout(tid));
  };

  const loadData = async (hours: string, forceSlow = false) => {
    if (inflight.current) return;
    inflight.current = true;
    if (!runners.length) setLoading(true);
    try {
      const slowDue = forceSlow || slowRange.current !== hours || Date.now() - lastSlowAt.current > 30_000;
      const [resStatus, resAnalyze, resJobs, resInsights] = await Promise.all([
        fetchWithTimeout('/dsh-runner-watcher/api/status', 5000),
        slowDue ? fetchWithTimeout(`/dsh-runner-watcher/api/analyze?hours=${hours}&summary=1`, 10000) : Promise.resolve(null),
        slowDue ? fetchWithTimeout(`/dsh-runner-watcher/api/jobs?hours=${hours}&latest=1`, 10000) : Promise.resolve(null),
        slowDue ? fetchWithTimeout(`/dsh-runner-watcher/api/insights?hours=${hours}`, 10000) : Promise.resolve(null),
      ]);

      if (resInsights?.totals) setInsights(resInsights as Insights);
      if (slowDue && resAnalyze && resJobs) {
        lastSlowAt.current = Date.now();
        slowRange.current = hours;
      }

      if (resStatus) {
        applyStatusPayload(resStatus as StatusPayload);
      } else {
        setError('状态接口无响应，显示的是上一次的数据');
      }

      if (!serverOrigin) {
        fetchWithTimeout('/dsh-runner-watcher/api/origin', 2000)
          .then((o: { origin?: string } | null) => {
            if (o?.origin) setServerOrigin(String(o.origin));
          })
          .catch(() => {});
      }

      if (resAnalyze) setAnalysis(resAnalyze as AnalysisData);
      if (resJobs?.jobs && Array.isArray(resJobs.jobs)) {
        const latestByRunner: Record<string, JobRecord> = {};
        for (const j of resJobs.jobs as JobRecord[]) {
          if (!latestByRunner[j.runner] && j.steps && j.steps.length > 0) {
            latestByRunner[j.runner] = j;
          }
        }
        setRecentJobs(latestByRunner);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '加载 Runner 状态失败');
    } finally {
      inflight.current = false;
      setLoading(false);
    }
  };

  const triggerManualRefresh = async (forceDiscovery: boolean) => {
    if (refreshing || rescanning) return;
    if (forceDiscovery) setRescanning(true);
    else setRefreshing(true);
    try {
      const updated = (await fetchWithTimeout('/dsh-runner-watcher/api/refresh', 20_000, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ forceDiscovery, includeExtraRepos: true }),
      })) as StatusPayload | null;
      if (updated) applyStatusPayload(updated);
      await loadData(range, true);
    } finally {
      setRefreshing(false);
      setRescanning(false);
    }
  };

  const toggleGroupMode = (next: GroupMode) => {
    setGroupMode(next);
    try {
      localStorage.setItem(LS_GROUP_MODE, next);
    } catch {
      /* ignore storage errors */
    }
  };

  const toggleNotify = () => {
    const next = !notifyEnabled;
    setNotifyEnabled(next);
    try {
      localStorage.setItem(LS_NOTIFY_ENABLED, next ? '1' : '0');
    } catch {
      /* ignore storage errors */
    }
    if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  };

  const visible = props.visible !== false;
  const hasActiveWork = activeJobs.length > 0 || runners.some(isRunnerBusy);

  useEffect(() => {
    if (!visible) return;
    loadData(range);
    const pollMs = hasActiveWork ? 5000 : 10_000;
    const timer = setInterval(() => loadData(range), pollMs);
    return () => clearInterval(timer);
  }, [range, visible, hasActiveWork]);

  // Smoothly tick elapsed time for active jobs every second while running
  useEffect(() => {
    if (!visible || !hasActiveWork) return;
    const tid = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tid);
  }, [visible, hasActiveWork]);

  const summary = computeSummary(runners, activeJobs);
  const grouped = groupRunners(runners, groupMode);

  const boardSrc = '/dsh-runner-watcher';
  const boardUrl = serverOrigin
    ? `${serverOrigin}/dsh-runner-watcher`
    : typeof window !== 'undefined'
      ? `${window.location.origin}/dsh-runner-watcher`
      : '/dsh-runner-watcher';

  const openBoard = () => {
    setCopied(false);
    setBoardNonce((n) => n + 1);
    setBoardOpen(true);
  };

  const copyBoardUrl = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(boardUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = boardUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const findMatchedActiveJob = (r: RunnerInfo): ActiveJobRecord | null => {
    const scopeFull = r.scope?.full_name?.toLowerCase();
    const runnerId = r.github?.id ?? r.identity?.agentId;
    const runnerName = r.github?.name ?? r.identity?.agentName ?? r.label;
    return (
      activeJobs.find((j) => {
        if (r.scope?.kind === 'repo' && scopeFull && j.repo_full_name.toLowerCase() !== scopeFull) {
          return false;
        }
        if (j.runner_id != null && runnerId != null && Number(j.runner_id) === Number(runnerId)) return true;
        if (j.runner_name && runnerName && j.runner_name === runnerName) return true;
        return false;
      }) ?? null
    );
  };

  return createElement(
    'div',
    { className: 'rw-root' },

    // 顶部状态头 + 操作栏（对齐 RunnerGuard）
    createElement(
      'div',
      { className: 'rw-toolbar' },
      createElement(
        'div',
        { className: 'rw-header-top' },
        createElement(
          'div',
          { className: `rw-headline rw-headline-${summary.tone}`, title: summary.headline },
          createElement('span', { className: `rw-tab-dot rw-tab-dot-${summary.tone}` }),
          summary.headline,
        ),
        createElement(
          'button',
          {
            type: 'button',
            className: 'rw-btn',
            title: '在当前面板内打开全量交互看板',
            onClick: openBoard,
          },
          '↗ 看板',
        ),
      ),

      // 账户 / 限额 / 更新时间元信息
      createElement(
        'div',
        { className: 'rw-meta-line' },
        accountLogin && createElement('span', null, `@${accountLogin}`),
        scannedRepoCount > 0 && createElement('span', null, `${scannedRepoCount} 仓库`),
        rateLimit && createElement('span', { title: rateLimit.reset_at ? `重置于 ${formatClock(rateLimit.reset_at)}` : undefined },
          `API ${rateLimit.remaining}/${rateLimit.limit}`,
        ),
        createElement('span', null, `更新 ${formatClock(updatedAt)}`),
        syncInfo?.mode === 'local-only' && createElement('span', null, '· 本地探针模式'),
      ),

      // RunnerGuard 核心操作条：立即刷新 / 重扫仓库 / 分组切换 / 离线通知
      createElement(
        'div',
        { className: 'rw-toolbar-row' },
        createElement(
          'button',
          {
            type: 'button',
            className: 'rw-btn',
            disabled: refreshing || rescanning,
            onClick: () => triggerManualRefresh(false),
            title: '立即刷新 Runner 状态与进行中任务',
          },
          refreshing ? '刷新中…' : '立即刷新',
        ),
        createElement(
          'button',
          {
            type: 'button',
            className: 'rw-btn',
            disabled: refreshing || rescanning,
            onClick: () => triggerManualRefresh(true),
            title: '清空 ETag 缓存并全量重新扫描仓库与组织 Runner',
          },
          rescanning ? '扫描中…' : '重新扫描',
        ),
        createElement(
          'div',
          { className: 'rw-seg', title: '切换 Runner 分组方式' },
          createElement(
            'button',
            {
              type: 'button',
              className: groupMode === 'byHost' ? 'rw-on' : '',
              onClick: () => toggleGroupMode('byHost'),
            },
            '按主机',
          ),
          createElement(
            'button',
            {
              type: 'button',
              className: groupMode === 'byRepo' ? 'rw-on' : '',
              onClick: () => toggleGroupMode('byRepo'),
            },
            '按仓库',
          ),
        ),
        createElement(
          'button',
          {
            type: 'button',
            className: `rw-btn ${notifyEnabled ? 'rw-btn-on' : ''}`,
            onClick: toggleNotify,
            title: '连续 2 次检测离线时提醒，恢复在线时通知',
            style: { marginLeft: 'auto' },
          },
          notifyEnabled ? '🔔 通知开' : '🔕 通知关',
        ),
      ),

      // RPS 窗口切换 + 全局摘要
      createElement(
        'div',
        { className: 'rw-toolbar-row' },
        createElement(
          'div',
          { className: 'rw-seg' },
          createElement('button', { type: 'button', className: range === '168' ? 'rw-on' : '', onClick: () => setRange('168') }, '7天'),
          createElement('button', { type: 'button', className: range === '720' ? 'rw-on' : '', onClick: () => setRange('720') }, '30天'),
          createElement('button', { type: 'button', className: range === '99999' ? 'rw-on' : '', onClick: () => setRange('99999') }, '全部'),
        ),
        analysis &&
          createElement(
            'div',
            { className: 'rw-meta-line', style: { marginLeft: 'auto' } },
            createElement('span', null, `构建 ${analysis.completed}`),
            createElement('span', null, `成功 ${(analysis.success_rate * 100).toFixed(1)}%`),
            analysis.rps && createElement('span', null, `RPS ${analysis.rps.score} (${analysis.rps.grade})`),
          ),
      ),
    ),

    // 主滚动区
    createElement(
      'div',
      { className: 'rw-scroll' },

      // 离线/恢复防抖告警吐司
      toasts.length > 0 &&
        createElement(
          'div',
          { className: 'rw-alert-list' },
          toasts.map((al) =>
            createElement(
              'div',
              { key: al.id, className: `rw-alert rw-alert-${al.kind}` },
              createElement(
                'span',
                null,
                al.kind === 'offline'
                  ? `⚠️ Runner 离线：${al.runner_name}${al.scope ? `（${al.scope}）` : ''} · ${formatClock(al.at)}`
                  : `✅ Runner 恢复在线：${al.runner_name}${al.scope ? `（${al.scope}）` : ''} · ${formatClock(al.at)}`,
              ),
              createElement(
                'button',
                {
                  type: 'button',
                  className: 'rw-alert-dismiss',
                  onClick: () => setToasts((prev) => prev.filter((x) => x.id !== al.id)),
                  title: '关闭提醒',
                },
                '✕',
              ),
            ),
          ),
        ),

      error && createElement('div', { className: 'rw-err-banner' }, error),
      syncInfo?.status_note && !error && createElement('div', { className: 'rw-note-banner' }, syncInfo.status_note),

      // 1) 独立置顶：进行中 / 排队中任务区
      activeJobs.length > 0 &&
        createElement(
          'div',
          { className: 'rw-active-section' },
          createElement(
            'div',
            { className: 'rw-active-head' },
            createElement('span', null, `进行中 / 排队中任务（${activeJobs.length}）`),
            createElement(
              'span',
              { className: 'rw-meta-line' },
              `${activeJobs.filter((j) => j.is_in_progress).length} 运行 · ${activeJobs.filter((j) => j.is_queued).length} 排队`,
            ),
          ),
          activeJobs.map((job) => createElement(ActiveJobCard, { key: job.id, job, nowMs })),
        ),

      // 2) 分组 Runner 列表（按主机 / 按仓库）
      grouped.map(([groupName, groupItems]) => {
        const onlineInGroup = groupItems.filter(isRunnerOnline).length;
        const countCls =
          onlineInGroup === groupItems.length
            ? 'rw-group-count-ok'
            : onlineInGroup > 0
              ? 'rw-group-count-warn'
              : 'rw-group-count-err';

        return createElement(
          'div',
          { key: groupName, className: 'rw-group' },
          createElement(
            'div',
            { className: 'rw-group-head' },
            createElement('span', null, groupName),
            createElement('span', { className: `rw-group-count ${countCls}` }, `${onlineInGroup}/${groupItems.length} 在线`),
          ),
          groupItems.map((r) => {
            const online = isRunnerOnline(r);
            const busy = isRunnerBusy(r);
            const matchedJob = findMatchedActiveJob(r);
            const runnerStats = analysis?.by_runner?.[r.label];
            const grade = runnerStats?.grade || 'none';
            const lastJob = recentJobs[r.label];
            const isExpanded = expandedRunner === r.id;

            const dotClass = !online ? 'rw-dot-offline' : busy || matchedJob ? 'rw-dot-active' : 'rw-dot-idle';
            const titleText = compactRunnerTitle(r, groupMode);
            const customLabels = r.custom_labels ?? [];
            const probeDisconnected = Boolean(r.probe?.configured && !r.probe.connected);
            const cJob = r.current_job;

            const pct =
              matchedJob?.progress_percent ??
              cJob?.progress_percent ??
              (cJob?.step_total ? Math.min(100, Math.round(((cJob.step_index ?? 0) / cJob.step_total) * 100)) : null);

            const stateLabel = !online
              ? '离线'
              : pct != null
                ? `${pct}%`
                : busy
                  ? '运行中'
                  : '空闲';
            const statePillCls = !online
              ? 'rw-pill-offline'
              : busy || matchedJob
                ? 'rw-pill-running'
                : 'rw-pill-green';

            const hasProbeTelemetry =
              (r.memory_current_bytes ?? 0) > 0 ||
              (r.memory_peak_bytes ?? 0) > 0 ||
              (r.cpu_usage_sec ?? 0) > 0 ||
              Boolean(r.unit);

            return createElement(
              'div',
              {
                key: r.id,
                className: `rw-card ${busy || matchedJob ? 'rw-card-running' : ''} ${!online ? 'rw-card-offline' : ''}`,
              },
              // 头部：状态点 + 精简标题 + 状态百分比/RPS 徽标
              createElement(
                'div',
                { className: 'rw-card-header' },
                createElement(
                  'div',
                  { className: 'rw-card-title', title: `${r.label}${r.identity?.agentId != null ? ` (#${r.identity.agentId})` : ''}` },
                  createElement('span', { className: `rw-status-dot ${dotClass}` }),
                  titleText,
                  probeDisconnected &&
                    createElement(
                      'span',
                      {
                        className: 'rw-tag-probe',
                        title: '已配置本地/SSH 探针但当前未连通（云端状态仍正常同步）',
                      },
                      '探针未连',
                    ),
                ),
                createElement(
                  'div',
                  { className: 'rw-card-right' },
                  createElement('span', { className: `rw-pill ${statePillCls}` }, stateLabel),
                  runnerStats &&
                    createElement(
                      'span',
                      { className: `rw-badge-rps rw-badge-${grade}` },
                      `${runnerStats.rps} ${runnerStats.grade}`,
                    ),
                ),
              ),

              // 仓库 / 自定义标签 chips
              createElement(
                'div',
                { className: 'rw-card-sub' },
                createElement(
                  'span',
                  { className: 'rw-card-sub-text', title: r.scope?.full_name || r.identity?.githubUrl || r.source || '' },
                  r.scope?.full_name || r.identity?.githubUrl?.replace(/^https?:\/\/github\.com\//, '') || r.source || '-',
                ),
                r.os && createElement('span', { style: { flex: 'none' } }, r.os),
              ),

              customLabels.length > 0 &&
                createElement(
                  'div',
                  { className: 'rw-label-row' },
                  customLabels.map((lbl) => createElement('span', { key: lbl, className: 'rw-label-chip' }, lbl)),
                ),

              // 该 Runner 当前运行任务的紧凑进度条
              (matchedJob || cJob) &&
                createElement(
                  'div',
                  { className: 'rw-job-box' },
                  createElement(
                    'div',
                    { className: 'rw-job-top' },
                    createElement('span', { className: 'rw-job-name' }, `▶ ${matchedJob?.job_name || cJob?.name || '运行中'}`),
                    (matchedJob?.html_url || cJob?.html_url || cJob?.run_url) &&
                      createElement(
                        'a',
                        {
                          className: 'rw-link',
                          href: matchedJob?.html_url || cJob?.html_url || cJob?.run_url || '#',
                          target: '_blank',
                          rel: 'noopener noreferrer',
                        },
                        '日志 ↗',
                      ),
                  ),
                  createElement(
                    'div',
                    { className: 'rw-progress-bar' },
                    createElement('div', { className: 'rw-progress-fill', style: { width: `${pct ?? 20}%` } }),
                  ),
                  (matchedJob?.current_step || cJob?.current_step) &&
                    createElement(
                      'div',
                      { className: 'rw-job-step' },
                      createElement('span', { className: 'rw-step-icon rw-step-run' }, '▶'),
                      createElement('span', null, matchedJob?.current_step || cJob?.current_step),
                    ),
                ),

              // 展开/收起详情触发行
              createElement(
                'div',
                {
                  className: 'rw-history-toggle',
                  onClick: () => setExpandedRunner(isExpanded ? null : r.id),
                },
                createElement(
                  'span',
                  null,
                  isExpanded
                    ? '收起详情 ▲'
                    : runnerStats
                      ? `详情 · ${runnerStats.count} 次构建 · p50 ${formatDuration(runnerStats.duration_p50)} ▼`
                      : '查看详情与快捷链接 ▼',
                ),
                r.identity?.agentId != null && createElement('span', null, `#${r.identity.agentId}`),
              ),

              // 展开后的完整详情：SSH/cgroup 探针指标 + RPS 四维 + Insights + 快捷链接 + 步骤明细
              isExpanded &&
                createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },

                  hasProbeTelemetry &&
                    createElement(
                      'div',
                      { className: 'rw-probe-strip' },
                      createElement(
                        'span',
                        null,
                        `内存 ${formatBytes(r.memory_current_bytes)} / 峰值 ${formatBytes(r.memory_peak_bytes)}`,
                      ),
                      (r.cpu_usage_sec ?? 0) > 0 &&
                        createElement('span', null, `CPU ${((r.cpu_usage_sec ?? 0) / 60).toFixed(1)}m`),
                      r.unit && createElement('span', { title: r.unit }, 'systemd'),
                      (r.work_bytes ?? 0) > 0 && createElement('span', null, `_work ${formatBytes(r.work_bytes)}`),
                    ),

                  runnerStats &&
                    createElement(
                      'div',
                      { className: 'rw-sparkline-wrap' },
                      createElement(
                        'div',
                        { className: 'rw-sparkline-row' },
                        createElement('span', null, '成功率 (Reliability)'),
                        createElement(
                          'span',
                          { style: { fontWeight: 600, color: runnerStats.success_rate >= 0.9 ? 'var(--rw-ok)' : 'var(--rw-warn)' } },
                          `${(runnerStats.success_rate * 100).toFixed(1)}%`,
                        ),
                      ),
                      createElement(
                        'div',
                        { className: 'rw-bar-track' },
                        createElement('div', { className: 'rw-bar-fill-ok', style: { width: `${runnerStats.success_rate * 100}%` } }),
                        createElement('div', { className: 'rw-bar-fill-fail', style: { width: `${(1 - runnerStats.success_rate) * 100}%` } }),
                      ),
                      createElement(
                        'div',
                        { className: 'rw-radar-strip' },
                        [
                          { label: '可靠', val: runnerStats.reliability ?? runnerStats.success_rate * 100 },
                          { label: '速度', val: runnerStats.speed_score ?? 60 },
                          { label: '效率', val: runnerStats.efficiency_avg ?? 65 },
                          { label: '稳定', val: runnerStats.stability ?? 95 },
                        ].map((dim) => {
                          const hPct = Math.min(100, Math.max(10, Math.round(dim.val)));
                          return createElement(
                            'div',
                            { key: dim.label, className: 'rw-radar-col', title: `${dim.label}: ${dim.val.toFixed(0)}分` },
                            createElement('span', { className: 'rw-radar-score' }, `${dim.val.toFixed(0)}`),
                            createElement(
                              'div',
                              { className: 'rw-radar-bar-bg' },
                              createElement('div', {
                                className: 'rw-radar-bar-val',
                                style: {
                                  height: `${hPct}%`,
                                  backgroundColor: hPct >= 80 ? 'var(--rw-ok)' : hPct >= 60 ? 'var(--rw-accent)' : 'var(--rw-warn)',
                                },
                              }),
                            ),
                            createElement('span', { className: 'rw-radar-label' }, dim.label),
                          );
                        }),
                      ),
                    ),

                  insights?.runners?.[r.label] &&
                    createElement(RunnerDetail, {
                      ins: insights.runners[r.label],
                      days: insights.days,
                      expanded: true,
                    }),

                  (matchedJob?.steps?.length || cJob?.steps?.length || lastJob?.steps?.length) &&
                    createElement(
                      'div',
                      { className: 'rw-history-list' },
                      (matchedJob?.steps || cJob?.steps || lastJob?.steps || []).map((st, idx) =>
                        createElement(StepRow, { key: `${st.name}-${idx}`, step: st }),
                      ),
                    ),

                  (r.scope?.runners_url || r.scope?.actions_url) &&
                    createElement(
                      'div',
                      { className: 'rw-quick-links' },
                      r.scope?.runners_url &&
                        createElement(
                          'a',
                          { className: 'rw-link', href: r.scope.runners_url, target: '_blank', rel: 'noopener noreferrer' },
                          'Runner 管理页 ↗',
                        ),
                      r.scope?.actions_url &&
                        createElement(
                          'a',
                          { className: 'rw-link', href: r.scope.actions_url, target: '_blank', rel: 'noopener noreferrer' },
                          '仓库 Actions ↗',
                        ),
                    ),
                ),
            );
          }),
        );
      }),

      runners.length === 0 &&
        !loading &&
        createElement(
          'div',
          { className: 'rw-empty' },
          '暂无 Runner。可通过 runner_watcher_add / runner_watcher_discover 接入，或配置 GITHUB_TOKEN / gh CLI 自动发现。',
        ),

      // 3) 最近任务（Recent Runs，跨仓库最新 15 条）
      recentRuns.length > 0 &&
        createElement(
          Section,
          { title: '最近任务（Recent Runs）', extra: `${recentRuns.length} 条`, defaultOpen: false },
          createElement(
            'div',
            { className: 'rw-runs-list' },
            recentRuns.map((run) => {
              const g = runGlyph(run);
              const rel = formatRelativeTime(run.updated_at ?? run.created_at, nowMs);
              return createElement(
                'a',
                {
                  key: run.id,
                  className: 'rw-run-row',
                  href: run.html_url || '#',
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  title: `${run.repo_full_name} · ${run.display_title} (#${run.run_number})`,
                },
                createElement(
                  'div',
                  { className: 'rw-run-main' },
                  createElement(
                    'div',
                    { className: 'rw-run-title' },
                    createElement('span', { className: `rw-step-icon ${g.cls}` }, g.icon),
                    `${run.repo_short_name} · ${run.workflow_name}`,
                  ),
                  createElement(
                    'div',
                    { className: 'rw-run-meta' },
                    createElement('span', null, `#${run.run_number}`),
                    createElement('span', null, run.head_branch),
                    run.duration_sec != null && createElement('span', null, formatDuration(run.duration_sec)),
                  ),
                ),
                createElement('span', { className: 'rw-run-right' }, `${rel} ↗`),
              );
            }),
          ),
        ),

      // 4) RPS 洞察（趋势 / 热力图 / 失败榜 / 慢步骤）
      insights &&
        insights.totals.count > 0 &&
        createElement(
          Section,
          {
            title: `RPS 洞察（${range === '168' ? '7 天' : range === '720' ? '30 天' : '全部'}）`,
            extra: `${insights.totals.count} 次`,
            defaultOpen: false,
          },
          createElement(Overview, {
            data: insights,
            rangeLabel: range === '168' ? '7 天' : range === '720' ? '30 天' : '全部',
          }),
        ),
    ),

    // 内嵌全量 HTML 看板浮层
    boardOpen &&
      createElement(
        'div',
        { className: 'rw-board-overlay' },
        createElement(
          'div',
          { className: 'rw-board-head' },
          createElement('span', { className: 'rw-board-title' }, '完整看板'),
          createElement('span', { className: 'rw-board-url', title: boardUrl }, boardUrl),
          createElement('button', { type: 'button', className: 'rw-btn', onClick: copyBoardUrl }, copied ? '已复制' : '复制链接'),
          createElement(
            'button',
            { type: 'button', className: 'rw-btn', onClick: () => setBoardNonce((n) => n + 1), title: '重新载入看板' },
            '重载',
          ),
          createElement(
            'button',
            { type: 'button', className: 'rw-btn rw-btn-close', onClick: () => setBoardOpen(false), title: '关闭看板' },
            '✕ 关闭',
          ),
        ),
        createElement('iframe', {
          key: boardNonce,
          className: 'rw-board-frame',
          src: `${boardSrc}?embed=1&_=${boardNonce}`,
          title: 'Runner Watcher 完整看板',
        }),
      ),
  );
}
