// 侧边栏内的轻量 SVG 图表。全部用 viewBox 自适应宽度，悬停用原生 <title> 提示，
// 不引第三方图表库，避免打包体积和 HMR 样式问题。
import { createElement as h, useState, type ReactNode } from 'react';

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
const C_OTHER = 'rgba(148,163,184,.55)';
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
  return h('div', { className: 'rw-sec' },
    h('div', { className: 'rw-sec-head', onClick: () => setOpen(!open) },
      h('span', { className: 'rw-sec-title' }, `${open ? '▾' : '▸'} ${props.title}`),
      props.extra != null && h('span', { className: 'rw-sec-extra' }, props.extra),
    ),
    open && h('div', { className: 'rw-sec-body' }, props.children),
  );
}

/** KPI 小方格 */
function Kpi(props: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'ok' | 'warn' | 'err' }): ReactNode {
  return h('div', { className: 'rw-kpi' },
    h('span', { className: 'rw-kpi-label' }, props.label),
    h('span', { className: `rw-kpi-val ${props.tone ? `rw-tone-${props.tone}` : ''}` }, props.value),
    props.sub != null && h('span', { className: 'rw-kpi-sub' }, props.sub),
  );
}

/** 每日任务量堆叠柱（成功/失败/其他）+ 中位耗时折线 */
export function DailyChart(props: { days: InsightDay[] }): ReactNode {
  const days = props.days;
  if (!days.length) return h('div', { className: 'rw-empty' }, '暂无数据');
  const W = 300;
  const H = 96;
  const padB = 14;
  const plotH = H - padB - 4;
  const max = Math.max(1, ...days.map((d) => d.ok + d.fail + d.other));
  const maxP = Math.max(1, ...days.map((d) => d.p50 ?? 0));
  const slot = W / days.length;
  const bw = Math.max(2, Math.min(18, slot * 0.7));
  const labelEvery = Math.ceil(days.length / 7);
  const line: string[] = [];
  const bars: ReactNode[] = [];
  days.forEach((d, i) => {
    const x = i * slot + (slot - bw) / 2;
    let y = H - padB;
    const segs: [number, string][] = [[d.ok, C_OK], [d.fail, C_FAIL], [d.other, C_OTHER]];
    const total = d.ok + d.fail + d.other;
    const tip = `${d.day}\n共 ${total} 次：成功 ${d.ok} / 失败 ${d.fail}${d.other ? ` / 其他 ${d.other}` : ''}\n中位耗时 ${fmtDur(d.p50)} · 机时 ${fmtDur(d.busy)}`;
    const g: ReactNode[] = [h('title', { key: 't' }, tip)];
    g.push(h('rect', { key: 'hit', x: i * slot, y: 0, width: slot, height: H - padB, fill: 'transparent' }));
    segs.forEach(([v, c], j) => {
      if (!v) return;
      const hh = (v / max) * plotH;
      y -= hh;
      g.push(h('rect', { key: j, x, y, width: bw, height: Math.max(0.8, hh), fill: c, rx: 1 }));
    });
    bars.push(h('g', { key: d.day, className: 'rw-hover' }, g));
    if (d.p50 != null) line.push(`${i * slot + slot / 2},${H - padB - (d.p50 / maxP) * plotH}`);
  });
  return h('div', null,
    h('svg', { viewBox: `0 0 ${W} ${H}`, className: 'rw-svg', preserveAspectRatio: 'none' },
      [0.5, 1].map((f) => h('line', { key: f, x1: 0, x2: W, y1: H - padB - f * plotH, y2: H - padB - f * plotH, className: 'rw-gridline' })),
      bars,
      line.length > 1 && h('polyline', { points: line.join(' '), fill: 'none', stroke: C_ACCENT, strokeWidth: 1.4, strokeDasharray: '3 2', vectorEffect: 'non-scaling-stroke' }),
      days.map((d, i) => (i % labelEvery === 0 || i === days.length - 1)
        && h('text', { key: `l${d.day}`, x: i * slot + slot / 2, y: H - 3, className: 'rw-axis', textAnchor: 'middle' }, d.day.slice(5))),
    ),
    h('div', { className: 'rw-legend' },
      h('span', null, h('i', { style: { background: C_OK } }), '成功'),
      h('span', null, h('i', { style: { background: C_FAIL } }), '失败'),
      h('span', null, h('i', { className: 'rw-legend-dash' }), '中位耗时'),
      h('span', { className: 'rw-legend-max' }, `峰值 ${max} 次/天`),
    ),
  );
}

