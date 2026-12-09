// 侧边栏内的轻量 SVG 图表：useMemo 缓存几何 + 即时 React 浮层提示 + 高亮反馈，
// 零第三方图表库依赖，明暗双主题对比度一致。
import { createElement as h, useMemo, useState, type ReactNode } from 'react';
import { IconChevronDown, IconChevronRight, IconX } from './icons.tsx';

export interface InsightDay { day: string; ok: number; fail: number; other: number; busy: number; p50: number | null }
export interface InsightRecent { k: string; d: number; n: string; t: string; s: number | null }
export interface InsightStep { name: string; count: number; total: number; max: number; failed: number; avg: number }
export interface InsightRunner {
  count: number; ok: number; fail: number; busy_sec: number; util: number;
  p50: number | null; p95: number | null; max: number | null; streak: number;
  daily: number[]; recent: InsightRecent[];
  last_failure: { name: string; started: string; step: string | null } | null;
  steps: InsightStep[];
}
export interface Insights {
  hours: number;
  totals: { count: number; ok: number; fail: number; busy_sec: number; p50: number | null; p95: number | null; runners_active: number };
  days: InsightDay[];
  heat: number[][];
  failing: { name: string; count: number; failed: number; last_failed: string | null }[];
  heavy: { name: string; count: number; total: number; avg: number }[];
  steps: InsightStep[];
  runners: Record<string, InsightRunner>;
}

const C_OK = 'var(--rw-ok)';
const C_FAIL = 'var(--rw-err)';
const C_OTHER = 'var(--rw-fg2)';
const C_ACCENT = 'var(--rw-accent)';

export function fmtDur(sec?: number | null): string {
  if (sec == null || !Number.isFinite(sec)) return '-';
  const s = Math.round(sec);
  if (s < 60) return `${s}s`;
  if (s < 3600) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return r ? `${m}m${r}s` : `${m}m`;
  }
  const hr = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return m ? `${hr}h${m}m` : `${hr}h`;
}

