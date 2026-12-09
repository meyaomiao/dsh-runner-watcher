import { createElement, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { RunnerWatcherApp } from './app.tsx';
import {
  getBadgeSnapshot,
  resolveNativeTabVisible,
  startBadgeHeartbeat,
  subscribeBadge,
  type BadgeSnapshot,
  type NativeTabInfo,
  type UseTabInfoHook,
} from './badge-store.ts';
import { IconRunner } from './icons.tsx';
import { ensureStyles } from './styles.ts';

export { resolveNativeTabVisible, type NativeTabInfo, type UseTabInfoHook };

export const TAB_ID = 'runner-watcher:tab';
const NATIVE_ID = 'dsh-runner-watcher';
const NATIVE_KIND = 'runner-watcher';
const GUIDE_ORDER = 47;

interface NativeTabRegistry {
  register(definition: {
    id: string;
    kind: string;
    priority?: 'extension' | 'builtin' | 'fallback';
    title: () => string;
    guide?: readonly {
      id: string;
      order: number;
      title: () => string;
      description?: () => string;
      icon?: unknown;
    }[];
  }): () => void;
}

interface NativeSidebarRight {
  openTab?(kind: string, options?: Record<string, unknown>): void;
}

interface SlotsLike {
  inject(name: string, fn: () => (() => void) | void): () => void;
  register(spec: Record<string, unknown>, component: unknown): () => void;
}

interface InjectedServices {
  get(name: 'sidebarRightTabs'): NativeTabRegistry | undefined;
  get(name: 'sidebarRight'): NativeSidebarRight | undefined;
  effect?(fn: () => (() => void) | void, label?: string): void;
}

interface InnerBetterSidebarCtx {
  betterSidebar: {
    registerTab(descriptor: Record<string, unknown>): (() => void) | void;
    openTab?(seed: Record<string, unknown>): void;
  };
  effect(fn: () => (() => void) | void, label?: string): void;
}

interface MountCtx {
  slots?: SlotsLike;
  inject?: (
    names: string[],
    cb: (injected: InjectedServices) => (() => void) | void,
  ) => { dispose?: () => void } | (() => void) | void;
  plugin?: (spec: {
    name?: string;
    inject?: string[];
    apply: (inner: InnerBetterSidebarCtx) => void;
  }) => { dispose?: () => void } | void;
}

function runnerIcon(size: number = 16): ReactNode {
  return createElement(IconRunner, { size });
}

function GuideGlyph(props: { size?: number }): ReactNode {
  return runnerIcon(props.size ?? 16);
}

/**
 * Native right-sidebar tab body: consumes DSH `props.useTabInfo().tab.visible`
 * via unconditional hook resolution so hidden/collapsed tabs pause polling & timers.
 */
export function NativeBody(props: { useTabInfo?: UseTabInfoHook }): ReactNode {
  const visible = resolveNativeTabVisible(props?.useTabInfo);
  return createElement(RunnerWatcherApp, { visible });
}

export function formatBadgeText(snap: BadgeSnapshot): string {
  if (!snap.loaded) return 'Runner';
  if (snap.total === 0) {
    return snap.activeJobs > 0 ? `Runner ▶${snap.activeJobs}` : 'Runner';
  }
  const base = `Runner ${snap.online}/${snap.total}`;
  return snap.activeJobs > 0 ? `${base} ▶${snap.activeJobs}` : base;
}

/** Live sidebar tab title badge subscribing to RunnerWatcher status updates. */
export function NativeTitle(): ReactNode {
  const snap = useSyncExternalStore(subscribeBadge, getBadgeSnapshot, getBadgeSnapshot);

  useEffect(() => {
    ensureStyles();
  }, []);

  const text = formatBadgeText(snap);
  return createElement(
    'span',
    { className: 'rw-tab-title' },
    snap.loaded &&
      createElement('span', {
        className: `rw-tab-dot rw-tab-dot-${snap.tone}`,
        'aria-hidden': true,
      }),
    createElement('span', { className: 'rw-tab-text' }, text),
  );
}

export function mountRunnerWatcher(ctx: MountCtx): () => void {
  ensureStyles();

  // Lightweight 60s background heartbeat keeps NativeTitle live before tab opens;
  // automatically skipped while RunnerWatcherApp is mounted & visible.
  const stopHeartbeat = startBadgeHeartbeat({ intervalMs: 60_000 });

  let form: 'none' | 'native' | 'sidebar' = 'none';
  let nativeDisposer: (() => void) | null = null;
  let seatDisposer: (() => void) | null = null;
  let tabDisposer: (() => void) | null = null;
  let fiberDisposer: (() => void) | null = null;
  let openNative: (() => void) | null = null;
  let openLegacy: (() => void) | null = null;

  const openActiveTab = (): void => {
    if (form === 'native') openNative?.();
    else if (form === 'sidebar') openLegacy?.();
  };

  const descriptor = {
    id: TAB_ID,
    title: () => formatBadgeText(getBadgeSnapshot()),
    icon: runnerIcon,
    order: GUIDE_ORDER,
    single: true,
    component: (props: { visible?: boolean }) =>
      createElement(RunnerWatcherApp, { visible: props?.visible !== false }),
  };

  // 1. 注册官方原生右侧栏（DSH 0.1.5+ / 0.2.x）
  if (typeof ctx.inject === 'function') {
    try {
      const seat = ctx.inject(['sidebarRightTabs', 'sidebarRight'], (injected) => {
        const tabs = injected.get('sidebarRightTabs');
        if (tabs === undefined || typeof tabs.register !== 'function') return;
        const sidebarRight = injected.get('sidebarRight');

        if (form === 'sidebar') {
          tabDisposer?.();
          tabDisposer = null;
        }
        form = 'native';

        const disposeType = tabs.register({
          id: NATIVE_ID,
          kind: NATIVE_KIND,
          priority: 'extension',
          title: () => formatBadgeText(getBadgeSnapshot()),
          guide: [
            {
              id: NATIVE_KIND,
              order: GUIDE_ORDER,
              title: () => 'Runner 监视',
              description: () => 'GitHub Actions Runner 在线状态、实时任务进度、离线告警与 RPS 评分',
              icon: GuideGlyph,
            },
          ],
        });

        const slots = ctx.slots;
        const disposeSlots: Array<() => void> = [];
        if (slots !== undefined) {
          disposeSlots.push(
            slots.inject('sidebar.right.pane.tab', () =>
              slots.register(
                {
                  name: 'sidebar.right.pane.tab',
                  key: NATIVE_ID,
                  inject: () => ({}),
                },
                NativeBody,
              ),
            ),
            slots.inject('sidebar.right.pane.tab.title', () =>
              slots.register(
                {
                  name: 'sidebar.right.pane.tab.title',
                  key: NATIVE_ID,
                  inject: () => ({}),
                },
                NativeTitle,
              ),
            ),
          );
        }

        openNative = (): void => {
          try {
            sidebarRight?.openTab?.(NATIVE_KIND);
          } catch (error) {
            console.warn('[runner-watcher] 原生 openTab 失败:', error);
          }
        };

        let disposedNative = false;
        const disposeNative = (): void => {
          if (disposedNative) return;
          disposedNative = true;
          for (const dispose of [...disposeSlots].reverse()) {
            try {
              dispose();
            } catch {
              /* ignore cleanup errors */
            }
          }
          try {
            disposeType();
          } catch {
            /* ignore cleanup errors */
          }
          openNative = null;
          if (form === 'native') form = 'none';
          if (nativeDisposer === disposeNative) nativeDisposer = null;
        };
        nativeDisposer = disposeNative;
        if (typeof injected.effect === 'function') {
          injected.effect(() => disposeNative, 'runner-watcher: native right sidebar');
        }

        (globalThis as Record<string, unknown>).__runnerWatcher = { open: openActiveTab };

        return disposeNative;
      });

      if (typeof seat === 'function') {
        seatDisposer = seat;
      } else if (seat && typeof seat.dispose === 'function') {
        seatDisposer = () => seat.dispose?.();
      }
    } catch (e) {
      console.warn('[runner-watcher] 原生侧栏注册跳过:', e);
    }
  }

  // 2. 兜底挂载到 betterSidebar（旧宿主）
  if (typeof ctx.plugin === 'function') {
    try {
      const fiber = ctx.plugin({
        name: 'runner-watcher:sidebar-tab',
        inject: ['betterSidebar'],
        apply: (inner) => {
          inner.effect(() => {
            if (form === 'native') return;
            try {
              tabDisposer = inner.betterSidebar.registerTab(descriptor) ?? null;
              form = 'sidebar';
              openLegacy = (): void => {
                try {
                  inner.betterSidebar.openTab?.({ type: TAB_ID, path: '#auto', title: 'Runner' });
                } catch (error) {
                  console.warn('[runner-watcher] betterSidebar openTab 失败:', error);
                }
              };
              (globalThis as Record<string, unknown>).__runnerWatcher = { open: openActiveTab };
            } catch (error) {
              console.warn('[runner-watcher] betterSidebar 注册失败:', error);
            }
            return () => {
              tabDisposer?.();
              tabDisposer = null;
              openLegacy = null;
              if (form === 'sidebar') form = 'none';
            };
          }, 'runner-watcher: register tab');
        },
      });
      if (fiber && typeof fiber.dispose === 'function') {
        fiberDisposer = () => fiber.dispose?.();
      }
    } catch (e) {
      console.warn('[runner-watcher] betterSidebar 动态注册跳过:', e);
    }
  }

  return () => {
    stopHeartbeat();
    nativeDisposer?.();
    nativeDisposer = null;
    seatDisposer?.();
    seatDisposer = null;
    tabDisposer?.();
    tabDisposer = null;
    fiberDisposer?.();
    fiberDisposer = null;
  };
}