/** 星期 × 小时 热力图（本地时区） */
export function Heatmap(props: { heat: number[][] }): ReactNode {
  const heat = props.heat;
  const max = Math.max(1, ...heat.flat());
  const names = ['一', '二', '三', '四', '五', '六', '日'];
  const W = 300;
  const left = 14;
  const cw = (W - left) / 24;
  const ch = 9;
  const H = ch * 7 + 12;
  return h('svg', { viewBox: `0 0 ${W} ${H}`, className: 'rw-svg' },
    heat.map((row, r) => h('g', { key: r },
      h('text', { x: 0, y: r * ch + ch - 1.5, className: 'rw-axis' }, names[r]),
      row.map((v, c) => h('rect', {
        key: c, x: left + c * cw + 0.5, y: r * ch + 0.5, width: cw - 1, height: ch - 1, rx: 1.5,
        fill: v ? `rgba(76,141,255,${(0.18 + 0.82 * (v / max)).toFixed(2)})` : 'rgba(128,128,128,.12)',
      }, h('title', null, `周${names[r]} ${String(c).padStart(2, '0')}:00  ${v} 次`))),
    )),
    [0, 6, 12, 18, 23].map((c) => h('text', { key: c, x: left + c * cw + cw / 2, y: H - 1, className: 'rw-axis', textAnchor: 'middle' }, String(c))),
  );
}

/** 横向排行条 */
function RankBars(props: { rows: { label: string; value: number; text: string; tip?: string; tone?: string }[] }): ReactNode {
  const max = Math.max(1, ...props.rows.map((r) => r.value));
  return h('div', { className: 'rw-rank' },
    props.rows.map((r, i) => h('div', { key: `${r.label}-${i}`, className: 'rw-rank-row', title: r.tip ?? r.label },
      h('div', { className: 'rw-rank-top' },
        h('span', { className: 'rw-rank-label' }, r.label),
        h('span', { className: 'rw-rank-val' }, r.text),
      ),
      h('div', { className: 'rw-rank-track' },
        h('div', { className: 'rw-rank-fill', style: { width: `${Math.max(2, (r.value / max) * 100)}%`, background: r.tone ?? C_ACCENT } }),
      ),
    )),
  );
}

/** 顶部「全局概览」：KPI + 日趋势 + 热力图 + 失败榜 + 耗时步骤榜 */
export function Overview(props: { data: Insights; rangeLabel: string; defaultOpen?: boolean }): ReactNode {
  const { data } = props;
  const t = data.totals;
  const rate = t.count ? t.ok / t.count : 0;
  return h('div', { className: 'rw-overview' },
    h('div', { className: 'rw-kpis' },
      h(Kpi, { label: '任务数', value: t.count, sub: `${t.runners_active} 个 runner` }),
      h(Kpi, { label: '成功率', value: `${(rate * 100).toFixed(1)}%`, sub: `失败 ${t.fail}`, tone: rate >= 0.9 ? 'ok' : rate >= 0.75 ? 'warn' : 'err' }),
      h(Kpi, { label: '耗时 p50 / p95', value: fmtDur(t.p50), sub: fmtDur(t.p95) }),
      h(Kpi, { label: '累计机时', value: fmtDur(t.busy_sec) }),
    ),
    h(Section, { title: `每日任务量（${props.rangeLabel}）`, defaultOpen: props.defaultOpen !== false }, h(DailyChart, { days: data.days })),
    h(Section, { title: '繁忙时段', extra: '星期 × 小时', defaultOpen: false }, h(Heatmap, { heat: data.heat })),
    data.failing.length > 0 && h(Section, { title: '失败最多的任务', extra: `${data.failing.length} 项`, defaultOpen: false },
      h(RankBars, {
        rows: data.failing.map((f) => ({
          label: f.name,
          value: f.failed,
          text: `${f.failed}/${f.count} · ${((f.failed / f.count) * 100).toFixed(0)}%`,
          tip: `${f.name}\n失败 ${f.failed} / 共 ${f.count}\n最近失败 ${fmtLocal(f.last_failed)}`,
          tone: C_FAIL,
        })),
      }),
    ),
    data.steps.length > 0 && h(Section, { title: '最耗时的步骤', extra: '按累计耗时', defaultOpen: false },
      h(RankBars, {
        rows: data.steps.map((s) => ({
          label: s.name,
          value: s.total,
          text: `均 ${fmtDur(s.avg)} · 共 ${fmtDur(s.total)}`,
          tip: `${s.name}\n执行 ${s.count} 次，平均 ${fmtDur(s.avg)}，最长 ${fmtDur(s.max)}${s.failed ? `，失败 ${s.failed} 次` : ''}`,
        })),
      }),
    ),
  );
}

