import { mountRunnerWatcher } from './mount.ts';

export const name = 'dsh-runner-watcher';

// 官方右侧栏座位系统（sidebarRightTabs / sidebarRight 与 betterSidebar 均通过条件注入接入）
export const inject = ['slots'];

export function apply(ctx: Record<string, unknown>): void {
  const effect = ctx.effect as ((fn: () => (() => void) | void, label?: string) => void) | undefined;
  if (typeof effect === 'function') {
    effect(() => mountRunnerWatcher(ctx), 'runner-watcher: sidebar mount');
  } else {
    mountRunnerWatcher(ctx);
  }
}
