import { createElement as h, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { IconAlert, IconCheckCircle, IconTrash, IconX } from './icons.tsx';
import {
  alertKindLabel,
  alertMessage,
  alertSeverity,
  formatClock,
  formatRelativeTime,
  type AlertRecord,
} from './types.ts';

export interface AlertsDrawerProps {
  open: boolean;
  alerts: AlertRecord[];
  relNowMs: number;
  onClose: () => void;
  onCleared: () => void;
}

export function AlertsDrawer(props: AlertsDrawerProps): ReactNode {
  const { open, alerts, relNowMs, onClose, onCleared } = props;
  const [clearing, setClearing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!open) return null;

  const sorted = [...alerts].sort((a, b) => {
    const seqDiff = Number(b.seq ?? 0) - Number(a.seq ?? 0);
    if (seqDiff !== 0) return seqDiff;
    return String(b.at ?? '').localeCompare(String(a.at ?? ''));
  });

  const handleClear = async () => {
    if (clearing || sorted.length === 0) return;
    setClearing(true);
    setErr(null);
    try {
      const res = await fetch('/dsh-runner-watcher/api/alerts/clear', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
        cache: 'no-store',
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || `清空失败 (${res.status})`);
      }
      onCleared();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : '清空告警失败');
    } finally {
      setClearing(false);
    }
  };

  return h(
    'div',
    {
      className: 'rw-drawer-backdrop',
      role: 'dialog',
      'aria-modal': true,
      'aria-label': '告警历史',
      onClick: (e: ReactMouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) onClose();
      },
    },
    h(
      'div',
      { className: 'rw-drawer', 'data-testid': 'rw-alerts-drawer' },
      h(
        'div',
        { className: 'rw-drawer-head' },
        h(
          'div',
          { className: 'rw-drawer-title' },
          h(IconAlert, { size: 14 }),
          `告警历史（${sorted.length}）`,
        ),
        h(
          'div',
          { className: 'rw-drawer-head-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'rw-btn rw-btn-xs rw-btn-danger',
              disabled: clearing || sorted.length === 0,
              onClick: handleClear,
            },
            h(IconTrash, { size: 11 }),
            clearing ? '清空中…' : '清空记录',
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'rw-btn rw-btn-xs rw-btn-icon',
              onClick: onClose,
              title: '关闭告警历史',
              'aria-label': '关闭告警历史',
            },
            h(IconX, { size: 12 }),
          ),
        ),
      ),
      h(
        'div',
        { className: 'rw-drawer-body' },
        err && h('div', { className: 'rw-err-banner' }, err),
        sorted.length === 0
          ? h('div', { className: 'rw-empty' }, '暂无历史告警记录')
          : sorted.map((al) => {
              const sev = alertSeverity(al);
              const kindLabel = alertKindLabel(al.kind);
              const msg = alertMessage(al);
              const icon = sev === 'info' ? h(IconCheckCircle, { size: 11 }) : h(IconAlert, { size: 11 });
              return h(
                'div',
                { key: `${al.id}-${al.seq}`, className: `rw-alert-item rw-alert-item-${sev}` },
                h(
                  'div',
                  { className: 'rw-alert-item-top' },
                  h('span', { className: `rw-alert-kind rw-alert-kind-${sev}` }, icon, kindLabel),
                  h(
                    'span',
                    { className: 'rw-alert-time', title: al.at },
                    `${formatClock(al.at)} · ${formatRelativeTime(al.at, relNowMs)}`,
                  ),
                ),
                h('div', { className: 'rw-alert-msg' }, msg),
                (al.runner_name || al.scope || al.host_group) &&
                  h(
                    'div',
                    { className: 'rw-alert-meta' },
                    al.runner_name && h('span', null, al.runner_name),
                    al.host_group && h('span', null, `主机组 ${al.host_group}`),
                    al.scope && h('span', null, al.scope),
                  ),
              );
            }),
      ),
    ),
  );
}
