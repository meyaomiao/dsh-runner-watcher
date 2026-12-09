export type GroupMode = 'byHost' | 'byRepo';
export type TimeRange = '168' | '720' | '99999';
export type StatusTone = 'ok' | 'running' | 'warn' | 'err' | 'muted';
export type StatusFilter = 'all' | 'running' | 'offline';
export type AlertKind =
  | 'offline'
  | 'recovered'
  | 'queue_stuck'
  | 'job_hung'
  | 'work_dir_full'
  | 'restart_spike';
export type AlertSeverity = 'info' | 'warn' | 'error';

export interface StepInfo {
  number?: number;
  name: string;
  status?: string;
  conclusion?: string | null;
  state?: 'completed' | 'in_progress' | 'failed' | 'skipped' | 'cancelled' | 'pending';
  started?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  result?: string | null;
  duration_sec?: number | null;
}

export interface CurrentJobInfo {
  id?: string | number | null;
  run_id?: number | null;
  name: string;
  workflow_name?: string | null;
  run_number?: number | null;
  head_branch?: string | null;
  started?: string | null;
  elapsed_sec?: number | null;
  status?: string | null;
  is_queued?: boolean;
  is_self_hosted?: boolean;
  progress_fraction?: number;
  progress_percent?: number;
  run_url?: string | null;
  html_url?: string | null;
  current_step?: string | null;
  step_index?: number;
  step_total?: number;
  steps?: StepInfo[];
}

export interface RunnerScopeInfo {
  kind: 'repo' | 'org';
  key?: string;
  full_name: string;
  display_name: string;
  runners_url?: string;
  actions_url?: string;
}

export interface ProbeInfo {
  configured: boolean;
  connected: boolean;
  source: string;
  unit?: string | null;
  memory_current_bytes?: number;
  memory_peak_bytes?: number;
  cpu_usage_sec?: number;
  listener?: boolean;
  worker?: boolean;
  error?: string | null;
}

export interface RunnerTransportInfo {
  kind?: string;
  host?: string;
  user?: string;
  port?: number;
  identityFile?: string;
  distro?: string;
  wslDistro?: string;
  container?: string;
  path?: string;
}

export interface RunnerInfo {
  id: string;
  label: string;
  state: string;
  source?: string;
  install_dir?: string;
  tags?: string[];
  addedBy?: string;
  enabled?: boolean;
  transport?: RunnerTransportInfo;
  identity?: {
    agentName?: string;
    agentId?: number;
    githubUrl?: string;
    poolName?: string;
  };
  scope?: RunnerScopeInfo | null;
  host_group?: string;
  os?: string;
  labels?: string[];
  custom_labels?: string[];
  github?: {
    id?: number;
    name?: string;
    status?: string;
    busy?: boolean;
    repo?: string;
    scope_kind?: string;
    synced_at?: string;
  } | null;
  probe?: ProbeInfo | null;
  unit?: string | null;
  n_restarts?: number;
  current_job?: CurrentJobInfo | null;
  memory_current_bytes?: number;
  memory_peak_bytes?: number;
  cpu_usage_sec?: number;
  process_rss_bytes?: number;
  work_bytes?: number;
  listener_running?: boolean;
  worker_running?: boolean;
  error?: string | null;
}

export interface ActiveJobRecord {
  id: number;
  run_id: number | null;
  repo_full_name: string;
  repo_short_name: string;
  workflow_name: string;
  run_number: number;
  head_branch: string;
  event: string;
  actor_login: string | null;
  job_name: string;
  status: string;
  conclusion: string | null;
  is_queued: boolean;
  is_in_progress: boolean;
  is_self_hosted: boolean;
  runner_id: number | null;
  runner_name: string | null;
  labels: string[];
  started_at: string | null;
  completed_at: string | null;
  created_at: string | null;
  elapsed_sec: number | null;
  progress_fraction: number;
  progress_percent: number;
  current_step: string | null;
  step_index: number;
  step_total: number;
  html_url: string;
  steps: StepInfo[];
}

