import { computeSummary, type StatusPayload, type StatusTone } from './types.ts';

export interface BadgeSnapshot {
  loaded: boolean;
  total: number;
  online: number;
  busy: number;
  activeJobs: number;
  tone: StatusTone;
  updatedAt: number;
}

export interface NativeTabInfo {
  tab?: { visible?: boolean };
}

export type UseTabInfoHook = () => NativeTabInfo | undefined;

const FALLBACK_USE_TAB_INFO: UseTabInfoHook = () => undefined;

/**
 * Unconditionally resolve DSH native right-sidebar tab visibility.
 * Always calls a hook function (or no-op fallback) to satisfy React Rules of Hooks & StrictMode.
 */
export function resolveNativeTabVisible(useTabInfo?: UseTabInfoHook): boolean {
  const hook = typeof useTabInfo === 'function' ? useTabInfo : FALLBACK_USE_TAB_INFO;
  const info = hook();
  return info?.tab?.visible ?? true;
}

const DEFAULT_BADGE: BadgeSnapshot = {
  loaded: false,
  total: 0,
  online: 0,
  busy: 0,
  activeJobs: 0,
  tone: 'muted',
  updatedAt: 0,
};

type Listener = (snap: BadgeSnapshot) => void;

let current: BadgeSnapshot = DEFAULT_BADGE;
let lastPublishedAt = 0;
let activeVisibleApps = 0;
const listeners = new Set<Listener>();

function emit(): void {
  for (const fn of listeners) {
    try {
      fn(current);
    } catch {
      /* isolate listener errors */
    }
  }
}

export function getBadgeSnapshot(): BadgeSnapshot {
  return current;
}

export function isAppVisible(): boolean {
  return activeVisibleApps > 0;
}

/**
 * Track whether at least one RunnerWatcherApp instance is mounted and visible.
 * Background badge heartbeat skips polling while the panel itself is actively polling.
 */
export function markAppVisible(): () => void {
  activeVisibleApps += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeVisibleApps = Math.max(0, activeVisibleApps - 1);
  };
}

export function publishBadgeFromStatus(payload: StatusPayload | null | undefined): void {
  if (!payload) return;
  const runners = Array.isArray(payload.runners) ? payload.runners : [];
  const activeJobs = Array.isArray(payload.active_jobs) ? payload.active_jobs : [];
  const sum = computeSummary(runners, activeJobs);
  const now = Date.now();
  lastPublishedAt = now;

  if (
    current.loaded
    && current.total === sum.total
    && current.online === sum.online
    && current.busy === sum.busy
    && current.activeJobs === sum.runningJobs
    && current.tone === sum.tone
  ) {
    return;
  }

  current = {
    loaded: true,
    total: sum.total,
    online: sum.online,
    busy: sum.busy,
    activeJobs: sum.runningJobs,
    tone: sum.tone,
    updatedAt: now,
  };
  emit();
}

export function subscribeBadge(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export interface HeartbeatOptions {
  intervalMs?: number;
  freshWindowMs?: number;
  fetchImpl?: typeof fetch;
  url?: string;
}

/**
 * Low-frequency (default 60s) background heartbeat owned by mountRunnerWatcher.
 * Keeps NativeTitle badge live before the sidebar tab is opened, and automatically
 * skips polls while RunnerWatcherApp is mounted & visible.
 */
export function startBadgeHeartbeat(options: HeartbeatOptions = {}): () => void {
  const intervalMs = Math.max(5_000, options.intervalMs ?? 60_000);
  const freshWindowMs = options.freshWindowMs ?? Math.min(45_000, Math.floor(intervalMs * 0.75));
  const url = options.url ?? '/dsh-runner-watcher/api/status';
  const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);

  if (typeof fetchFn !== 'function' || typeof setInterval !== 'function') {
    return () => undefined;
  }

  let disposed = false;
  let inflight = false;
  let activeCtrl: AbortController | null = null;

  const tick = async (): Promise<void> => {
    if (disposed || inflight || isAppVisible()) return;
    if (current.loaded && Date.now() - lastPublishedAt < freshWindowMs) return;

    inflight = true;
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    activeCtrl = ctrl;
    const tid = typeof setTimeout === 'function'
      ? setTimeout(() => ctrl?.abort(), 5_000)
      : null;

    try {
      const res = await fetchFn(url, ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' });
      if (!disposed && res.ok) {
        const data = (await res.json()) as StatusPayload;
        publishBadgeFromStatus(data);
      }
    } catch {
      /* silent background heartbeat */
    } finally {
      if (tid != null && typeof clearTimeout === 'function') clearTimeout(tid);
      if (activeCtrl === ctrl) activeCtrl = null;
      inflight = false;
    }
  };

  void tick();
  const timer = setInterval(() => {
    void tick();
  }, intervalMs);

  return () => {
    disposed = true;
    clearInterval(timer);
    activeCtrl?.abort();
    activeCtrl = null;
  };
}

/** Unit test helper to reset singleton state cleanly. */
export function resetBadgeStore(): void {
  activeVisibleApps = 0;
  lastPublishedAt = 0;
  current = DEFAULT_BADGE;
  emit();
}
