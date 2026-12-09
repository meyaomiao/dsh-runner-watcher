import {
  createElement as h,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import { AlertsDrawer } from './alerts-drawer.tsx';
import { markAppVisible, publishBadgeFromStatus } from './badge-store.ts';
import { Overview, RunnerDetail, Section, StepTimeline, type Insights } from './charts.tsx';
import {
  IconAlert,
  IconBell,
  IconBellOff,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconChevronRight,
  IconClock,
  IconCopy,
  IconExternalLink,
  IconLink,
  IconPlay,
  IconRefresh,
  IconRotate,
  IconScan,
  IconSearch,
  IconSettings,
  IconSkip,
  IconStop,
  IconTerminal,
  IconTrash,
  IconX,
} from './icons.tsx';
import { ConfirmActionButton, OpsDrawer } from './ops-drawer.tsx';
import { ensureStyles } from './styles.ts';
import {
  alertMessage,
  alertSeverity,
  compactRunnerTitle,
  computeSummary,
  filterRunners,
  findMatchedActiveJob,
  formatBytes,
  formatClock,
  formatDuration,
  formatRelativeTime,
  groupRunners,
  isGithubOnlyRunner,
  isRunnerBusy,
  isRunnerOnline,
  toggleSetItem,
  type ActiveJobRecord,
  type AlertRecord,
  type AnalysisData,
  type GroupMode,
  type JobRecord,
  type RateLimitInfo,
  type RecentRunRecord,
  type RunnerCleanWorkResponse,
  type RunnerInfo,
  type RunnerLogsResponse,
  type RunnerRestartResponse,
  type RunnerTroubleshootResponse,
  type StatusFilter,
  type StatusPayload,
  type StepInfo,
  type SyncInfo,
  type TimeRange,
} from './types.ts';

const LS_GROUP_MODE = 'dsh-runner-watcher.groupMode';
const LS_NOTIFY_ENABLED = 'dsh-runner-watcher.notificationsEnabled';
const LS_COLLAPSED_GROUPS = 'dsh-runner-watcher.collapsedGroups';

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

function readStoredCollapsedGroups(): Set<string> {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_COLLAPSED_GROUPS) : null;
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

function saveCollapsedGroups(set: ReadonlySet<string>): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LS_COLLAPSED_GROUPS, JSON.stringify([...set]));
    }
  } catch {
    /* ignore storage errors */
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    if (typeof document !== 'undefined') {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    }
    return false;
  } catch {
    return false;
  }
}