export interface RecentRunRecord {
  id: number;
  repo_full_name: string;
  repo_short_name: string;
  workflow_name: string;
  display_title: string;
  run_number: number;
  head_branch: string;
  event: string;
  status: string;
  conclusion: string | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
  run_started_at: string | null;
  duration_sec: number | null;
  html_url: string;
}

export interface AlertRecord {
  id: string;
  seq: number;
  kind: AlertKind;
  severity?: AlertSeverity;
  message?: string;
  runner_id?: string;
  runner_name?: string;
  job_id?: string | number;
  scope?: string;
  host_group?: string;
  at: string;
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset_at: string | null;
}

export interface SyncInfo {
  enabled?: boolean;
  running?: boolean;
  mode?: 'github+probe' | 'local-only';
  token_available?: boolean | null;
  token_source?: string | null;
  last_synced_at?: string | null;
  last_discovery_at?: string | null;
  last_error?: string | null;
  status_note?: string | null;
  rate_remaining?: number | null;
  rate_limit?: number | null;
  rate_reset?: string | null;
  interval_ms?: number;
}

export interface StatusPayload {
  ts?: string | null;
  github_synced_at?: string | null;
  account_login?: string | null;
  scanned_repo_count?: number;
  watched_repo_count?: number;
  runners?: RunnerInfo[];
  active_jobs?: ActiveJobRecord[];
  recent_runs?: RecentRunRecord[];
  alerts?: AlertRecord[];
  rate_limit?: RateLimitInfo | null;
  sync?: SyncInfo;
}

export interface JobRecord {
  id?: string;
  runner: string;
  name: string;
  started: string;
  finished: string;
  duration_sec: number;
  result: string;
  step_count?: number;
  failed_steps?: number;
  steps?: StepInfo[];
}

export interface AnalysisData {
  windowHours: number;
  completed: number;
  success: number;
  failed: number;
  success_rate: number;
  rps?: {
    score: number;
    grade: string;
    reliability: number;
    speed: number;
    efficiency: number;
    stability: number;
  };
  by_runner?: Record<string, {
    count: number;
    rps: number;
    grade: string;
    success_rate: number;
    duration_p50: number;
    reliability?: number;
    speed_score?: number;
    efficiency_avg?: number;
    stability?: number;
  }>;
}

export interface RunnerLogsFile {
  name: string;
  kind: 'listener' | 'worker';
  lines: string[];
}

export interface RunnerLogsResponse {
  ok: boolean;
  id: string;
  label: string;
  files: RunnerLogsFile[];
  truncated: boolean;
  error?: string;
}

export interface RunnerRestartResponse {
  ok: boolean;
  id: string;
  label: string;
  method?: string;
  output?: string;
  error?: string;
}

export interface RunnerCleanWorkResponse {
  ok: boolean;
  id: string;
  label: string;
  freedBytes: number;
  beforeBytes: number;
  afterBytes: number;
  error?: string;
}

export interface RunnerTroubleshootResponse {
  ok: boolean;
  id: string;
  label: string;
  aiSummary: string;
  error?: string;
}

export interface PendingRunnerCandidate {
  id: string;
  label?: string;
  path?: string;
  via?: string;
  foundAt?: string;
  transport?: RunnerTransportInfo;
  identity?: {
    agentName?: string;
    agentId?: number;
    githubUrl?: string;
    poolName?: string;
  };
}

export interface RegistryResponse {
  runners: RunnerInfo[];
  pending: PendingRunnerCandidate[];
}

export interface DiscoverResponse {
  ok: boolean;
  candidates: PendingRunnerCandidate[];
  association?: {
    linked?: unknown[];
    adopted?: unknown[];
    pending?: PendingRunnerCandidate[];
    missing?: unknown[];
    conflicts?: unknown[];
  };
  errors?: Array<{ transport?: string; message?: string }>;
  error?: string;
}

export interface HostGroupRule {
  match: string;
  group: string;
}

export interface AlertSettings {
  queueStuckMin: number;
  hungJobMultiplier: number;
  workDirMaxGb: number;
  restartSpikeThreshold: number;
  webhookConfigured?: boolean;
  webhookUrlMasked?: string;
  webhookUrl?: string;
}