function fmtLocal(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function ago(iso?: string | null): string {
  if (!iso) return '';
  const t = Date.parse(iso.replace(' ', 'T'));
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} 分钟前`;
  if (s < 86400) return `${Math.round(s / 3600)} 小时前`;
  return `${Math.round(s / 86400)} 天前`;
}

const kindColor = (k: string) => (k === 'ok' ? C_OK : k === 'fail' ? C_FAIL : C_OTHER);
const kindText = (k: string) => (k === 'ok' ? '成功' : k === 'fail' ? '失败' : k === 'cancel' ? '取消' : '其他');

/** 小节标题 + 可折叠容器 */
export function Section(props: { title: string; extra?: ReactNode; defaultOpen?: boolean; children?: ReactNode }): ReactNode {
  const [open, setOpen] = useState(props.defaultOpen !== false);
  return h(
    'div',
    { className: 'rw-sec' },
    h(
      'button',
      {
        type: 'button',
        className: 'rw-sec-head',
        'aria-expanded': open,
        onClick: () => setOpen((v) => !v),
      },
      h(
        'span',
        { className: 'rw-sec-title' },
        open ? h(IconChevronDown, { size: 12 }) : h(IconChevronRight, { size: 12 }),
        props.title,
      ),
      props.extra != null && h('span', { className: 'rw-sec-extra' }, props.extra),
    ),
    open && h('div', { className: 'rw-sec-body' }, props.children),
  );
}

/** KPI 小方格 */
function Kpi(props: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'ok' | 'warn' | 'err' }): ReactNode {
  return h(
    'div',
    { className: 'rw-kpi' },
    h('span', { className: 'rw-kpi-label' }, props.label),
    h('span', { className: `rw-kpi-val ${props.tone ? `rw-tone-${props.tone}` : ''}` }, props.value),
    props.sub != null && h('span', { className: 'rw-kpi-sub' }, props.sub),
  );
}

/** 每日任务量堆叠柱（成功/失败/其他）+ 中位耗时折线 + 即时悬浮提示 */
export function DailyChart(props: { days: InsightDay[] }): ReactNode {
  const { days } = props;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const geom = useMemo(() => {
    const W = 300;
    const H = 96;
    const padB = 14;
    const plotH = H - padB - 4;
    if (!days.length) return { W, H, padB, plotH, max: 1, slot: W, labelEvery: 1, bars: [], line: '' };
    const max = Math.max(1, ...days.map((d) => d.ok + d.fail + d.other));
    const maxP = Math.max(1, ...days.map((d) => d.p50 ?? 0));
    const slot = W / days.length;
    const bw = Math.max(2, Math.min(18, slot * 0.7));
    const labelEvery = Math.ceil(days.length / 7);
    const linePts: string[] = [];
    const bars = days.map((d, i) => {
      const x = i * slot + (slot - bw) / 2;
      let y = H - padB;
      const rawSegs: Array<[number, string]> = [[d.ok, C_OK], [d.fail, C_FAIL], [d.other, C_OTHER]];
      const segs: Array<{ y: number; h: number; fill: string }> = [];
      for (const [v, fill] of rawSegs) {
        if (!v) continue;
        const hh = Math.max(0.8, (v / max) * plotH);
        y -= hh;
        segs.push({ y, h: hh, fill });
      }
      const cx = i * slot + slot / 2;
      const py = d.p50 != null ? H - padB - (d.p50 / maxP) * plotH : null;
      if (py != null) linePts.push(`${cx},${py}`);
      return { day: d, x, cx, py, bw, hitX: i * slot, segs };
    });
    return { W, H, padB, plotH, max, slot, labelEvery, bars, line: linePts.join(' ') };
  }, [days]);

  if (!days.length) return h('div', { className: 'rw-empty' }, '暂无数据');

  const hovered = hoverIdx != null && hoverIdx >= 0 && hoverIdx < geom.bars.length ? geom.bars[hoverIdx] : null;
  const tipSide = hoverIdx != null && hoverIdx >= days.length / 2 ? { left: '4px' } : { right: '4px' };

  return h(
    'div',
    { className: 'rw-chart-box', onMouseLeave: () => setHoverIdx(null) },
    h(
      'svg',
      { viewBox: `0 0 ${geom.W} ${geom.H}`, className: 'rw-svg', preserveAspectRatio: 'none' },
      [0.5, 1].map((f) =>
        h('line', {
          key: f,
          x1: 0,
          x2: geom.W,
          y1: geom.H - geom.padB - f * geom.plotH,
          y2: geom.H - geom.padB - f * geom.plotH,
          className: 'rw-gridline',
        }),
      ),
      geom.bars.map((b, i) => {
        const active = hoverIdx === i;
        const dimmed = hoverIdx != null && !active;
        return h(
          'g',
          {
            key: b.day.day,
            className: active ? 'rw-bar-active' : dimmed ? 'rw-bar-dim' : undefined,
            onMouseEnter: () => setHoverIdx(i),
          },
          h('rect', {
            x: b.hitX,
            y: 0,
            width: geom.slot,
            height: geom.H - geom.padB,
            fill: active ? 'var(--rw-hover-bg)' : 'transparent',
          }),
          b.segs.map((seg, j) =>
            h('rect', {
              key: j,
              x: b.x,
              y: seg.y,
              width: b.bw,
              height: seg.h,
              fill: seg.fill,
              rx: 1,
            }),
          ),
        );
      }),
      geom.line.includes(' ') &&
        h('polyline', {
          points: geom.line,
          fill: 'none',
          stroke: C_ACCENT,
          strokeWidth: 1.4,
          strokeDasharray: '3 2',
          vectorEffect: 'non-scaling-stroke',
          style: { pointerEvents: 'none' },
        }),
      hovered &&
        hovered.py != null &&
        h('circle', {
          cx: hovered.cx,
          cy: hovered.py,
          r: 2.6,
          fill: C_ACCENT,
          stroke: 'var(--rw-bg)',
          strokeWidth: 1,
          style: { pointerEvents: 'none' },
        }),
      days.map(
        (d, i) =>
          (i % geom.labelEvery === 0 || i === days.length - 1) &&
          h(
            'text',
            {
              key: `l${d.day}`,
              x: i * geom.slot + geom.slot / 2,
              y: geom.H - 3,
              className: 'rw-axis',
              textAnchor: 'middle',
            },
            d.day.slice(5),
          ),
      ),
    ),
    hovered &&
      h(
        'div',
        { className: 'rw-chart-tip', style: tipSide, role: 'tooltip' },
        h('div', { className: 'rw-chart-tip-title' }, hovered.day.day),
        h(
          'div',
          null,
          `共 ${hovered.day.ok + hovered.day.fail + hovered.day.other} 次 · 成功 ${hovered.day.ok} / 失败 ${hovered.day.fail}${hovered.day.other ? ` / 其他 ${hovered.day.other}` : ''}`,
        ),
        h(
          'div',
          { className: 'rw-chart-tip-sub' },
          `中位 ${fmtDur(hovered.day.p50)} · 机时 ${fmtDur(hovered.day.busy)}`,
        ),
      ),
    h(
      'div',
      { className: 'rw-legend' },
      h('span', null, h('i', { style: { background: C_OK } }), '成功'),
      h('span', null, h('i', { style: { background: C_FAIL } }), '失败'),
      h('span', null, h('i', { className: 'rw-legend-dash' }), '中位耗时'),
      h('span', { className: 'rw-legend-max' }, `峰值 ${geom.max} 次/天`),
    ),
  );
}

/** 星期 × 小时 热力图（本地时区）+ 即时悬浮提示 */
export function Heatmap(props: { heat: number[][] }): ReactNode {
  const { heat } = props;
  const [hoverCell, setHoverCell] = useState<{ r: number; c: number; v: number } | null>(null);
  const names = ['一', '二', '三', '四', '五', '六', '日'];

  const geom = useMemo(() => {
    const max = Math.max(1, ...heat.flat());
    const W = 300;
    const left = 14;
    const cw = (W - left) / 24;
    const ch = 9.5;
    const H = ch * 7 + 12;
    const cells = heat.map((row, r) =>
      row.map((v, c) => ({
        r,
        c,
        v,
        x: left + c * cw + 0.5,
        y: r * ch + 0.5,
        w: cw - 1,
        h: ch - 1,
        fill: v ? `rgba(var(--rw-heat-rgb), ${(0.2 + 0.8 * (v / max)).toFixed(2)})` : 'var(--rw-heat-empty)',
      })),
    );
    return { W, H, left, cw, ch, cells };
  }, [heat]);

  const tipSide = hoverCell && hoverCell.c >= 12 ? { left: '4px' } : { right: '4px' };

  return h(
    'div',
    { className: 'rw-chart-box', onMouseLeave: () => setHoverCell(null) },
    h(
      'svg',
      { viewBox: `0 0 ${geom.W} ${geom.H}`, className: 'rw-svg' },
      geom.cells.map((row, r) =>
        h(
          'g',
          { key: r },
          h('text', { x: 0, y: r * geom.ch + geom.ch - 1.8, className: 'rw-axis' }, names[r]),
          row.map((cell) => {
            const active = hoverCell?.r === cell.r && hoverCell?.c === cell.c;
            return h('rect', {
              key: cell.c,
              x: cell.x,
              y: cell.y,
              width: cell.w,
              height: cell.h,
              rx: 1.5,
              fill: cell.fill,
              stroke: active ? 'var(--rw-fg)' : 'none',
              strokeWidth: active ? 1 : 0,
              onMouseEnter: () => setHoverCell({ r: cell.r, c: cell.c, v: cell.v }),
            });
          }),
        ),
      ),
      [0, 6, 12, 18, 23].map((c) =>
        h(
          'text',
          {
            key: c,
            x: geom.left + c * geom.cw + geom.cw / 2,
            y: geom.H - 1,
            className: 'rw-axis',
            textAnchor: 'middle',
          },
          String(c),
        ),
      ),
    ),
    hoverCell &&
      h(
        'div',
        { className: 'rw-chart-tip', style: tipSide, role: 'tooltip' },
        h(
          'div',
          { className: 'rw-chart-tip-title' },
          `周${names[hoverCell.r]} ${String(hoverCell.c).padStart(2, '0')}:00`,
        ),
        h('div', { className: 'rw-chart-tip-sub' }, `${hoverCell.v} 次任务`),
      ),
  );
}

/** 横向排行条 */
function RankBars(props: { rows: { label: string; value: number; text: string; tip?: string; tone?: string }[] }): ReactNode {
  const max = Math.max(1, ...props.rows.map((r) => r.value));
  return h(
    'div',
    { className: 'rw-rank' },
    props.rows.map((r, i) =>
      h(
        'div',
        { key: `${r.label}-${i}`, className: 'rw-rank-row', title: r.tip ?? r.label },
        h(
          'div',
          { className: 'rw-rank-top' },
          h('span', { className: 'rw-rank-label' }, r.label),
          h('span', { className: 'rw-rank-val' }, r.text),
        ),
        h(
          'div',
          { className: 'rw-rank-track' },
          h('div', {
            className: 'rw-rank-fill',
            style: { width: `${Math.max(2, (r.value / max) * 100)}%`, background: r.tone ?? C_ACCENT },
          }),
        ),
      ),
    ),
  );
}

/** 顶部「全局概览」：KPI + 日趋势 + 热力图 + 失败榜 + 耗时步骤榜 */
export function Overview(props: { data: Insights; rangeLabel: string; defaultOpen?: boolean }): ReactNode {
  const { data } = props;
  const t = data.totals;
  const rate = t.count ? t.ok / t.count : 0;
  return h(
    'div',
    { className: 'rw-overview' },
    h(
      'div',
      { className: 'rw-kpis' },
      h(Kpi, { label: '任务数', value: t.count, sub: `${t.runners_active} 个 runner` }),
      h(Kpi, {
        label: '成功率',
        value: `${(rate * 100).toFixed(1)}%`,
        sub: `失败 ${t.fail}`,
        tone: rate >= 0.9 ? 'ok' : rate >= 0.75 ? 'warn' : 'err',
      }),
      h(Kpi, { label: '耗时 p50 / p95', value: fmtDur(t.p50), sub: fmtDur(t.p95) }),
      h(Kpi, { label: '累计机时', value: fmtDur(t.busy_sec) }),
    ),
    h(Section, { title: `每日任务量（${props.rangeLabel}）`, defaultOpen: props.defaultOpen !== false }, h(DailyChart, { days: data.days })),
    h(Section, { title: '繁忙时段', extra: '星期 × 小时', defaultOpen: false }, h(Heatmap, { heat: data.heat })),
    data.failing.length > 0 &&
      h(
        Section,
        { title: '失败最多的任务', extra: `${data.failing.length} 项`, defaultOpen: false },
        h(RankBars, {
          rows: data.failing.map((f) => ({
            label: f.name,
            value: f.failed,
            text: `${f.failed}/${f.count} · ${((f.failed / f.count) * 100).toFixed(0)}%`,
            tip: `${f.name} · 失败 ${f.failed}/${f.count} · 最近失败 ${fmtLocal(f.last_failed)}`,
            tone: C_FAIL,
          })),
        }),
      ),
    data.steps.length > 0 &&
      h(
        Section,
        { title: '最耗时的步骤', extra: '按累计耗时', defaultOpen: false },
        h(RankBars, {
          rows: data.steps.map((s) => ({
            label: s.name,
            value: s.total,
            text: `均 ${fmtDur(s.avg)} · 共 ${fmtDur(s.total)}`,
            tip: `${s.name} · 执行 ${s.count} 次 · 均 ${fmtDur(s.avg)} · 最长 ${fmtDur(s.max)}`,
          })),
        }),
      ),
  );
}

/** 最近 N 次任务：柱高=耗时，颜色=结果 + 即时悬浮提示 */
export function RecentStrip(props: { recent: InsightRecent[] }): ReactNode {
  const { recent } = props;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const geom = useMemo(() => {
    const W = 300;
    const H = 32;
    if (!recent.length) return { W, H, slot: W, items: [] };
    const n = Math.max(recent.length, 12);
    const slot = W / n;
    const bw = Math.max(2, slot - 2);
    const maxL = Math.log1p(Math.max(1, ...recent.map((x) => x.d)));
    const items = recent.map((x, i) => {
      const hh = Math.max(3, (Math.log1p(x.d) / maxL) * (H - 3));
      return {
        x: i * slot + 1,
        hitX: i * slot,
        y: H - hh,
        bw,
        hh,
        fill: kindColor(x.k),
        rec: x,
      };
    });
    return { W, H, slot, items };
  }, [recent]);

  if (!recent.length) return null;

  const hovered = hoverIdx != null && hoverIdx >= 0 && hoverIdx < geom.items.length ? geom.items[hoverIdx] : null;
  const tipSide = hoverIdx != null && hoverIdx >= recent.length / 2 ? { left: '2px', bottom: 'calc(100% + 4px)', top: 'auto' } : { right: '2px', bottom: 'calc(100% + 4px)', top: 'auto' };

  return h(
    'div',
    { className: 'rw-chart-box', onMouseLeave: () => setHoverIdx(null) },
    h(
      'svg',
      { viewBox: `0 0 ${geom.W} ${geom.H}`, className: 'rw-svg rw-strip', preserveAspectRatio: 'none' },
      geom.items.map((item, i) => {
        const active = hoverIdx === i;
        const dimmed = hoverIdx != null && !active;
        return h(
          'g',
          {
            key: i,
            className: active ? 'rw-bar-active' : dimmed ? 'rw-bar-dim' : undefined,
            onMouseEnter: () => setHoverIdx(i),
          },
          h('rect', { x: item.hitX, y: 0, width: geom.slot, height: geom.H, fill: 'transparent' }),
          h('rect', {
            x: item.x,
            y: item.y,
            width: item.bw,
            height: item.hh,
            rx: 1,
            fill: item.fill,
            stroke: active ? 'var(--rw-fg)' : 'none',
            strokeWidth: active ? 0.9 : 0,
          }),
        );
      }),
    ),
    hovered &&
      h(
        'div',
        { className: 'rw-chart-tip', style: tipSide, role: 'tooltip' },
        h('div', { className: 'rw-chart-tip-title' }, `${fmtLocal(hovered.rec.t)} · ${kindText(hovered.rec.k)}`),
        h('div', null, hovered.rec.n),
        h(
          'div',
          { className: 'rw-chart-tip-sub' },
          `耗时 ${fmtDur(hovered.rec.d)}${hovered.rec.s != null ? ` · 任务分 ${hovered.rec.s}` : ''}`,
        ),
      ),
  );
}

/** 每日活跃迷你折线 + 即时悬浮提示 */
export function DailySpark(props: { daily: number[]; days: InsightDay[] }): ReactNode {
  const { daily, days } = props;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const geom = useMemo(() => {
    const W = 112;
    const H = 22;
    if (daily.length < 2) return { W, H, pts: [] as Array<[number, number]>, poly: '' };
    const max = Math.max(1, ...daily);
    const pts: Array<[number, number]> = daily.map((y, i) => [
      (i / (daily.length - 1)) * W,
      H - 2 - (y / max) * (H - 4),
    ]);
    return { W, H, pts, poly: pts.map((p) => p.join(',')).join(' ') };
  }, [daily]);

  if (daily.length < 2) return null;

  const activePt = hoverIdx != null && hoverIdx >= 0 && hoverIdx < geom.pts.length ? geom.pts[hoverIdx] : null;
  const stepW = geom.W / daily.length;

  return h(
    'div',
    { className: 'rw-spark-box', onMouseLeave: () => setHoverIdx(null) },
    h(
      'svg',
      { viewBox: `0 0 ${geom.W} ${geom.H}`, className: 'rw-spark', preserveAspectRatio: 'none' },
      h('polygon', { points: `0,${geom.H} ${geom.poly} ${geom.W},${geom.H}`, fill: 'var(--rw-accent-soft)' }),
      h('polyline', {
        points: geom.poly,
        fill: 'none',
        stroke: C_ACCENT,
        strokeWidth: 1.35,
        vectorEffect: 'non-scaling-stroke',
      }),
      activePt &&
        h('circle', {
          cx: activePt[0],
          cy: activePt[1],
          r: 2.5,
          fill: C_ACCENT,
          stroke: 'var(--rw-bg)',
          strokeWidth: 0.9,
          style: { pointerEvents: 'none' },
        }),
      geom.pts.map((_, i) =>
        h('rect', {
          key: i,
          x: i * stepW,
          y: 0,
          width: stepW,
          height: geom.H,
          fill: 'transparent',
          onMouseEnter: () => setHoverIdx(i),
        }),
      ),
    ),
    hoverIdx != null &&
      h(
        'div',
        {
          className: 'rw-chart-tip',
          style: { right: 0, bottom: 'calc(100% + 4px)', top: 'auto', whiteSpace: 'nowrap' },
          role: 'tooltip',
        },
        `${days[hoverIdx]?.day ?? `#${hoverIdx + 1}`} · ${daily[hoverIdx] ?? 0} 次`,
      ),
  );
}

/** runner 卡片里的详情块：近况条 + 关键数字 + 最近失败 + 慢步骤 */
export function RunnerDetail(props: { ins: InsightRunner; days: InsightDay[]; expanded: boolean }): ReactNode {
  const r = props.ins;
  const rate = r.count ? r.ok / r.count : 0;
  return h(
    'div',
    { className: 'rw-rdetail' },
    h(
      'div',
      { className: 'rw-sparkline-row' },
      h('span', null, `最近 ${r.recent.length} 次（柱高=耗时）`),
      h('span', { className: r.streak >= 3 ? 'rw-tone-ok' : '' }, r.streak > 0 ? `连续成功 ${r.streak}` : '最近一次未成功'),
    ),
    h(RecentStrip, { recent: r.recent }),
    h(
      'div',
      { className: 'rw-mini-stats' },
      h(
        'span',
        { title: '成功 / 失败' },
        h('b', { className: 'rw-tone-ok' }, r.ok),
        ' / ',
        h('b', { className: r.fail ? 'rw-tone-err' : '' }, r.fail),
      ),
      h('span', { title: '耗时 p50 / p95 / 最长' }, `p50 ${fmtDur(r.p50)} · p95 ${fmtDur(r.p95)}`),
      h('span', { title: '本周期内跑任务的时间占比' }, `占用 ${(r.util * 100).toFixed(r.util < 0.1 ? 1 : 0)}%`),
    ),
    h(
      'div',
      { className: 'rw-sparkline-row' },
      h('span', null, '每日任务量'),
      h(DailySpark, { daily: r.daily, days: props.days }),
    ),
    r.last_failure &&
      h(
        'div',
        { className: 'rw-lastfail', title: `${r.last_failure.name}\n${r.last_failure.step ?? ''}` },
        h(
          'span',
          { className: 'rw-lastfail-head' },
          h(IconX, { size: 11 }),
          '最近失败 ',
        ),
        h('span', null, `${ago(r.last_failure.started)} · ${r.last_failure.name}`),
        r.last_failure.step && h('div', { className: 'rw-lastfail-step' }, `卡在：${r.last_failure.step}`),
      ),
    props.expanded &&
      r.steps.length > 0 &&
      h(
        'div',
        { className: 'rw-rdetail-steps' },
        h(
          'div',
          { className: 'rw-sparkline-row' },
          h('span', null, '该 runner 最耗时步骤'),
          h('span', null, `成功率 ${(rate * 100).toFixed(0)}%`),
        ),
        h(RankBars, {
          rows: r.steps.map((s) => ({
            label: s.name,
            value: s.total,
            text: `均 ${fmtDur(s.avg)}`,
            tip: `${s.name} · ${s.count} 次 · 均 ${fmtDur(s.avg)} · 最长 ${fmtDur(s.max)}`,
            tone: s.failed ? C_FAIL : undefined,
          })),
        }),
      ),
  );
}

/** 正在跑的任务：步骤时间线（每格一个步骤） */
export function StepTimeline(props: { steps: { name: string; result?: string | null; state?: string | null }[]; current?: string | null }): ReactNode {
  const steps = props.steps;
  if (!steps.length) return null;
  let runningSeen = false;
  return h(
    'div',
    { className: 'rw-timeline' },
    steps.map((s, i) => {
      const st = String(s.state ?? '').toLowerCase();
      const r = String(s.result ?? '').toLowerCase();
      let cls = 'rw-tl-pending';
      if (st === 'completed' || r === 'succeeded' || r === 'success') cls = 'rw-tl-ok';
      else if (st === 'failed' || r === 'failed' || r === 'failure') cls = 'rw-tl-fail';
      else if (st === 'skipped' || st === 'cancelled' || r === 'skipped' || r === 'cancelled') cls = 'rw-tl-skip';
      else if (st === 'in_progress' || (!runningSeen && (s.name === props.current || (st === '' && s.result == null)))) {
        cls = 'rw-tl-run';
        runningSeen = true;
      }
      return h('span', { key: i, className: `rw-tl ${cls}`, title: `${i + 1}. ${s.name}` });
    }),
  );
}
