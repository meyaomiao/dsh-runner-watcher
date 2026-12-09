import { createElement as h, type ReactNode } from 'react';

export interface IconProps {
  size?: number;
  className?: string;
}

function svg(size: number, className: string | undefined, children: ReactNode[]): ReactNode {
  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.5,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
      className: className ? `rw-ico ${className}` : 'rw-ico',
    },
    ...children,
  );
}

export function IconRunner(props: IconProps): ReactNode {
  return svg(props.size ?? 16, props.className, [
    h('path', {
      key: 'p',
      d: 'M8.5 2.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM4.5 6.5l2-1.5 1.5 1.5 2.5-.5M6.5 8l-1.5 3.5-2.5 1M8 8l1.5 2 2.5-.5M9.5 10l1 3.5 2 .5',
    }),
  ]);
}

export function IconRefresh(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('path', { key: 'a', d: 'M13.5 8a5.5 5.5 0 1 1-1.4-3.7' }),
    h('path', { key: 'b', d: 'M13.5 2.5v2.8h-2.8' }),
  ]);
}

export function IconScan(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('circle', { key: 'c1', cx: 8, cy: 8, r: 5.5 }),
    h('circle', { key: 'c2', cx: 8, cy: 8, r: 2.3 }),
    h('path', { key: 'p', d: 'M8 2.5V8l3.6-2.4' }),
  ]);
}

export function IconBell(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('path', { key: 'a', d: 'M4.2 6.5a3.8 3.8 0 0 1 7.6 0c0 3.2 1.2 4.3 1.7 4.8H2.5c.5-.5 1.7-1.6 1.7-4.8Z' }),
    h('path', { key: 'b', d: 'M6.5 13a1.7 1.7 0 0 0 3 0' }),
  ]);
}

export function IconBellOff(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('path', { key: 'a', d: 'M6.3 3.1a3.8 3.8 0 0 1 5.5 3.4c0 1.8.4 3 .9 3.8' }),
    h('path', { key: 'b', d: 'M4.2 6.8c0 2.6-1 3.9-1.7 4.5h8.2' }),
    h('path', { key: 'c', d: 'M6.5 13a1.7 1.7 0 0 0 3 0' }),
    h('path', { key: 'd', d: 'M2.2 2.2l11.6 11.6' }),
  ]);
}

export function IconAlert(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('path', { key: 'a', d: 'M7.15 2.45a1 1 0 0 1 1.7 0l5.15 8.9A1 1 0 0 1 13.15 13H2.85a1 1 0 0 1-.85-1.65l5.15-8.9Z' }),
    h('path', { key: 'b', d: 'M8 6.1v3.1' }),
    h('circle', { key: 'c', cx: 8, cy: 11.1, r: 0.6, fill: 'currentColor', stroke: 'none' }),
  ]);
}

export function IconCheck(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('path', { key: 'a', d: 'M3 8.4l3.2 3.2L13 4.6' }),
  ]);
}

export function IconCheckCircle(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('circle', { key: 'a', cx: 8, cy: 8, r: 5.8 }),
    h('path', { key: 'b', d: 'M5.3 8.2l1.8 1.8 3.6-3.7' }),
  ]);
}

export function IconX(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('path', { key: 'a', d: 'M4 4l8 8M12 4l-8 8' }),
  ]);
}

export function IconExternalLink(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('path', { key: 'a', d: 'M9.2 2.5h4.3v4.3' }),
    h('path', { key: 'b', d: 'M7 9L13.5 2.5' }),
    h('path', { key: 'c', d: 'M12.5 9.2v3.3a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3.3' }),
  ]);
}

export function IconSearch(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('circle', { key: 'a', cx: 7.2, cy: 7.2, r: 4.5 }),
    h('path', { key: 'b', d: 'M10.6 10.6L13.8 13.8' }),
  ]);
}

export function IconSettings(props: IconProps): ReactNode {
  return svg(props.size ?? 13, props.className, [
    h('circle', { key: 'c', cx: 8, cy: 8, r: 2.3 }),
    h('path', {
      key: 'p',
      d: 'M8 2.1v1.5M8 12.4v1.5M2.1 8h1.5M12.4 8h1.5M3.8 3.8l1.1 1.1M11.1 11.1l1.1 1.1M12.2 3.8l-1.1 1.1M4.9 11.1l-1.1 1.1',
    }),
  ]);
}

export function IconChevronRight(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('path', { key: 'a', d: 'M6 3.5L10.5 8 6 12.5' }),
  ]);
}

export function IconChevronDown(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('path', { key: 'a', d: 'M3.5 6L8 10.5 12.5 6' }),
  ]);
}

export function IconPlay(props: IconProps): ReactNode {
  return svg(props.size ?? 11, props.className, [
    h('path', { key: 'a', d: 'M4.5 3.2l8 4.8-8 4.8V3.2Z', fill: 'currentColor', stroke: 'none' }),
  ]);
}

export function IconStop(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('rect', { key: 'a', x: 3.5, y: 3.5, width: 9, height: 9, rx: 1.5 }),
  ]);
}

export function IconSkip(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('path', { key: 'a', d: 'M3.5 8h9' }),
  ]);
}

export function IconClock(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('circle', { key: 'a', cx: 8, cy: 8, r: 5.8 }),
    h('path', { key: 'b', d: 'M8 4.8V8l2.2 1.4' }),
  ]);
}

export function IconTerminal(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('rect', { key: 'a', x: 2, y: 2.8, width: 12, height: 10.4, rx: 1.8 }),
    h('path', { key: 'b', d: 'M4.8 6.4l2.1 1.8-2.1 1.8M8.2 10h2.8' }),
  ]);
}

export function IconRotate(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('path', { key: 'a', d: 'M13 8a5 5 0 1 1-1.3-3.4' }),
    h('path', { key: 'b', d: 'M13 2.8v2.6h-2.6' }),
  ]);
}

export function IconTrash(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('path', { key: 'a', d: 'M2.8 4.5h10.4M6.2 4.5V3a.8.8 0 0 1 .8-.8h2a.8.8 0 0 1 .8.8v1.5' }),
    h('path', { key: 'b', d: 'M4.2 4.5l.6 8.3a1 1 0 0 0 1 .9h4.4a1 1 0 0 0 1-.9l.6-8.3' }),
  ]);
}

export function IconCopy(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('rect', { key: 'a', x: 5.5, y: 5.5, width: 8, height: 8, rx: 1.4 }),
    h('path', { key: 'b', d: 'M10.5 5.5V3.7a1.2 1.2 0 0 0-1.2-1.2H3.7a1.2 1.2 0 0 0-1.2 1.2v5.6a1.2 1.2 0 0 0 1.2 1.2h1.8' }),
  ]);
}

export function IconLink(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('path', { key: 'a', d: 'M6.8 9.2l2.4-2.4' }),
    h('path', { key: 'b', d: 'M5.2 10.8l-1.1 1.1a2.3 2.3 0 0 1-3.2-3.2l2-2a2.3 2.3 0 0 1 3.2 0' }),
    h('path', { key: 'c', d: 'M10.8 5.2l1.1-1.1a2.3 2.3 0 1 1 3.2 3.2l-2 2a2.3 2.3 0 0 1-3.2 0' }),
  ]);
}

export function IconPlus(props: IconProps): ReactNode {
  return svg(props.size ?? 12, props.className, [
    h('path', { key: 'a', d: 'M8 3.2v9.6M3.2 8h9.6' }),
  ]);
}