export interface RuntimeSettings {
  pinnedRepos: string[];
  hostGroupRules: HostGroupRule[];
  selfHostedLabelPatterns: string[];
  alerts: AlertSettings;
}

export function isRunnerOnline(r: RunnerInfo): boolean {
  if (r.github) return r.github.status === 'online';
  if (r.state === 'offline' || r.state === 'missing' || r.state === 'error' || r.state === 'failed') return false;
  return r.state === 'idle' || r.state === 'busy' || r.listener_running === true || r.worker_running === true;
}

export function isRunnerBusy(r: RunnerInfo): boolean {
  if (r.github) return r.github.status === 'online' && r.github.busy === true;
  return r.state === 'busy' || r.worker_running === true || Boolean(r.current_job);
}

export function isGithubOnlyRunner(r: RunnerInfo): boolean {
  if (r.probe?.source === 'github-only') return true;
  if (Array.isArray(r.tags) && r.tags.includes('github-only') && !r.transport?.path) return true;
  return !r.transport?.path;
}

export function runnerScopeDisplay(r: RunnerInfo): string {
  if (r.scope?.display_name) return r.scope.display_name;
  const url = r.identity?.githubUrl;
  if (!url) return '';
  const cleaned = url.replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
  const parts = cleaned.split('/').filter(Boolean);
  return parts.length >= 2 ? parts[1] : (parts[0] ?? '');
}

export function compactRunnerTitle(r: RunnerInfo, groupMode: GroupMode): string {
  const name = r.label || r.identity?.agentName || r.id;
  const scope = runnerScopeDisplay(r);
  const hostGroup = r.host_group || 'Other';
  if (groupMode === 'byRepo') {
    return hostGroup ? `${name} · ${hostGroup}` : name;
  }
  if (!scope) return name;
  const nameLower = name.toLowerCase();
  const cleanScope = scope.replace(/^@/, '').toLowerCase();
  const tokens = cleanScope.split(/[-_/.]+/).filter((t) => t.length >= 4);
  const alreadyMentions =
    tokens.length > 0
      ? tokens.some((tok) => nameLower.includes(tok))
      : cleanScope.length >= 2 && nameLower.includes(cleanScope);
  return alreadyMentions ? name : `${name} (${scope})`;
}

export function findMatchedActiveJob(r: RunnerInfo, activeJobs: ActiveJobRecord[]): ActiveJobRecord | null {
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
}

export function filterRunners(
  runners: RunnerInfo[],
  query: string,
  statusFilter: StatusFilter,
  activeJobs: ActiveJobRecord[] = [],
): RunnerInfo[] {
  const q = query.trim().toLowerCase();
  return runners.filter((r) => {
    if (statusFilter === 'running') {
      const busy = isRunnerBusy(r) || Boolean(findMatchedActiveJob(r, activeJobs));
      if (!busy) return false;
    } else if (statusFilter === 'offline') {
      if (isRunnerOnline(r)) return false;
    }
    if (!q) return true;
    const fields = [
      r.label,
      r.id,
      r.identity?.agentName,
      r.scope?.full_name,
      r.scope?.display_name,
      r.identity?.githubUrl,
      r.host_group,
      r.source,
      r.os,
      ...(r.custom_labels ?? []),
      ...(r.labels ?? []),
    ];
    return fields.some((f) => typeof f === 'string' && f.toLowerCase().includes(q));
  });
}

