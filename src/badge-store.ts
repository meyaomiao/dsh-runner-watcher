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

type Listener = (snap: BadgeSnapshot) => void;

let current: BadgeSnapshot = {
  loaded: false,
  total: 0,
  online: 0,
  busy: 0,
  activeJobs: 0,
  tone: 'muted',
  updatedAt: 0,
};

const listeners = new Set<Listener>();
let bgTimer: ReturnType<typeof setInterval> | null = null;
let bgInflight = false;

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

export function publishBadgeFromStatus(payload: StatusPayload | null | undefined): void {
  if (!payload) return;
  const runners = Array.isArray(payload.runners) ? payload.runners : [];
  const activeJobs = Array.isArray(payload.active_jobs) ? payload.active_jobs : [];
  const sum = computeSummary(runners, activeJobs);
  current = {
    loaded: true,
    total: sum.total,
    online: sum.online,
    busy: sum.busy,
    activeJobs: sum.runningJobs,
    tone: sum.tone,
    updatedAt: Date.now(),
  };
  emit();
}

async function pollBadgeQuietly(): Promise<void> {
  if (bgInflight || typeof fetch !== 'function') return;
  // Skip if the main panel updated the badge within the last 20 seconds.
  if (current.loaded && Date.now() - current.updatedAt < 20_000) return;
  bgInflight = true;
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch('/dsh-runner-watcher/api/status', { signal: ctrl.signal, cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as StatusPayload;
        publishBadgeFromStatus(data);
      }
    } finally {
      clearTimeout(tid);
    }
  } catch {
    /* silent background refresh */
  } finally {
    bgInflight = false;
  }
}

export function subscribeBadge(listener: Listener): () => void {
  listeners.add(listener);
  if (!bgTimer && typeof setInterval === 'function') {
    pollBadgeQuietly();
    bgTimer = setInterval(pollBadgeQuietly, 30_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && bgTimer) {
      clearInterval(bgTimer);
      bgTimer = null;
    }
  };
}