/** 最近 N 次任务：柱高=耗时，颜色=结果 */
export function RecentStrip(props: { recent: InsightRecent[] }): ReactNode {
  const list = props.recent;
  if (!list.length) return null;
  const W = 300;
  const H = 30;
  const n = Math.max(list.length, 12);
  const slot = W / n;
  const bw = Math.max(2, slot - 2);
  const maxL = Math.log1p(Math.max(1, ...list.map((x) => x.d)));
  return h('svg', { viewBox: `0 0 ${W} ${H}`, className: 'rw-svg rw-strip', preserveAspectRatio: 'none' },
    list.map((x, i) => {
      const hh = Math.max(3, (Math.log1p(x.d) / maxL) * (H - 2));
      return h('g', { key: i, className: 'rw-hover' },
        h('rect', { x: i * slot, y: 0, width: slot, height: H, fill: 'transparent' }),
        h('rect', { x: i * slot + 1, y: H - hh, width: bw, height: hh, rx: 1, fill: kindColor(x.k) }),
        h('title', null, `${fmtLocal(x.t)}  ${kindText(x.k)}\n${x.n}\n耗时 ${fmtDur(x.d)}${x.s != null ? ` · 任务分 ${x.s}` : ''}`),
      );
    }),
  );
}

/** 每日活跃迷你折线 */
export function DailySpark(props: { daily: number[]; days: InsightDay[] }): ReactNode {
  const v = props.daily;
  if (v.length < 2) return null;
  const W = 120;
  const H = 22;
  const max = Math.max(1, ...v);
  const pts = v.map((y, i) => [(i / (v.length - 1)) * W, H - 2 - (y / max) * (H - 4)]);
  const d = pts.map((p) => p.join(',')).join(' ');
  return h('svg', { viewBox: `0 0 ${W} ${H}`, className: 'rw-spark', preserveAspectRatio: 'none' },
    h('polygon', { points: `0,${H} ${d} ${W},${H}`, fill: 'rgba(76,141,255,.15)' }),
    h('polyline', { points: d, fill: 'none', stroke: C_ACCENT, strokeWidth: 1.3, vectorEffect: 'non-scaling-stroke' }),
    pts.map((p, i) => h('circle', { key: i, cx: p[0], cy: p[1], r: 6, fill: 'transparent' },
      h('title', null, `${props.days[i]?.day ?? ''}  ${v[i]} 次`))),
  );
}

/** runner 卡片里的详情块：近况条 + 关键数字 + 最近失败 + 慢步骤 */
export function RunnerDetail(props: { ins: InsightRunner; days: InsightDay[]; expanded: boolean }): ReactNode {
  const r = props.ins;
  const rate = r.count ? r.ok / r.count : 0;
  return h('div', { className: 'rw-rdetail' },
    h('div', { className: 'rw-sparkline-row' },
      h('span', null, `最近 ${r.recent.length} 次（柱高=耗时）`),
      h('span', { className: r.streak >= 3 ? 'rw-tone-ok' : '' }, r.streak > 0 ? `连续成功 ${r.streak}` : '最近一次未成功'),
    ),
    h(RecentStrip, { recent: r.recent }),
    h('div', { className: 'rw-mini-stats' },
      h('span', { title: '成功 / 失败' }, h('b', { className: 'rw-tone-ok' }, r.ok), ' / ', h('b', { className: r.fail ? 'rw-tone-err' : '' }, r.fail)),
      h('span', { title: '耗时 p50 / p95 / 最长' }, `p50 ${fmtDur(r.p50)} · p95 ${fmtDur(r.p95)}`),
      h('span', { title: '本周期内跑任务的时间占比' }, `占用 ${(r.util * 100).toFixed(r.util < 0.1 ? 1 : 0)}%`),
    ),
    h('div', { className: 'rw-sparkline-row' },
      h('span', null, '每日任务量'),
      h(DailySpark, { daily: r.daily, days: props.days }),
    ),
    r.last_failure && h('div', { className: 'rw-lastfail', title: `${r.last_failure.name}\n${r.last_failure.step ?? ''}` },
      h('span', { className: 'rw-tone-err' }, '✗ 最近失败 '),
      h('span', null, `${ago(r.last_failure.started)} · ${r.last_failure.name}`),
      r.last_failure.step && h('div', { className: 'rw-lastfail-step' }, `卡在：${r.last_failure.step}`),
    ),
    props.expanded && r.steps.length > 0 && h('div', { className: 'rw-rdetail-steps' },
      h('div', { className: 'rw-sparkline-row' }, h('span', null, '该 runner 最耗时步骤'), h('span', null, `成功率 ${(rate * 100).toFixed(0)}%`)),
      h(RankBars, {
        rows: r.steps.map((s) => ({
          label: s.name,
          value: s.total,
          text: `均 ${fmtDur(s.avg)}`,
          tip: `${s.name}\n${s.count} 次，平均 ${fmtDur(s.avg)}，最长 ${fmtDur(s.max)}${s.failed ? `，失败 ${s.failed}` : ''}`,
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
  return h('div', { className: 'rw-timeline' },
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