export function groupRunners(runners: RunnerInfo[], mode: GroupMode): Array<[string, RunnerInfo[]]> {
  const map = new Map<string, RunnerInfo[]>();
  for (const r of runners) {
    const key =
      mode === 'byHost'
        ? (r.host_group || 'Other')
        : (runnerScopeDisplay(r) || r.identity?.githubUrl?.replace(/^https?:\/\/github\.com\//, '') || '未归属仓库');
    const bucket = map.get(key);
    if (bucket) bucket.push(r);
    else map.set(key, [r]);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export function toggleSetItem<T>(prev: ReadonlySet<T>, item: T): Set<T> {
  const next = new Set(prev);
  if (next.has(item)) next.delete(item);
  else next.add(item);
  return next;
}

export function alertSeverity(alert: AlertRecord): AlertSeverity {
  if (alert.severity === 'info' || alert.severity === 'warn' || alert.severity === 'error') {
    return alert.severity;
  }
  if (alert.kind === 'offline' || alert.kind === 'job_hung') return 'error';
  if (alert.kind === 'recovered') return 'info';
  return 'warn';
}

export function alertKindLabel(kind: AlertKind | string): string {
  switch (kind) {
    case 'offline':
      return '离线';
    case 'recovered':
      return '恢复';
    case 'queue_stuck':
      return '排队超时';
    case 'job_hung':
      return '任务卡死';
    case 'work_dir_full':
      return '_work 偏大';
    case 'restart_spike':
      return '重启飙升';
    default:
      return String(kind || '告警');
  }
}

export function alertMessage(alert: AlertRecord): string {
  if (typeof alert.message === 'string' && alert.message.trim()) {
    return alert.message.trim();
  }
  const who = alert.runner_name || alert.runner_id || 'Runner';
  const scopeSuffix = alert.scope ? `（${alert.scope}）` : '';
  switch (alert.kind) {
    case 'offline':
      return `${who}${scopeSuffix} 已离线`;
    case 'recovered':
      return `${who}${scopeSuffix} 已恢复在线`;
    case 'queue_stuck':
      return `${who}${scopeSuffix} 任务排队时间过长`;
    case 'job_hung':
      return `${who}${scopeSuffix} 任务执行疑似卡死`;
    case 'work_dir_full':
      return `${who}${scopeSuffix} _work 目录体积超阈值`;
    case 'restart_spike':
      return `${who}${scopeSuffix} 重启次数异常飙升`;
    default:
      return `${who}${scopeSuffix} 触发 ${alert.kind} 告警`;
  }
}

export function computeSummary(
  runners: RunnerInfo[],
  activeJobs: ActiveJobRecord[],
): {
  total: number;
  online: number;
  offline: number;
  busy: number;
  runningJobs: number;
  headline: string;
  tone: StatusTone;
} {
  const total = runners.length;
  const online = runners.filter(isRunnerOnline).length;
  const offline = total - online;
  const busy = runners.filter(isRunnerBusy).length;
  const runningJobs = activeJobs.length;

  if (total === 0) {
    return {
      total,
      online,
      offline,
      busy,
      runningJobs,
      headline: runningJobs > 0 ? `${runningJobs} 项任务运行中` : '未发现自托管 Runner',
      tone: runningJobs > 0 ? 'running' : 'muted',
    };
  }
  if (runningJobs > 0) {
    return {
      total,
      online,
      offline,
      busy,
      runningJobs,
      headline: `${runningJobs} 项任务运行中（${online}/${total} 在线）`,
      tone: offline > 0 ? 'warn' : 'running',
    };
  }
  if (online === total) {
    return {
      total,
      online,
      offline,
      busy,
      runningJobs,
      headline: `全部在线（${online}/${total}）`,
      tone: 'ok',
    };
  }
  if (online > 0) {
    return {
      total,
      online,
      offline,
      busy,
      runningJobs,
      headline: `部分离线（${online}/${total} 在线）`,
      tone: 'warn',
    };
  }
  return {
    total,
    online,
    offline,
    busy,
    runningJobs,
    headline: `全部离线（0/${total}）`,
    tone: 'err',
  };
}

export function formatDuration(sec?: number | null): string {
  if (sec == null || !Number.isFinite(sec)) return '';
  const total = Math.max(0, Math.round(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}:${String(s).padStart(2, '0')}`;
  return `${s}s`;
}

export function formatClock(iso?: string | null): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function formatRelativeTime(iso?: string | null, nowMs = Date.now()): string {
  if (!iso) return '--';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '--';
  const delta = Math.max(0, Math.floor((nowMs - ms) / 1000));
  if (delta < 15) return '刚刚';
  if (delta < 60) return `${delta} 秒前`;
  const mins = Math.floor(delta / 60);
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  return `${days} 天前`;
}

export function formatBytes(bytes?: number | null): string {
  const n = Number(bytes ?? 0);
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${i > 0 ? v.toFixed(1) : v.toFixed(0)} ${units[i]}`;
}
