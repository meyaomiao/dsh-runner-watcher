window.__ModuleLoader__.load({ id: "dsh-runner-watcher", factory: (require) => {
var module = { exports: {} };
var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.ts
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(client_exports);

// src/mount.ts
var import_react3 = require("react");

// src/app.tsx
var import_react2 = require("react");

// src/types.ts
function isRunnerOnline(r) {
  if (r.github) return r.github.status === "online";
  if (r.state === "offline" || r.state === "missing" || r.state === "error" || r.state === "failed") return false;
  return r.state === "idle" || r.state === "busy" || r.listener_running === true || r.worker_running === true;
}
function isRunnerBusy(r) {
  if (r.github) return r.github.status === "online" && r.github.busy === true;
  return r.state === "busy" || r.worker_running === true || Boolean(r.current_job);
}
function runnerScopeDisplay(r) {
  if (r.scope?.display_name) return r.scope.display_name;
  const url = r.identity?.githubUrl;
  if (!url) return "";
  const cleaned = url.replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "");
  const parts = cleaned.split("/").filter(Boolean);
  return parts.length >= 2 ? parts[1] : parts[0] ?? "";
}
function compactRunnerTitle(r, groupMode) {
  const name2 = r.label || r.identity?.agentName || r.id;
  const scope = runnerScopeDisplay(r);
  const hostGroup = r.host_group || "Other";
  if (groupMode === "byRepo") {
    return hostGroup ? `${name2} \xB7 ${hostGroup}` : name2;
  }
  if (!scope) return name2;
  const nameLower = name2.toLowerCase();
  const cleanScope = scope.replace(/^@/, "").toLowerCase();
  const tokens = cleanScope.split(/[-_/.]+/).filter((t) => t.length >= 4);
  const alreadyMentions = tokens.length > 0 ? tokens.some((tok) => nameLower.includes(tok)) : cleanScope.length >= 2 && nameLower.includes(cleanScope);
  return alreadyMentions ? name2 : `${name2} (${scope})`;
}
function groupRunners(runners, mode) {
  const map = /* @__PURE__ */ new Map();
  for (const r of runners) {
    const key = mode === "byHost" ? r.host_group || "Other" : runnerScopeDisplay(r) || r.identity?.githubUrl?.replace(/^https?:\/\/github\.com\//, "") || "\u672A\u5F52\u5C5E\u4ED3\u5E93";
    const bucket = map.get(key);
    if (bucket) bucket.push(r);
    else map.set(key, [r]);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
}
function computeSummary(runners, activeJobs) {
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
      headline: runningJobs > 0 ? `${runningJobs} \u9879\u4EFB\u52A1\u8FD0\u884C\u4E2D` : "\u672A\u53D1\u73B0\u81EA\u6258\u7BA1 Runner",
      tone: runningJobs > 0 ? "running" : "muted"
    };
  }
  if (runningJobs > 0) {
    return {
      total,
      online,
      offline,
      busy,
      runningJobs,
      headline: `${runningJobs} \u9879\u4EFB\u52A1\u8FD0\u884C\u4E2D\uFF08${online}/${total} \u5728\u7EBF\uFF09`,
      tone: offline > 0 ? "warn" : "running"
    };
  }
  if (online === total) {
    return {
      total,
      online,
      offline,
      busy,
      runningJobs,
      headline: `\u5168\u90E8\u5728\u7EBF\uFF08${online}/${total}\uFF09`,
      tone: "ok"
    };
  }
  if (online > 0) {
    return {
      total,
      online,
      offline,
      busy,
      runningJobs,
      headline: `\u90E8\u5206\u79BB\u7EBF\uFF08${online}/${total} \u5728\u7EBF\uFF09`,
      tone: "warn"
    };
  }
  return {
    total,
    online,
    offline,
    busy,
    runningJobs,
    headline: `\u5168\u90E8\u79BB\u7EBF\uFF080/${total}\uFF09`,
    tone: "err"
  };
}
function formatDuration(sec) {
  if (sec == null || !Number.isFinite(sec)) return "";
  const total = Math.max(0, Math.round(sec));
  const h2 = Math.floor(total / 3600);
  const m = Math.floor(total % 3600 / 60);
  const s = total % 60;
  if (h2 > 0) return `${h2}h ${String(m).padStart(2, "0")}m`;
  if (m > 0) return `${m}:${String(s).padStart(2, "0")}`;
  return `${s}s`;
}
function formatClock(iso) {
  if (!iso) return "--:--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--";
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
function formatRelativeTime(iso, nowMs = Date.now()) {
  if (!iso) return "--";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "--";
  const delta = Math.max(0, Math.floor((nowMs - ms) / 1e3));
  if (delta < 15) return "\u521A\u521A";
  if (delta < 60) return `${delta} \u79D2\u524D`;
  const mins = Math.floor(delta / 60);
  if (mins < 60) return `${mins} \u5206\u949F\u524D`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} \u5C0F\u65F6\u524D`;
  const days = Math.floor(hours / 24);
  return `${days} \u5929\u524D`;
}
function formatBytes(bytes) {
  const n = Number(bytes ?? 0);
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${i > 0 ? v.toFixed(1) : v.toFixed(0)} ${units[i]}`;
}

// src/badge-store.ts
var current = {
  loaded: false,
  total: 0,
  online: 0,
  busy: 0,
  activeJobs: 0,
  tone: "muted",
  updatedAt: 0
};
var listeners = /* @__PURE__ */ new Set();
var bgTimer = null;
var bgInflight = false;
function emit() {
  for (const fn of listeners) {
    try {
      fn(current);
    } catch {
    }
  }
}
function getBadgeSnapshot() {
  return current;
}
function publishBadgeFromStatus(payload) {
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
    updatedAt: Date.now()
  };
  emit();
}
async function pollBadgeQuietly() {
  if (bgInflight || typeof fetch !== "function") return;
  if (current.loaded && Date.now() - current.updatedAt < 2e4) return;
  bgInflight = true;
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 5e3);
    try {
      const res = await fetch("/dsh-runner-watcher/api/status", { signal: ctrl.signal, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        publishBadgeFromStatus(data);
      }
    } finally {
      clearTimeout(tid);
    }
  } catch {
  } finally {
    bgInflight = false;
  }
}
function subscribeBadge(listener) {
  listeners.add(listener);
  if (!bgTimer && typeof setInterval === "function") {
    pollBadgeQuietly();
    bgTimer = setInterval(pollBadgeQuietly, 3e4);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && bgTimer) {
      clearInterval(bgTimer);
      bgTimer = null;
    }
  };
}