function detectActiveTheme(rootEl: HTMLElement | null): 'light' | 'dark' {
  if (typeof document !== 'undefined') {
    const tagged = rootEl?.closest('[data-theme]') ?? document.documentElement;
    const attr = tagged?.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
    if (rootEl?.closest('.light, .theme-light') || document.documentElement.classList.contains('light')) return 'light';
    if (rootEl?.closest('.dark, .theme-dark') || document.documentElement.classList.contains('dark')) return 'dark';
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

function stepVisual(step: StepInfo): { icon: ReactNode; cls: string } {
  const st = String(step.state ?? '').toLowerCase();
  const res = String(step.result ?? '').toLowerCase();
  if (st === 'in_progress') return { icon: h(IconPlay, { size: 10 }), cls: 'rw-step-run' };
  if (st === 'failed' || res === 'failed' || res === 'failure') return { icon: h(IconX, { size: 11 }), cls: 'rw-step-fail' };
  if (st === 'skipped' || res === 'skipped') return { icon: h(IconSkip, { size: 11 }), cls: 'rw-step-skip' };
  if (st === 'cancelled' || res === 'cancelled' || res === 'canceled') return { icon: h(IconStop, { size: 10 }), cls: 'rw-step-skip' };
  if (st === 'completed' || res === 'succeeded' || res === 'success') return { icon: h(IconCheck, { size: 11 }), cls: 'rw-step-ok' };
  if (step.result == null && !st) return { icon: h(IconPlay, { size: 10 }), cls: 'rw-step-run' };
  return { icon: h(IconClock, { size: 11 }), cls: 'rw-step-skip' };
}

function runVisual(run: RecentRunRecord): { icon: ReactNode; cls: string } {
  if (run.is_active) {
    return run.status === 'in_progress'
      ? { icon: h(IconPlay, { size: 10 }), cls: 'rw-step-run' }
      : { icon: h(IconClock, { size: 11 }), cls: 'rw-step-queued' };
  }
  switch (run.conclusion) {
    case 'success':
      return { icon: h(IconCheck, { size: 11 }), cls: 'rw-step-ok' };
    case 'failure':
    case 'timed_out':
      return { icon: h(IconX, { size: 11 }), cls: 'rw-step-fail' };
    case 'cancelled':
      return { icon: h(IconStop, { size: 10 }), cls: 'rw-step-skip' };
    case 'skipped':
      return { icon: h(IconSkip, { size: 11 }), cls: 'rw-step-skip' };
    default:
      return { icon: h(IconClock, { size: 11 }), cls: 'rw-step-skip' };
  }
}

function StepRow(props: { step: StepInfo }): ReactNode {
  const { step } = props;
  const { icon, cls } = stepVisual(step);
  const running = step.state === 'in_progress';
  const dur = step.duration_sec != null ? formatDuration(step.duration_sec) : running ? '运行中' : '';

  return h(
    'div',
    { className: 'rw-history-row' },
    h(
      'span',
      { className: 'rw-step-name', title: step.name },
      h('span', { className: `rw-step-icon ${cls}` }, icon),
      step.name,
    ),
    h('span', { className: 'rw-step-dur' }, dur),
  );
}

/**
 * Localized 1Hz elapsed ticker lives strictly inside ActiveJobCard so running jobs
 * never force RunnerWatcherApp or unrelated runner cards to re-render every second.
 */
function ActiveJobCard(props: {
  job: ActiveJobRecord;
  visible: boolean;
  onCancelRun: (repo: string, runId: number) => Promise<void>;
}): ReactNode {
  const { job, visible, onCancelRun } = props;
  const [stepsOpen, setStepsOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const startMs = Date.parse(job.started_at ?? job.created_at ?? '');
  const shouldTick = visible && !job.completed_at && Number.isFinite(startMs);

  useEffect(() => {
    if (!shouldTick) return;
    setNowMs(Date.now());
    const tid = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tid);
  }, [shouldTick]);

  const liveElapsed =
    Number.isFinite(startMs) && !job.completed_at
      ? Math.max(0, Math.round((nowMs - startMs) / 1000))
      : job.elapsed_sec;

  const rightBadge = job.is_queued
    ? liveElapsed != null
      ? `排队 ${formatDuration(liveElapsed)}`
      : '排队中'
    : `${job.progress_percent}%${liveElapsed != null ? ` · ${formatDuration(liveElapsed)}` : ''}`;

  const runnerText = job.runner_name || (job.is_self_hosted ? '等待自托管 Runner' : 'GitHub 托管');

  return h(
    'div',
    { className: `rw-active-card ${job.is_queued ? 'rw-active-queued' : ''}` },
    h(
      'div',
      { className: 'rw-active-top' },
      h(
        'div',
        { className: 'rw-active-title', title: `${job.repo_full_name} / ${job.job_name}` },
        h('span', { className: `rw-status-dot ${job.is_queued ? 'rw-dot-queued' : 'rw-dot-active'}` }),
        `${job.repo_short_name} / ${job.job_name}`,
      ),
      h(
        'span',
        { className: `rw-pill ${job.is_queued ? 'rw-pill-queued' : 'rw-pill-running'}` },
        rightBadge,
      ),
    ),
    h(
      'div',
      { className: 'rw-active-sub' },
      h(
        'span',
        { className: job.is_self_hosted ? 'rw-chip-self' : 'rw-chip-hosted' },
        job.is_self_hosted ? '自托管' : 'GitHub 托管',
      ),
      h('span', null, `${job.workflow_name} #${job.run_number}`),
      job.head_branch && h('span', null, job.head_branch),
      h('span', null, runnerText),
      h(
        'div',
        { className: 'rw-active-actions' },
        job.repo_full_name &&
          job.run_id != null &&
          h(ConfirmActionButton, {
            label: '取消',
            confirmLabel: '确认取消',
            busyLabel: '取消中…',
            icon: h(IconStop, { size: 10 }),
            variant: 'danger',
            size: 'xs',
            testId: `rw-active-cancel-${job.id}`,
            onConfirm: () => onCancelRun(job.repo_full_name, job.run_id!),
          }),
        job.html_url &&
          h(
            'a',
            {
              className: 'rw-link',
              href: job.html_url,
              target: '_blank',
              rel: 'noopener noreferrer',
            },
            '日志',
            h(IconExternalLink, { size: 11 }),
          ),
      ),
    ),
    h(
      'div',
      { className: 'rw-progress-bar' },
      h('div', {
        className: `rw-progress-fill ${job.is_queued ? 'rw-progress-queued' : ''}`,
        style: { width: `${job.is_queued ? 15 : job.progress_percent}%` },
      }),
    ),
    job.steps.length > 1 && h(StepTimeline, { steps: job.steps, current: job.current_step }),
    job.current_step &&
      h(
        'div',
        { className: 'rw-job-step' },
        h('span', { className: 'rw-step-icon rw-step-run' }, h(IconPlay, { size: 10 })),
        h('span', { style: { fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' } }, job.current_step),
      ),
    job.steps.length > 0 &&
      h(
        'div',
        null,
        h(
          'button',
          {
            type: 'button',
            className: 'rw-history-toggle',
            'aria-expanded': stepsOpen,
            onClick: () => setStepsOpen((v) => !v),
          },
          h(
            'span',
            { className: 'rw-history-toggle-left' },
            stepsOpen ? h(IconChevronDown, { size: 11 }) : h(IconChevronRight, { size: 11 }),
            stepsOpen
              ? `收起步骤明细 (${job.step_index}/${job.step_total})`
              : `展开步骤明细 (${job.step_index}/${job.step_total})`,
          ),
        ),
        stepsOpen &&
          h(
            'div',
            { className: 'rw-history-list' },
            job.steps.map((st, idx) => h(StepRow, { key: `${st.number ?? idx}-${st.name}`, step: st })),
          ),
      ),
  );
}

/** Inline monospace log viewer & ops control bar for an expanded Runner card. */
function RunnerOpsBar(props: {
  runner: RunnerInfo;
  busy: boolean;
  onBindProbe: (r: RunnerInfo) => void;
  onActionDone: () => void;
}): ReactNode {
  const { runner, busy, onBindProbe, onActionDone } = props;
  const githubOnly = isGithubOnlyRunner(runner);

  const [logsOpen, setLogsOpen] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsData, setLogsData] = useState<RunnerLogsResponse | null>(null);
  const [activeLogTab, setActiveLogTab] = useState(0);
  const [logsCopied, setLogsCopied] = useState(false);

  const [troubleshootBusy, setTroubleshootBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const fetchLogs = async () => {
    setLogsLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/dsh-runner-watcher/api/runners/logs?id=${encodeURIComponent(runner.id)}&lines=120`,
        { cache: 'no-store' },
      );
      const data = (await res.json().catch(() => ({}))) as RunnerLogsResponse;
      if (!res.ok) throw new Error(data?.error || `读取日志失败 (${res.status})`);
      setLogsData(data);
      setActiveLogTab(0);
      setLogsOpen(true);
    } catch (e: unknown) {
      setFeedback({ ok: false, text: e instanceof Error ? e.message : '读取日志失败' });
    } finally {
      setLogsLoading(false);
    }
  };

  const handleToggleLogs = () => {
    if (logsOpen) {
      setLogsOpen(false);
      return;
    }
    void fetchLogs();
  };

  const handleRestart = async () => {
    setFeedback(null);
    try {
      const res = await fetch('/dsh-runner-watcher/api/runners/restart', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: runner.id }),
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => ({}))) as RunnerRestartResponse;
      if (!res.ok) throw new Error(data?.error || `重启失败 (${res.status})`);
      setFeedback({
        ok: true,
        text: `已触发重启${data.method ? ` (${data.method})` : ''}`,
      });
      onActionDone();
    } catch (e: unknown) {
      setFeedback({ ok: false, text: e instanceof Error ? e.message : '重启失败' });
    }
  };

  const handleCleanWork = async () => {
    setFeedback(null);
    try {
      const res = await fetch('/dsh-runner-watcher/api/runners/clean-work', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: runner.id }),
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => ({}))) as RunnerCleanWorkResponse;
      if (!res.ok) throw new Error(data?.error || `清理失败 (${res.status})`);
      setFeedback({
        ok: true,
        text: `清理 _work 完成，释放 ${formatBytes(data.freedBytes)}`,
      });
      onActionDone();
    } catch (e: unknown) {
      setFeedback({ ok: false, text: e instanceof Error ? e.message : '清理 _work 失败' });
    }
  };

  const handleTroubleshoot = async () => {
    if (troubleshootBusy) return;
    setTroubleshootBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/dsh-runner-watcher/api/runners/troubleshoot?id=${encodeURIComponent(runner.id)}`,
        { cache: 'no-store' },
      );
      const data = (await res.json().catch(() => ({}))) as RunnerTroubleshootResponse;
      if (!res.ok) throw new Error(data?.error || `生成排障摘要失败 (${res.status})`);
      const ok = await copyText(data.aiSummary || '');
      setFeedback({
        ok,
        text: ok ? '已复制排障摘要到剪贴板，可直接粘贴给 AI' : '已获取排障摘要，但剪贴板写入失败',
      });
    } catch (e: unknown) {
      setFeedback({ ok: false, text: e instanceof Error ? e.message : '获取排障摘要失败' });
    } finally {
      setTroubleshootBusy(false);
    }
  };

  if (githubOnly) {
    return h(
      'div',
      { className: 'rw-ops-bar' },
      h('span', { className: 'rw-ops-hint' }, '仅云端状态 · 绑定探针后支持日志、重启与清理 _work'),
      h(
        'button',
        {
          type: 'button',
          className: 'rw-btn rw-btn-xs rw-btn-primary',
          'data-testid': `rw-bind-probe-${runner.id}`,
          onClick: () => onBindProbe(runner),
        },
        h(IconLink, { size: 11 }),
        '绑定探针',
      ),
    );
  }

  const currentFile = logsData?.files?.[activeLogTab] ?? logsData?.files?.[0] ?? null;

  return h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
    h(
      'div',
      { className: 'rw-ops-bar' },
      h(
        'button',
        {
          type: 'button',
          className: `rw-btn rw-btn-xs ${logsOpen ? 'rw-btn-on' : ''}`,
          disabled: logsLoading,
          'data-testid': `rw-runner-logs-${runner.id}`,
          onClick: handleToggleLogs,
        },
        h(IconTerminal, { size: 11 }),
        logsLoading ? '读取中…' : logsOpen ? '收起日志' : '日志',
      ),
      h(ConfirmActionButton, {
        label: '重启',
        confirmLabel: '确认重启',
        busyLabel: '重启中…',
        icon: h(IconRotate, { size: 11 }),
        variant: 'warn',
        size: 'xs',
        testId: `rw-runner-restart-${runner.id}`,
        onConfirm: handleRestart,
      }),
      h(ConfirmActionButton, {
        label: '清理 _work',
        confirmLabel: '确认清理',
        busyLabel: '清理中…',
        icon: h(IconTrash, { size: 11 }),
        variant: 'danger',
        size: 'xs',
        disabled: busy,
        title: busy ? '任务运行中，禁止清理 _work' : '清理 runner _work 目录（默认保留 _tool）',
        testId: `rw-runner-clean-${runner.id}`,
        onConfirm: handleCleanWork,
      }),
      h(
        'button',
        {
          type: 'button',
          className: 'rw-btn rw-btn-xs',
          disabled: troubleshootBusy,
          'data-testid': `rw-runner-ai-${runner.id}`,
          onClick: handleTroubleshoot,
        },
        h(IconCopy, { size: 11 }),
        troubleshootBusy ? '收集中…' : '复制排障给 AI',
      ),
    ),
    feedback &&
      h(
        'div',
        { className: `rw-action-feedback ${feedback.ok ? 'rw-action-feedback-ok' : 'rw-action-feedback-err'}` },
        feedback.text,
      ),
    logsOpen &&
      logsData &&
      h(
        'div',
        { className: 'rw-log-box', 'data-testid': `rw-log-viewer-${runner.id}` },
        h(
          'div',
          { className: 'rw-log-head' },
          h(
            'div',
            { className: 'rw-log-tabs' },
            (logsData.files ?? []).map((f, idx) =>
              h(
                'button',
                {
                  key: `${f.kind}-${f.name}`,
                  type: 'button',
                  className: `rw-btn rw-btn-xs ${idx === activeLogTab ? 'rw-btn-on' : ''}`,
                  onClick: () => setActiveLogTab(idx),
                },
                f.kind === 'worker' ? `Worker (${f.lines.length})` : `Listener (${f.lines.length})`,
              ),
            ),
            logsData.truncated && h('span', { className: 'rw-pill' }, '已截断'),
          ),
          h(
            'div',
            { style: { display: 'inline-flex', gap: '4px' } },
            currentFile &&
              h(
                'button',
                {
                  type: 'button',
                  className: 'rw-btn rw-btn-xs',
                  onClick: async () => {
                    const ok = await copyText(currentFile.lines.join('\n'));
                    setLogsCopied(ok);
                  },
                },
                logsCopied ? '已复制' : '复制',
              ),
            h(
              'button',
              {
                type: 'button',
                className: 'rw-btn rw-btn-xs rw-btn-icon',
                disabled: logsLoading,
                title: '刷新日志',
                onClick: () => void fetchLogs(),
              },
              h(IconRefresh, { size: 11 }),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'rw-btn rw-btn-xs rw-btn-icon',
                title: '关闭日志',
                onClick: () => setLogsOpen(false),
              },
              h(IconX, { size: 11 }),
            ),
          ),
        ),
        currentFile
          ? h(
              'pre',
              { className: 'rw-log-pre' },
              `${currentFile.name}\n${currentFile.lines.join('\n') || '(空日志)'}`,
            )
          : h('div', { className: 'rw-empty' }, '暂无 _diag 日志文件'),
      ),
  );
}

export function RunnerWatcherApp(props: { visible?: boolean }): ReactNode {
  ensureStyles();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [range, setRange] = useState<TimeRange>('168');
  const [groupMode, setGroupMode] = useState<GroupMode>(() => readStoredGroupMode());
  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(() => readStoredNotify());

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => readStoredCollapsedGroups());
  const [expandedRunners, setExpandedRunners] = useState<Set<string>>(() => new Set());

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [rescanning, setRescanning] = useState(false);

  const [runners, setRunners] = useState<RunnerInfo[]>([]);
  const [activeJobs, setActiveJobs] = useState<ActiveJobRecord[]>([]);
  const [recentRuns, setRecentRuns] = useState<RecentRunRecord[]>([]);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [accountLogin, setAccountLogin] = useState<string | null>(null);
  const [scannedRepoCount, setScannedRepoCount] = useState<number>(0);
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);
  const [syncInfo, setSyncInfo] = useState<SyncInfo | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<AlertRecord[]>([]);
  const [actionBanner, setActionBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [recentJobs, setRecentJobs] = useState<Record<string, JobRecord>>({});
  const [insights, setInsights] = useState<Insights | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [alertsOpen, setAlertsOpen] = useState(false);
  const [opsOpen, setOpsOpen] = useState(false);
  const [opsTab, setOpsTab] = useState<'registry' | 'settings'>('registry');
  const [bindTarget, setBindTarget] = useState<{ id: string; label: string } | null>(null);

  const [boardOpen, setBoardOpen] = useState(false);
  const [boardNonce, setBoardNonce] = useState(0);
  const [boardTheme, setBoardTheme] = useState<'light' | 'dark'>('dark');
  const [copied, setCopied] = useState(false);
  const [serverOrigin, setServerOrigin] = useState<string | null>(null);

  // Lightweight 30s ticker for relative timestamps (NOT 1Hz!)
  const [relNowMs, setRelNowMs] = useState<number>(() => Date.now());

  const inflight = useRef(false);
  const slowInflight = useRef(false);
  const lastSlowAt = useRef(0);
  const slowRange = useRef<string | null>(null);
  const seenAlertSeq = useRef<number>(-1);
  const notifyEnabledRef = useRef<boolean>(notifyEnabled);
  notifyEnabledRef.current = notifyEnabled;

  const fireBrowserNotification = (alert: AlertRecord) => {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission !== 'granted') return;
    const title = alert.kind === 'recovered' ? 'Runner 恢复在线' : 'GitHub Runner 告警';
    const body = alertMessage(alert);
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

    if (Array.isArray(resStatus.alerts)) {
      const incoming = resStatus.alerts;
      setAlerts(incoming);
      if (seenAlertSeq.current < 0) {
        seenAlertSeq.current = incoming.reduce((m, a) => Math.max(m, Number(a.seq ?? 0)), 0);
      } else if (incoming.length > 0) {
        const fresh = incoming.filter((a) => Number(a.seq ?? 0) > seenAlertSeq.current);
        if (fresh.length > 0) {
          seenAlertSeq.current = fresh.reduce((m, a) => Math.max(m, Number(a.seq ?? 0)), seenAlertSeq.current);
          if (notifyEnabledRef.current) {
            setToasts((prev) => [...fresh, ...prev].slice(0, 5));
            for (const al of fresh) fireBrowserNotification(al);
          }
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

  const loadSlowAnalytics = async (hours: string, force = false) => {
    const slowDue = force || slowRange.current !== hours || Date.now() - lastSlowAt.current > 30_000;
    if (!slowDue || slowInflight.current) return;
    slowInflight.current = true;
    try {
      const [resAnalyze, resJobs, resInsights] = await Promise.all([
        fetchWithTimeout(`/dsh-runner-watcher/api/analyze?hours=${hours}&summary=1`, 10_000),
        fetchWithTimeout(`/dsh-runner-watcher/api/jobs?hours=${hours}&latest=1`, 10_000),
        fetchWithTimeout(`/dsh-runner-watcher/api/insights?hours=${hours}`, 10_000),
      ]);
      if (resInsights?.totals) setInsights(resInsights as Insights);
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
      if (resAnalyze || resJobs || resInsights) {
        lastSlowAt.current = Date.now();
        slowRange.current = hours;
      }
    } finally {
      slowInflight.current = false;
    }
  };

  const loadData = async (hours: string, forceSlow = false) => {
    if (inflight.current) return;
    inflight.current = true;
    if (!runners.length) setLoading(true);
    try {
      const [resStatus] = await Promise.all([
        fetchWithTimeout('/dsh-runner-watcher/api/status', 5000),
        loadSlowAnalytics(hours, forceSlow),
      ]);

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
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '加载 Runner 状态失败');
    } finally {
      inflight.current = false;
      setLoading(false);
    }
  };

  /**
   * Apply POST /api/refresh response directly without double-fetching /api/status.
   * Only refresh slow analytics endpoints if their 30s window is due.
   */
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
      if (updated) {
        applyStatusPayload(updated);
        await loadSlowAnalytics(range, false);
      } else {
        setError('手动刷新失败，请稍后重试');
      }
    } finally {
      setRefreshing(false);
      setRescanning(false);
    }
  };

  const handleCancelRun = async (repo: string, runId: number) => {
    setActionBanner(null);
    try {
      const res = await fetch('/dsh-runner-watcher/api/actions/cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ repo, runId }),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `取消失败 (${res.status})`);
      setActionBanner({ ok: true, text: `已请求取消 ${repo} #${runId}` });
      await loadData(range, false);
    } catch (e: unknown) {
      setActionBanner({ ok: false, text: e instanceof Error ? e.message : '取消任务失败' });
    }
  };

  const handleRerun = async (repo: string, runId: number, failedOnly: boolean) => {
    setActionBanner(null);
    try {
      const res = await fetch('/dsh-runner-watcher/api/actions/rerun', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ repo, runId, failedOnly }),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `重跑失败 (${res.status})`);
      setActionBanner({
        ok: true,
        text: failedOnly ? `已触发重跑失败任务 (${repo} #${runId})` : `已触发重跑 (${repo} #${runId})`,
      });
      await loadData(range, false);
    } catch (e: unknown) {
      setActionBanner({ ok: false, text: e instanceof Error ? e.message : '重跑任务失败' });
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

  const handleToggleGroupCollapse = (groupName: string) => {
    const next = toggleSetItem(collapsedGroups, groupName);
    setCollapsedGroups(next);
    saveCollapsedGroups(next);
  };

  const handleToggleRunnerExpand = (runnerId: string) => {
    setExpandedRunners((prev) => toggleSetItem(prev, runnerId));
  };

  const handleBindProbe = (r: RunnerInfo) => {
    setBindTarget({ id: r.id, label: r.label });
    setOpsTab('registry');
    setOpsOpen(true);
  };

  const visible = props.visible !== false;
  const hasActiveWork = activeJobs.length > 0 || runners.some(isRunnerBusy);

  // Coordinate visibility with background 60s badge heartbeat
  useEffect(() => {
    if (!visible) return;
    return markAppVisible();
  }, [visible]);

  // Initial fetch on tab open or range change (no extra fetch when adaptive poll cadence switches)
  useEffect(() => {
    if (!visible) return;
    void loadData(range);
  }, [range, visible]);

  // Adaptive polling interval (5s while active jobs running, 10s when idle)
  useEffect(() => {
    if (!visible) return;
    const pollMs = hasActiveWork ? 5000 : 10_000;
    const timer = setInterval(() => {
      void loadData(range);
    }, pollMs);
    return () => clearInterval(timer);
  }, [range, visible, hasActiveWork]);

  // Lightweight 30s ticker for relative timestamps (only when visible)
  useEffect(() => {
    if (!visible) return;
    const tid = setInterval(() => setRelNowMs(Date.now()), 30_000);
    return () => clearInterval(tid);
  }, [visible]);

  const summary = useMemo(() => computeSummary(runners, activeJobs), [runners, activeJobs]);
  const runningRunnerCount = useMemo(
    () => runners.filter((r) => isRunnerBusy(r) || Boolean(findMatchedActiveJob(r, activeJobs))).length,
    [runners, activeJobs],
  );
  const filteredRunners = useMemo(
    () => filterRunners(runners, searchQuery, statusFilter, activeJobs),
    [runners, searchQuery, statusFilter, activeJobs],
  );
  const grouped = useMemo(() => groupRunners(filteredRunners, groupMode), [filteredRunners, groupMode]);

  const topAlertSeverity = useMemo(() => {
    if (alerts.some((a) => alertSeverity(a) === 'error')) return 'error';
    if (alerts.some((a) => alertSeverity(a) === 'warn')) return 'warn';
    if (alerts.length > 0) return 'info';
    return 'none';
  }, [alerts]);

  const boardSrc = '/dsh-runner-watcher';
  const boardUrl = serverOrigin
    ? `${serverOrigin}/dsh-runner-watcher`
    : typeof window !== 'undefined'
      ? `${window.location.origin}/dsh-runner-watcher`
      : '/dsh-runner-watcher';

  const openBoard = () => {
    setCopied(false);
    setBoardTheme(detectActiveTheme(rootRef.current));
    setBoardNonce((n) => n + 1);
    setBoardOpen(true);
  };

  const copyBoardUrl = async () => {
    setCopied(await copyText(boardUrl));
  };

  return h(
    'div',
    { className: 'rw-root', ref: rootRef },

    // 顶部紧凑状态头 + 操作栏 + 搜索筛选
    h(
      'div',
      { className: 'rw-toolbar' },
      h(
        'div',
        { className: 'rw-header-top' },
        h(
          'div',
          { className: `rw-headline rw-headline-${summary.tone}`, title: summary.headline },
          h('span', { className: `rw-tab-dot rw-tab-dot-${summary.tone}` }),
          h('span', { className: 'rw-headline-text' }, summary.headline),
        ),
        h(
          'div',
          { className: 'rw-header-actions' },
          h(
            'button',
            {
              type: 'button',
              className: `rw-alert-pill ${topAlertSeverity !== 'none' ? `rw-alert-pill-${topAlertSeverity}` : ''}`,
              title: `查看告警历史 (${alerts.length})`,
              'aria-label': `查看告警历史 (${alerts.length})`,
              'data-testid': 'rw-alerts-btn',
              onClick: () => setAlertsOpen(true),
            },
            h(IconAlert, { size: 11 }),
            String(alerts.length),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'rw-btn rw-btn-xs rw-btn-icon',
              title: 'Runner 接入、发现与告警配置',
              'aria-label': 'Runner 接入与配置',
              'data-testid': 'rw-ops-btn',
              onClick: () => {
                setBindTarget(null);
                setOpsTab('registry');
                setOpsOpen(true);
              },
            },
            h(IconSettings, { size: 12 }),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'rw-btn rw-btn-xs',
              title: '在当前面板内打开全量交互看板',
              'data-testid': 'rw-board-btn',
              onClick: openBoard,
            },
            h(IconExternalLink, { size: 11 }),
            '看板',
          ),
        ),
      ),

      // 账户 / 限额 / 更新时间元信息
      h(
        'div',
        { className: 'rw-meta-line' },
        accountLogin && h('span', null, `@${accountLogin}`),
        scannedRepoCount > 0 && h('span', null, `${scannedRepoCount} 仓库`),
        rateLimit &&
          h(
            'span',
            { title: rateLimit.reset_at ? `重置于 ${formatClock(rateLimit.reset_at)}` : undefined },
            `API ${rateLimit.remaining}/${rateLimit.limit}`,
          ),
        h('span', null, `更新 ${formatClock(updatedAt)}`),
        syncInfo?.mode === 'local-only' && h('span', null, '· 本地探针模式'),
      ),

      // 核心操作条：刷新 / 重扫 / 分组 / 通知开关
      h(
        'div',
        { className: 'rw-toolbar-row' },
        h(
          'button',
          {
            type: 'button',
            className: 'rw-btn rw-btn-xs',
            disabled: refreshing || rescanning,
            onClick: () => void triggerManualRefresh(false),
            title: '立即刷新 Runner 状态与进行中任务',
            'data-testid': 'rw-refresh-btn',
          },
          h(IconRefresh, { size: 11 }),
          refreshing ? '刷新中…' : '刷新',
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'rw-btn rw-btn-xs',
            disabled: refreshing || rescanning,
            onClick: () => void triggerManualRefresh(true),
            title: '清空 ETag 缓存并全量重新扫描仓库与组织 Runner',
          },
          h(IconScan, { size: 11 }),
          rescanning ? '扫描中…' : '重扫',
        ),
        h(
          'div',
          { className: 'rw-seg', title: '切换 Runner 分组方式' },
          h(
            'button',
            {
              type: 'button',
              className: groupMode === 'byHost' ? 'rw-on' : '',
              onClick: () => toggleGroupMode('byHost'),
            },
            '按主机',
          ),
          h(
            'button',
            {
              type: 'button',
              className: groupMode === 'byRepo' ? 'rw-on' : '',
              onClick: () => toggleGroupMode('byRepo'),
            },
            '按仓库',
          ),
        ),
        h(
          'button',
          {
            type: 'button',
            className: `rw-btn rw-btn-xs ${notifyEnabled ? 'rw-btn-on' : ''}`,
            onClick: toggleNotify,
            title: '连续 2 次检测离线时提醒，恢复在线时通知',
            style: { marginLeft: 'auto' },
          },
          notifyEnabled ? h(IconBell, { size: 11 }) : h(IconBellOff, { size: 11 }),
          notifyEnabled ? '通知开' : '通知关',
        ),
      ),

      // RPS 窗口切换 + 全局摘要
      h(
        'div',
        { className: 'rw-toolbar-row' },
        h(
          'div',
          { className: 'rw-seg' },
          h('button', { type: 'button', className: range === '168' ? 'rw-on' : '', onClick: () => setRange('168') }, '7天'),
          h('button', { type: 'button', className: range === '720' ? 'rw-on' : '', onClick: () => setRange('720') }, '30天'),
          h('button', { type: 'button', className: range === '99999' ? 'rw-on' : '', onClick: () => setRange('99999') }, '全部'),
        ),
        analysis &&
          h(
            'div',
            { className: 'rw-meta-line', style: { marginLeft: 'auto' } },
            h('span', null, `构建 ${analysis.completed}`),
            h('span', null, `成功 ${(analysis.success_rate * 100).toFixed(1)}%`),
            analysis.rps && h('span', null, `RPS ${analysis.rps.score} (${analysis.rps.grade})`),
          ),
      ),

      // 搜索框 + 状态快捷筛选
      h(
        'div',
        { className: 'rw-filter-bar' },
        h(
          'div',
          { className: 'rw-search-box' },
          h(IconSearch, { size: 12, className: 'rw-search-ico' }),
          h('input', {
            type: 'text',
            className: 'rw-search-input',
            value: searchQuery,
            placeholder: '搜索 Runner / 仓库 / 主机 / 标签…',
            'aria-label': '搜索 Runner',
            'data-testid': 'rw-search-input',
            onChange: (e: ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value),
          }),
          searchQuery &&
            h(
              'button',
              {
                type: 'button',
                className: 'rw-search-clear',
                title: '清空搜索',
                'aria-label': '清空搜索',
                onClick: () => setSearchQuery(''),
              },
              h(IconX, { size: 11 }),
            ),
        ),
        h(
          'div',
          { className: 'rw-filter-chips' },
          h(
            'button',
            {
              type: 'button',
              className: `rw-filter-chip ${statusFilter === 'all' ? 'rw-on' : ''}`,
              'data-testid': 'rw-filter-all',
              onClick: () => setStatusFilter('all'),
            },
            `全部 (${summary.total})`,
          ),
          h(
            'button',
            {
              type: 'button',
              className: `rw-filter-chip ${statusFilter === 'running' ? 'rw-on' : ''}`,
              'data-testid': 'rw-filter-running',
              onClick: () => setStatusFilter('running'),
            },
            `运行中 (${runningRunnerCount})`,
          ),
          h(
            'button',
            {
              type: 'button',
              className: `rw-filter-chip rw-filter-chip-err ${statusFilter === 'offline' ? 'rw-on' : ''}`,
              'data-testid': 'rw-filter-offline',
              onClick: () => setStatusFilter('offline'),
            },
            `离线 (${summary.offline})`,
          ),
        ),
      ),
    ),

    // 主滚动区
    h(
      'div',
      { className: 'rw-scroll' },

      // 新告警实时吐司
      toasts.length > 0 &&
        h(
          'div',
          { className: 'rw-alert-list' },
          toasts.map((al) => {
            const sev = alertSeverity(al);
            return h(
              'div',
              { key: `${al.id}-${al.seq}`, className: `rw-alert rw-alert-${sev}` },
              h(
                'span',
                { className: 'rw-alert-body' },
                sev === 'info' ? h(IconCheckCircle, { size: 12 }) : h(IconAlert, { size: 12 }),
                `${alertMessage(al)} · ${formatClock(al.at)}`,
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'rw-alert-dismiss',
                  onClick: () => setToasts((prev) => prev.filter((x) => x.id !== al.id || x.seq !== al.seq)),
                  title: '关闭提醒',
                  'aria-label': '关闭提醒',
                },
                h(IconX, { size: 11 }),
              ),
            );
          }),
        ),

      actionBanner &&
        h(
          'div',
          { className: actionBanner.ok ? 'rw-ok-banner' : 'rw-err-banner' },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' } },
            h('span', null, actionBanner.text),
            h(
              'button',
              {
                type: 'button',
                className: 'rw-alert-dismiss',
                onClick: () => setActionBanner(null),
                'aria-label': '关闭提示',
              },
              h(IconX, { size: 11 }),
            ),
          ),
        ),

      error && h('div', { className: 'rw-err-banner' }, error),
      syncInfo?.status_note && !error && h('div', { className: 'rw-note-banner' }, syncInfo.status_note),

      // 1) 独立置顶：进行中 / 排队中任务区
      activeJobs.length > 0 &&
        h(
          'div',
          { className: 'rw-active-section' },
          h(
            'div',
            { className: 'rw-active-head' },
            h('span', null, `进行中 / 排队中任务（${activeJobs.length}）`),
            h(
              'span',
              { className: 'rw-meta-line' },
              `${activeJobs.filter((j) => j.is_in_progress).length} 运行 · ${activeJobs.filter((j) => j.is_queued).length} 排队`,
            ),
          ),
          activeJobs.map((job) =>
            h(ActiveJobCard, {
              key: job.id,
              job,
              visible,
              onCancelRun: handleCancelRun,
            }),
          ),
        ),

      // 2) 分组 Runner 列表（可折叠 + 多卡片同时展开）
      grouped.map(([groupName, groupItems]) => {
        const onlineInGroup = groupItems.filter(isRunnerOnline).length;
        const collapsed = collapsedGroups.has(groupName);
        const countCls =
          onlineInGroup === groupItems.length
            ? 'rw-group-count-ok'
            : onlineInGroup > 0
              ? 'rw-group-count-warn'
              : 'rw-group-count-err';

        return h(
          'div',
          { key: groupName, className: 'rw-group' },
          h(
            'button',
            {
              type: 'button',
              className: 'rw-group-head',
              'aria-expanded': !collapsed,
              onClick: () => handleToggleGroupCollapse(groupName),
            },
            h(
              'span',
              { className: 'rw-group-label' },
              collapsed ? h(IconChevronRight, { size: 11 }) : h(IconChevronDown, { size: 11 }),
              groupName,
            ),
            h('span', { className: `rw-group-count ${countCls}` }, `${onlineInGroup}/${groupItems.length} 在线`),
          ),
          !collapsed &&
            groupItems.map((r) => {
              const online = isRunnerOnline(r);
              const busy = isRunnerBusy(r);
              const matchedJob = findMatchedActiveJob(r, activeJobs);
              const runnerStats = analysis?.by_runner?.[r.label];
              const grade = runnerStats?.grade || 'none';
              const lastJob = recentJobs[r.label];
              const isExpanded = expandedRunners.has(r.id);

              const dotClass = !online ? 'rw-dot-offline' : busy || matchedJob ? 'rw-dot-active' : 'rw-dot-idle';
              const titleText = compactRunnerTitle(r, groupMode);
              const customLabels = r.custom_labels ?? [];
              const probeDisconnected = Boolean(r.probe?.configured && !r.probe.connected);
              const cJob = r.current_job;

              const pct =
                matchedJob?.progress_percent ??
                cJob?.progress_percent ??
                (cJob?.step_total ? Math.min(100, Math.round(((cJob.step_index ?? 0) / cJob.step_total) * 100)) : null);

              const stateLabel = !online ? '离线' : pct != null ? `${pct}%` : busy ? '运行中' : '空闲';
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

              return h(
                'div',
                {
                  key: r.id,
                  className: `rw-card ${busy || matchedJob ? 'rw-card-running' : ''} ${!online ? 'rw-card-offline' : ''}`,
                  'data-runner-id': r.id,
                },
                h(
                  'div',
                  { className: 'rw-card-header' },
                  h(
                    'div',
                    {
                      className: 'rw-card-title',
                      title: `${r.label}${r.identity?.agentId != null ? ` (#${r.identity.agentId})` : ''}`,
                    },
                    h('span', { className: `rw-status-dot ${dotClass}` }),
                    h('span', { className: 'rw-card-title-text' }, titleText),
                    probeDisconnected &&
                      h(
                        'span',
                        {
                          className: 'rw-tag-probe',
                          title: '已配置本地/SSH 探针但当前未连通（云端状态仍正常同步）',
                        },
                        '探针未连',
                      ),
                  ),
                  h(
                    'div',
                    { className: 'rw-card-right' },
                    h('span', { className: `rw-pill ${statePillCls}` }, stateLabel),
                    runnerStats &&
                      h(
                        'span',
                        { className: `rw-badge-rps rw-badge-${grade}` },
                        `${runnerStats.rps} ${runnerStats.grade}`,
                      ),
                  ),
                ),

                h(
                  'div',
                  { className: 'rw-card-sub' },
                  h(
                    'span',
                    {
                      className: 'rw-card-sub-text',
                      title: r.scope?.full_name || r.identity?.githubUrl || r.source || '',
                    },
                    r.scope?.full_name || r.identity?.githubUrl?.replace(/^https?:\/\/github\.com\//, '') || r.source || '-',
                  ),
                  r.os && h('span', { style: { flex: 'none' } }, r.os),
                ),

                customLabels.length > 0 &&
                  h(
                    'div',
                    { className: 'rw-label-row' },
                    customLabels.map((lbl) => h('span', { key: lbl, className: 'rw-label-chip' }, lbl)),
                  ),

                (matchedJob || cJob) &&
                  h(
                    'div',
                    { className: 'rw-job-box' },
                    h(
                      'div',
                      { className: 'rw-job-top' },
                      h(
                        'span',
                        { className: 'rw-job-name' },
                        h(IconPlay, { size: 10 }),
                        matchedJob?.job_name || cJob?.name || '运行中',
                      ),
                      (matchedJob?.html_url || cJob?.html_url || cJob?.run_url) &&
                        h(
                          'a',
                          {
                            className: 'rw-link',
                            href: matchedJob?.html_url || cJob?.html_url || cJob?.run_url || '#',
                            target: '_blank',
                            rel: 'noopener noreferrer',
                          },
                          '日志',
                          h(IconExternalLink, { size: 10 }),
                        ),
                    ),
                    h(
                      'div',
                      { className: 'rw-progress-bar' },
                      h('div', { className: 'rw-progress-fill', style: { width: `${pct ?? 20}%` } }),
                    ),
                    (matchedJob?.current_step || cJob?.current_step) &&
                      h(
                        'div',
                        { className: 'rw-job-step' },
                        h('span', { className: 'rw-step-icon rw-step-run' }, h(IconPlay, { size: 10 })),
                        h(
                          'span',
                          { style: { overflow: 'hidden', textOverflow: 'ellipsis' } },
                          matchedJob?.current_step || cJob?.current_step,
                        ),
                      ),
                  ),

                h(
                  'button',
                  {
                    type: 'button',
                    className: 'rw-history-toggle',
                    'aria-expanded': isExpanded,
                    'data-testid': `rw-expand-${r.id}`,
                    onClick: () => handleToggleRunnerExpand(r.id),
                  },
                  h(
                    'span',
                    { className: 'rw-history-toggle-left' },
                    isExpanded ? h(IconChevronDown, { size: 11 }) : h(IconChevronRight, { size: 11 }),
                    isExpanded
                      ? '收起详情'
                      : runnerStats
                        ? `详情 · ${runnerStats.count} 次构建 · p50 ${formatDuration(runnerStats.duration_p50)}`
                        : '查看详情与运维操作',
                  ),
                  r.identity?.agentId != null && h('span', { style: { flex: 'none' } }, `#${r.identity.agentId}`),
                ),

                isExpanded &&
                  h(
                    'div',
                    { className: 'rw-card-expanded' },
                    h(RunnerOpsBar, {
                      runner: r,
                      busy: busy || Boolean(matchedJob),
                      onBindProbe: handleBindProbe,
                      onActionDone: () => void loadData(range, false),
                    }),

                    hasProbeTelemetry &&
                      h(
                        'div',
                        { className: 'rw-probe-strip' },
                        h('span', null, `内存 ${formatBytes(r.memory_current_bytes)} / 峰值 ${formatBytes(r.memory_peak_bytes)}`),
                        (r.cpu_usage_sec ?? 0) > 0 &&
                          h('span', null, `CPU ${((r.cpu_usage_sec ?? 0) / 60).toFixed(1)}m`),
                        r.unit && h('span', { title: r.unit }, 'systemd'),
                        (r.work_bytes ?? 0) > 0 && h('span', null, `_work ${formatBytes(r.work_bytes)}`),
                      ),

                    runnerStats &&
                      h(
                        'div',
                        { className: 'rw-sparkline-wrap' },
                        h(
                          'div',
                          { className: 'rw-sparkline-row' },
                          h('span', null, '成功率 (Reliability)'),
                          h(
                            'span',
                            {
                              style: {
                                fontWeight: 600,
                                color: runnerStats.success_rate >= 0.9 ? 'var(--rw-ok-text)' : 'var(--rw-warn-text)',
                              },
                            },
                            `${(runnerStats.success_rate * 100).toFixed(1)}%`,
                          ),
                        ),
                        h(
                          'div',
                          { className: 'rw-bar-track' },
                          h('div', { className: 'rw-bar-fill-ok', style: { width: `${runnerStats.success_rate * 100}%` } }),
                          h('div', { className: 'rw-bar-fill-fail', style: { width: `${(1 - runnerStats.success_rate) * 100}%` } }),
                        ),
                        h(
                          'div',
                          { className: 'rw-radar-strip' },
                          [
                            { label: '可靠', val: runnerStats.reliability ?? runnerStats.success_rate * 100 },
                            { label: '速度', val: runnerStats.speed_score ?? 60 },
                            { label: '效率', val: runnerStats.efficiency_avg ?? 65 },
                            { label: '稳定', val: runnerStats.stability ?? 95 },
                          ].map((dim) => {
                            const hPct = Math.min(100, Math.max(10, Math.round(dim.val)));
                            return h(
                              'div',
                              { key: dim.label, className: 'rw-radar-col', title: `${dim.label}: ${dim.val.toFixed(0)}分` },
                              h('span', { className: 'rw-radar-score' }, dim.val.toFixed(0)),
                              h(
                                'div',
                                { className: 'rw-radar-bar-bg' },
                                h('div', {
                                  className: 'rw-radar-bar-val',
                                  style: {
                                    height: `${hPct}%`,
                                    backgroundColor:
                                      hPct >= 80 ? 'var(--rw-ok)' : hPct >= 60 ? 'var(--rw-accent)' : 'var(--rw-warn)',
                                  },
                                }),
                              ),
                              h('span', { className: 'rw-radar-label' }, dim.label),
                            );
                          }),
                        ),
                      ),

                    insights?.runners?.[r.label] &&
                      h(RunnerDetail, {
                        ins: insights.runners[r.label],
                        days: insights.days,
                        expanded: true,
                      }),

                    (matchedJob?.steps?.length || cJob?.steps?.length || lastJob?.steps?.length) &&
                      h(
                        'div',
                        { className: 'rw-history-list' },
                        (matchedJob?.steps || cJob?.steps || lastJob?.steps || []).map((st, idx) =>
                          h(StepRow, { key: `${st.name}-${idx}`, step: st }),
                        ),
                      ),

                    (r.scope?.runners_url || r.scope?.actions_url) &&
                      h(
                        'div',
                        { className: 'rw-quick-links' },
                        r.scope?.runners_url &&
                          h(
                            'a',
                            { className: 'rw-link', href: r.scope.runners_url, target: '_blank', rel: 'noopener noreferrer' },
                            'Runner 管理页',
                            h(IconExternalLink, { size: 10 }),
                          ),
                        r.scope?.actions_url &&
                          h(
                            'a',
                            { className: 'rw-link', href: r.scope.actions_url, target: '_blank', rel: 'noopener noreferrer' },
                            '仓库 Actions',
                            h(IconExternalLink, { size: 10 }),
                          ),
                      ),
                  ),
              );
            }),
        );
      }),

      runners.length > 0 &&
        filteredRunners.length === 0 &&
        h('div', { className: 'rw-empty' }, '没有匹配当前搜索或筛选条件的 Runner'),

      runners.length === 0 &&
        !loading &&
        h(
          'div',
          { className: 'rw-empty' },
          '暂无 Runner。可点击右上角配置按钮手动接入或自动发现，或配置 GITHUB_TOKEN / gh CLI 自动同步。',
        ),

      // 3) 最近任务（Recent Runs，带 2 步确认取消/重跑）
      recentRuns.length > 0 &&
        h(
          Section,
          { title: '最近任务（Recent Runs）', extra: `${recentRuns.length} 条`, defaultOpen: false },
          h(
            'div',
            { className: 'rw-runs-list' },
            recentRuns.map((run) => {
              const g = runVisual(run);
              const rel = formatRelativeTime(run.updated_at ?? run.created_at, relNowMs);
              const isFailed = run.conclusion === 'failure' || run.conclusion === 'timed_out';
              return h(
                'div',
                { key: run.id, className: 'rw-run-row' },
                h(
                  'div',
                  { className: 'rw-run-top' },
                  h(
                    'a',
                    {
                      className: 'rw-run-link',
                      href: run.html_url || '#',
                      target: '_blank',
                      rel: 'noopener noreferrer',
                      title: `${run.repo_full_name} · ${run.display_title} (#${run.run_number})`,
                    },
                    h(
                      'div',
                      { className: 'rw-run-title' },
                      h('span', { className: `rw-step-icon ${g.cls}` }, g.icon),
                      `${run.repo_short_name} · ${run.workflow_name}`,
                    ),
                    h(
                      'div',
                      { className: 'rw-run-meta' },
                      h('span', null, `#${run.run_number}`),
                      h('span', null, run.head_branch),
                      run.duration_sec != null && h('span', null, formatDuration(run.duration_sec)),
                    ),
                  ),
                  h('span', { className: 'rw-run-right' }, rel, h(IconExternalLink, { size: 10 })),
                ),
                run.repo_full_name &&
                  h(
                    'div',
                    { className: 'rw-run-actions' },
                    run.is_active
                      ? h(ConfirmActionButton, {
                          label: '取消',
                          confirmLabel: '确认取消',
                          icon: h(IconStop, { size: 10 }),
                          variant: 'danger',
                          size: 'xs',
                          testId: `rw-run-cancel-${run.id}`,
                          onConfirm: () => handleCancelRun(run.repo_full_name, run.id),
                        })
                      : h(
                          'span',
                          { className: 'rw-confirm-group' },
                          isFailed &&
                            h(ConfirmActionButton, {
                              label: '重跑失败',
                              confirmLabel: '确认重跑',
                              icon: h(IconRotate, { size: 10 }),
                              variant: 'warn',
                              size: 'xs',
                              testId: `rw-run-rerun-failed-${run.id}`,
                              onConfirm: () => handleRerun(run.repo_full_name, run.id, true),
                            }),
                          h(ConfirmActionButton, {
                            label: '重跑',
                            confirmLabel: '确认重跑',
                            icon: h(IconRotate, { size: 10 }),
                            variant: 'default',
                            size: 'xs',
                            testId: `rw-run-rerun-${run.id}`,
                            onConfirm: () => handleRerun(run.repo_full_name, run.id, false),
                          }),
                        ),
                  ),
              );
            }),
          ),
        ),

      // 4) RPS 洞察（趋势 / 热力图 / 失败榜 / 慢步骤）
      insights &&
        insights.totals.count > 0 &&
        h(
          Section,
          {
            title: `RPS 洞察（${range === '168' ? '7 天' : range === '720' ? '30 天' : '全部'}）`,
            extra: `${insights.totals.count} 次`,
            defaultOpen: false,
          },
          h(Overview, {
            data: insights,
            rangeLabel: range === '168' ? '7 天' : range === '720' ? '30 天' : '全部',
          }),
        ),
    ),

    // 告警历史抽屉
    h(AlertsDrawer, {
      open: alertsOpen,
      alerts,
      relNowMs,
      onClose: () => setAlertsOpen(false),
      onCleared: () => {
        setAlerts([]);
        setToasts([]);
      },
    }),

    // 接入/发现 与 配置/告警 抽屉
    h(OpsDrawer, {
      open: opsOpen,
      initialTab: opsTab,
      bindTarget,
      onClearBindTarget: () => setBindTarget(null),
      onClose: () => {
        setOpsOpen(false);
        setBindTarget(null);
      },
      onChanged: () => void loadData(range, true),
    }),

    // 内嵌全量 HTML 看板浮层
    boardOpen &&
      h(
        'div',
        { className: 'rw-board-overlay' },
        h(
          'div',
          { className: 'rw-board-head' },
          h('span', { className: 'rw-board-title' }, '完整看板'),
          h('span', { className: 'rw-board-url', title: boardUrl }, boardUrl),
          h('button', { type: 'button', className: 'rw-btn rw-btn-xs', onClick: () => void copyBoardUrl() }, copied ? '已复制' : '复制链接'),
          h(
            'button',
            { type: 'button', className: 'rw-btn rw-btn-xs', onClick: () => setBoardNonce((n) => n + 1), title: '重新载入看板' },
            '重载',
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'rw-btn rw-btn-xs rw-btn-close',
              onClick: () => setBoardOpen(false),
              title: '关闭看板',
            },
            h(IconX, { size: 11 }),
            '关闭',
          ),
        ),
        h('iframe', {
          key: boardNonce,
          className: 'rw-board-frame',
          src: `${boardSrc}?embed=1&theme=${boardTheme}&_=${boardNonce}`,
          title: 'Runner Watcher 完整看板',
        }),
      ),
  );
}