// src/charts.tsx
var import_react = require("react");
var C_OK = "var(--rw-ok)";
var C_FAIL = "var(--rw-err)";
var C_OTHER = "rgba(148,163,184,.55)";
var C_ACCENT = "var(--rw-accent)";
function fmtDur(sec) {
  if (sec == null || !Number.isFinite(sec)) return "-";
  const s = Math.round(sec);
  if (s < 60) return `${s}s`;
  if (s < 3600) {
    const m2 = Math.floor(s / 60);
    const r = s % 60;
    return r ? `${m2}m${r}s` : `${m2}m`;
  }
  const hr = Math.floor(s / 3600);
  const m = Math.round(s % 3600 / 60);
  return m ? `${hr}h${m}m` : `${hr}h`;
}
function fmtLocal(iso) {
  if (!iso) return "-";
  const d = new Date(iso.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function ago(iso) {
  if (!iso) return "";
  const t = Date.parse(iso.replace(" ", "T"));
  if (!Number.isFinite(t)) return "";
  const s = Math.max(0, (Date.now() - t) / 1e3);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} \u5206\u949F\u524D`;
  if (s < 86400) return `${Math.round(s / 3600)} \u5C0F\u65F6\u524D`;
  return `${Math.round(s / 86400)} \u5929\u524D`;
}
var kindColor = (k) => k === "ok" ? C_OK : k === "fail" ? C_FAIL : C_OTHER;
var kindText = (k) => k === "ok" ? "\u6210\u529F" : k === "fail" ? "\u5931\u8D25" : k === "cancel" ? "\u53D6\u6D88" : "\u5176\u4ED6";
function Section(props) {
  const [open, setOpen] = (0, import_react.useState)(props.defaultOpen !== false);
  return (0, import_react.createElement)(
    "div",
    { className: "rw-sec" },
    (0, import_react.createElement)(
      "div",
      { className: "rw-sec-head", onClick: () => setOpen(!open) },
      (0, import_react.createElement)("span", { className: "rw-sec-title" }, `${open ? "\u25BE" : "\u25B8"} ${props.title}`),
      props.extra != null && (0, import_react.createElement)("span", { className: "rw-sec-extra" }, props.extra)
    ),
    open && (0, import_react.createElement)("div", { className: "rw-sec-body" }, props.children)
  );
}
function Kpi(props) {
  return (0, import_react.createElement)(
    "div",
    { className: "rw-kpi" },
    (0, import_react.createElement)("span", { className: "rw-kpi-label" }, props.label),
    (0, import_react.createElement)("span", { className: `rw-kpi-val ${props.tone ? `rw-tone-${props.tone}` : ""}` }, props.value),
    props.sub != null && (0, import_react.createElement)("span", { className: "rw-kpi-sub" }, props.sub)
  );
}
function DailyChart(props) {
  const days = props.days;
  if (!days.length) return (0, import_react.createElement)("div", { className: "rw-empty" }, "\u6682\u65E0\u6570\u636E");
  const W = 300;
  const H = 96;
  const padB = 14;
  const plotH = H - padB - 4;
  const max = Math.max(1, ...days.map((d) => d.ok + d.fail + d.other));
  const maxP = Math.max(1, ...days.map((d) => d.p50 ?? 0));
  const slot = W / days.length;
  const bw = Math.max(2, Math.min(18, slot * 0.7));
  const labelEvery = Math.ceil(days.length / 7);
  const line = [];
  const bars = [];
  days.forEach((d, i) => {
    const x = i * slot + (slot - bw) / 2;
    let y = H - padB;
    const segs = [[d.ok, C_OK], [d.fail, C_FAIL], [d.other, C_OTHER]];
    const total = d.ok + d.fail + d.other;
    const tip = `${d.day}
\u5171 ${total} \u6B21\uFF1A\u6210\u529F ${d.ok} / \u5931\u8D25 ${d.fail}${d.other ? ` / \u5176\u4ED6 ${d.other}` : ""}
\u4E2D\u4F4D\u8017\u65F6 ${fmtDur(d.p50)} \xB7 \u673A\u65F6 ${fmtDur(d.busy)}`;
    const g = [(0, import_react.createElement)("title", { key: "t" }, tip)];
    g.push((0, import_react.createElement)("rect", { key: "hit", x: i * slot, y: 0, width: slot, height: H - padB, fill: "transparent" }));
    segs.forEach(([v, c], j) => {
      if (!v) return;
      const hh = v / max * plotH;
      y -= hh;
      g.push((0, import_react.createElement)("rect", { key: j, x, y, width: bw, height: Math.max(0.8, hh), fill: c, rx: 1 }));
    });
    bars.push((0, import_react.createElement)("g", { key: d.day, className: "rw-hover" }, g));
    if (d.p50 != null) line.push(`${i * slot + slot / 2},${H - padB - d.p50 / maxP * plotH}`);
  });
  return (0, import_react.createElement)(
    "div",
    null,
    (0, import_react.createElement)(
      "svg",
      { viewBox: `0 0 ${W} ${H}`, className: "rw-svg", preserveAspectRatio: "none" },
      [0.5, 1].map((f) => (0, import_react.createElement)("line", { key: f, x1: 0, x2: W, y1: H - padB - f * plotH, y2: H - padB - f * plotH, className: "rw-gridline" })),
      bars,
      line.length > 1 && (0, import_react.createElement)("polyline", { points: line.join(" "), fill: "none", stroke: C_ACCENT, strokeWidth: 1.4, strokeDasharray: "3 2", vectorEffect: "non-scaling-stroke" }),
      days.map((d, i) => (i % labelEvery === 0 || i === days.length - 1) && (0, import_react.createElement)("text", { key: `l${d.day}`, x: i * slot + slot / 2, y: H - 3, className: "rw-axis", textAnchor: "middle" }, d.day.slice(5)))
    ),
    (0, import_react.createElement)(
      "div",
      { className: "rw-legend" },
      (0, import_react.createElement)("span", null, (0, import_react.createElement)("i", { style: { background: C_OK } }), "\u6210\u529F"),
      (0, import_react.createElement)("span", null, (0, import_react.createElement)("i", { style: { background: C_FAIL } }), "\u5931\u8D25"),
      (0, import_react.createElement)("span", null, (0, import_react.createElement)("i", { className: "rw-legend-dash" }), "\u4E2D\u4F4D\u8017\u65F6"),
      (0, import_react.createElement)("span", { className: "rw-legend-max" }, `\u5CF0\u503C ${max} \u6B21/\u5929`)
    )
  );
}
function Heatmap(props) {
  const heat = props.heat;
  const max = Math.max(1, ...heat.flat());
  const names = ["\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D", "\u65E5"];
  const W = 300;
  const left = 14;
  const cw = (W - left) / 24;
  const ch = 9;
  const H = ch * 7 + 12;
  return (0, import_react.createElement)(
    "svg",
    { viewBox: `0 0 ${W} ${H}`, className: "rw-svg" },
    heat.map((row, r) => (0, import_react.createElement)(
      "g",
      { key: r },
      (0, import_react.createElement)("text", { x: 0, y: r * ch + ch - 1.5, className: "rw-axis" }, names[r]),
      row.map((v, c) => (0, import_react.createElement)("rect", {
        key: c,
        x: left + c * cw + 0.5,
        y: r * ch + 0.5,
        width: cw - 1,
        height: ch - 1,
        rx: 1.5,
        fill: v ? `rgba(76,141,255,${(0.18 + 0.82 * (v / max)).toFixed(2)})` : "rgba(128,128,128,.12)"
      }, (0, import_react.createElement)("title", null, `\u5468${names[r]} ${String(c).padStart(2, "0")}:00  ${v} \u6B21`)))
    )),
    [0, 6, 12, 18, 23].map((c) => (0, import_react.createElement)("text", { key: c, x: left + c * cw + cw / 2, y: H - 1, className: "rw-axis", textAnchor: "middle" }, String(c)))
  );
}
function RankBars(props) {
  const max = Math.max(1, ...props.rows.map((r) => r.value));
  return (0, import_react.createElement)(
    "div",
    { className: "rw-rank" },
    props.rows.map((r, i) => (0, import_react.createElement)(
      "div",
      { key: `${r.label}-${i}`, className: "rw-rank-row", title: r.tip ?? r.label },
      (0, import_react.createElement)(
        "div",
        { className: "rw-rank-top" },
        (0, import_react.createElement)("span", { className: "rw-rank-label" }, r.label),
        (0, import_react.createElement)("span", { className: "rw-rank-val" }, r.text)
      ),
      (0, import_react.createElement)(
        "div",
        { className: "rw-rank-track" },
        (0, import_react.createElement)("div", { className: "rw-rank-fill", style: { width: `${Math.max(2, r.value / max * 100)}%`, background: r.tone ?? C_ACCENT } })
      )
    ))
  );
}
function Overview(props) {
  const { data } = props;
  const t = data.totals;
  const rate = t.count ? t.ok / t.count : 0;
  return (0, import_react.createElement)(
    "div",
    { className: "rw-overview" },
    (0, import_react.createElement)(
      "div",
      { className: "rw-kpis" },
      (0, import_react.createElement)(Kpi, { label: "\u4EFB\u52A1\u6570", value: t.count, sub: `${t.runners_active} \u4E2A runner` }),
      (0, import_react.createElement)(Kpi, { label: "\u6210\u529F\u7387", value: `${(rate * 100).toFixed(1)}%`, sub: `\u5931\u8D25 ${t.fail}`, tone: rate >= 0.9 ? "ok" : rate >= 0.75 ? "warn" : "err" }),
      (0, import_react.createElement)(Kpi, { label: "\u8017\u65F6 p50 / p95", value: fmtDur(t.p50), sub: fmtDur(t.p95) }),
      (0, import_react.createElement)(Kpi, { label: "\u7D2F\u8BA1\u673A\u65F6", value: fmtDur(t.busy_sec) })
    ),
    (0, import_react.createElement)(Section, { title: `\u6BCF\u65E5\u4EFB\u52A1\u91CF\uFF08${props.rangeLabel}\uFF09`, defaultOpen: props.defaultOpen !== false }, (0, import_react.createElement)(DailyChart, { days: data.days })),
    (0, import_react.createElement)(Section, { title: "\u7E41\u5FD9\u65F6\u6BB5", extra: "\u661F\u671F \xD7 \u5C0F\u65F6", defaultOpen: false }, (0, import_react.createElement)(Heatmap, { heat: data.heat })),
    data.failing.length > 0 && (0, import_react.createElement)(
      Section,
      { title: "\u5931\u8D25\u6700\u591A\u7684\u4EFB\u52A1", extra: `${data.failing.length} \u9879`, defaultOpen: false },
      (0, import_react.createElement)(RankBars, {
        rows: data.failing.map((f) => ({
          label: f.name,
          value: f.failed,
          text: `${f.failed}/${f.count} \xB7 ${(f.failed / f.count * 100).toFixed(0)}%`,
          tip: `${f.name}
\u5931\u8D25 ${f.failed} / \u5171 ${f.count}
\u6700\u8FD1\u5931\u8D25 ${fmtLocal(f.last_failed)}`,
          tone: C_FAIL
        }))
      })
    ),
    data.steps.length > 0 && (0, import_react.createElement)(
      Section,
      { title: "\u6700\u8017\u65F6\u7684\u6B65\u9AA4", extra: "\u6309\u7D2F\u8BA1\u8017\u65F6", defaultOpen: false },
      (0, import_react.createElement)(RankBars, {
        rows: data.steps.map((s) => ({
          label: s.name,
          value: s.total,
          text: `\u5747 ${fmtDur(s.avg)} \xB7 \u5171 ${fmtDur(s.total)}`,
          tip: `${s.name}
\u6267\u884C ${s.count} \u6B21\uFF0C\u5E73\u5747 ${fmtDur(s.avg)}\uFF0C\u6700\u957F ${fmtDur(s.max)}${s.failed ? `\uFF0C\u5931\u8D25 ${s.failed} \u6B21` : ""}`
        }))
      })
    )
  );
}
function RecentStrip(props) {
  const list = props.recent;
  if (!list.length) return null;
  const W = 300;
  const H = 30;
  const n = Math.max(list.length, 12);
  const slot = W / n;
  const bw = Math.max(2, slot - 2);
  const maxL = Math.log1p(Math.max(1, ...list.map((x) => x.d)));
  return (0, import_react.createElement)(
    "svg",
    { viewBox: `0 0 ${W} ${H}`, className: "rw-svg rw-strip", preserveAspectRatio: "none" },
    list.map((x, i) => {
      const hh = Math.max(3, Math.log1p(x.d) / maxL * (H - 2));
      return (0, import_react.createElement)(
        "g",
        { key: i, className: "rw-hover" },
        (0, import_react.createElement)("rect", { x: i * slot, y: 0, width: slot, height: H, fill: "transparent" }),
        (0, import_react.createElement)("rect", { x: i * slot + 1, y: H - hh, width: bw, height: hh, rx: 1, fill: kindColor(x.k) }),
        (0, import_react.createElement)("title", null, `${fmtLocal(x.t)}  ${kindText(x.k)}
${x.n}
\u8017\u65F6 ${fmtDur(x.d)}${x.s != null ? ` \xB7 \u4EFB\u52A1\u5206 ${x.s}` : ""}`)
      );
    })
  );
}
function DailySpark(props) {
  const v = props.daily;
  if (v.length < 2) return null;
  const W = 120;
  const H = 22;
  const max = Math.max(1, ...v);
  const pts = v.map((y, i) => [i / (v.length - 1) * W, H - 2 - y / max * (H - 4)]);
  const d = pts.map((p) => p.join(",")).join(" ");
  return (0, import_react.createElement)(
    "svg",
    { viewBox: `0 0 ${W} ${H}`, className: "rw-spark", preserveAspectRatio: "none" },
    (0, import_react.createElement)("polygon", { points: `0,${H} ${d} ${W},${H}`, fill: "rgba(76,141,255,.15)" }),
    (0, import_react.createElement)("polyline", { points: d, fill: "none", stroke: C_ACCENT, strokeWidth: 1.3, vectorEffect: "non-scaling-stroke" }),
    pts.map((p, i) => (0, import_react.createElement)(
      "circle",
      { key: i, cx: p[0], cy: p[1], r: 6, fill: "transparent" },
      (0, import_react.createElement)("title", null, `${props.days[i]?.day ?? ""}  ${v[i]} \u6B21`)
    ))
  );
}
function RunnerDetail(props) {
  const r = props.ins;
  const rate = r.count ? r.ok / r.count : 0;
  return (0, import_react.createElement)(
    "div",
    { className: "rw-rdetail" },
    (0, import_react.createElement)(
      "div",
      { className: "rw-sparkline-row" },
      (0, import_react.createElement)("span", null, `\u6700\u8FD1 ${r.recent.length} \u6B21\uFF08\u67F1\u9AD8=\u8017\u65F6\uFF09`),
      (0, import_react.createElement)("span", { className: r.streak >= 3 ? "rw-tone-ok" : "" }, r.streak > 0 ? `\u8FDE\u7EED\u6210\u529F ${r.streak}` : "\u6700\u8FD1\u4E00\u6B21\u672A\u6210\u529F")
    ),
    (0, import_react.createElement)(RecentStrip, { recent: r.recent }),
    (0, import_react.createElement)(
      "div",
      { className: "rw-mini-stats" },
      (0, import_react.createElement)("span", { title: "\u6210\u529F / \u5931\u8D25" }, (0, import_react.createElement)("b", { className: "rw-tone-ok" }, r.ok), " / ", (0, import_react.createElement)("b", { className: r.fail ? "rw-tone-err" : "" }, r.fail)),
      (0, import_react.createElement)("span", { title: "\u8017\u65F6 p50 / p95 / \u6700\u957F" }, `p50 ${fmtDur(r.p50)} \xB7 p95 ${fmtDur(r.p95)}`),
      (0, import_react.createElement)("span", { title: "\u672C\u5468\u671F\u5185\u8DD1\u4EFB\u52A1\u7684\u65F6\u95F4\u5360\u6BD4" }, `\u5360\u7528 ${(r.util * 100).toFixed(r.util < 0.1 ? 1 : 0)}%`)
    ),
    (0, import_react.createElement)(
      "div",
      { className: "rw-sparkline-row" },
      (0, import_react.createElement)("span", null, "\u6BCF\u65E5\u4EFB\u52A1\u91CF"),
      (0, import_react.createElement)(DailySpark, { daily: r.daily, days: props.days })
    ),
    r.last_failure && (0, import_react.createElement)(
      "div",
      { className: "rw-lastfail", title: `${r.last_failure.name}
${r.last_failure.step ?? ""}` },
      (0, import_react.createElement)("span", { className: "rw-tone-err" }, "\u2717 \u6700\u8FD1\u5931\u8D25 "),
      (0, import_react.createElement)("span", null, `${ago(r.last_failure.started)} \xB7 ${r.last_failure.name}`),
      r.last_failure.step && (0, import_react.createElement)("div", { className: "rw-lastfail-step" }, `\u5361\u5728\uFF1A${r.last_failure.step}`)
    ),
    props.expanded && r.steps.length > 0 && (0, import_react.createElement)(
      "div",
      { className: "rw-rdetail-steps" },
      (0, import_react.createElement)("div", { className: "rw-sparkline-row" }, (0, import_react.createElement)("span", null, "\u8BE5 runner \u6700\u8017\u65F6\u6B65\u9AA4"), (0, import_react.createElement)("span", null, `\u6210\u529F\u7387 ${(rate * 100).toFixed(0)}%`)),
      (0, import_react.createElement)(RankBars, {
        rows: r.steps.map((s) => ({
          label: s.name,
          value: s.total,
          text: `\u5747 ${fmtDur(s.avg)}`,
          tip: `${s.name}
${s.count} \u6B21\uFF0C\u5E73\u5747 ${fmtDur(s.avg)}\uFF0C\u6700\u957F ${fmtDur(s.max)}${s.failed ? `\uFF0C\u5931\u8D25 ${s.failed}` : ""}`,
          tone: s.failed ? C_FAIL : void 0
        }))
      })
    )
  );
}
function StepTimeline(props) {
  const steps = props.steps;
  if (!steps.length) return null;
  let runningSeen = false;
  return (0, import_react.createElement)(
    "div",
    { className: "rw-timeline" },
    steps.map((s, i) => {
      const st = String(s.state ?? "").toLowerCase();
      const r = String(s.result ?? "").toLowerCase();
      let cls = "rw-tl-pending";
      if (st === "completed" || r === "succeeded" || r === "success") cls = "rw-tl-ok";
      else if (st === "failed" || r === "failed" || r === "failure") cls = "rw-tl-fail";
      else if (st === "skipped" || st === "cancelled" || r === "skipped" || r === "cancelled") cls = "rw-tl-skip";
      else if (st === "in_progress" || !runningSeen && (s.name === props.current || st === "" && s.result == null)) {
        cls = "rw-tl-run";
        runningSeen = true;
      }
      return (0, import_react.createElement)("span", { key: i, className: `rw-tl ${cls}`, title: `${i + 1}. ${s.name}` });
    })
  );
}

// src/styles.ts
var STYLE_ID = "rw-sidebar-styles";
var CSS = `
/* Native sidebar tab title live badge */
.rw-tab-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.rw-tab-dot {
  width: 6.5px;
  height: 6.5px;
  border-radius: 50%;
  flex: none;
}
.rw-tab-dot-ok { background: #34d399; box-shadow: 0 0 5px rgba(52, 211, 153, .6); }
.rw-tab-dot-running { background: #38bdf8; box-shadow: 0 0 6px rgba(56, 189, 248, .75); animation: rw-pulse 1.8s infinite; }
.rw-tab-dot-warn { background: #fb923c; box-shadow: 0 0 5px rgba(251, 146, 60, .6); }
.rw-tab-dot-err { background: #f87171; box-shadow: 0 0 5px rgba(248, 113, 113, .65); }
.rw-tab-dot-muted { background: #9aa1ab; }
.rw-tab-text { font-variant-numeric: tabular-nums; }

.rw-root {
  --rw-bg: var(--dsw-alias-bg-base, #0f1115);
  --rw-layer1: var(--dsw-alias-bg-layer-1, #16181d);
  --rw-layer2: var(--dsw-alias-bg-layer-2, #1c1f26);
  --rw-border: var(--dsw-alias-border-l1, rgba(128,128,128,.22));
  --rw-fg: var(--dsw-alias-label-primary, #e6edf3);
  --rw-fg2: var(--dsw-alias-label-secondary, #9aa1ab);
  --rw-accent: #4c8dff;
  --rw-ok: #34d399;
  --rw-warn: #fbbf24;
  --rw-orange: #fb923c;
  --rw-err: #f87171;
  --rw-blue: #38bdf8;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  position: relative;
  background: var(--rw-bg);
  color: var(--rw-fg);
  font-size: 12.5px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
.rw-root * { box-sizing: border-box; }

/* \u5185\u5D4C\u5B8C\u6574\u770B\u677F\u6D6E\u5C42 */
.rw-board-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  background: var(--rw-bg);
  overscroll-behavior: contain;
}
.rw-board-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-bottom: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  flex: none;
  min-width: 0;
}
.rw-board-title { font-weight: 600; font-size: 12px; flex: none; }
.rw-board-url {
  flex: 1;
  min-width: 0;
  font-size: 10px;
  color: var(--rw-fg2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-btn-close { border-color: rgba(248, 113, 113, .45); color: #f87171; flex: none; }
.rw-board-frame {
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-height: 0;
  border: 0;
  background: #0b1020;
  display: block;
}

/* \u9876\u90E8\u72B6\u6001\u5934\u4E0E\u64CD\u4F5C\u6761 */
.rw-toolbar {
  border-bottom: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  padding: 9px 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: none;
}
.rw-header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.rw-headline {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  font-size: 13px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.rw-headline-ok { color: var(--rw-ok); }
.rw-headline-running { color: var(--rw-blue); }
.rw-headline-warn { color: var(--rw-orange); }
.rw-headline-err { color: var(--rw-err); }
.rw-headline-muted { color: var(--rw-fg2); }

.rw-meta-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  font-size: 10.5px;
  color: var(--rw-fg2);
  font-variant-numeric: tabular-nums;
}
.rw-toolbar-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.rw-toolbar-row.rw-right { margin-left: auto; }

.rw-seg {
  display: inline-flex;
  border: 1px solid var(--rw-border);
  border-radius: 6px;
  overflow: hidden;
  background: var(--rw-layer2);
}
.rw-seg > button {
  border: 0;
  background: transparent;
  color: var(--rw-fg2);
  cursor: pointer;
  padding: 2.5px 7px;
  font-size: 11px;
  font-family: inherit;
  line-height: 1.4;
  white-space: nowrap;
}
.rw-seg > button + button { border-left: 1px solid var(--rw-border); }
.rw-seg > button:hover { color: var(--rw-fg); background: rgba(127,127,127,.12); }
.rw-seg > button.rw-on { background: var(--rw-accent); color: #fff; }

.rw-btn {
  border: 1px solid var(--rw-border);
  background: var(--rw-layer2);
  color: var(--rw-fg);
  border-radius: 6px;
  padding: 2.5px 7px;
  font-size: 11px;
  cursor: pointer;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}
.rw-btn:hover { border-color: var(--rw-accent); color: var(--rw-accent); }
.rw-btn:disabled { opacity: .5; cursor: default; }
.rw-btn-on {
  border-color: rgba(52, 211, 153, .45);
  background: rgba(52, 211, 153, .12);
  color: var(--rw-ok);
}

.rw-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px 12px 28px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* \u544A\u8B66\u5410\u53F8\u6A2A\u5E45 */
.rw-alert-list { display: flex; flex-direction: column; gap: 6px; }
.rw-alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 9px;
  border-radius: 7px;
  font-size: 11px;
  line-height: 1.35;
}
.rw-alert-offline {
  background: rgba(248, 113, 113, .12);
  border: 1px solid rgba(248, 113, 113, .38);
  color: #fca5a5;
}
.rw-alert-recovered {
  background: rgba(52, 211, 153, .12);
  border: 1px solid rgba(52, 211, 153, .35);
  color: #6ee7b7;
}
.rw-alert-dismiss {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: .75;
  font-size: 12px;
  padding: 0 3px;
}
.rw-alert-dismiss:hover { opacity: 1; }

.rw-note-banner {
  font-size: 11px;
  color: var(--rw-fg2);
  padding: 6px 9px;
  border-radius: 6px;
  background: rgba(128,128,128,.08);
  border: 1px solid var(--rw-border);
}
.rw-err-banner {
  font-size: 11px;
  color: var(--rw-err);
  padding: 6px 9px;
  border-radius: 6px;
  background: rgba(248,113,113,.1);
  border: 1px solid rgba(248,113,113,.28);
}

/* \u7F6E\u9876\u8FDB\u884C\u4E2D / \u6392\u961F\u4E2D\u4EFB\u52A1\u533A */
.rw-active-section {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 9px 10px;
  border-radius: 9px;
  border: 1px solid rgba(56, 189, 248, .35);
  background: linear-gradient(180deg, rgba(56, 189, 248, .08), var(--rw-layer1));
}
.rw-active-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  font-weight: 650;
  color: var(--rw-blue);
}
.rw-active-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 9px;
  border-radius: 7px;
  background: var(--rw-layer2);
  border: 1px solid rgba(56, 189, 248, .25);
}
.rw-active-card.rw-active-queued {
  border-color: rgba(251, 146, 60, .35);
}
.rw-active-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.rw-active-title {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-weight: 600;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-active-sub {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 7px;
  font-size: 10.5px;
  color: var(--rw-fg2);
  font-variant-numeric: tabular-nums;
}
.rw-link {
  color: var(--rw-blue);
  text-decoration: none;
  font-size: 10.5px;
  white-space: nowrap;
}
.rw-link:hover { text-decoration: underline; }

/* Runner \u5206\u7EC4 */
.rw-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.rw-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 2px 0;
  font-size: 11px;
  font-weight: 650;
  color: var(--rw-fg2);
  letter-spacing: .02em;
}
.rw-group-count {
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: 99px;
  background: rgba(128,128,128,.14);
}
.rw-group-count-ok { color: var(--rw-ok); background: rgba(52,211,153,.14); }
.rw-group-count-warn { color: var(--rw-orange); background: rgba(251,146,60,.14); }
.rw-group-count-err { color: var(--rw-err); background: rgba(248,113,113,.14); }

/* Runner \u5361\u7247 */
.rw-card {
  border: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  border-radius: 8px;
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: border-color .15s;
}
.rw-card:hover { border-color: rgba(128,128,128,.42); }
.rw-card.rw-card-running {
  border-color: rgba(56, 189, 248, 0.48);
  background: linear-gradient(180deg, rgba(56, 189, 248, 0.06) 0%, var(--rw-layer1) 100%);
}
.rw-card.rw-card-offline {
  border-color: rgba(248, 113, 113, 0.35);
}

.rw-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.rw-card-title {
  font-weight: 600;
  font-size: 12.5px;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-card-right {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: none;
}

.rw-status-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.rw-dot-active {
  background: #38bdf8;
  box-shadow: 0 0 7px #38bdf8;
  animation: rw-pulse 1.8s infinite;
}
.rw-dot-queued { background: #fb923c; box-shadow: 0 0 5px rgba(251, 146, 60, .6); }
.rw-dot-idle { background: var(--rw-ok); box-shadow: 0 0 5px rgba(52, 211, 153, .5); }
.rw-dot-offline { background: var(--rw-err); box-shadow: 0 0 5px rgba(248, 113, 113, .5); }
.rw-dot-unknown { background: #9aa1ab; }

@keyframes rw-pulse {
  0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.7); }
  70% { transform: scale(1.1); box-shadow: 0 0 0 6px rgba(56, 189, 248, 0); }
  100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(56, 189, 248, 0); }
}

.rw-label-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
.rw-label-chip {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(76, 141, 255, .12);
  border: 1px solid rgba(76, 141, 255, .28);
  color: #93c5fd;
  white-space: nowrap;
}
.rw-chip-hosted {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(167, 139, 250, .14);
  border: 1px solid rgba(167, 139, 250, .3);
  color: #c4b5fd;
  white-space: nowrap;
}
.rw-chip-self {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(52, 211, 153, .12);
  border: 1px solid rgba(52, 211, 153, .28);
  color: #6ee7b7;
  white-space: nowrap;
}
.rw-tag-probe {
  display: inline-flex;
  align-items: center;
  font-size: 9.5px;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid rgba(251, 191, 36, 0.35);
  background: rgba(251, 191, 36, 0.1);
  color: #fbbf24;
  font-weight: normal;
  flex: none;
}

.rw-badge-rps {
  padding: 1.5px 6px;
  border-radius: 4px;
  font-weight: 700;
  font-size: 10.5px;
  letter-spacing: .02em;
  font-variant-numeric: tabular-nums;
}
.rw-badge-S { background: rgba(52,211,153,.2); color: #34d399; border: 1px solid rgba(52,211,153,.4); }
.rw-badge-A { background: rgba(76,141,255,.2); color: #60a5fa; border: 1px solid rgba(76,141,255,.4); }
.rw-badge-B { background: rgba(167,139,250,.2); color: #c084fc; border: 1px solid rgba(167,139,250,.4); }
.rw-badge-C { background: rgba(251,191,36,.2); color: #fbbf24; border: 1px solid rgba(251,191,36,.4); }
.rw-badge-D { background: rgba(249,115,22,.2); color: #fb923c; border: 1px solid rgba(249,115,22,.4); }
.rw-badge-F { background: rgba(248,113,113,.2); color: #f87171; border: 1px solid rgba(248,113,113,.4); }
.rw-badge-none { background: rgba(107,114,128,.16); color: #9ca3af; border: 1px solid rgba(107,114,128,.28); }

.rw-card-sub {
  color: var(--rw-fg2);
  font-size: 10.5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.rw-card-sub-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.rw-pill {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(128,128,128,.15);
  color: var(--rw-fg2);
  font-weight: 500;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.rw-pill-green { background: rgba(52, 211, 153, .15); color: var(--rw-ok); border: 1px solid rgba(52, 211, 153, .3); }
.rw-pill-running { background: rgba(56, 189, 248, .18); color: #38bdf8; border: 1px solid rgba(56, 189, 248, .35); font-weight: 600; }
.rw-pill-queued { background: rgba(251, 146, 60, .18); color: #fb923c; border: 1px solid rgba(251, 146, 60, .35); font-weight: 600; }
.rw-pill-offline { background: rgba(248, 113, 113, .16); color: var(--rw-err); border: 1px solid rgba(248, 113, 113, .32); font-weight: 600; }

.rw-job-box {
  background: rgba(56, 189, 248, 0.08);
  border: 1px solid rgba(56, 189, 248, 0.28);
  border-radius: 6px;
  padding: 7px 9px;
  font-size: 11px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.rw-job-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.rw-job-name {
  color: #38bdf8;
  font-weight: 600;
  font-size: 11.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.rw-job-step {
  color: var(--rw-fg);
  font-size: 10.5px;
  display: flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: rgba(0, 0, 0, 0.18);
  padding: 3px 6px;
  border-radius: 4px;
}

.rw-progress-bar {
  width: 100%;
  height: 5px;
  background: rgba(128,128,128,.22);
  border-radius: 3px;
  overflow: hidden;
  position: relative;
}
.rw-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #38bdf8, #818cf8);
  transition: width .25s ease-out;
  position: relative;
}
.rw-progress-fill.rw-progress-queued {
  background: linear-gradient(90deg, #fb923c, #fbbf24);
}
.rw-progress-fill::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: linear-gradient(
    -45deg,
    rgba(255, 255, 255, .2) 25%,
    transparent 25%,
    transparent 50%,
    rgba(255, 255, 255, .2) 50%,
    rgba(255, 255, 255, .2) 75%,
    transparent 75%,
    transparent
  );
  background-size: 16px 16px;
  animation: rw-bar-stripes 1.2s linear infinite;
}
@keyframes rw-bar-stripes {
  0% { background-position: 0 0; }
  100% { background-position: 16px 0; }
}

/* \u5C55\u5F00\u8BE6\u60C5\u533A */
.rw-probe-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  font-size: 10.5px;
  color: var(--rw-fg2);
  background: var(--rw-layer2);
  border: 1px solid rgba(128,128,128,.15);
  border-radius: 6px;
  padding: 5px 8px;
  font-variant-numeric: tabular-nums;
}
.rw-quick-links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 2px;
}

.rw-sparkline-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: var(--rw-layer2);
  border-radius: 6px;
  padding: 6px 8px;
  border: 1px solid rgba(128,128,128,.15);
}
.rw-sparkline-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  color: var(--rw-fg2);
  font-variant-numeric: tabular-nums;
}
.rw-bar-track {
  width: 100%;
  height: 5px;
  background: rgba(128,128,128,.2);
  border-radius: 3px;
  overflow: hidden;
  display: flex;
}
.rw-bar-fill-ok { height: 100%; background: var(--rw-ok); transition: width .3s; }
.rw-bar-fill-fail { height: 100%; background: var(--rw-err); transition: width .3s; }

.rw-radar-strip { display: flex; gap: 4px; margin-top: 2px; }
.rw-radar-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.rw-radar-label { font-size: 9.5px; color: var(--rw-fg2); transform: scale(0.9); }
.rw-radar-bar-bg {
  width: 100%; height: 22px; background: rgba(128,128,128,.15);
  border-radius: 2px; display: flex; flex-direction: column; justify-content: flex-end; overflow: hidden;
}
.rw-radar-bar-val { width: 100%; background: var(--rw-accent); border-radius: 2px 2px 0 0; transition: height .3s; }
.rw-radar-score { font-size: 9.5px; font-weight: 600; color: var(--rw-fg); font-variant-numeric: tabular-nums; }

.rw-history-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 0 0;
  font-size: 10.5px;
  color: var(--rw-fg2);
  cursor: pointer;
  user-select: none;
}
.rw-history-toggle:hover { color: var(--rw-fg); }
.rw-history-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-top: 4px;
  border-top: 1px solid rgba(128,128,128,.15);
}
.rw-history-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
  line-height: 1.35;
}
.rw-step-name {
  display: flex;
  align-items: center;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-step-dur {
  flex: none;
  color: var(--rw-fg2);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}
.rw-step-icon { display: inline-block; width: 13px; text-align: center; font-size: 9.5px; margin-right: 4px; flex: none; }
.rw-step-ok { color: var(--rw-ok); }
.rw-step-fail { color: var(--rw-err); }
.rw-step-run { color: var(--rw-blue); }
.rw-step-queued { color: var(--rw-orange); }
.rw-step-skip { color: var(--rw-fg2); }

/* \u6700\u8FD1\u4EFB\u52A1 Recent Runs \u5217\u8868 */
.rw-runs-list { display: flex; flex-direction: column; gap: 4px; }
.rw-run-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 6px;
  border-radius: 6px;
  background: var(--rw-layer2);
  border: 1px solid transparent;
  color: var(--rw-fg);
  text-decoration: none;
  font-size: 11px;
}
.rw-run-row:hover { border-color: rgba(76, 141, 255, .4); }
.rw-run-main {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}
.rw-run-title {
  display: flex;
  align-items: center;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}
.rw-run-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  color: var(--rw-fg2);
  padding-left: 17px;
  font-variant-numeric: tabular-nums;
}
.rw-run-right {
  flex: none;
  font-size: 10px;
  color: var(--rw-fg2);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ---- \u8BE6\u7EC6\u53EF\u89C6\u5316\uFF1A\u5168\u5C40\u6982\u89C8 ---- */
.rw-overview { display: flex; flex-direction: column; gap: 8px; }
.rw-kpis { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
.rw-kpi {
  display: flex; flex-direction: column; gap: 1px;
  background: var(--rw-layer2); border: 1px solid var(--rw-border);
  border-radius: 8px; padding: 6px 9px; min-width: 0;
}
.rw-kpi-label { font-size: 10px; color: var(--rw-fg2); }
.rw-kpi-val { font-size: 14.5px; font-weight: 650; color: var(--rw-fg); font-variant-numeric: tabular-nums; }
.rw-kpi-sub { font-size: 10px; color: var(--rw-fg2); }
.rw-tone-ok { color: var(--rw-ok); }
.rw-tone-warn { color: var(--rw-warn); }
.rw-tone-err { color: var(--rw-err); }

.rw-sec { background: var(--rw-layer1); border: 1px solid var(--rw-border); border-radius: 8px; overflow: hidden; }
.rw-sec-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 6px 10px; cursor: pointer; user-select: none;
}
.rw-sec-head:hover { background: rgba(128,128,128,.07); }
.rw-sec-title { font-size: 11.5px; font-weight: 600; color: var(--rw-fg); }
.rw-sec-extra { font-size: 10px; color: var(--rw-fg2); font-variant-numeric: tabular-nums; }
.rw-sec-body { padding: 4px 10px 8px; }

.rw-svg { width: 100%; height: auto; display: block; overflow: visible; }
.rw-svg.rw-strip { height: 30px; }
.rw-spark { width: 120px; height: 22px; flex: none; }
.rw-gridline { stroke: rgba(128,128,128,.18); stroke-width: 1; vector-effect: non-scaling-stroke; }
.rw-axis { font-size: 7.5px; fill: var(--rw-fg2); }
.rw-hover:hover rect:not([fill="transparent"]) { opacity: .75; }
.rw-legend { display: flex; flex-wrap: wrap; gap: 10px; font-size: 10px; color: var(--rw-fg2); margin-top: 3px; }
.rw-legend span { display: inline-flex; align-items: center; gap: 4px; }
.rw-legend i { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
.rw-legend i.rw-legend-dash { width: 12px; height: 0; border-top: 1.5px dashed var(--rw-accent); border-radius: 0; }
.rw-legend-max { margin-left: auto; }
.rw-empty { font-size: 11px; color: var(--rw-fg2); text-align: center; padding: 10px; }

.rw-rank { display: flex; flex-direction: column; gap: 5px; }
.rw-rank-row { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.rw-rank-top { display: flex; justify-content: space-between; gap: 8px; font-size: 10.5px; }
.rw-rank-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--rw-fg); min-width: 0; }
.rw-rank-val { flex: none; color: var(--rw-fg2); font-variant-numeric: tabular-nums; }
.rw-rank-track { height: 4px; border-radius: 2px; background: rgba(128,128,128,.15); overflow: hidden; }
.rw-rank-fill { height: 100%; border-radius: 2px; transition: width .3s; }

/* ---- runner \u5361\u7247\u8BE6\u60C5 ---- */
.rw-rdetail {
  display: flex; flex-direction: column; gap: 5px;
  background: var(--rw-layer2); border: 1px solid rgba(128,128,128,.15);
  border-radius: 6px; padding: 6px 8px;
}
.rw-mini-stats { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 10.5px; color: var(--rw-fg2); font-variant-numeric: tabular-nums; }
.rw-mini-stats b { font-weight: 650; }
.rw-lastfail {
  font-size: 10.5px; color: var(--rw-fg2); padding: 4px 6px; border-radius: 4px;
  background: rgba(248,113,113,.07); border: 1px solid rgba(248,113,113,.18);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.rw-lastfail-step { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 1px; }
.rw-rdetail-steps { display: flex; flex-direction: column; gap: 4px; margin-top: 2px; }

/* ---- \u8FD0\u884C\u4E2D\u4EFB\u52A1\u7684\u6B65\u9AA4\u65F6\u95F4\u7EBF ---- */
.rw-timeline { display: flex; gap: 2px; margin: 2px 0; }
.rw-tl { flex: 1 1 0; min-width: 2px; height: 6px; border-radius: 1.5px; background: rgba(128,128,128,.22); }
.rw-tl-ok { background: var(--rw-ok); }
.rw-tl-fail { background: var(--rw-err); }
.rw-tl-skip { background: rgba(148,163,184,.45); }
.rw-tl-run { background: #38bdf8; animation: rw-tl-blink 1.2s ease-in-out infinite; }
@keyframes rw-tl-blink { 50% { opacity: .35; } }
`;
function ensureStyles() {
  if (typeof document === "undefined") return;
  const existing = document.getElementById(STYLE_ID);
  if (existing) {
    if (existing.textContent !== CSS) existing.textContent = CSS;
    return;
  }
  const tag = document.createElement("style");
  tag.id = STYLE_ID;
  tag.textContent = CSS;
  document.head.appendChild(tag);
}

// src/app.tsx
var LS_GROUP_MODE = "dsh-runner-watcher.groupMode";
var LS_NOTIFY_ENABLED = "dsh-runner-watcher.notificationsEnabled";
function readStoredGroupMode() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(LS_GROUP_MODE) : null;
    return raw === "byRepo" ? "byRepo" : "byHost";
  } catch {
    return "byHost";
  }
}
function readStoredNotify() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(LS_NOTIFY_ENABLED) : null;
    if (raw == null) return true;
    return raw === "1" || raw === "true";
  } catch {
    return true;
  }
}
function stepGlyph(step) {
  const st = String(step.state ?? "").toLowerCase();
  const res = String(step.result ?? "").toLowerCase();
  if (st === "in_progress") return { icon: "\u25B6", cls: "rw-step-run" };
  if (st === "failed" || res === "failed" || res === "failure") return { icon: "\u2717", cls: "rw-step-fail" };
  if (st === "skipped" || res === "skipped") return { icon: "\u2212", cls: "rw-step-skip" };
  if (st === "cancelled" || res === "cancelled" || res === "canceled") return { icon: "\u25A0", cls: "rw-step-skip" };
  if (st === "completed" || res === "succeeded" || res === "success") return { icon: "\u2713", cls: "rw-step-ok" };
  if (step.result == null && !st) return { icon: "\u25B6", cls: "rw-step-run" };
  return { icon: "\u25CB", cls: "rw-step-skip" };
}
function runGlyph(run) {
  if (run.is_active) {
    return run.status === "in_progress" ? { icon: "\u25B6", cls: "rw-step-run" } : { icon: "\u25CF", cls: "rw-step-queued" };
  }
  switch (run.conclusion) {
    case "success":
      return { icon: "\u2713", cls: "rw-step-ok" };
    case "failure":
    case "timed_out":
      return { icon: "\u2717", cls: "rw-step-fail" };
    case "cancelled":
      return { icon: "\u25A0", cls: "rw-step-skip" };
    case "skipped":
      return { icon: "\u2212", cls: "rw-step-skip" };
    default:
      return { icon: "\u25CB", cls: "rw-step-skip" };
  }
}
function StepRow(props) {
  const { step } = props;
  const { icon, cls } = stepGlyph(step);
  const running = step.state === "in_progress";
  const dur = step.duration_sec != null ? formatDuration(step.duration_sec) : running ? "\u8FD0\u884C\u4E2D" : "";
  return (0, import_react2.createElement)(
    "div",
    { className: "rw-history-row" },
    (0, import_react2.createElement)(
      "span",
      { className: "rw-step-name", title: step.name },
      (0, import_react2.createElement)("span", { className: `rw-step-icon ${cls}` }, icon),
      step.name
    ),
    (0, import_react2.createElement)("span", { className: "rw-step-dur" }, dur)
  );
}
function ActiveJobCard(props) {
  const { job, nowMs } = props;
  const [stepsOpen, setStepsOpen] = (0, import_react2.useState)(false);
  const startMs = Date.parse(job.started_at ?? job.created_at ?? "");
  const liveElapsed = Number.isFinite(startMs) && !job.completed_at ? Math.max(0, Math.round((nowMs - startMs) / 1e3)) : job.elapsed_sec;
  const rightBadge = job.is_queued ? "\u6392\u961F\u4E2D" : `${job.progress_percent}%${liveElapsed != null ? ` \xB7 ${formatDuration(liveElapsed)}` : ""}`;
  const runnerText = job.runner_name || (job.is_self_hosted ? "\u7B49\u5F85\u81EA\u6258\u7BA1 Runner" : "GitHub \u6258\u7BA1");
  return (0, import_react2.createElement)(
    "div",
    { className: `rw-active-card ${job.is_queued ? "rw-active-queued" : ""}` },
    (0, import_react2.createElement)(
      "div",
      { className: "rw-active-top" },
      (0, import_react2.createElement)(
        "div",
        { className: "rw-active-title", title: `${job.repo_full_name} / ${job.job_name}` },
        (0, import_react2.createElement)("span", { className: `rw-status-dot ${job.is_queued ? "rw-dot-queued" : "rw-dot-active"}` }),
        `${job.repo_short_name} / ${job.job_name}`
      ),
      (0, import_react2.createElement)(
        "span",
        { className: `rw-pill ${job.is_queued ? "rw-pill-queued" : "rw-pill-running"}` },
        rightBadge
      )
    ),
    (0, import_react2.createElement)(
      "div",
      { className: "rw-active-sub" },
      (0, import_react2.createElement)(
        "span",
        { className: job.is_self_hosted ? "rw-chip-self" : "rw-chip-hosted" },
        job.is_self_hosted ? "\u81EA\u6258\u7BA1" : "GitHub \u6258\u7BA1"
      ),
      (0, import_react2.createElement)("span", null, `${job.workflow_name} #${job.run_number}`),
      job.head_branch && (0, import_react2.createElement)("span", null, job.head_branch),
      (0, import_react2.createElement)("span", null, runnerText),
      job.html_url && (0, import_react2.createElement)(
        "a",
        {
          className: "rw-link",
          href: job.html_url,
          target: "_blank",
          rel: "noopener noreferrer",
          style: { marginLeft: "auto" }
        },
        "\u67E5\u770B\u65E5\u5FD7 \u2197"
      )
    ),
    (0, import_react2.createElement)(
      "div",
      { className: "rw-progress-bar" },
      (0, import_react2.createElement)("div", {
        className: `rw-progress-fill ${job.is_queued ? "rw-progress-queued" : ""}`,
        style: { width: `${job.is_queued ? 15 : job.progress_percent}%` }
      })
    ),
    job.steps.length > 1 && (0, import_react2.createElement)(StepTimeline, { steps: job.steps, current: job.current_step }),
    job.current_step && (0, import_react2.createElement)(
      "div",
      { className: "rw-job-step" },
      (0, import_react2.createElement)("span", { className: "rw-step-icon rw-step-run" }, "\u25B6"),
      (0, import_react2.createElement)("span", { style: { fontWeight: 500 } }, job.current_step)
    ),
    job.steps.length > 0 && (0, import_react2.createElement)(
      "div",
      null,
      (0, import_react2.createElement)(
        "div",
        { className: "rw-history-toggle", onClick: () => setStepsOpen(!stepsOpen) },
        (0, import_react2.createElement)(
          "span",
          null,
          stepsOpen ? `\u6536\u8D77\u6B65\u9AA4\u660E\u7EC6 (${job.step_index}/${job.step_total}) \u25B2` : `\u5C55\u5F00\u6B65\u9AA4\u660E\u7EC6 (${job.step_index}/${job.step_total}) \u25BC`
        )
      ),
      stepsOpen && (0, import_react2.createElement)(
        "div",
        { className: "rw-history-list" },
        job.steps.map((st, idx) => (0, import_react2.createElement)(StepRow, { key: `${st.number ?? idx}-${st.name}`, step: st }))
      )
    )
  );
}
function RunnerWatcherApp(props) {
  ensureStyles();
  const [range, setRange] = (0, import_react2.useState)("168");
  const [groupMode, setGroupMode] = (0, import_react2.useState)(() => readStoredGroupMode());
  const [notifyEnabled, setNotifyEnabled] = (0, import_react2.useState)(() => readStoredNotify());
  const [loading, setLoading] = (0, import_react2.useState)(false);
  const [refreshing, setRefreshing] = (0, import_react2.useState)(false);
  const [rescanning, setRescanning] = (0, import_react2.useState)(false);
  const [runners, setRunners] = (0, import_react2.useState)([]);
  const [activeJobs, setActiveJobs] = (0, import_react2.useState)([]);
  const [recentRuns, setRecentRuns] = (0, import_react2.useState)([]);
  const [accountLogin, setAccountLogin] = (0, import_react2.useState)(null);
  const [scannedRepoCount, setScannedRepoCount] = (0, import_react2.useState)(0);
  const [rateLimit, setRateLimit] = (0, import_react2.useState)(null);
  const [syncInfo, setSyncInfo] = (0, import_react2.useState)(null);
  const [updatedAt, setUpdatedAt] = (0, import_react2.useState)(null);
  const [toasts, setToasts] = (0, import_react2.useState)([]);
  const [analysis, setAnalysis] = (0, import_react2.useState)(null);
  const [recentJobs, setRecentJobs] = (0, import_react2.useState)({});
  const [insights, setInsights] = (0, import_react2.useState)(null);
  const [expandedRunner, setExpandedRunner] = (0, import_react2.useState)(null);
  const [error, setError] = (0, import_react2.useState)(null);
  const [boardOpen, setBoardOpen] = (0, import_react2.useState)(false);
  const [boardNonce, setBoardNonce] = (0, import_react2.useState)(0);
  const [copied, setCopied] = (0, import_react2.useState)(false);
  const [serverOrigin, setServerOrigin] = (0, import_react2.useState)(null);
  const [nowMs, setNowMs] = (0, import_react2.useState)(() => Date.now());
  const inflight = (0, import_react2.useRef)(false);
  const lastSlowAt = (0, import_react2.useRef)(0);
  const slowRange = (0, import_react2.useRef)(null);
  const seenAlertSeq = (0, import_react2.useRef)(-1);
  const notifyEnabledRef = (0, import_react2.useRef)(notifyEnabled);
  notifyEnabledRef.current = notifyEnabled;
  const fireBrowserNotification = (alert) => {
    if (typeof Notification === "undefined") return;
    if (Notification.permission !== "granted") return;
    const title = alert.kind === "offline" ? "\u26A0\uFE0F GitHub Runner \u79BB\u7EBF" : "\u2705 Runner \u6062\u590D\u5728\u7EBF";
    const scopeSuffix = alert.scope ? `\uFF08${alert.scope}\uFF09` : "";
    const body = alert.kind === "offline" ? `${alert.runner_name}${scopeSuffix} \u5DF2\u79BB\u7EBF` : `${alert.runner_name}${scopeSuffix} \u5DF2\u91CD\u65B0\u4E0A\u7EBF`;
    try {
      new Notification(title, { body });
    } catch {
    }
  };
  const applyStatusPayload = (resStatus) => {
    if (!resStatus) return;
    publishBadgeFromStatus(resStatus);
    if (resStatus.sync) setSyncInfo(resStatus.sync);
    setError(resStatus.sync?.last_error || null);
    if (resStatus.account_login !== void 0) setAccountLogin(resStatus.account_login ?? null);
    if (resStatus.scanned_repo_count != null) setScannedRepoCount(resStatus.scanned_repo_count);
    if (resStatus.rate_limit !== void 0) setRateLimit(resStatus.rate_limit ?? null);
    if (resStatus.github_synced_at || resStatus.ts) {
      setUpdatedAt(resStatus.github_synced_at || resStatus.ts || null);
    }
    if (Array.isArray(resStatus.runners)) setRunners(resStatus.runners);
    if (Array.isArray(resStatus.active_jobs)) setActiveJobs(resStatus.active_jobs);
    if (Array.isArray(resStatus.recent_runs)) setRecentRuns(resStatus.recent_runs);
    const alerts = Array.isArray(resStatus.alerts) ? resStatus.alerts : [];
    if (seenAlertSeq.current < 0) {
      seenAlertSeq.current = alerts.reduce((m, a) => Math.max(m, Number(a.seq ?? 0)), 0);
    } else if (alerts.length > 0) {
      const fresh = alerts.filter((a) => Number(a.seq ?? 0) > seenAlertSeq.current);
      if (fresh.length > 0) {
        seenAlertSeq.current = fresh.reduce((m, a) => Math.max(m, Number(a.seq ?? 0)), seenAlertSeq.current);
        if (notifyEnabledRef.current) {
          setToasts((prev) => [...fresh, ...prev].slice(0, 5));
          for (const al of fresh) fireBrowserNotification(al);
        }
      }
    }
  };
  const fetchWithTimeout = (url, ms = 8e3, init) => {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), ms);
    return fetch(url, { cache: "no-store", ...init, signal: ctrl.signal }).then((r) => r.ok ? r.json() : null).catch(() => null).finally(() => clearTimeout(tid));
  };
  const loadData = async (hours, forceSlow = false) => {
    if (inflight.current) return;
    inflight.current = true;
    if (!runners.length) setLoading(true);
    try {
      const slowDue = forceSlow || slowRange.current !== hours || Date.now() - lastSlowAt.current > 3e4;
      const [resStatus, resAnalyze, resJobs, resInsights] = await Promise.all([
        fetchWithTimeout("/dsh-runner-watcher/api/status", 5e3),
        slowDue ? fetchWithTimeout(`/dsh-runner-watcher/api/analyze?hours=${hours}&summary=1`, 1e4) : Promise.resolve(null),
        slowDue ? fetchWithTimeout(`/dsh-runner-watcher/api/jobs?hours=${hours}&latest=1`, 1e4) : Promise.resolve(null),
        slowDue ? fetchWithTimeout(`/dsh-runner-watcher/api/insights?hours=${hours}`, 1e4) : Promise.resolve(null)
      ]);
      if (resInsights?.totals) setInsights(resInsights);
      if (slowDue && resAnalyze && resJobs) {
        lastSlowAt.current = Date.now();
        slowRange.current = hours;
      }
      if (resStatus) {
        applyStatusPayload(resStatus);
      } else {
        setError("\u72B6\u6001\u63A5\u53E3\u65E0\u54CD\u5E94\uFF0C\u663E\u793A\u7684\u662F\u4E0A\u4E00\u6B21\u7684\u6570\u636E");
      }
      if (!serverOrigin) {
        fetchWithTimeout("/dsh-runner-watcher/api/origin", 2e3).then((o) => {
          if (o?.origin) setServerOrigin(String(o.origin));
        }).catch(() => {
        });
      }
      if (resAnalyze) setAnalysis(resAnalyze);
      if (resJobs?.jobs && Array.isArray(resJobs.jobs)) {
        const latestByRunner = {};
        for (const j of resJobs.jobs) {
          if (!latestByRunner[j.runner] && j.steps && j.steps.length > 0) {
            latestByRunner[j.runner] = j;
          }
        }
        setRecentJobs(latestByRunner);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "\u52A0\u8F7D Runner \u72B6\u6001\u5931\u8D25");
    } finally {
      inflight.current = false;
      setLoading(false);
    }
  };
  const triggerManualRefresh = async (forceDiscovery) => {
    if (refreshing || rescanning) return;
    if (forceDiscovery) setRescanning(true);
    else setRefreshing(true);
    try {
      const updated = await fetchWithTimeout("/dsh-runner-watcher/api/refresh", 2e4, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ forceDiscovery, includeExtraRepos: true })
      });
      if (updated) applyStatusPayload(updated);
      await loadData(range, true);
    } finally {
      setRefreshing(false);
      setRescanning(false);
    }
  };
  const toggleGroupMode = (next) => {
    setGroupMode(next);
    try {
      localStorage.setItem(LS_GROUP_MODE, next);
    } catch {
    }
  };
  const toggleNotify = () => {
    const next = !notifyEnabled;
    setNotifyEnabled(next);
    try {
      localStorage.setItem(LS_NOTIFY_ENABLED, next ? "1" : "0");
    } catch {
    }
    if (next && typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {
      });
    }
  };
  const visible = props.visible !== false;
  const hasActiveWork = activeJobs.length > 0 || runners.some(isRunnerBusy);
  (0, import_react2.useEffect)(() => {
    if (!visible) return;
    loadData(range);
    const pollMs = hasActiveWork ? 5e3 : 1e4;
    const timer = setInterval(() => loadData(range), pollMs);
    return () => clearInterval(timer);
  }, [range, visible, hasActiveWork]);
  (0, import_react2.useEffect)(() => {
    if (!visible || !hasActiveWork) return;
    const tid = setInterval(() => setNowMs(Date.now()), 1e3);
    return () => clearInterval(tid);
  }, [visible, hasActiveWork]);
  const summary = computeSummary(runners, activeJobs);
  const grouped = groupRunners(runners, groupMode);
  const boardSrc = "/dsh-runner-watcher";
  const boardUrl = serverOrigin ? `${serverOrigin}/dsh-runner-watcher` : typeof window !== "undefined" ? `${window.location.origin}/dsh-runner-watcher` : "/dsh-runner-watcher";
  const openBoard = () => {
    setCopied(false);
    setBoardNonce((n) => n + 1);
    setBoardOpen(true);
  };
  const copyBoardUrl = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(boardUrl);
      } else {
        const ta = document.createElement("textarea");
        ta.value = boardUrl;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const findMatchedActiveJob = (r) => {
    const scopeFull = r.scope?.full_name?.toLowerCase();
    const runnerId = r.github?.id ?? r.identity?.agentId;
    const runnerName = r.github?.name ?? r.identity?.agentName ?? r.label;
    return activeJobs.find((j) => {
      if (r.scope?.kind === "repo" && scopeFull && j.repo_full_name.toLowerCase() !== scopeFull) {
        return false;
      }
      if (j.runner_id != null && runnerId != null && Number(j.runner_id) === Number(runnerId)) return true;
      if (j.runner_name && runnerName && j.runner_name === runnerName) return true;
      return false;
    }) ?? null;
  };
  return (0, import_react2.createElement)(
    "div",
    { className: "rw-root" },
    // 顶部状态头 + 操作栏（对齐 RunnerGuard）
    (0, import_react2.createElement)(
      "div",
      { className: "rw-toolbar" },
      (0, import_react2.createElement)(
        "div",
        { className: "rw-header-top" },
        (0, import_react2.createElement)(
          "div",
          { className: `rw-headline rw-headline-${summary.tone}`, title: summary.headline },
          (0, import_react2.createElement)("span", { className: `rw-tab-dot rw-tab-dot-${summary.tone}` }),
          summary.headline
        ),
        (0, import_react2.createElement)(
          "button",
          {
            type: "button",
            className: "rw-btn",
            title: "\u5728\u5F53\u524D\u9762\u677F\u5185\u6253\u5F00\u5168\u91CF\u4EA4\u4E92\u770B\u677F",
            onClick: openBoard
          },
          "\u2197 \u770B\u677F"
        )
      ),
      // 账户 / 限额 / 更新时间元信息
      (0, import_react2.createElement)(
        "div",
        { className: "rw-meta-line" },
        accountLogin && (0, import_react2.createElement)("span", null, `@${accountLogin}`),
        scannedRepoCount > 0 && (0, import_react2.createElement)("span", null, `${scannedRepoCount} \u4ED3\u5E93`),
        rateLimit && (0, import_react2.createElement)(
          "span",
          { title: rateLimit.reset_at ? `\u91CD\u7F6E\u4E8E ${formatClock(rateLimit.reset_at)}` : void 0 },
          `API ${rateLimit.remaining}/${rateLimit.limit}`
        ),
        (0, import_react2.createElement)("span", null, `\u66F4\u65B0 ${formatClock(updatedAt)}`),
        syncInfo?.mode === "local-only" && (0, import_react2.createElement)("span", null, "\xB7 \u672C\u5730\u63A2\u9488\u6A21\u5F0F")
      ),
      // RunnerGuard 核心操作条：立即刷新 / 重扫仓库 / 分组切换 / 离线通知
      (0, import_react2.createElement)(
        "div",
        { className: "rw-toolbar-row" },
        (0, import_react2.createElement)(
          "button",
          {
            type: "button",
            className: "rw-btn",
            disabled: refreshing || rescanning,
            onClick: () => triggerManualRefresh(false),
            title: "\u7ACB\u5373\u5237\u65B0 Runner \u72B6\u6001\u4E0E\u8FDB\u884C\u4E2D\u4EFB\u52A1"
          },
          refreshing ? "\u5237\u65B0\u4E2D\u2026" : "\u7ACB\u5373\u5237\u65B0"
        ),
        (0, import_react2.createElement)(
          "button",
          {
            type: "button",
            className: "rw-btn",
            disabled: refreshing || rescanning,
            onClick: () => triggerManualRefresh(true),
            title: "\u6E05\u7A7A ETag \u7F13\u5B58\u5E76\u5168\u91CF\u91CD\u65B0\u626B\u63CF\u4ED3\u5E93\u4E0E\u7EC4\u7EC7 Runner"
          },
          rescanning ? "\u626B\u63CF\u4E2D\u2026" : "\u91CD\u65B0\u626B\u63CF"
        ),
        (0, import_react2.createElement)(
          "div",
          { className: "rw-seg", title: "\u5207\u6362 Runner \u5206\u7EC4\u65B9\u5F0F" },
          (0, import_react2.createElement)(
            "button",
            {
              type: "button",
              className: groupMode === "byHost" ? "rw-on" : "",
              onClick: () => toggleGroupMode("byHost")
            },
            "\u6309\u4E3B\u673A"
          ),
          (0, import_react2.createElement)(
            "button",
            {
              type: "button",
              className: groupMode === "byRepo" ? "rw-on" : "",
              onClick: () => toggleGroupMode("byRepo")
            },
            "\u6309\u4ED3\u5E93"
          )
        ),
        (0, import_react2.createElement)(
          "button",
          {
            type: "button",
            className: `rw-btn ${notifyEnabled ? "rw-btn-on" : ""}`,
            onClick: toggleNotify,
            title: "\u8FDE\u7EED 2 \u6B21\u68C0\u6D4B\u79BB\u7EBF\u65F6\u63D0\u9192\uFF0C\u6062\u590D\u5728\u7EBF\u65F6\u901A\u77E5",
            style: { marginLeft: "auto" }
          },
          notifyEnabled ? "\u{1F514} \u901A\u77E5\u5F00" : "\u{1F515} \u901A\u77E5\u5173"
        )
      ),
      // RPS 窗口切换 + 全局摘要
      (0, import_react2.createElement)(
        "div",
        { className: "rw-toolbar-row" },
        (0, import_react2.createElement)(
          "div",
          { className: "rw-seg" },
          (0, import_react2.createElement)("button", { type: "button", className: range === "168" ? "rw-on" : "", onClick: () => setRange("168") }, "7\u5929"),
          (0, import_react2.createElement)("button", { type: "button", className: range === "720" ? "rw-on" : "", onClick: () => setRange("720") }, "30\u5929"),
          (0, import_react2.createElement)("button", { type: "button", className: range === "99999" ? "rw-on" : "", onClick: () => setRange("99999") }, "\u5168\u90E8")
        ),
        analysis && (0, import_react2.createElement)(
          "div",
          { className: "rw-meta-line", style: { marginLeft: "auto" } },
          (0, import_react2.createElement)("span", null, `\u6784\u5EFA ${analysis.completed}`),
          (0, import_react2.createElement)("span", null, `\u6210\u529F ${(analysis.success_rate * 100).toFixed(1)}%`),
          analysis.rps && (0, import_react2.createElement)("span", null, `RPS ${analysis.rps.score} (${analysis.rps.grade})`)
        )
      )
    ),
    // 主滚动区
    (0, import_react2.createElement)(
      "div",
      { className: "rw-scroll" },
      // 离线/恢复防抖告警吐司
      toasts.length > 0 && (0, import_react2.createElement)(
        "div",
        { className: "rw-alert-list" },
        toasts.map(
          (al) => (0, import_react2.createElement)(
            "div",
            { key: al.id, className: `rw-alert rw-alert-${al.kind}` },
            (0, import_react2.createElement)(
              "span",
              null,
              al.kind === "offline" ? `\u26A0\uFE0F Runner \u79BB\u7EBF\uFF1A${al.runner_name}${al.scope ? `\uFF08${al.scope}\uFF09` : ""} \xB7 ${formatClock(al.at)}` : `\u2705 Runner \u6062\u590D\u5728\u7EBF\uFF1A${al.runner_name}${al.scope ? `\uFF08${al.scope}\uFF09` : ""} \xB7 ${formatClock(al.at)}`
            ),
            (0, import_react2.createElement)(
              "button",
              {
                type: "button",
                className: "rw-alert-dismiss",
                onClick: () => setToasts((prev) => prev.filter((x) => x.id !== al.id)),
                title: "\u5173\u95ED\u63D0\u9192"
              },
              "\u2715"
            )
          )
        )
      ),
      error && (0, import_react2.createElement)("div", { className: "rw-err-banner" }, error),
      syncInfo?.status_note && !error && (0, import_react2.createElement)("div", { className: "rw-note-banner" }, syncInfo.status_note),
      // 1) 独立置顶：进行中 / 排队中任务区
      activeJobs.length > 0 && (0, import_react2.createElement)(
        "div",
        { className: "rw-active-section" },
        (0, import_react2.createElement)(
          "div",
          { className: "rw-active-head" },
          (0, import_react2.createElement)("span", null, `\u8FDB\u884C\u4E2D / \u6392\u961F\u4E2D\u4EFB\u52A1\uFF08${activeJobs.length}\uFF09`),
          (0, import_react2.createElement)(
            "span",
            { className: "rw-meta-line" },
            `${activeJobs.filter((j) => j.is_in_progress).length} \u8FD0\u884C \xB7 ${activeJobs.filter((j) => j.is_queued).length} \u6392\u961F`
          )
        ),
        activeJobs.map((job) => (0, import_react2.createElement)(ActiveJobCard, { key: job.id, job, nowMs }))
      ),
      // 2) 分组 Runner 列表（按主机 / 按仓库）
      grouped.map(([groupName, groupItems]) => {
        const onlineInGroup = groupItems.filter(isRunnerOnline).length;
        const countCls = onlineInGroup === groupItems.length ? "rw-group-count-ok" : onlineInGroup > 0 ? "rw-group-count-warn" : "rw-group-count-err";
        return (0, import_react2.createElement)(
          "div",
          { key: groupName, className: "rw-group" },
          (0, import_react2.createElement)(
            "div",
            { className: "rw-group-head" },
            (0, import_react2.createElement)("span", null, groupName),
            (0, import_react2.createElement)("span", { className: `rw-group-count ${countCls}` }, `${onlineInGroup}/${groupItems.length} \u5728\u7EBF`)
          ),
          groupItems.map((r) => {
            const online = isRunnerOnline(r);
            const busy = isRunnerBusy(r);
            const matchedJob = findMatchedActiveJob(r);
            const runnerStats = analysis?.by_runner?.[r.label];
            const grade = runnerStats?.grade || "none";
            const lastJob = recentJobs[r.label];
            const isExpanded = expandedRunner === r.id;
            const dotClass = !online ? "rw-dot-offline" : busy || matchedJob ? "rw-dot-active" : "rw-dot-idle";
            const titleText = compactRunnerTitle(r, groupMode);
            const customLabels = r.custom_labels ?? [];
            const probeDisconnected = Boolean(r.probe?.configured && !r.probe.connected);
            const cJob = r.current_job;
            const pct = matchedJob?.progress_percent ?? cJob?.progress_percent ?? (cJob?.step_total ? Math.min(100, Math.round((cJob.step_index ?? 0) / cJob.step_total * 100)) : null);
            const stateLabel = !online ? "\u79BB\u7EBF" : pct != null ? `${pct}%` : busy ? "\u8FD0\u884C\u4E2D" : "\u7A7A\u95F2";
            const statePillCls = !online ? "rw-pill-offline" : busy || matchedJob ? "rw-pill-running" : "rw-pill-green";
            const hasProbeTelemetry = (r.memory_current_bytes ?? 0) > 0 || (r.memory_peak_bytes ?? 0) > 0 || (r.cpu_usage_sec ?? 0) > 0 || Boolean(r.unit);
            return (0, import_react2.createElement)(
              "div",
              {
                key: r.id,
                className: `rw-card ${busy || matchedJob ? "rw-card-running" : ""} ${!online ? "rw-card-offline" : ""}`
              },
              // 头部：状态点 + 精简标题 + 状态百分比/RPS 徽标
              (0, import_react2.createElement)(
                "div",
                { className: "rw-card-header" },
                (0, import_react2.createElement)(
                  "div",
                  { className: "rw-card-title", title: `${r.label}${r.identity?.agentId != null ? ` (#${r.identity.agentId})` : ""}` },
                  (0, import_react2.createElement)("span", { className: `rw-status-dot ${dotClass}` }),
                  titleText,
                  probeDisconnected && (0, import_react2.createElement)(
                    "span",
                    {
                      className: "rw-tag-probe",
                      title: "\u5DF2\u914D\u7F6E\u672C\u5730/SSH \u63A2\u9488\u4F46\u5F53\u524D\u672A\u8FDE\u901A\uFF08\u4E91\u7AEF\u72B6\u6001\u4ECD\u6B63\u5E38\u540C\u6B65\uFF09"
                    },
                    "\u63A2\u9488\u672A\u8FDE"
                  )
                ),
                (0, import_react2.createElement)(
                  "div",
                  { className: "rw-card-right" },
                  (0, import_react2.createElement)("span", { className: `rw-pill ${statePillCls}` }, stateLabel),
                  runnerStats && (0, import_react2.createElement)(
                    "span",
                    { className: `rw-badge-rps rw-badge-${grade}` },
                    `${runnerStats.rps} ${runnerStats.grade}`
                  )
                )
              ),
              // 仓库 / 自定义标签 chips
              (0, import_react2.createElement)(
                "div",
                { className: "rw-card-sub" },
                (0, import_react2.createElement)(
                  "span",
                  { className: "rw-card-sub-text", title: r.scope?.full_name || r.identity?.githubUrl || r.source || "" },
                  r.scope?.full_name || r.identity?.githubUrl?.replace(/^https?:\/\/github\.com\//, "") || r.source || "-"
                ),
                r.os && (0, import_react2.createElement)("span", { style: { flex: "none" } }, r.os)
              ),
              customLabels.length > 0 && (0, import_react2.createElement)(
                "div",
                { className: "rw-label-row" },
                customLabels.map((lbl) => (0, import_react2.createElement)("span", { key: lbl, className: "rw-label-chip" }, lbl))
              ),
              // 该 Runner 当前运行任务的紧凑进度条
              (matchedJob || cJob) && (0, import_react2.createElement)(
                "div",
                { className: "rw-job-box" },
                (0, import_react2.createElement)(
                  "div",
                  { className: "rw-job-top" },
                  (0, import_react2.createElement)("span", { className: "rw-job-name" }, `\u25B6 ${matchedJob?.job_name || cJob?.name || "\u8FD0\u884C\u4E2D"}`),
                  (matchedJob?.html_url || cJob?.html_url || cJob?.run_url) && (0, import_react2.createElement)(
                    "a",
                    {
                      className: "rw-link",
                      href: matchedJob?.html_url || cJob?.html_url || cJob?.run_url || "#",
                      target: "_blank",
                      rel: "noopener noreferrer"
                    },
                    "\u65E5\u5FD7 \u2197"
                  )
                ),
                (0, import_react2.createElement)(
                  "div",
                  { className: "rw-progress-bar" },
                  (0, import_react2.createElement)("div", { className: "rw-progress-fill", style: { width: `${pct ?? 20}%` } })
                ),
                (matchedJob?.current_step || cJob?.current_step) && (0, import_react2.createElement)(
                  "div",
                  { className: "rw-job-step" },
                  (0, import_react2.createElement)("span", { className: "rw-step-icon rw-step-run" }, "\u25B6"),
                  (0, import_react2.createElement)("span", null, matchedJob?.current_step || cJob?.current_step)
                )
              ),
              // 展开/收起详情触发行
              (0, import_react2.createElement)(
                "div",
                {
                  className: "rw-history-toggle",
                  onClick: () => setExpandedRunner(isExpanded ? null : r.id)
                },
                (0, import_react2.createElement)(
                  "span",
                  null,
                  isExpanded ? "\u6536\u8D77\u8BE6\u60C5 \u25B2" : runnerStats ? `\u8BE6\u60C5 \xB7 ${runnerStats.count} \u6B21\u6784\u5EFA \xB7 p50 ${formatDuration(runnerStats.duration_p50)} \u25BC` : "\u67E5\u770B\u8BE6\u60C5\u4E0E\u5FEB\u6377\u94FE\u63A5 \u25BC"
                ),
                r.identity?.agentId != null && (0, import_react2.createElement)("span", null, `#${r.identity.agentId}`)
              ),
              // 展开后的完整详情：SSH/cgroup 探针指标 + RPS 四维 + Insights + 快捷链接 + 步骤明细
              isExpanded && (0, import_react2.createElement)(
                "div",
                { style: { display: "flex", flexDirection: "column", gap: "6px" } },
                hasProbeTelemetry && (0, import_react2.createElement)(
                  "div",
                  { className: "rw-probe-strip" },
                  (0, import_react2.createElement)(
                    "span",
                    null,
                    `\u5185\u5B58 ${formatBytes(r.memory_current_bytes)} / \u5CF0\u503C ${formatBytes(r.memory_peak_bytes)}`
                  ),
                  (r.cpu_usage_sec ?? 0) > 0 && (0, import_react2.createElement)("span", null, `CPU ${((r.cpu_usage_sec ?? 0) / 60).toFixed(1)}m`),
                  r.unit && (0, import_react2.createElement)("span", { title: r.unit }, "systemd"),
                  (r.work_bytes ?? 0) > 0 && (0, import_react2.createElement)("span", null, `_work ${formatBytes(r.work_bytes)}`)
                ),
                runnerStats && (0, import_react2.createElement)(
                  "div",
                  { className: "rw-sparkline-wrap" },
                  (0, import_react2.createElement)(
                    "div",
                    { className: "rw-sparkline-row" },
                    (0, import_react2.createElement)("span", null, "\u6210\u529F\u7387 (Reliability)"),
                    (0, import_react2.createElement)(
                      "span",
                      { style: { fontWeight: 600, color: runnerStats.success_rate >= 0.9 ? "var(--rw-ok)" : "var(--rw-warn)" } },
                      `${(runnerStats.success_rate * 100).toFixed(1)}%`
                    )
                  ),
                  (0, import_react2.createElement)(
                    "div",
                    { className: "rw-bar-track" },
                    (0, import_react2.createElement)("div", { className: "rw-bar-fill-ok", style: { width: `${runnerStats.success_rate * 100}%` } }),
                    (0, import_react2.createElement)("div", { className: "rw-bar-fill-fail", style: { width: `${(1 - runnerStats.success_rate) * 100}%` } })
                  ),
                  (0, import_react2.createElement)(
                    "div",
                    { className: "rw-radar-strip" },
                    [
                      { label: "\u53EF\u9760", val: runnerStats.reliability ?? runnerStats.success_rate * 100 },
                      { label: "\u901F\u5EA6", val: runnerStats.speed_score ?? 60 },
                      { label: "\u6548\u7387", val: runnerStats.efficiency_avg ?? 65 },
                      { label: "\u7A33\u5B9A", val: runnerStats.stability ?? 95 }
                    ].map((dim) => {
                      const hPct = Math.min(100, Math.max(10, Math.round(dim.val)));
                      return (0, import_react2.createElement)(
                        "div",
                        { key: dim.label, className: "rw-radar-col", title: `${dim.label}: ${dim.val.toFixed(0)}\u5206` },
                        (0, import_react2.createElement)("span", { className: "rw-radar-score" }, `${dim.val.toFixed(0)}`),
                        (0, import_react2.createElement)(
                          "div",
                          { className: "rw-radar-bar-bg" },
                          (0, import_react2.createElement)("div", {
                            className: "rw-radar-bar-val",
                            style: {
                              height: `${hPct}%`,
                              backgroundColor: hPct >= 80 ? "var(--rw-ok)" : hPct >= 60 ? "var(--rw-accent)" : "var(--rw-warn)"
                            }
                          })
                        ),
                        (0, import_react2.createElement)("span", { className: "rw-radar-label" }, dim.label)
                      );
                    })
                  )
                ),
                insights?.runners?.[r.label] && (0, import_react2.createElement)(RunnerDetail, {
                  ins: insights.runners[r.label],
                  days: insights.days,
                  expanded: true
                }),
                (matchedJob?.steps?.length || cJob?.steps?.length || lastJob?.steps?.length) && (0, import_react2.createElement)(
                  "div",
                  { className: "rw-history-list" },
                  (matchedJob?.steps || cJob?.steps || lastJob?.steps || []).map(
                    (st, idx) => (0, import_react2.createElement)(StepRow, { key: `${st.name}-${idx}`, step: st })
                  )
                ),
                (r.scope?.runners_url || r.scope?.actions_url) && (0, import_react2.createElement)(
                  "div",
                  { className: "rw-quick-links" },
                  r.scope?.runners_url && (0, import_react2.createElement)(
                    "a",
                    { className: "rw-link", href: r.scope.runners_url, target: "_blank", rel: "noopener noreferrer" },
                    "Runner \u7BA1\u7406\u9875 \u2197"
                  ),
                  r.scope?.actions_url && (0, import_react2.createElement)(
                    "a",
                    { className: "rw-link", href: r.scope.actions_url, target: "_blank", rel: "noopener noreferrer" },
                    "\u4ED3\u5E93 Actions \u2197"
                  )
                )
              )
            );
          })
        );
      }),
      runners.length === 0 && !loading && (0, import_react2.createElement)(
        "div",
        { className: "rw-empty" },
        "\u6682\u65E0 Runner\u3002\u53EF\u901A\u8FC7 runner_watcher_add / runner_watcher_discover \u63A5\u5165\uFF0C\u6216\u914D\u7F6E GITHUB_TOKEN / gh CLI \u81EA\u52A8\u53D1\u73B0\u3002"
      ),
      // 3) 最近任务（Recent Runs，跨仓库最新 15 条）
      recentRuns.length > 0 && (0, import_react2.createElement)(
        Section,
        { title: "\u6700\u8FD1\u4EFB\u52A1\uFF08Recent Runs\uFF09", extra: `${recentRuns.length} \u6761`, defaultOpen: false },
        (0, import_react2.createElement)(
          "div",
          { className: "rw-runs-list" },
          recentRuns.map((run) => {
            const g = runGlyph(run);
            const rel = formatRelativeTime(run.updated_at ?? run.created_at, nowMs);
            return (0, import_react2.createElement)(
              "a",
              {
                key: run.id,
                className: "rw-run-row",
                href: run.html_url || "#",
                target: "_blank",
                rel: "noopener noreferrer",
                title: `${run.repo_full_name} \xB7 ${run.display_title} (#${run.run_number})`
              },
              (0, import_react2.createElement)(
                "div",
                { className: "rw-run-main" },
                (0, import_react2.createElement)(
                  "div",
                  { className: "rw-run-title" },
                  (0, import_react2.createElement)("span", { className: `rw-step-icon ${g.cls}` }, g.icon),
                  `${run.repo_short_name} \xB7 ${run.workflow_name}`
                ),
                (0, import_react2.createElement)(
                  "div",
                  { className: "rw-run-meta" },
                  (0, import_react2.createElement)("span", null, `#${run.run_number}`),
                  (0, import_react2.createElement)("span", null, run.head_branch),
                  run.duration_sec != null && (0, import_react2.createElement)("span", null, formatDuration(run.duration_sec))
                )
              ),
              (0, import_react2.createElement)("span", { className: "rw-run-right" }, `${rel} \u2197`)
            );
          })
        )
      ),
      // 4) RPS 洞察（趋势 / 热力图 / 失败榜 / 慢步骤）
      insights && insights.totals.count > 0 && (0, import_react2.createElement)(
        Section,
        {
          title: `RPS \u6D1E\u5BDF\uFF08${range === "168" ? "7 \u5929" : range === "720" ? "30 \u5929" : "\u5168\u90E8"}\uFF09`,
          extra: `${insights.totals.count} \u6B21`,
          defaultOpen: false
        },
        (0, import_react2.createElement)(Overview, {
          data: insights,
          rangeLabel: range === "168" ? "7 \u5929" : range === "720" ? "30 \u5929" : "\u5168\u90E8"
        })
      )
    ),
    // 内嵌全量 HTML 看板浮层
    boardOpen && (0, import_react2.createElement)(
      "div",
      { className: "rw-board-overlay" },
      (0, import_react2.createElement)(
        "div",
        { className: "rw-board-head" },
        (0, import_react2.createElement)("span", { className: "rw-board-title" }, "\u5B8C\u6574\u770B\u677F"),
        (0, import_react2.createElement)("span", { className: "rw-board-url", title: boardUrl }, boardUrl),
        (0, import_react2.createElement)("button", { type: "button", className: "rw-btn", onClick: copyBoardUrl }, copied ? "\u5DF2\u590D\u5236" : "\u590D\u5236\u94FE\u63A5"),
        (0, import_react2.createElement)(
          "button",
          { type: "button", className: "rw-btn", onClick: () => setBoardNonce((n) => n + 1), title: "\u91CD\u65B0\u8F7D\u5165\u770B\u677F" },
          "\u91CD\u8F7D"
        ),
        (0, import_react2.createElement)(
          "button",
          { type: "button", className: "rw-btn rw-btn-close", onClick: () => setBoardOpen(false), title: "\u5173\u95ED\u770B\u677F" },
          "\u2715 \u5173\u95ED"
        )
      ),
      (0, import_react2.createElement)("iframe", {
        key: boardNonce,
        className: "rw-board-frame",
        src: `${boardSrc}?embed=1&_=${boardNonce}`,
        title: "Runner Watcher \u5B8C\u6574\u770B\u677F"
      })
    )
  );
}

// src/mount.ts
var TAB_ID = "runner-watcher:tab";
var NATIVE_ID = "dsh-runner-watcher";
var NATIVE_KIND = "runner-watcher";
var GUIDE_ORDER = 47;
function runnerIcon(size = 16) {
  return (0, import_react3.createElement)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 16 16",
      fill: "none",
      "aria-hidden": true,
      style: { flex: "none", display: "block" }
    },
    (0, import_react3.createElement)("path", {
      d: "M8.5 2.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM4.5 6.5l2-1.5 1.5 1.5 2.5-.5M6.5 8l-1.5 3.5-2.5 1M8 8l1.5 2 2.5-.5M9.5 10l1 3.5 2 .5",
      stroke: "currentColor",
      strokeWidth: 1.3,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })
  );
}
function GuideGlyph(props) {
  return runnerIcon(props.size ?? 16);
}
function NativeBody() {
  return (0, import_react3.createElement)(RunnerWatcherApp, { visible: true });
}
function formatBadgeText(snap) {
  if (!snap.loaded) return "Runner";
  if (snap.total === 0) {
    return snap.activeJobs > 0 ? `Runner \u25B6${snap.activeJobs}` : "Runner";
  }
  const base = `Runner ${snap.online}/${snap.total}`;
  return snap.activeJobs > 0 ? `${base} \u25B6${snap.activeJobs}` : base;
}
function NativeTitle() {
  const [snap, setSnap] = (0, import_react3.useState)(() => getBadgeSnapshot());
  (0, import_react3.useEffect)(() => {
    ensureStyles();
    setSnap(getBadgeSnapshot());
    return subscribeBadge((next) => setSnap(next));
  }, []);
  const text = formatBadgeText(snap);
  return (0, import_react3.createElement)(
    "span",
    { className: "rw-tab-title" },
    snap.loaded && (0, import_react3.createElement)("span", {
      className: `rw-tab-dot rw-tab-dot-${snap.tone}`,
      "aria-hidden": true
    }),
    (0, import_react3.createElement)("span", { className: "rw-tab-text" }, text)
  );
}
function mountRunnerWatcher(ctx) {
  ensureStyles();
  let form = "none";
  let nativeDisposer = null;
  let seatDisposer = null;
  let tabDisposer = null;
  let fiberDisposer = null;
  let openNative = null;
  let openLegacy = null;
  const openActiveTab = () => {
    if (form === "native") openNative?.();
    else if (form === "sidebar") openLegacy?.();
  };
  const descriptor = {
    id: TAB_ID,
    title: () => formatBadgeText(getBadgeSnapshot()),
    icon: runnerIcon,
    order: GUIDE_ORDER,
    single: true,
    component: (props) => (0, import_react3.createElement)(RunnerWatcherApp, { visible: props?.visible !== false })
  };
  if (typeof ctx.inject === "function") {
    try {
      const seat = ctx.inject(["sidebarRightTabs", "sidebarRight"], (injected) => {
        const tabs = injected.get("sidebarRightTabs");
        if (tabs === void 0 || typeof tabs.register !== "function") return;
        const sidebarRight = injected.get("sidebarRight");
        if (form === "sidebar") {
          tabDisposer?.();
          tabDisposer = null;
        }
        form = "native";
        const disposeType = tabs.register({
          id: NATIVE_ID,
          kind: NATIVE_KIND,
          priority: "extension",
          title: () => formatBadgeText(getBadgeSnapshot()),
          guide: [
            {
              id: NATIVE_KIND,
              order: GUIDE_ORDER,
              title: () => "Runner \u76D1\u89C6",
              description: () => "GitHub Actions Runner \u5728\u7EBF\u72B6\u6001\u3001\u5B9E\u65F6\u4EFB\u52A1\u8FDB\u5EA6\u3001\u79BB\u7EBF\u544A\u8B66\u4E0E RPS \u8BC4\u5206",
              icon: GuideGlyph
            }
          ]
        });
        const slots = ctx.slots;
        const disposeSlots = [];
        if (slots !== void 0) {
          disposeSlots.push(
            slots.inject(
              "sidebar.right.pane.tab",
              () => slots.register(
                {
                  name: "sidebar.right.pane.tab",
                  key: NATIVE_ID,
                  inject: () => ({})
                },
                NativeBody
              )
            ),
            slots.inject(
              "sidebar.right.pane.tab.title",
              () => slots.register(
                {
                  name: "sidebar.right.pane.tab.title",
                  key: NATIVE_ID,
                  inject: () => ({})
                },
                NativeTitle
              )
            )
          );
        }
        openNative = () => {
          try {
            sidebarRight?.openTab?.(NATIVE_KIND);
          } catch (error) {
            console.warn("[runner-watcher] \u539F\u751F openTab \u5931\u8D25:", error);
          }
        };
        let disposedNative = false;
        const disposeNative = () => {
          if (disposedNative) return;
          disposedNative = true;
          for (const dispose of [...disposeSlots].reverse()) {
            try {
              dispose();
            } catch {
            }
          }
          try {
            disposeType();
          } catch {
          }
          openNative = null;
          if (form === "native") form = "none";
          if (nativeDisposer === disposeNative) nativeDisposer = null;
        };
        nativeDisposer = disposeNative;
        if (typeof injected.effect === "function") {
          injected.effect(() => disposeNative, "runner-watcher: native right sidebar");
        }
        globalThis.__runnerWatcher = { open: openActiveTab };
        return disposeNative;
      });
      if (typeof seat === "function") {
        seatDisposer = seat;
      } else if (seat && typeof seat.dispose === "function") {
        seatDisposer = () => seat.dispose?.();
      }
    } catch (e) {
      console.warn("[runner-watcher] \u539F\u751F\u4FA7\u680F\u6CE8\u518C\u8DF3\u8FC7:", e);
    }
  }
  if (typeof ctx.plugin === "function") {
    try {
      const fiber = ctx.plugin({
        name: "runner-watcher:sidebar-tab",
        inject: ["betterSidebar"],
        apply: (inner) => {
          inner.effect(() => {
            if (form === "native") return;
            try {
              tabDisposer = inner.betterSidebar.registerTab(descriptor) ?? null;
              form = "sidebar";
              openLegacy = () => {
                try {
                  inner.betterSidebar.openTab?.({ type: TAB_ID, path: "#auto", title: "Runner" });
                } catch (error) {
                  console.warn("[runner-watcher] betterSidebar openTab \u5931\u8D25:", error);
                }
              };
              globalThis.__runnerWatcher = { open: openActiveTab };
            } catch (error) {
              console.warn("[runner-watcher] betterSidebar \u6CE8\u518C\u5931\u8D25:", error);
            }
            return () => {
              tabDisposer?.();
              tabDisposer = null;
              openLegacy = null;
              if (form === "sidebar") form = "none";
            };
          }, "runner-watcher: register tab");
        }
      });
      if (fiber && typeof fiber.dispose === "function") {
        fiberDisposer = () => fiber.dispose?.();
      }
    } catch (e) {
      console.warn("[runner-watcher] betterSidebar \u52A8\u6001\u6CE8\u518C\u8DF3\u8FC7:", e);
    }
  }
  return () => {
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

// src/client.ts
var name = "dsh-runner-watcher";
var inject = ["slots"];
function apply(ctx) {
  const effect = ctx.effect;
  if (typeof effect === "function") {
    effect(() => mountRunnerWatcher(ctx), "runner-watcher: sidebar mount");
  } else {
    mountRunnerWatcher(ctx);
  }
}

return module.exports;
}});
