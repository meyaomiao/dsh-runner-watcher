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
var import_react6 = require("react");

// src/app.tsx
var import_react5 = require("react");

// src/alerts-drawer.tsx
var import_react2 = require("react");

// src/icons.tsx
var import_react = require("react");
function svg(size, className, children) {
  return (0, import_react.createElement)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 16 16",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.5,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": true,
      className: className ? `rw-ico ${className}` : "rw-ico"
    },
    ...children
  );
}
function IconRunner(props) {
  return svg(props.size ?? 16, props.className, [
    (0, import_react.createElement)("path", {
      key: "p",
      d: "M8.5 2.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM4.5 6.5l2-1.5 1.5 1.5 2.5-.5M6.5 8l-1.5 3.5-2.5 1M8 8l1.5 2 2.5-.5M9.5 10l1 3.5 2 .5"
    })
  ]);
}
function IconRefresh(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M13.5 8a5.5 5.5 0 1 1-1.4-3.7" }),
    (0, import_react.createElement)("path", { key: "b", d: "M13.5 2.5v2.8h-2.8" })
  ]);
}
function IconScan(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("circle", { key: "c1", cx: 8, cy: 8, r: 5.5 }),
    (0, import_react.createElement)("circle", { key: "c2", cx: 8, cy: 8, r: 2.3 }),
    (0, import_react.createElement)("path", { key: "p", d: "M8 2.5V8l3.6-2.4" })
  ]);
}
function IconBell(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M4.2 6.5a3.8 3.8 0 0 1 7.6 0c0 3.2 1.2 4.3 1.7 4.8H2.5c.5-.5 1.7-1.6 1.7-4.8Z" }),
    (0, import_react.createElement)("path", { key: "b", d: "M6.5 13a1.7 1.7 0 0 0 3 0" })
  ]);
}
function IconBellOff(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M6.3 3.1a3.8 3.8 0 0 1 5.5 3.4c0 1.8.4 3 .9 3.8" }),
    (0, import_react.createElement)("path", { key: "b", d: "M4.2 6.8c0 2.6-1 3.9-1.7 4.5h8.2" }),
    (0, import_react.createElement)("path", { key: "c", d: "M6.5 13a1.7 1.7 0 0 0 3 0" }),
    (0, import_react.createElement)("path", { key: "d", d: "M2.2 2.2l11.6 11.6" })
  ]);
}
function IconAlert(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M7.15 2.45a1 1 0 0 1 1.7 0l5.15 8.9A1 1 0 0 1 13.15 13H2.85a1 1 0 0 1-.85-1.65l5.15-8.9Z" }),
    (0, import_react.createElement)("path", { key: "b", d: "M8 6.1v3.1" }),
    (0, import_react.createElement)("circle", { key: "c", cx: 8, cy: 11.1, r: 0.6, fill: "currentColor", stroke: "none" })
  ]);
}
function IconCheck(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M3 8.4l3.2 3.2L13 4.6" })
  ]);
}
function IconCheckCircle(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("circle", { key: "a", cx: 8, cy: 8, r: 5.8 }),
    (0, import_react.createElement)("path", { key: "b", d: "M5.3 8.2l1.8 1.8 3.6-3.7" })
  ]);
}
function IconX(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M4 4l8 8M12 4l-8 8" })
  ]);
}
function IconExternalLink(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M9.2 2.5h4.3v4.3" }),
    (0, import_react.createElement)("path", { key: "b", d: "M7 9L13.5 2.5" }),
    (0, import_react.createElement)("path", { key: "c", d: "M12.5 9.2v3.3a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3.3" })
  ]);
}
function IconSearch(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("circle", { key: "a", cx: 7.2, cy: 7.2, r: 4.5 }),
    (0, import_react.createElement)("path", { key: "b", d: "M10.6 10.6L13.8 13.8" })
  ]);
}
function IconSettings(props) {
  return svg(props.size ?? 13, props.className, [
    (0, import_react.createElement)("circle", { key: "c", cx: 8, cy: 8, r: 2.3 }),
    (0, import_react.createElement)("path", {
      key: "p",
      d: "M8 2.1v1.5M8 12.4v1.5M2.1 8h1.5M12.4 8h1.5M3.8 3.8l1.1 1.1M11.1 11.1l1.1 1.1M12.2 3.8l-1.1 1.1M4.9 11.1l-1.1 1.1"
    })
  ]);
}
function IconChevronRight(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M6 3.5L10.5 8 6 12.5" })
  ]);
}
function IconChevronDown(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M3.5 6L8 10.5 12.5 6" })
  ]);
}
function IconPlay(props) {
  return svg(props.size ?? 11, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M4.5 3.2l8 4.8-8 4.8V3.2Z", fill: "currentColor", stroke: "none" })
  ]);
}
function IconStop(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("rect", { key: "a", x: 3.5, y: 3.5, width: 9, height: 9, rx: 1.5 })
  ]);
}
function IconSkip(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M3.5 8h9" })
  ]);
}
function IconClock(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("circle", { key: "a", cx: 8, cy: 8, r: 5.8 }),
    (0, import_react.createElement)("path", { key: "b", d: "M8 4.8V8l2.2 1.4" })
  ]);
}
function IconTerminal(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("rect", { key: "a", x: 2, y: 2.8, width: 12, height: 10.4, rx: 1.8 }),
    (0, import_react.createElement)("path", { key: "b", d: "M4.8 6.4l2.1 1.8-2.1 1.8M8.2 10h2.8" })
  ]);
}
function IconRotate(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M13 8a5 5 0 1 1-1.3-3.4" }),
    (0, import_react.createElement)("path", { key: "b", d: "M13 2.8v2.6h-2.6" })
  ]);
}
function IconTrash(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M2.8 4.5h10.4M6.2 4.5V3a.8.8 0 0 1 .8-.8h2a.8.8 0 0 1 .8.8v1.5" }),
    (0, import_react.createElement)("path", { key: "b", d: "M4.2 4.5l.6 8.3a1 1 0 0 0 1 .9h4.4a1 1 0 0 0 1-.9l.6-8.3" })
  ]);
}
function IconCopy(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("rect", { key: "a", x: 5.5, y: 5.5, width: 8, height: 8, rx: 1.4 }),
    (0, import_react.createElement)("path", { key: "b", d: "M10.5 5.5V3.7a1.2 1.2 0 0 0-1.2-1.2H3.7a1.2 1.2 0 0 0-1.2 1.2v5.6a1.2 1.2 0 0 0 1.2 1.2h1.8" })
  ]);
}
function IconLink(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M6.8 9.2l2.4-2.4" }),
    (0, import_react.createElement)("path", { key: "b", d: "M5.2 10.8l-1.1 1.1a2.3 2.3 0 0 1-3.2-3.2l2-2a2.3 2.3 0 0 1 3.2 0" }),
    (0, import_react.createElement)("path", { key: "c", d: "M10.8 5.2l1.1-1.1a2.3 2.3 0 1 1 3.2 3.2l-2 2a2.3 2.3 0 0 1-3.2 0" })
  ]);
}
function IconPlus(props) {
  return svg(props.size ?? 12, props.className, [
    (0, import_react.createElement)("path", { key: "a", d: "M8 3.2v9.6M3.2 8h9.6" })
  ]);
}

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
function isGithubOnlyRunner(r) {
  if (r.probe?.source === "github-only") return true;
  if (Array.isArray(r.tags) && r.tags.includes("github-only") && !r.transport?.path) return true;
  return !r.transport?.path;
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
function findMatchedActiveJob(r, activeJobs) {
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
}
function filterRunners(runners, query, statusFilter, activeJobs = []) {
  const q = query.trim().toLowerCase();
  return runners.filter((r) => {
    if (statusFilter === "running") {
      const busy = isRunnerBusy(r) || Boolean(findMatchedActiveJob(r, activeJobs));
      if (!busy) return false;
    } else if (statusFilter === "offline") {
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
      ...r.custom_labels ?? [],
      ...r.labels ?? []
    ];
    return fields.some((f) => typeof f === "string" && f.toLowerCase().includes(q));
  });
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
function toggleSetItem(prev, item) {
  const next = new Set(prev);
  if (next.has(item)) next.delete(item);
  else next.add(item);
  return next;
}
function alertSeverity(alert) {
  if (alert.severity === "info" || alert.severity === "warn" || alert.severity === "error") {
    return alert.severity;
  }
  if (alert.kind === "offline" || alert.kind === "job_hung") return "error";
  if (alert.kind === "recovered") return "info";
  return "warn";
}
function alertKindLabel(kind) {
  switch (kind) {
    case "offline":
      return "\u79BB\u7EBF";
    case "recovered":
      return "\u6062\u590D";
    case "queue_stuck":
      return "\u6392\u961F\u8D85\u65F6";
    case "job_hung":
      return "\u4EFB\u52A1\u5361\u6B7B";
    case "work_dir_full":
      return "_work \u504F\u5927";
    case "restart_spike":
      return "\u91CD\u542F\u98D9\u5347";
    default:
      return String(kind || "\u544A\u8B66");
  }
}
function alertMessage(alert) {
  if (typeof alert.message === "string" && alert.message.trim()) {
    return alert.message.trim();
  }
  const who = alert.runner_name || alert.runner_id || "Runner";
  const scopeSuffix = alert.scope ? `\uFF08${alert.scope}\uFF09` : "";
  switch (alert.kind) {
    case "offline":
      return `${who}${scopeSuffix} \u5DF2\u79BB\u7EBF`;
    case "recovered":
      return `${who}${scopeSuffix} \u5DF2\u6062\u590D\u5728\u7EBF`;
    case "queue_stuck":
      return `${who}${scopeSuffix} \u4EFB\u52A1\u6392\u961F\u65F6\u95F4\u8FC7\u957F`;
    case "job_hung":
      return `${who}${scopeSuffix} \u4EFB\u52A1\u6267\u884C\u7591\u4F3C\u5361\u6B7B`;
    case "work_dir_full":
      return `${who}${scopeSuffix} _work \u76EE\u5F55\u4F53\u79EF\u8D85\u9608\u503C`;
    case "restart_spike":
      return `${who}${scopeSuffix} \u91CD\u542F\u6B21\u6570\u5F02\u5E38\u98D9\u5347`;
    default:
      return `${who}${scopeSuffix} \u89E6\u53D1 ${alert.kind} \u544A\u8B66`;
  }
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
  const h6 = Math.floor(total / 3600);
  const m = Math.floor(total % 3600 / 60);
  const s = total % 60;
  if (h6 > 0) return `${h6}h ${String(m).padStart(2, "0")}m`;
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

// src/alerts-drawer.tsx
function AlertsDrawer(props) {
  const { open, alerts, relNowMs, onClose, onCleared } = props;
  const [clearing, setClearing] = (0, import_react2.useState)(false);
  const [err, setErr] = (0, import_react2.useState)(null);
  if (!open) return null;
  const sorted = [...alerts].sort((a, b) => {
    const seqDiff = Number(b.seq ?? 0) - Number(a.seq ?? 0);
    if (seqDiff !== 0) return seqDiff;
    return String(b.at ?? "").localeCompare(String(a.at ?? ""));
  });
  const handleClear = async () => {
    if (clearing || sorted.length === 0) return;
    setClearing(true);
    setErr(null);
    try {
      const res = await fetch("/dsh-runner-watcher/api/alerts/clear", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
        cache: "no-store"
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || `\u6E05\u7A7A\u5931\u8D25 (${res.status})`);
      }
      onCleared();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "\u6E05\u7A7A\u544A\u8B66\u5931\u8D25");
    } finally {
      setClearing(false);
    }
  };
  return (0, import_react2.createElement)(
    "div",
    {
      className: "rw-drawer-backdrop",
      role: "dialog",
      "aria-modal": true,
      "aria-label": "\u544A\u8B66\u5386\u53F2",
      onClick: (e) => {
        if (e.target === e.currentTarget) onClose();
      }
    },
    (0, import_react2.createElement)(
      "div",
      { className: "rw-drawer", "data-testid": "rw-alerts-drawer" },
      (0, import_react2.createElement)(
        "div",
        { className: "rw-drawer-head" },
        (0, import_react2.createElement)(
          "div",
          { className: "rw-drawer-title" },
          (0, import_react2.createElement)(IconAlert, { size: 14 }),
          `\u544A\u8B66\u5386\u53F2\uFF08${sorted.length}\uFF09`
        ),
        (0, import_react2.createElement)(
          "div",
          { className: "rw-drawer-head-actions" },
          (0, import_react2.createElement)(
            "button",
            {
              type: "button",
              className: "rw-btn rw-btn-xs rw-btn-danger",
              disabled: clearing || sorted.length === 0,
              onClick: handleClear
            },
            (0, import_react2.createElement)(IconTrash, { size: 11 }),
            clearing ? "\u6E05\u7A7A\u4E2D\u2026" : "\u6E05\u7A7A\u8BB0\u5F55"
          ),
          (0, import_react2.createElement)(
            "button",
            {
              type: "button",
              className: "rw-btn rw-btn-xs rw-btn-icon",
              onClick: onClose,
              title: "\u5173\u95ED\u544A\u8B66\u5386\u53F2",
              "aria-label": "\u5173\u95ED\u544A\u8B66\u5386\u53F2"
            },
            (0, import_react2.createElement)(IconX, { size: 12 })
          )
        )
      ),
      (0, import_react2.createElement)(
        "div",
        { className: "rw-drawer-body" },
        err && (0, import_react2.createElement)("div", { className: "rw-err-banner" }, err),
        sorted.length === 0 ? (0, import_react2.createElement)("div", { className: "rw-empty" }, "\u6682\u65E0\u5386\u53F2\u544A\u8B66\u8BB0\u5F55") : sorted.map((al) => {
          const sev = alertSeverity(al);
          const kindLabel = alertKindLabel(al.kind);
          const msg = alertMessage(al);
          const icon = sev === "info" ? (0, import_react2.createElement)(IconCheckCircle, { size: 11 }) : (0, import_react2.createElement)(IconAlert, { size: 11 });
          return (0, import_react2.createElement)(
            "div",
            { key: `${al.id}-${al.seq}`, className: `rw-alert-item rw-alert-item-${sev}` },
            (0, import_react2.createElement)(
              "div",
              { className: "rw-alert-item-top" },
              (0, import_react2.createElement)("span", { className: `rw-alert-kind rw-alert-kind-${sev}` }, icon, kindLabel),
              (0, import_react2.createElement)(
                "span",
                { className: "rw-alert-time", title: al.at },
                `${formatClock(al.at)} \xB7 ${formatRelativeTime(al.at, relNowMs)}`
              )
            ),
            (0, import_react2.createElement)("div", { className: "rw-alert-msg" }, msg),
            (al.runner_name || al.scope || al.host_group) && (0, import_react2.createElement)(
              "div",
              { className: "rw-alert-meta" },
              al.runner_name && (0, import_react2.createElement)("span", null, al.runner_name),
              al.host_group && (0, import_react2.createElement)("span", null, `\u4E3B\u673A\u7EC4 ${al.host_group}`),
              al.scope && (0, import_react2.createElement)("span", null, al.scope)
            )
          );
        })
      )
    )
  );
}

// src/badge-store.ts
var FALLBACK_USE_TAB_INFO = () => void 0;
function resolveNativeTabVisible(useTabInfo) {
  const hook = typeof useTabInfo === "function" ? useTabInfo : FALLBACK_USE_TAB_INFO;
  const info = hook();
  return info?.tab?.visible ?? true;
}
var DEFAULT_BADGE = {
  loaded: false,
  total: 0,
  online: 0,
  busy: 0,
  activeJobs: 0,
  tone: "muted",
  updatedAt: 0
};
var current = DEFAULT_BADGE;
var lastPublishedAt = 0;
var activeVisibleApps = 0;
var listeners = /* @__PURE__ */ new Set();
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
function isAppVisible() {
  return activeVisibleApps > 0;
}
function markAppVisible() {
  activeVisibleApps += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeVisibleApps = Math.max(0, activeVisibleApps - 1);
  };
}
function publishBadgeFromStatus(payload) {
  if (!payload) return;
  const runners = Array.isArray(payload.runners) ? payload.runners : [];
  const activeJobs = Array.isArray(payload.active_jobs) ? payload.active_jobs : [];
  const sum = computeSummary(runners, activeJobs);
  const now = Date.now();
  lastPublishedAt = now;
  if (current.loaded && current.total === sum.total && current.online === sum.online && current.busy === sum.busy && current.activeJobs === sum.runningJobs && current.tone === sum.tone) {
    return;
  }
  current = {
    loaded: true,
    total: sum.total,
    online: sum.online,
    busy: sum.busy,
    activeJobs: sum.runningJobs,
    tone: sum.tone,
    updatedAt: now
  };
  emit();
}
function subscribeBadge(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function startBadgeHeartbeat(options = {}) {
  const intervalMs = Math.max(5e3, options.intervalMs ?? 6e4);
  const freshWindowMs = options.freshWindowMs ?? Math.min(45e3, Math.floor(intervalMs * 0.75));
  const url = options.url ?? "/dsh-runner-watcher/api/status";
  const fetchFn = options.fetchImpl ?? (typeof fetch === "function" ? fetch : void 0);
  if (typeof fetchFn !== "function" || typeof setInterval !== "function") {
    return () => void 0;
  }
  let disposed = false;
  let inflight = false;
  let activeCtrl = null;
  const tick = async () => {
    if (disposed || inflight || isAppVisible()) return;
    if (current.loaded && Date.now() - lastPublishedAt < freshWindowMs) return;
    inflight = true;
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    activeCtrl = ctrl;
    const tid = typeof setTimeout === "function" ? setTimeout(() => ctrl?.abort(), 5e3) : null;
    try {
      const res = await fetchFn(url, ctrl ? { signal: ctrl.signal, cache: "no-store" } : { cache: "no-store" });
      if (!disposed && res.ok) {
        const data = await res.json();
        publishBadgeFromStatus(data);
      }
    } catch {
    } finally {
      if (tid != null && typeof clearTimeout === "function") clearTimeout(tid);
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

// src/charts.tsx
var import_react3 = require("react");
var C_OK = "var(--rw-ok)";
var C_FAIL = "var(--rw-err)";
var C_OTHER = "var(--rw-fg2)";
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
  const [open, setOpen] = (0, import_react3.useState)(props.defaultOpen !== false);
  return (0, import_react3.createElement)(
    "div",
    { className: "rw-sec" },
    (0, import_react3.createElement)(
      "button",
      {
        type: "button",
        className: "rw-sec-head",
        "aria-expanded": open,
        onClick: () => setOpen((v) => !v)
      },
      (0, import_react3.createElement)(
        "span",
        { className: "rw-sec-title" },
        open ? (0, import_react3.createElement)(IconChevronDown, { size: 12 }) : (0, import_react3.createElement)(IconChevronRight, { size: 12 }),
        props.title
      ),
      props.extra != null && (0, import_react3.createElement)("span", { className: "rw-sec-extra" }, props.extra)
    ),
    open && (0, import_react3.createElement)("div", { className: "rw-sec-body" }, props.children)
  );
}
function Kpi(props) {
  return (0, import_react3.createElement)(
    "div",
    { className: "rw-kpi" },
    (0, import_react3.createElement)("span", { className: "rw-kpi-label" }, props.label),
    (0, import_react3.createElement)("span", { className: `rw-kpi-val ${props.tone ? `rw-tone-${props.tone}` : ""}` }, props.value),
    props.sub != null && (0, import_react3.createElement)("span", { className: "rw-kpi-sub" }, props.sub)
  );
}
function DailyChart(props) {
  const { days } = props;
  const [hoverIdx, setHoverIdx] = (0, import_react3.useState)(null);
  const geom = (0, import_react3.useMemo)(() => {
    const W = 300;
    const H = 96;
    const padB = 14;
    const plotH = H - padB - 4;
    if (!days.length) return { W, H, padB, plotH, max: 1, slot: W, labelEvery: 1, bars: [], line: "" };
    const max = Math.max(1, ...days.map((d) => d.ok + d.fail + d.other));
    const maxP = Math.max(1, ...days.map((d) => d.p50 ?? 0));
    const slot = W / days.length;
    const bw = Math.max(2, Math.min(18, slot * 0.7));
    const labelEvery = Math.ceil(days.length / 7);
    const linePts = [];
    const bars = days.map((d, i) => {
      const x = i * slot + (slot - bw) / 2;
      let y = H - padB;
      const rawSegs = [[d.ok, C_OK], [d.fail, C_FAIL], [d.other, C_OTHER]];
      const segs = [];
      for (const [v, fill] of rawSegs) {
        if (!v) continue;
        const hh = Math.max(0.8, v / max * plotH);
        y -= hh;
        segs.push({ y, h: hh, fill });
      }
      const cx = i * slot + slot / 2;
      const py = d.p50 != null ? H - padB - d.p50 / maxP * plotH : null;
      if (py != null) linePts.push(`${cx},${py}`);
      return { day: d, x, cx, py, bw, hitX: i * slot, segs };
    });
    return { W, H, padB, plotH, max, slot, labelEvery, bars, line: linePts.join(" ") };
  }, [days]);
  if (!days.length) return (0, import_react3.createElement)("div", { className: "rw-empty" }, "\u6682\u65E0\u6570\u636E");
  const hovered = hoverIdx != null && hoverIdx >= 0 && hoverIdx < geom.bars.length ? geom.bars[hoverIdx] : null;
  const tipSide = hoverIdx != null && hoverIdx >= days.length / 2 ? { left: "4px" } : { right: "4px" };
  return (0, import_react3.createElement)(
    "div",
    { className: "rw-chart-box", onMouseLeave: () => setHoverIdx(null) },
    (0, import_react3.createElement)(
      "svg",
      { viewBox: `0 0 ${geom.W} ${geom.H}`, className: "rw-svg", preserveAspectRatio: "none" },
      [0.5, 1].map(
        (f) => (0, import_react3.createElement)("line", {
          key: f,
          x1: 0,
          x2: geom.W,
          y1: geom.H - geom.padB - f * geom.plotH,
          y2: geom.H - geom.padB - f * geom.plotH,
          className: "rw-gridline"
        })
      ),
      geom.bars.map((b, i) => {
        const active = hoverIdx === i;
        const dimmed = hoverIdx != null && !active;
        return (0, import_react3.createElement)(
          "g",
          {
            key: b.day.day,
            className: active ? "rw-bar-active" : dimmed ? "rw-bar-dim" : void 0,
            onMouseEnter: () => setHoverIdx(i)
          },
          (0, import_react3.createElement)("rect", {
            x: b.hitX,
            y: 0,
            width: geom.slot,
            height: geom.H - geom.padB,
            fill: active ? "var(--rw-hover-bg)" : "transparent"
          }),
          b.segs.map(
            (seg, j) => (0, import_react3.createElement)("rect", {
              key: j,
              x: b.x,
              y: seg.y,
              width: b.bw,
              height: seg.h,
              fill: seg.fill,
              rx: 1
            })
          )
        );
      }),
      geom.line.includes(" ") && (0, import_react3.createElement)("polyline", {
        points: geom.line,
        fill: "none",
        stroke: C_ACCENT,
        strokeWidth: 1.4,
        strokeDasharray: "3 2",
        vectorEffect: "non-scaling-stroke",
        style: { pointerEvents: "none" }
      }),
      hovered && hovered.py != null && (0, import_react3.createElement)("circle", {
        cx: hovered.cx,
        cy: hovered.py,
        r: 2.6,
        fill: C_ACCENT,
        stroke: "var(--rw-bg)",
        strokeWidth: 1,
        style: { pointerEvents: "none" }
      }),
      days.map(
        (d, i) => (i % geom.labelEvery === 0 || i === days.length - 1) && (0, import_react3.createElement)(
          "text",
          {
            key: `l${d.day}`,
            x: i * geom.slot + geom.slot / 2,
            y: geom.H - 3,
            className: "rw-axis",
            textAnchor: "middle"
          },
          d.day.slice(5)
        )
      )
    ),
    hovered && (0, import_react3.createElement)(
      "div",
      { className: "rw-chart-tip", style: tipSide, role: "tooltip" },
      (0, import_react3.createElement)("div", { className: "rw-chart-tip-title" }, hovered.day.day),
      (0, import_react3.createElement)(
        "div",
        null,
        `\u5171 ${hovered.day.ok + hovered.day.fail + hovered.day.other} \u6B21 \xB7 \u6210\u529F ${hovered.day.ok} / \u5931\u8D25 ${hovered.day.fail}${hovered.day.other ? ` / \u5176\u4ED6 ${hovered.day.other}` : ""}`
      ),
      (0, import_react3.createElement)(
        "div",
        { className: "rw-chart-tip-sub" },
        `\u4E2D\u4F4D ${fmtDur(hovered.day.p50)} \xB7 \u673A\u65F6 ${fmtDur(hovered.day.busy)}`
      )
    ),
    (0, import_react3.createElement)(
      "div",
      { className: "rw-legend" },
      (0, import_react3.createElement)("span", null, (0, import_react3.createElement)("i", { style: { background: C_OK } }), "\u6210\u529F"),
      (0, import_react3.createElement)("span", null, (0, import_react3.createElement)("i", { style: { background: C_FAIL } }), "\u5931\u8D25"),
      (0, import_react3.createElement)("span", null, (0, import_react3.createElement)("i", { className: "rw-legend-dash" }), "\u4E2D\u4F4D\u8017\u65F6"),
      (0, import_react3.createElement)("span", { className: "rw-legend-max" }, `\u5CF0\u503C ${geom.max} \u6B21/\u5929`)
    )
  );
}
function Heatmap(props) {
  const { heat } = props;
  const [hoverCell, setHoverCell] = (0, import_react3.useState)(null);
  const names = ["\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D", "\u65E5"];
  const geom = (0, import_react3.useMemo)(() => {
    const max = Math.max(1, ...heat.flat());
    const W = 300;
    const left = 14;
    const cw = (W - left) / 24;
    const ch = 9.5;
    const H = ch * 7 + 12;
    const cells = heat.map(
      (row, r) => row.map((v, c) => ({
        r,
        c,
        v,
        x: left + c * cw + 0.5,
        y: r * ch + 0.5,
        w: cw - 1,
        h: ch - 1,
        fill: v ? `rgba(var(--rw-heat-rgb), ${(0.2 + 0.8 * (v / max)).toFixed(2)})` : "var(--rw-heat-empty)"
      }))
    );
    return { W, H, left, cw, ch, cells };
  }, [heat]);
  const tipSide = hoverCell && hoverCell.c >= 12 ? { left: "4px" } : { right: "4px" };
  return (0, import_react3.createElement)(
    "div",
    { className: "rw-chart-box", onMouseLeave: () => setHoverCell(null) },
    (0, import_react3.createElement)(
      "svg",
      { viewBox: `0 0 ${geom.W} ${geom.H}`, className: "rw-svg" },
      geom.cells.map(
        (row, r) => (0, import_react3.createElement)(
          "g",
          { key: r },
          (0, import_react3.createElement)("text", { x: 0, y: r * geom.ch + geom.ch - 1.8, className: "rw-axis" }, names[r]),
          row.map((cell) => {
            const active = hoverCell?.r === cell.r && hoverCell?.c === cell.c;
            return (0, import_react3.createElement)("rect", {
              key: cell.c,
              x: cell.x,
              y: cell.y,
              width: cell.w,
              height: cell.h,
              rx: 1.5,
              fill: cell.fill,
              stroke: active ? "var(--rw-fg)" : "none",
              strokeWidth: active ? 1 : 0,
              onMouseEnter: () => setHoverCell({ r: cell.r, c: cell.c, v: cell.v })
            });
          })
        )
      ),
      [0, 6, 12, 18, 23].map(
        (c) => (0, import_react3.createElement)(
          "text",
          {
            key: c,
            x: geom.left + c * geom.cw + geom.cw / 2,
            y: geom.H - 1,
            className: "rw-axis",
            textAnchor: "middle"
          },
          String(c)
        )
      )
    ),
    hoverCell && (0, import_react3.createElement)(
      "div",
      { className: "rw-chart-tip", style: tipSide, role: "tooltip" },
      (0, import_react3.createElement)(
        "div",
        { className: "rw-chart-tip-title" },
        `\u5468${names[hoverCell.r]} ${String(hoverCell.c).padStart(2, "0")}:00`
      ),
      (0, import_react3.createElement)("div", { className: "rw-chart-tip-sub" }, `${hoverCell.v} \u6B21\u4EFB\u52A1`)
    )
  );
}
function RankBars(props) {
  const max = Math.max(1, ...props.rows.map((r) => r.value));
  return (0, import_react3.createElement)(
    "div",
    { className: "rw-rank" },
    props.rows.map(
      (r, i) => (0, import_react3.createElement)(
        "div",
        { key: `${r.label}-${i}`, className: "rw-rank-row", title: r.tip ?? r.label },
        (0, import_react3.createElement)(
          "div",
          { className: "rw-rank-top" },
          (0, import_react3.createElement)("span", { className: "rw-rank-label" }, r.label),
          (0, import_react3.createElement)("span", { className: "rw-rank-val" }, r.text)
        ),
        (0, import_react3.createElement)(
          "div",
          { className: "rw-rank-track" },
          (0, import_react3.createElement)("div", {
            className: "rw-rank-fill",
            style: { width: `${Math.max(2, r.value / max * 100)}%`, background: r.tone ?? C_ACCENT }
          })
        )
      )
    )
  );
}
function Overview(props) {
  const { data } = props;
  const t = data.totals;
  const rate = t.count ? t.ok / t.count : 0;
  return (0, import_react3.createElement)(
    "div",
    { className: "rw-overview" },
    (0, import_react3.createElement)(
      "div",
      { className: "rw-kpis" },
      (0, import_react3.createElement)(Kpi, { label: "\u4EFB\u52A1\u6570", value: t.count, sub: `${t.runners_active} \u4E2A runner` }),
      (0, import_react3.createElement)(Kpi, {
        label: "\u6210\u529F\u7387",
        value: `${(rate * 100).toFixed(1)}%`,
        sub: `\u5931\u8D25 ${t.fail}`,
        tone: rate >= 0.9 ? "ok" : rate >= 0.75 ? "warn" : "err"
      }),
      (0, import_react3.createElement)(Kpi, { label: "\u8017\u65F6 p50 / p95", value: fmtDur(t.p50), sub: fmtDur(t.p95) }),
      (0, import_react3.createElement)(Kpi, { label: "\u7D2F\u8BA1\u673A\u65F6", value: fmtDur(t.busy_sec) })
    ),
    (0, import_react3.createElement)(Section, { title: `\u6BCF\u65E5\u4EFB\u52A1\u91CF\uFF08${props.rangeLabel}\uFF09`, defaultOpen: props.defaultOpen !== false }, (0, import_react3.createElement)(DailyChart, { days: data.days })),
    (0, import_react3.createElement)(Section, { title: "\u7E41\u5FD9\u65F6\u6BB5", extra: "\u661F\u671F \xD7 \u5C0F\u65F6", defaultOpen: false }, (0, import_react3.createElement)(Heatmap, { heat: data.heat })),
    data.failing.length > 0 && (0, import_react3.createElement)(
      Section,
      { title: "\u5931\u8D25\u6700\u591A\u7684\u4EFB\u52A1", extra: `${data.failing.length} \u9879`, defaultOpen: false },
      (0, import_react3.createElement)(RankBars, {
        rows: data.failing.map((f) => ({
          label: f.name,
          value: f.failed,
          text: `${f.failed}/${f.count} \xB7 ${(f.failed / f.count * 100).toFixed(0)}%`,
          tip: `${f.name} \xB7 \u5931\u8D25 ${f.failed}/${f.count} \xB7 \u6700\u8FD1\u5931\u8D25 ${fmtLocal(f.last_failed)}`,
          tone: C_FAIL
        }))
      })
    ),
    data.steps.length > 0 && (0, import_react3.createElement)(
      Section,
      { title: "\u6700\u8017\u65F6\u7684\u6B65\u9AA4", extra: "\u6309\u7D2F\u8BA1\u8017\u65F6", defaultOpen: false },
      (0, import_react3.createElement)(RankBars, {
        rows: data.steps.map((s) => ({
          label: s.name,
          value: s.total,
          text: `\u5747 ${fmtDur(s.avg)} \xB7 \u5171 ${fmtDur(s.total)}`,
          tip: `${s.name} \xB7 \u6267\u884C ${s.count} \u6B21 \xB7 \u5747 ${fmtDur(s.avg)} \xB7 \u6700\u957F ${fmtDur(s.max)}`
        }))
      })
    )
  );
}
function RecentStrip(props) {
  const { recent } = props;
  const [hoverIdx, setHoverIdx] = (0, import_react3.useState)(null);
  const geom = (0, import_react3.useMemo)(() => {
    const W = 300;
    const H = 32;
    if (!recent.length) return { W, H, slot: W, items: [] };
    const n = Math.max(recent.length, 12);
    const slot = W / n;
    const bw = Math.max(2, slot - 2);
    const maxL = Math.log1p(Math.max(1, ...recent.map((x) => x.d)));
    const items = recent.map((x, i) => {
      const hh = Math.max(3, Math.log1p(x.d) / maxL * (H - 3));
      return {
        x: i * slot + 1,
        hitX: i * slot,
        y: H - hh,
        bw,
        hh,
        fill: kindColor(x.k),
        rec: x
      };
    });
    return { W, H, slot, items };
  }, [recent]);
  if (!recent.length) return null;
  const hovered = hoverIdx != null && hoverIdx >= 0 && hoverIdx < geom.items.length ? geom.items[hoverIdx] : null;
  const tipSide = hoverIdx != null && hoverIdx >= recent.length / 2 ? { left: "2px", bottom: "calc(100% + 4px)", top: "auto" } : { right: "2px", bottom: "calc(100% + 4px)", top: "auto" };
  return (0, import_react3.createElement)(
    "div",
    { className: "rw-chart-box", onMouseLeave: () => setHoverIdx(null) },
    (0, import_react3.createElement)(
      "svg",
      { viewBox: `0 0 ${geom.W} ${geom.H}`, className: "rw-svg rw-strip", preserveAspectRatio: "none" },
      geom.items.map((item, i) => {
        const active = hoverIdx === i;
        const dimmed = hoverIdx != null && !active;
        return (0, import_react3.createElement)(
          "g",
          {
            key: i,
            className: active ? "rw-bar-active" : dimmed ? "rw-bar-dim" : void 0,
            onMouseEnter: () => setHoverIdx(i)
          },
          (0, import_react3.createElement)("rect", { x: item.hitX, y: 0, width: geom.slot, height: geom.H, fill: "transparent" }),
          (0, import_react3.createElement)("rect", {
            x: item.x,
            y: item.y,
            width: item.bw,
            height: item.hh,
            rx: 1,
            fill: item.fill,
            stroke: active ? "var(--rw-fg)" : "none",
            strokeWidth: active ? 0.9 : 0
          })
        );
      })
    ),
    hovered && (0, import_react3.createElement)(
      "div",
      { className: "rw-chart-tip", style: tipSide, role: "tooltip" },
      (0, import_react3.createElement)("div", { className: "rw-chart-tip-title" }, `${fmtLocal(hovered.rec.t)} \xB7 ${kindText(hovered.rec.k)}`),
      (0, import_react3.createElement)("div", null, hovered.rec.n),
      (0, import_react3.createElement)(
        "div",
        { className: "rw-chart-tip-sub" },
        `\u8017\u65F6 ${fmtDur(hovered.rec.d)}${hovered.rec.s != null ? ` \xB7 \u4EFB\u52A1\u5206 ${hovered.rec.s}` : ""}`
      )
    )
  );
}
function DailySpark(props) {
  const { daily, days } = props;
  const [hoverIdx, setHoverIdx] = (0, import_react3.useState)(null);
  const geom = (0, import_react3.useMemo)(() => {
    const W = 112;
    const H = 22;
    if (daily.length < 2) return { W, H, pts: [], poly: "" };
    const max = Math.max(1, ...daily);
    const pts = daily.map((y, i) => [
      i / (daily.length - 1) * W,
      H - 2 - y / max * (H - 4)
    ]);
    return { W, H, pts, poly: pts.map((p) => p.join(",")).join(" ") };
  }, [daily]);
  if (daily.length < 2) return null;
  const activePt = hoverIdx != null && hoverIdx >= 0 && hoverIdx < geom.pts.length ? geom.pts[hoverIdx] : null;
  const stepW = geom.W / daily.length;
  return (0, import_react3.createElement)(
    "div",
    { className: "rw-spark-box", onMouseLeave: () => setHoverIdx(null) },
    (0, import_react3.createElement)(
      "svg",
      { viewBox: `0 0 ${geom.W} ${geom.H}`, className: "rw-spark", preserveAspectRatio: "none" },
      (0, import_react3.createElement)("polygon", { points: `0,${geom.H} ${geom.poly} ${geom.W},${geom.H}`, fill: "var(--rw-accent-soft)" }),
      (0, import_react3.createElement)("polyline", {
        points: geom.poly,
        fill: "none",
        stroke: C_ACCENT,
        strokeWidth: 1.35,
        vectorEffect: "non-scaling-stroke"
      }),
      activePt && (0, import_react3.createElement)("circle", {
        cx: activePt[0],
        cy: activePt[1],
        r: 2.5,
        fill: C_ACCENT,
        stroke: "var(--rw-bg)",
        strokeWidth: 0.9,
        style: { pointerEvents: "none" }
      }),
      geom.pts.map(
        (_, i) => (0, import_react3.createElement)("rect", {
          key: i,
          x: i * stepW,
          y: 0,
          width: stepW,
          height: geom.H,
          fill: "transparent",
          onMouseEnter: () => setHoverIdx(i)
        })
      )
    ),
    hoverIdx != null && (0, import_react3.createElement)(
      "div",
      {
        className: "rw-chart-tip",
        style: { right: 0, bottom: "calc(100% + 4px)", top: "auto", whiteSpace: "nowrap" },
        role: "tooltip"
      },
      `${days[hoverIdx]?.day ?? `#${hoverIdx + 1}`} \xB7 ${daily[hoverIdx] ?? 0} \u6B21`
    )
  );
}
function RunnerDetail(props) {
  const r = props.ins;
  const rate = r.count ? r.ok / r.count : 0;
  return (0, import_react3.createElement)(
    "div",
    { className: "rw-rdetail" },
    (0, import_react3.createElement)(
      "div",
      { className: "rw-sparkline-row" },
      (0, import_react3.createElement)("span", null, `\u6700\u8FD1 ${r.recent.length} \u6B21\uFF08\u67F1\u9AD8=\u8017\u65F6\uFF09`),
      (0, import_react3.createElement)("span", { className: r.streak >= 3 ? "rw-tone-ok" : "" }, r.streak > 0 ? `\u8FDE\u7EED\u6210\u529F ${r.streak}` : "\u6700\u8FD1\u4E00\u6B21\u672A\u6210\u529F")
    ),
    (0, import_react3.createElement)(RecentStrip, { recent: r.recent }),
    (0, import_react3.createElement)(
      "div",
      { className: "rw-mini-stats" },
      (0, import_react3.createElement)(
        "span",
        { title: "\u6210\u529F / \u5931\u8D25" },
        (0, import_react3.createElement)("b", { className: "rw-tone-ok" }, r.ok),
        " / ",
        (0, import_react3.createElement)("b", { className: r.fail ? "rw-tone-err" : "" }, r.fail)
      ),
      (0, import_react3.createElement)("span", { title: "\u8017\u65F6 p50 / p95 / \u6700\u957F" }, `p50 ${fmtDur(r.p50)} \xB7 p95 ${fmtDur(r.p95)}`),
      (0, import_react3.createElement)("span", { title: "\u672C\u5468\u671F\u5185\u8DD1\u4EFB\u52A1\u7684\u65F6\u95F4\u5360\u6BD4" }, `\u5360\u7528 ${(r.util * 100).toFixed(r.util < 0.1 ? 1 : 0)}%`)
    ),
    (0, import_react3.createElement)(
      "div",
      { className: "rw-sparkline-row" },
      (0, import_react3.createElement)("span", null, "\u6BCF\u65E5\u4EFB\u52A1\u91CF"),
      (0, import_react3.createElement)(DailySpark, { daily: r.daily, days: props.days })
    ),
    r.last_failure && (0, import_react3.createElement)(
      "div",
      { className: "rw-lastfail", title: `${r.last_failure.name}
${r.last_failure.step ?? ""}` },
      (0, import_react3.createElement)(
        "span",
        { className: "rw-lastfail-head" },
        (0, import_react3.createElement)(IconX, { size: 11 }),
        "\u6700\u8FD1\u5931\u8D25 "
      ),
      (0, import_react3.createElement)("span", null, `${ago(r.last_failure.started)} \xB7 ${r.last_failure.name}`),
      r.last_failure.step && (0, import_react3.createElement)("div", { className: "rw-lastfail-step" }, `\u5361\u5728\uFF1A${r.last_failure.step}`)
    ),
    props.expanded && r.steps.length > 0 && (0, import_react3.createElement)(
      "div",
      { className: "rw-rdetail-steps" },
      (0, import_react3.createElement)(
        "div",
        { className: "rw-sparkline-row" },
        (0, import_react3.createElement)("span", null, "\u8BE5 runner \u6700\u8017\u65F6\u6B65\u9AA4"),
        (0, import_react3.createElement)("span", null, `\u6210\u529F\u7387 ${(rate * 100).toFixed(0)}%`)
      ),
      (0, import_react3.createElement)(RankBars, {
        rows: r.steps.map((s) => ({
          label: s.name,
          value: s.total,
          text: `\u5747 ${fmtDur(s.avg)}`,
          tip: `${s.name} \xB7 ${s.count} \u6B21 \xB7 \u5747 ${fmtDur(s.avg)} \xB7 \u6700\u957F ${fmtDur(s.max)}`,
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
  return (0, import_react3.createElement)(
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
      return (0, import_react3.createElement)("span", { key: i, className: `rw-tl ${cls}`, title: `${i + 1}. ${s.name}` });
    })
  );
}

// src/ops-drawer.tsx
var import_react4 = require("react");
function ConfirmActionButton(props) {
  const {
    label,
    confirmLabel,
    busyLabel = "\u6267\u884C\u4E2D\u2026",
    icon,
    disabled = false,
    title,
    variant = "danger",
    size = "xs",
    testId,
    onConfirm
  } = props;
  const [armed, setArmed] = (0, import_react4.useState)(false);
  const [busy, setBusy] = (0, import_react4.useState)(false);
  const mountedRef = (0, import_react4.useRef)(true);
  (0, import_react4.useEffect)(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  (0, import_react4.useEffect)(() => {
    if (!armed) return;
    const tid = setTimeout(() => setArmed(false), 6e3);
    return () => clearTimeout(tid);
  }, [armed]);
  (0, import_react4.useEffect)(() => {
    if (disabled && armed) setArmed(false);
  }, [disabled, armed]);
  const sizeCls = size === "xs" ? "rw-btn-xs" : "";
  if (armed) {
    const confirmCls = variant === "warn" ? "rw-btn-warn-solid" : "rw-btn-danger-solid";
    return (0, import_react4.createElement)(
      "span",
      { className: "rw-confirm-group" },
      (0, import_react4.createElement)(
        "button",
        {
          type: "button",
          className: `rw-btn ${sizeCls} ${confirmCls}`,
          disabled: busy || disabled,
          "data-testid": testId ? `${testId}-confirm` : void 0,
          onClick: async () => {
            if (busy || disabled) return;
            setBusy(true);
            setArmed(false);
            try {
              await onConfirm();
            } finally {
              if (mountedRef.current) setBusy(false);
            }
          }
        },
        confirmLabel
      ),
      (0, import_react4.createElement)(
        "button",
        {
          type: "button",
          className: `rw-btn ${sizeCls}`,
          disabled: busy,
          onClick: () => setArmed(false)
        },
        "\u53D6\u6D88"
      )
    );
  }
  const baseVariantCls = variant === "danger" ? "rw-btn-danger" : "";
  return (0, import_react4.createElement)(
    "button",
    {
      type: "button",
      className: `rw-btn ${sizeCls} ${baseVariantCls}`,
      disabled: busy || disabled,
      title,
      "data-testid": testId,
      onClick: () => {
        if (!busy && !disabled) setArmed(true);
      }
    },
    icon,
    busy ? busyLabel : label
  );
}
var DEFAULT_RUNTIME_SETTINGS = {
  pinnedRepos: [],
  hostGroupRules: [],
  selfHostedLabelPatterns: [],
  alerts: {
    queueStuckMin: 5,
    hungJobMultiplier: 2,
    workDirMaxGb: 20,
    restartSpikeThreshold: 3,
    webhookConfigured: false,
    webhookUrlMasked: ""
  }
};
function describeTransport(r) {
  const t = r.transport;
  if (!t?.kind) return "github-only";
  if (t.kind === "wsl") return `wsl:${t.distro || ""}`;
  if (t.kind === "docker") return `docker:${t.host ? `${t.host}:` : ""}${t.container || ""}`;
  if (t.kind === "ssh") {
    return `ssh:${t.user ? `${t.user}@` : ""}${t.host || ""}${t.wslDistro ? `(wsl:${t.wslDistro})` : ""}`;
  }
  return "local";
}
async function apiJson(url, init) {
  const res = await fetch(url, { cache: "no-store", ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data?.error === "string" ? data.error : `\u8BF7\u6C42\u5931\u8D25 (${res.status})`;
    throw new Error(msg);
  }
  return data;
}
function OpsDrawer(props) {
  const { open, initialTab, bindTarget, onClearBindTarget, onClose, onChanged } = props;
  const [tab, setTab] = (0, import_react4.useState)(initialTab);
  const [regRunners, setRegRunners] = (0, import_react4.useState)([]);
  const [pending, setPending] = (0, import_react4.useState)([]);
  const [regLoading, setRegLoading] = (0, import_react4.useState)(false);
  const [regFeedback, setRegFeedback] = (0, import_react4.useState)(null);
  const [kind, setKind] = (0, import_react4.useState)("ssh");
  const [pathVal, setPathVal] = (0, import_react4.useState)("");
  const [hostVal, setHostVal] = (0, import_react4.useState)("");
  const [userVal, setUserVal] = (0, import_react4.useState)("");
  const [portVal, setPortVal] = (0, import_react4.useState)("");
  const [identityFileVal, setIdentityFileVal] = (0, import_react4.useState)("");
  const [distroVal, setDistroVal] = (0, import_react4.useState)("");
  const [wslDistroVal, setWslDistroVal] = (0, import_react4.useState)("");
  const [containerVal, setContainerVal] = (0, import_react4.useState)("");
  const [labelVal, setLabelVal] = (0, import_react4.useState)("");
  const [adding, setAdding] = (0, import_react4.useState)(false);
  const [discTransports, setDiscTransports] = (0, import_react4.useState)("");
  const [discExtraPaths, setDiscExtraPaths] = (0, import_react4.useState)("");
  const [discovering, setDiscovering] = (0, import_react4.useState)(false);
  const [discSummary, setDiscSummary] = (0, import_react4.useState)(null);
  const [adopting, setAdopting] = (0, import_react4.useState)(false);
  const [settingsLoading, setSettingsLoading] = (0, import_react4.useState)(false);
  const [settingsSaving, setSettingsSaving] = (0, import_react4.useState)(false);
  const [settingsFeedback, setSettingsFeedback] = (0, import_react4.useState)(null);
  const [pinnedText, setPinnedText] = (0, import_react4.useState)("");
  const [rules, setRules] = (0, import_react4.useState)([]);
  const [labelPatternsText, setLabelPatternsText] = (0, import_react4.useState)("");
  const [queueStuckMin, setQueueStuckMin] = (0, import_react4.useState)("5");
  const [hungJobMultiplier, setHungJobMultiplier] = (0, import_react4.useState)("2");
  const [workDirMaxGb, setWorkDirMaxGb] = (0, import_react4.useState)("20");
  const [restartSpikeThreshold, setRestartSpikeThreshold] = (0, import_react4.useState)("3");
  const [webhookConfigured, setWebhookConfigured] = (0, import_react4.useState)(false);
  const [webhookUrlMasked, setWebhookUrlMasked] = (0, import_react4.useState)("");
  const [webhookInput, setWebhookInput] = (0, import_react4.useState)("");
  const [clearWebhook, setClearWebhook] = (0, import_react4.useState)(false);
  (0, import_react4.useEffect)(() => {
    if (open) {
      setTab(initialTab);
      setRegFeedback(null);
      setSettingsFeedback(null);
      setDiscSummary(null);
    }
  }, [open, initialTab]);
  (0, import_react4.useEffect)(() => {
    if (open && bindTarget?.id) {
      setTab("registry");
      setRegFeedback(null);
    }
  }, [open, bindTarget?.id]);
  const loadRegistry = async () => {
    setRegLoading(true);
    try {
      const data = await apiJson("/dsh-runner-watcher/api/registry");
      setRegRunners(Array.isArray(data.runners) ? data.runners : []);
      setPending(Array.isArray(data.pending) ? data.pending : []);
    } catch (e) {
      setRegFeedback({ ok: false, text: e instanceof Error ? e.message : "\u52A0\u8F7D\u6CE8\u518C\u8868\u5931\u8D25" });
    } finally {
      setRegLoading(false);
    }
  };
  const applySettingsForm = (s) => {
    const merged = {
      ...DEFAULT_RUNTIME_SETTINGS,
      ...s,
      alerts: { ...DEFAULT_RUNTIME_SETTINGS.alerts, ...s?.alerts ?? {} }
    };
    setPinnedText((merged.pinnedRepos ?? []).join("\n"));
    setRules(Array.isArray(merged.hostGroupRules) ? merged.hostGroupRules.map((r) => ({ ...r })) : []);
    setLabelPatternsText((merged.selfHostedLabelPatterns ?? []).join("\n"));
    setQueueStuckMin(String(merged.alerts.queueStuckMin ?? 5));
    setHungJobMultiplier(String(merged.alerts.hungJobMultiplier ?? 2));
    setWorkDirMaxGb(String(merged.alerts.workDirMaxGb ?? 20));
    setRestartSpikeThreshold(String(merged.alerts.restartSpikeThreshold ?? 3));
    setWebhookConfigured(Boolean(merged.alerts.webhookConfigured));
    setWebhookUrlMasked(String(merged.alerts.webhookUrlMasked ?? ""));
    setWebhookInput("");
    setClearWebhook(false);
  };
  const loadSettings = async () => {
    setSettingsLoading(true);
    try {
      const data = await apiJson("/dsh-runner-watcher/api/settings");
      if (data?.settings) applySettingsForm(data.settings);
    } catch (e) {
      setSettingsFeedback({ ok: false, text: e instanceof Error ? e.message : "\u52A0\u8F7D\u914D\u7F6E\u5931\u8D25" });
    } finally {
      setSettingsLoading(false);
    }
  };
  (0, import_react4.useEffect)(() => {
    if (!open) return;
    if (tab === "registry") void loadRegistry();
    else void loadSettings();
  }, [open, tab]);
  if (!open) return null;
  const handleAddRunner = async (e) => {
    e.preventDefault();
    if (adding) return;
    const trimmedPath = pathVal.trim();
    if (!trimmedPath) {
      setRegFeedback({ ok: false, text: "\u8BF7\u586B\u5199 Runner \u5B89\u88C5\u8DEF\u5F84\uFF08\u5305\u542B .runner \u7684\u76EE\u5F55\uFF09" });
      return;
    }
    const body = { kind, path: trimmedPath };
    if (kind === "ssh" || kind === "docker") {
      if (hostVal.trim()) body.host = hostVal.trim();
    }
    if (kind === "ssh") {
      if (userVal.trim()) body.user = userVal.trim();
      const portNum = Number(portVal.trim());
      if (portVal.trim() && Number.isFinite(portNum) && portNum > 0) body.port = portNum;
      if (identityFileVal.trim()) body.identityFile = identityFileVal.trim();
      if (wslDistroVal.trim()) body.wslDistro = wslDistroVal.trim();
    }
    if (kind === "wsl" && distroVal.trim()) body.distro = distroVal.trim();
    if (kind === "docker" && containerVal.trim()) body.container = containerVal.trim();
    if (labelVal.trim()) body.label = labelVal.trim();
    if (bindTarget?.id) body.bindRunnerId = bindTarget.id;
    setAdding(true);
    setRegFeedback(null);
    try {
      const res = await apiJson(
        "/dsh-runner-watcher/api/registry/add",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body)
        }
      );
      const name2 = res.runner?.label || bindTarget?.label || trimmedPath;
      setRegFeedback({
        ok: true,
        text: bindTarget?.id ? `\u5DF2\u5C06\u63A2\u9488\u7ED1\u5B9A\u5230 ${name2}` : res.created ? `\u5DF2\u63A5\u5165 Runner\uFF1A${name2}` : `\u5DF2\u66F4\u65B0 Runner\uFF1A${name2}`
      });
      setPathVal("");
      setLabelVal("");
      if (bindTarget?.id) onClearBindTarget();
      await loadRegistry();
      onChanged();
    } catch (err) {
      setRegFeedback({ ok: false, text: err instanceof Error ? err.message : "\u63A5\u5165 Runner \u5931\u8D25" });
    } finally {
      setAdding(false);
    }
  };
  const handleDiscover = async () => {
    if (discovering) return;
    setDiscovering(true);
    setRegFeedback(null);
    setDiscSummary(null);
    try {
      const transports = discTransports.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      const extraPaths = discExtraPaths.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      const payload = { adopt: false };
      if (transports.length > 0) payload.transports = transports;
      if (extraPaths.length > 0) payload.extraPaths = extraPaths;
      const res = await apiJson("/dsh-runner-watcher/api/registry/discover", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload)
      });
      const foundCount = res.candidates?.length ?? 0;
      const pendingCount = res.association?.pending?.length ?? 0;
      const linkedCount = res.association?.linked?.length ?? 0;
      const errCount = res.errors?.length ?? 0;
      setDiscSummary(
        `\u53D1\u73B0 ${foundCount} \u4E2A\u5B89\u88C5 \xB7 \u5DF2\u5173\u8054 ${linkedCount} \xB7 \u5F85\u63A5\u5165 ${pendingCount}${errCount ? ` \xB7 \u9519\u8BEF ${errCount}` : ""}`
      );
      await loadRegistry();
      onChanged();
    } catch (err) {
      setRegFeedback({ ok: false, text: err instanceof Error ? err.message : "\u81EA\u52A8\u53D1\u73B0\u5931\u8D25" });
    } finally {
      setDiscovering(false);
    }
  };
  const handleAdopt = async (selectors) => {
    if (adopting) return;
    setAdopting(true);
    setRegFeedback(null);
    try {
      const res = await apiJson(
        "/dsh-runner-watcher/api/registry/adopt",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(selectors ? { selectors } : {})
        }
      );
      const count = res.adopted?.length ?? 0;
      setRegFeedback({ ok: true, text: count > 0 ? `\u5DF2\u63A5\u5165 ${count} \u4E2A\u5F85\u786E\u8BA4 Runner` : "\u6CA1\u6709\u53EF\u63A5\u5165\u7684\u5019\u9009\u9879" });
      await loadRegistry();
      onChanged();
    } catch (err) {
      setRegFeedback({ ok: false, text: err instanceof Error ? err.message : "\u63A5\u5165\u5019\u9009\u9879\u5931\u8D25" });
    } finally {
      setAdopting(false);
    }
  };
  const handleRemove = async (selector) => {
    setRegFeedback(null);
    try {
      const res = await apiJson(
        "/dsh-runner-watcher/api/registry/remove",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ selector })
        }
      );
      setRegFeedback({ ok: true, text: `\u5DF2\u79FB\u9664 ${res.removed?.label || selector}` });
      await loadRegistry();
      onChanged();
    } catch (err) {
      setRegFeedback({ ok: false, text: err instanceof Error ? err.message : "\u79FB\u9664 Runner \u5931\u8D25" });
    }
  };
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (settingsSaving) return;
    setSettingsSaving(true);
    setSettingsFeedback(null);
    try {
      const pinnedRepos = pinnedText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      const selfHostedLabelPatterns = labelPatternsText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      const hostGroupRules = rules.map((r) => ({ match: r.match.trim(), group: r.group.trim() })).filter((r) => r.match && r.group);
      const alertsPatch = {
        queueStuckMin: Number(queueStuckMin),
        hungJobMultiplier: Number(hungJobMultiplier),
        workDirMaxGb: Number(workDirMaxGb),
        restartSpikeThreshold: Number(restartSpikeThreshold)
      };
      if (clearWebhook) {
        alertsPatch.webhookUrl = "";
      } else if (webhookInput.trim()) {
        alertsPatch.webhookUrl = webhookInput.trim();
      }
      const res = await apiJson(
        "/dsh-runner-watcher/api/settings",
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            pinnedRepos,
            hostGroupRules,
            selfHostedLabelPatterns,
            alerts: alertsPatch
          })
        }
      );
      if (res.settings) applySettingsForm(res.settings);
      setSettingsFeedback({ ok: true, text: "\u914D\u7F6E\u5DF2\u4FDD\u5B58\u5E76\u70ED\u751F\u6548" });
      onChanged();
    } catch (err) {
      setSettingsFeedback({ ok: false, text: err instanceof Error ? err.message : "\u4FDD\u5B58\u914D\u7F6E\u5931\u8D25" });
    } finally {
      setSettingsSaving(false);
    }
  };
  return (0, import_react4.createElement)(
    "div",
    {
      className: "rw-drawer-backdrop",
      role: "dialog",
      "aria-modal": true,
      "aria-label": "Runner \u63A5\u5165\u4E0E\u914D\u7F6E",
      onClick: (e) => {
        if (e.target === e.currentTarget) onClose();
      }
    },
    (0, import_react4.createElement)(
      "div",
      { className: "rw-drawer", "data-testid": "rw-ops-drawer" },
      (0, import_react4.createElement)(
        "div",
        { className: "rw-drawer-head" },
        (0, import_react4.createElement)(
          "div",
          { className: "rw-drawer-title" },
          (0, import_react4.createElement)(IconSettings, { size: 14 }),
          "Runner \u63A5\u5165\u4E0E\u914D\u7F6E"
        ),
        (0, import_react4.createElement)(
          "button",
          {
            type: "button",
            className: "rw-btn rw-btn-xs rw-btn-icon",
            onClick: onClose,
            title: "\u5173\u95ED",
            "aria-label": "\u5173\u95ED\u63A5\u5165\u4E0E\u914D\u7F6E\u9762\u677F"
          },
          (0, import_react4.createElement)(IconX, { size: 12 })
        )
      ),
      (0, import_react4.createElement)(
        "div",
        { className: "rw-drawer-tabs", role: "tablist" },
        (0, import_react4.createElement)(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": tab === "registry",
            className: `rw-drawer-tab ${tab === "registry" ? "rw-on" : ""}`,
            onClick: () => setTab("registry")
          },
          "\u63A5\u5165 / \u53D1\u73B0"
        ),
        (0, import_react4.createElement)(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": tab === "settings",
            className: `rw-drawer-tab ${tab === "settings" ? "rw-on" : ""}`,
            onClick: () => setTab("settings")
          },
          "\u914D\u7F6E\u4E0E\u544A\u8B66"
        )
      ),
      tab === "registry" ? (0, import_react4.createElement)(
        "div",
        { className: "rw-drawer-body" },
        regFeedback && (0, import_react4.createElement)("div", { className: regFeedback.ok ? "rw-ok-banner" : "rw-err-banner" }, regFeedback.text),
        // 1) 添加 / 绑定探针表单
        (0, import_react4.createElement)(
          "form",
          { className: "rw-panel-box", onSubmit: handleAddRunner },
          (0, import_react4.createElement)(
            "div",
            { className: "rw-panel-title" },
            (0, import_react4.createElement)("span", null, bindTarget ? "\u7ED1\u5B9A\u672C\u5730 / SSH \u63A2\u9488" : "\u624B\u52A8\u63A5\u5165 Runner")
          ),
          bindTarget && (0, import_react4.createElement)(
            "div",
            { className: "rw-bind-banner", "data-testid": "rw-bind-banner" },
            (0, import_react4.createElement)(
              "span",
              { style: { display: "inline-flex", alignItems: "center", gap: "4px", minWidth: 0 } },
              (0, import_react4.createElement)(IconLink, { size: 12 }),
              `\u76EE\u6807\uFF1A${bindTarget.label}`
            ),
            (0, import_react4.createElement)(
              "button",
              {
                type: "button",
                className: "rw-btn rw-btn-xs",
                onClick: onClearBindTarget
              },
              "\u53D6\u6D88\u7ED1\u5B9A"
            )
          ),
          (0, import_react4.createElement)(
            "div",
            { className: "rw-form-grid" },
            (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u4F20\u8F93\u65B9\u5F0F"),
              (0, import_react4.createElement)(
                "select",
                {
                  className: "rw-select",
                  value: kind,
                  onChange: (e) => setKind(e.target.value)
                },
                (0, import_react4.createElement)("option", { value: "ssh" }, "SSH \u8FDC\u7A0B"),
                (0, import_react4.createElement)("option", { value: "local" }, "\u672C\u673A Local"),
                (0, import_react4.createElement)("option", { value: "wsl" }, "WSL \u53D1\u884C\u7248"),
                (0, import_react4.createElement)("option", { value: "docker" }, "Docker \u5BB9\u5668")
              )
            ),
            (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u663E\u793A\u540D\u79F0\uFF08\u53EF\u9009\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: labelVal,
                placeholder: bindTarget?.label || "\u9ED8\u8BA4\u53D6 .runner \u540D\u79F0",
                onChange: (e) => setLabelVal(e.target.value)
              })
            ),
            (0, import_react4.createElement)(
              "label",
              { className: "rw-field rw-field-full" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u5B89\u88C5\u8DEF\u5F84\uFF08\u542B .runner \u76EE\u5F55\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: pathVal,
                placeholder: "/opt/actions-runner",
                onChange: (e) => setPathVal(e.target.value)
              })
            ),
            (kind === "ssh" || kind === "docker") && (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, kind === "docker" ? "SSH \u4E3B\u673A\uFF08\u53EF\u9009\uFF09" : "SSH \u4E3B\u673A"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: hostVal,
                placeholder: "build-01",
                onChange: (e) => setHostVal(e.target.value)
              })
            ),
            kind === "ssh" && (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "SSH \u7528\u6237"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: userVal,
                placeholder: "ubuntu",
                onChange: (e) => setUserVal(e.target.value)
              })
            ),
            kind === "ssh" && (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "SSH \u7AEF\u53E3"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "number",
                value: portVal,
                placeholder: "22",
                onChange: (e) => setPortVal(e.target.value)
              })
            ),
            kind === "ssh" && (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u8FDC\u7A0B WSL\uFF08\u53EF\u9009\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: wslDistroVal,
                placeholder: "Ubuntu",
                onChange: (e) => setWslDistroVal(e.target.value)
              })
            ),
            kind === "ssh" && (0, import_react4.createElement)(
              "label",
              { className: "rw-field rw-field-full" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "SSH \u79C1\u94A5\u8DEF\u5F84\uFF08\u53EF\u9009\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: identityFileVal,
                placeholder: "~/.ssh/id_ed25519",
                onChange: (e) => setIdentityFileVal(e.target.value)
              })
            ),
            kind === "wsl" && (0, import_react4.createElement)(
              "label",
              { className: "rw-field rw-field-full" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "WSL \u53D1\u884C\u7248"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: distroVal,
                placeholder: "Ubuntu",
                onChange: (e) => setDistroVal(e.target.value)
              })
            ),
            kind === "docker" && (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u5BB9\u5668\u540D / ID"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: containerVal,
                placeholder: "actions-runner-1",
                onChange: (e) => setContainerVal(e.target.value)
              })
            )
          ),
          (0, import_react4.createElement)(
            "div",
            { style: { display: "flex", justifyContent: "flex-end", gap: "6px" } },
            (0, import_react4.createElement)(
              "button",
              { type: "submit", className: "rw-btn rw-btn-primary", disabled: adding },
              bindTarget ? (0, import_react4.createElement)(IconLink, { size: 12 }) : (0, import_react4.createElement)(IconPlus, { size: 12 }),
              adding ? "\u63D0\u4EA4\u4E2D\u2026" : bindTarget ? "\u786E\u8BA4\u7ED1\u5B9A\u63A2\u9488" : "\u63A5\u5165 Runner"
            )
          )
        ),
        // 2) 自动发现与待确认列表
        (0, import_react4.createElement)(
          "div",
          { className: "rw-panel-box" },
          (0, import_react4.createElement)(
            "div",
            { className: "rw-panel-title" },
            (0, import_react4.createElement)("span", null, "\u81EA\u52A8\u53D1\u73B0"),
            (0, import_react4.createElement)(
              "button",
              {
                type: "button",
                className: "rw-btn rw-btn-xs",
                disabled: discovering,
                onClick: handleDiscover
              },
              (0, import_react4.createElement)(IconScan, { size: 11 }),
              discovering ? "\u626B\u63CF\u4E2D\u2026" : "\u5F00\u59CB\u626B\u63CF"
            )
          ),
          (0, import_react4.createElement)(
            "div",
            { className: "rw-form-grid" },
            (0, import_react4.createElement)(
              "label",
              { className: "rw-field rw-field-full" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u626B\u63CF\u4E3B\u673A\uFF08\u9017\u53F7\u5206\u9694\uFF0C\u7559\u7A7A\u9ED8\u8BA4\u626B\u63CF\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: discTransports,
                placeholder: "local, ssh:ci@build-01",
                onChange: (e) => setDiscTransports(e.target.value)
              })
            ),
            (0, import_react4.createElement)(
              "label",
              { className: "rw-field rw-field-full" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u989D\u5916\u76EE\u5F55\uFF08\u53EF\u9009\uFF0C\u9017\u53F7\u5206\u9694\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "text",
                value: discExtraPaths,
                placeholder: "/srv/runners/*",
                onChange: (e) => setDiscExtraPaths(e.target.value)
              })
            )
          ),
          discSummary && (0, import_react4.createElement)("div", { className: "rw-note-banner" }, discSummary),
          pending.length > 0 && (0, import_react4.createElement)(
            "div",
            { className: "rw-reg-list" },
            (0, import_react4.createElement)(
              "div",
              { className: "rw-panel-title" },
              (0, import_react4.createElement)("span", null, `\u5F85\u63A5\u5165\u5019\u9009\u9879\uFF08${pending.length}\uFF09`),
              (0, import_react4.createElement)(
                "button",
                {
                  type: "button",
                  className: "rw-btn rw-btn-xs rw-btn-primary",
                  disabled: adopting,
                  onClick: () => handleAdopt()
                },
                adopting ? "\u63A5\u5165\u4E2D\u2026" : "\u5168\u90E8\u63A5\u5165"
              )
            ),
            pending.map(
              (p) => (0, import_react4.createElement)(
                "div",
                { key: p.id, className: "rw-reg-row" },
                (0, import_react4.createElement)(
                  "div",
                  { className: "rw-reg-info" },
                  (0, import_react4.createElement)("span", { className: "rw-reg-name" }, p.label || p.identity?.agentName || p.id),
                  (0, import_react4.createElement)("span", { className: "rw-reg-sub", title: p.path || "" }, `${p.transport?.kind || "local"} \xB7 ${p.path || "-"}`)
                ),
                (0, import_react4.createElement)(
                  "button",
                  {
                    type: "button",
                    className: "rw-btn rw-btn-xs",
                    disabled: adopting,
                    onClick: () => handleAdopt([p.id])
                  },
                  "\u63A5\u5165"
                )
              )
            )
          )
        ),
        // 3) 已注册 Runner 列表与移除
        (0, import_react4.createElement)(
          "div",
          { className: "rw-panel-box" },
          (0, import_react4.createElement)(
            "div",
            { className: "rw-panel-title" },
            (0, import_react4.createElement)("span", null, `\u5DF2\u6CE8\u518C Runner\uFF08${regRunners.length}\uFF09`),
            (0, import_react4.createElement)(
              "button",
              {
                type: "button",
                className: "rw-btn rw-btn-xs rw-btn-icon",
                disabled: regLoading,
                onClick: () => void loadRegistry(),
                title: "\u5237\u65B0\u6CE8\u518C\u8868"
              },
              (0, import_react4.createElement)(IconRefresh, { size: 11 })
            )
          ),
          regRunners.length === 0 ? (0, import_react4.createElement)("div", { className: "rw-empty" }, regLoading ? "\u52A0\u8F7D\u4E2D\u2026" : "\u6CE8\u518C\u8868\u6682\u65E0\u5DF2\u63A5\u5165 Runner") : (0, import_react4.createElement)(
            "div",
            { className: "rw-reg-list" },
            regRunners.map(
              (r) => (0, import_react4.createElement)(
                "div",
                { key: r.id, className: "rw-reg-row" },
                (0, import_react4.createElement)(
                  "div",
                  { className: "rw-reg-info" },
                  (0, import_react4.createElement)("span", { className: "rw-reg-name", title: r.label }, r.label),
                  (0, import_react4.createElement)(
                    "span",
                    { className: "rw-reg-sub", title: r.transport?.path || "" },
                    `${describeTransport(r)}${r.transport?.path ? ` \xB7 ${r.transport.path}` : ""}`
                  )
                ),
                (0, import_react4.createElement)(ConfirmActionButton, {
                  label: "\u79FB\u9664",
                  confirmLabel: "\u786E\u8BA4\u79FB\u9664",
                  icon: (0, import_react4.createElement)(IconTrash, { size: 11 }),
                  variant: "danger",
                  size: "xs",
                  testId: `rw-reg-remove-${r.id}`,
                  onConfirm: () => handleRemove(r.id)
                })
              )
            )
          )
        )
      ) : (0, import_react4.createElement)(
        "form",
        { className: "rw-drawer-body", onSubmit: handleSaveSettings },
        settingsFeedback && (0, import_react4.createElement)("div", { className: settingsFeedback.ok ? "rw-ok-banner" : "rw-err-banner" }, settingsFeedback.text),
        settingsLoading && (0, import_react4.createElement)("div", { className: "rw-note-banner" }, "\u6B63\u5728\u52A0\u8F7D\u5F53\u524D\u914D\u7F6E\u2026"),
        (0, import_react4.createElement)(
          "div",
          { className: "rw-panel-box" },
          (0, import_react4.createElement)("div", { className: "rw-panel-title" }, "\u76D1\u63A7\u4ED3\u5E93\u4E0E\u5206\u7EC4\u89C4\u5219"),
          (0, import_react4.createElement)(
            "label",
            { className: "rw-field" },
            (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u7F6E\u9876\u76D1\u63A7\u4ED3\u5E93\uFF08pinnedRepos\uFF0C\u6BCF\u884C\u4E00\u4E2A owner/repo\uFF09"),
            (0, import_react4.createElement)("textarea", {
              className: "rw-textarea",
              value: pinnedText,
              placeholder: "acme/api\nacme/web",
              onChange: (e) => setPinnedText(e.target.value)
            })
          ),
          (0, import_react4.createElement)(
            "div",
            { className: "rw-field" },
            (0, import_react4.createElement)(
              "div",
              { className: "rw-panel-title" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u4E3B\u673A\u5206\u7EC4\u89C4\u5219\uFF08match -> group\uFF09"),
              (0, import_react4.createElement)(
                "button",
                {
                  type: "button",
                  className: "rw-btn rw-btn-xs",
                  onClick: () => setRules((prev) => [...prev, { match: "", group: "" }])
                },
                (0, import_react4.createElement)(IconPlus, { size: 11 }),
                "\u6DFB\u52A0\u89C4\u5219"
              )
            ),
            rules.length === 0 ? (0, import_react4.createElement)("div", { className: "rw-note-banner" }, "\u672A\u914D\u7F6E\u81EA\u5B9A\u4E49\u5206\u7EC4\u89C4\u5219\uFF0C\u5C06\u6309\u9ED8\u8BA4\u4E3B\u673A\u7279\u5F81\u81EA\u52A8\u5206\u7EC4\u3002") : rules.map(
              (rule, idx) => (0, import_react4.createElement)(
                "div",
                { key: idx, className: "rw-rule-row" },
                (0, import_react4.createElement)("input", {
                  className: "rw-input",
                  type: "text",
                  value: rule.match,
                  placeholder: "\u5339\u914D\u5173\u952E\u8BCD/\u6B63\u5219",
                  "aria-label": `\u5206\u7EC4\u5339\u914D\u89C4\u5219 ${idx + 1}`,
                  onChange: (e) => {
                    const val = e.target.value;
                    setRules((prev) => prev.map((item, i) => i === idx ? { ...item, match: val } : item));
                  }
                }),
                (0, import_react4.createElement)("input", {
                  className: "rw-input",
                  type: "text",
                  value: rule.group,
                  placeholder: "\u5206\u7EC4\u540D\u79F0",
                  "aria-label": `\u5206\u7EC4\u540D\u79F0 ${idx + 1}`,
                  onChange: (e) => {
                    const val = e.target.value;
                    setRules((prev) => prev.map((item, i) => i === idx ? { ...item, group: val } : item));
                  }
                }),
                (0, import_react4.createElement)(
                  "button",
                  {
                    type: "button",
                    className: "rw-btn rw-btn-xs rw-btn-icon rw-btn-danger",
                    title: "\u5220\u9664\u89C4\u5219",
                    onClick: () => setRules((prev) => prev.filter((_, i) => i !== idx))
                  },
                  (0, import_react4.createElement)(IconX, { size: 11 })
                )
              )
            )
          ),
          (0, import_react4.createElement)(
            "label",
            { className: "rw-field" },
            (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u81EA\u6258\u7BA1\u6807\u7B7E\u6A21\u5F0F\uFF08selfHostedLabelPatterns\uFF0C\u6BCF\u884C\u4E00\u4E2A\uFF09"),
            (0, import_react4.createElement)("textarea", {
              className: "rw-textarea",
              value: labelPatternsText,
              placeholder: "gpu-*\nprod-runner",
              onChange: (e) => setLabelPatternsText(e.target.value)
            })
          )
        ),
        (0, import_react4.createElement)(
          "div",
          { className: "rw-panel-box" },
          (0, import_react4.createElement)("div", { className: "rw-panel-title" }, "\u544A\u8B66\u9608\u503C\u4E0E Webhook"),
          (0, import_react4.createElement)(
            "div",
            { className: "rw-form-grid" },
            (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u6392\u961F\u8D85\u65F6\uFF08\u5206\u949F\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "number",
                min: 1,
                step: 1,
                value: queueStuckMin,
                onChange: (e) => setQueueStuckMin(e.target.value)
              })
            ),
            (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u5361\u6B7B\u500D\u7387\uFF08\xD7 P95\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "number",
                min: 1,
                step: 0.5,
                value: hungJobMultiplier,
                onChange: (e) => setHungJobMultiplier(e.target.value)
              })
            ),
            (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "_work \u4E0A\u9650\uFF08GB\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "number",
                min: 1,
                step: 1,
                value: workDirMaxGb,
                onChange: (e) => setWorkDirMaxGb(e.target.value)
              })
            ),
            (0, import_react4.createElement)(
              "label",
              { className: "rw-field" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "\u91CD\u542F\u98D9\u5347\u9608\u503C\uFF08\u6B21\uFF09"),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "number",
                min: 1,
                step: 1,
                value: restartSpikeThreshold,
                onChange: (e) => setRestartSpikeThreshold(e.target.value)
              })
            ),
            (0, import_react4.createElement)(
              "div",
              { className: "rw-field rw-field-full" },
              (0, import_react4.createElement)("span", { className: "rw-field-label" }, "Webhook URL\uFF08\u4EC5\u652F\u6301 HTTPS \u6216\u672C\u673A\u56DE\u73AF\uFF09"),
              (0, import_react4.createElement)(
                "div",
                { className: "rw-webhook-status", "data-testid": "rw-webhook-status" },
                (0, import_react4.createElement)(
                  "span",
                  null,
                  webhookConfigured ? `\u5F53\u524D\u5DF2\u914D\u7F6E\uFF1A${webhookUrlMasked || "\u5DF2\u9690\u85CF"}` : "\u5F53\u524D\u672A\u914D\u7F6E Webhook"
                ),
                webhookConfigured && (0, import_react4.createElement)(
                  "label",
                  { style: { display: "inline-flex", alignItems: "center", gap: "4px", cursor: "pointer" } },
                  (0, import_react4.createElement)("input", {
                    type: "checkbox",
                    checked: clearWebhook,
                    onChange: (e) => setClearWebhook(e.target.checked)
                  }),
                  "\u6E05\u7A7A Webhook"
                )
              ),
              (0, import_react4.createElement)("input", {
                className: "rw-input",
                type: "url",
                value: webhookInput,
                disabled: clearWebhook,
                placeholder: webhookConfigured ? "\u7559\u7A7A\u4FDD\u6301\u539F\u914D\u7F6E\uFF0C\u6216\u8F93\u5165\u65B0 https://..." : "https://hooks.example.com/...",
                onChange: (e) => setWebhookInput(e.target.value)
              })
            )
          ),
          (0, import_react4.createElement)(
            "div",
            { style: { display: "flex", justifyContent: "flex-end", gap: "6px" } },
            (0, import_react4.createElement)(
              "button",
              {
                type: "submit",
                className: "rw-btn rw-btn-primary",
                disabled: settingsSaving || settingsLoading,
                "data-testid": "rw-settings-save"
              },
              settingsSaving ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u914D\u7F6E"
            )
          )
        )
      )
    )
  );
}

// src/styles.ts
var STYLE_ID = "rw-sidebar-styles";
var LIGHT_VARS = `
  --rw-bg: var(--dsw-alias-bg-base, #ffffff);
  --rw-layer1: var(--dsw-alias-bg-layer-1, #f6f8fa);
  --rw-layer2: var(--dsw-alias-bg-layer-2, #eef2f6);
  --rw-surface-elevated: var(--dsw-alias-tooltip-bg, #ffffff);
  --rw-border: var(--dsw-alias-border-l1, rgba(31, 35, 40, 0.16));
  --rw-border-strong: var(--dsw-alias-border-l2, rgba(31, 35, 40, 0.30));
  --rw-fg: var(--dsw-alias-label-primary, #1f2328);
  --rw-fg2: var(--dsw-alias-label-secondary, #4d5764);
  --rw-accent: var(--dsw-alias-brand-primary, #1d4ed8);
  --rw-accent-text: #1d4ed8;
  --rw-accent-bg: #1d4ed8;
  --rw-accent-ink: #ffffff;
  --rw-accent-soft: rgba(29, 78, 216, 0.10);
  --rw-ok: #15803d;
  --rw-ok-text: #116329;
  --rw-ok-soft: rgba(21, 128, 61, 0.10);
  --rw-ok-border: rgba(21, 128, 61, 0.34);
  --rw-blue: #0369a1;
  --rw-blue-text: #075985;
  --rw-blue-soft: rgba(3, 105, 161, 0.10);
  --rw-blue-border: rgba(3, 105, 161, 0.32);
  --rw-warn: #9a5b00;
  --rw-warn-text: #854d0e;
  --rw-warn-soft: rgba(180, 83, 9, 0.10);
  --rw-warn-border: rgba(180, 83, 9, 0.34);
  --rw-orange: #c2410c;
  --rw-orange-text: #9a3412;
  --rw-orange-soft: rgba(194, 65, 12, 0.10);
  --rw-orange-border: rgba(194, 65, 12, 0.34);
  --rw-err: #b91c1c;
  --rw-err-text: #991b1b;
  --rw-err-soft: rgba(185, 28, 28, 0.09);
  --rw-err-border: rgba(185, 28, 28, 0.34);
  --rw-purple-text: #6d28d9;
  --rw-purple-soft: rgba(109, 40, 217, 0.09);
  --rw-purple-border: rgba(109, 40, 217, 0.30);
  --rw-chip-bg: rgba(29, 78, 216, 0.09);
  --rw-chip-border: rgba(29, 78, 216, 0.28);
  --rw-chip-text: #1e40af;
  --rw-step-bg: rgba(31, 35, 40, 0.06);
  --rw-track-bg: rgba(31, 35, 40, 0.14);
  --rw-hover-bg: rgba(31, 35, 40, 0.07);
  --rw-backdrop: rgba(15, 23, 42, 0.32);
  --rw-heat-empty: rgba(31, 35, 40, 0.08);
  --rw-heat-rgb: 29, 78, 216;
  --rw-shadow: 0 6px 20px rgba(15, 23, 42, 0.15);
`;
var DARK_VARS = `
  --rw-bg: var(--dsw-alias-bg-base, #0f1115);
  --rw-layer1: var(--dsw-alias-bg-layer-1, #16181d);
  --rw-layer2: var(--dsw-alias-bg-layer-2, #1f242d);
  --rw-surface-elevated: var(--dsw-alias-tooltip-bg, #242a35);
  --rw-border: var(--dsw-alias-border-l1, rgba(148, 163, 184, 0.22));
  --rw-border-strong: var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.38));
  --rw-fg: var(--dsw-alias-label-primary, #e6edf3);
  --rw-fg2: var(--dsw-alias-label-secondary, #9da7b4);
  --rw-accent: var(--dsw-alias-brand-primary, #4c8dff);
  --rw-accent-text: #7cb3ff;
  --rw-accent-bg: #2563eb;
  --rw-accent-ink: #ffffff;
  --rw-accent-soft: rgba(76, 141, 255, 0.16);
  --rw-ok: #34d399;
  --rw-ok-text: #34d399;
  --rw-ok-soft: rgba(52, 211, 153, 0.14);
  --rw-ok-border: rgba(52, 211, 153, 0.36);
  --rw-blue: #38bdf8;
  --rw-blue-text: #56ccf2;
  --rw-blue-soft: rgba(56, 189, 248, 0.14);
  --rw-blue-border: rgba(56, 189, 248, 0.36);
  --rw-warn: #fbbf24;
  --rw-warn-text: #fcd34d;
  --rw-warn-soft: rgba(251, 191, 36, 0.14);
  --rw-warn-border: rgba(251, 191, 36, 0.36);
  --rw-orange: #fb923c;
  --rw-orange-text: #fdba74;
  --rw-orange-soft: rgba(251, 146, 60, 0.15);
  --rw-orange-border: rgba(251, 146, 60, 0.36);
  --rw-err: #f87171;
  --rw-err-text: #fca5a5;
  --rw-err-soft: rgba(248, 113, 113, 0.15);
  --rw-err-border: rgba(248, 113, 113, 0.38);
  --rw-purple-text: #c4b5fd;
  --rw-purple-soft: rgba(167, 139, 250, 0.15);
  --rw-purple-border: rgba(167, 139, 250, 0.35);
  --rw-chip-bg: rgba(76, 141, 255, 0.15);
  --rw-chip-border: rgba(76, 141, 255, 0.34);
  --rw-chip-text: #93c5fd;
  --rw-step-bg: rgba(0, 0, 0, 0.26);
  --rw-track-bg: rgba(148, 163, 184, 0.22);
  --rw-hover-bg: rgba(148, 163, 184, 0.14);
  --rw-backdrop: rgba(0, 0, 0, 0.56);
  --rw-heat-empty: rgba(148, 163, 184, 0.12);
  --rw-heat-rgb: 76, 141, 255;
  --rw-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
`;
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
.rw-tab-dot-ok { background: var(--rw-ok, #16a34a); box-shadow: 0 0 5px color-mix(in srgb, var(--rw-ok, #16a34a) 55%, transparent); }
.rw-tab-dot-running { background: var(--rw-blue, #0284c7); box-shadow: 0 0 6px color-mix(in srgb, var(--rw-blue, #0284c7) 70%, transparent); animation: rw-pulse 1.8s infinite; }
.rw-tab-dot-warn { background: var(--rw-orange, #ea580c); box-shadow: 0 0 5px color-mix(in srgb, var(--rw-orange, #ea580c) 55%, transparent); }
.rw-tab-dot-err { background: var(--rw-err, #dc2626); box-shadow: 0 0 5px color-mix(in srgb, var(--rw-err, #dc2626) 60%, transparent); }
.rw-tab-dot-muted { background: var(--rw-fg2, #6b7280); }
.rw-tab-text { font-variant-numeric: tabular-nums; }

.rw-ico {
  flex: none;
  display: inline-block;
  vertical-align: middle;
}

.rw-root {
  ${DARK_VARS}
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  position: relative;
  background: var(--rw-bg);
  color: var(--rw-fg);
  font-size: 12.5px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

@media (prefers-color-scheme: light) {
  .rw-root {
    ${LIGHT_VARS}
  }
}

:root[data-theme="dark"] .rw-root,
[data-theme="dark"] .rw-root,
.dark .rw-root,
.theme-dark .rw-root,
.rw-root[data-theme="dark"],
.rw-root.dark {
  ${DARK_VARS}
}

:root[data-theme="light"] .rw-root,
[data-theme="light"] .rw-root,
.light .rw-root,
.theme-light .rw-root,
.rw-root[data-theme="light"],
.rw-root.light {
  ${LIGHT_VARS}
}

.rw-root *, .rw-root *::before, .rw-root *::after { box-sizing: border-box; }

/* \u5185\u5D4C\u5B8C\u6574\u770B\u677F\u6D6E\u5C42 */
.rw-board-overlay {
  position: absolute;
  inset: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  background: var(--rw-bg);
  overscroll-behavior: contain;
}
.rw-board-head {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-bottom: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  flex: none;
  min-width: 0;
}
.rw-board-title { font-weight: 600; font-size: 12px; flex: none; color: var(--rw-fg); }
.rw-board-url {
  flex: 1;
  min-width: 0;
  font-size: 10px;
  color: var(--rw-fg2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-btn-close {
  border-color: var(--rw-err-border);
  color: var(--rw-err-text);
  flex: none;
}
.rw-btn-close:hover:not(:disabled) {
  background: var(--rw-err-soft);
  border-color: var(--rw-err);
  color: var(--rw-err-text);
}
.rw-board-frame {
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-height: 0;
  border: 0;
  background: var(--rw-bg);
  display: block;
}

/* \u9876\u90E8\u72B6\u6001\u5934\u4E0E\u7D27\u51D1\u64CD\u4F5C\u6761 */
.rw-toolbar {
  border-bottom: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  padding: 8px 10px 7px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: none;
  min-width: 0;
}
.rw-header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.rw-header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}
.rw-headline {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  font-size: 12.5px;
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.rw-headline-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.rw-headline-ok { color: var(--rw-ok-text); }
.rw-headline-running { color: var(--rw-blue-text); }
.rw-headline-warn { color: var(--rw-orange-text); }
.rw-headline-err { color: var(--rw-err-text); }
.rw-headline-muted { color: var(--rw-fg2); }

.rw-meta-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px 7px;
  font-size: 10.5px;
  color: var(--rw-fg2);
  font-variant-numeric: tabular-nums;
  min-width: 0;
}
.rw-toolbar-row {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  min-width: 0;
}
.rw-toolbar-row.rw-right { margin-left: auto; }

/* \u641C\u7D22\u4E0E\u72B6\u6001\u5FEB\u6377\u7B5B\u9009\u680F */
.rw-filter-bar {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-top: 2px;
  min-width: 0;
}
.rw-search-box {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
}
.rw-search-box .rw-search-ico {
  position: absolute;
  left: 7px;
  color: var(--rw-fg2);
  pointer-events: none;
}
.rw-search-input {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--rw-border);
  border-radius: 6px;
  background: var(--rw-layer2);
  color: var(--rw-fg);
  font-size: 11px;
  font-family: inherit;
  padding: 4px 24px 4px 24px;
  outline: none;
}
.rw-search-input::placeholder { color: var(--rw-fg2); opacity: 0.85; }
.rw-search-input:focus { border-color: var(--rw-accent); background: var(--rw-bg); }
.rw-search-clear {
  position: absolute;
  right: 4px;
  border: 0;
  background: transparent;
  color: var(--rw-fg2);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  border-radius: 4px;
}
.rw-search-clear:hover { color: var(--rw-fg); background: var(--rw-hover-bg); }

.rw-filter-chips {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  min-width: 0;
}
.rw-filter-chip {
  border: 1px solid var(--rw-border);
  background: transparent;
  color: var(--rw-fg2);
  border-radius: 999px;
  padding: 1.5px 8px;
  font-size: 10.5px;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.rw-filter-chip:hover { color: var(--rw-fg); background: var(--rw-hover-bg); }
.rw-filter-chip.rw-on {
  background: var(--rw-accent-soft);
  border-color: var(--rw-accent);
  color: var(--rw-accent-text);
  font-weight: 600;
}
.rw-filter-chip-err.rw-on {
  background: var(--rw-err-soft);
  border-color: var(--rw-err-border);
  color: var(--rw-err-text);
}

/* \u6309\u94AE\u4E0E\u5206\u6BB5\u5668 */
.rw-seg {
  display: inline-flex;
  border: 1px solid var(--rw-border);
  border-radius: 6px;
  overflow: hidden;
  background: var(--rw-layer2);
  flex: none;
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
.rw-seg > button:hover { color: var(--rw-fg); background: var(--rw-hover-bg); }
.rw-seg > button.rw-on { background: var(--rw-accent-bg); color: var(--rw-accent-ink); font-weight: 600; }

.rw-btn {
  border: 1px solid var(--rw-border);
  background: var(--rw-layer2);
  color: var(--rw-fg);
  border-radius: 6px;
  padding: 2.5px 7px;
  font-size: 11px;
  line-height: 1.4;
  cursor: pointer;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  white-space: nowrap;
  flex: none;
  transition: border-color .14s, background-color .14s, color .14s;
}
.rw-btn:hover:not(:disabled) { border-color: var(--rw-accent); color: var(--rw-accent-text); background: var(--rw-hover-bg); }
.rw-btn:focus-visible { outline: 2px solid var(--rw-accent); outline-offset: 1px; }
.rw-btn:disabled { opacity: 0.48; cursor: default; }
.rw-btn-xs { padding: 1.5px 6px; font-size: 10.5px; border-radius: 5px; }
.rw-btn-icon { padding: 3px 5px; }
.rw-btn-on {
  border-color: var(--rw-ok-border);
  background: var(--rw-ok-soft);
  color: var(--rw-ok-text);
}
.rw-btn-primary {
  background: var(--rw-accent-bg);
  border-color: var(--rw-accent-bg);
  color: var(--rw-accent-ink);
  font-weight: 600;
}
.rw-btn-primary:hover:not(:disabled) {
  background: var(--rw-accent-bg);
  border-color: var(--rw-accent-bg);
  color: var(--rw-accent-ink);
  filter: brightness(1.08);
}
.rw-btn-danger {
  border-color: var(--rw-err-border);
  color: var(--rw-err-text);
  background: transparent;
}
.rw-btn-danger:hover:not(:disabled) {
  background: var(--rw-err-soft);
  border-color: var(--rw-err);
  color: var(--rw-err-text);
}
.rw-btn-danger-solid {
  background: #b91c1c;
  border-color: #b91c1c;
  color: #ffffff;
  font-weight: 600;
}
.rw-btn-danger-solid:hover:not(:disabled) {
  background: #991b1b;
  border-color: #991b1b;
  color: #ffffff;
}
.rw-btn-warn-solid {
  background: #9a3412;
  border-color: #9a3412;
  color: #ffffff;
  font-weight: 600;
}
.rw-btn-warn-solid:hover:not(:disabled) {
  background: #7c2d12;
  border-color: #7c2d12;
  color: #ffffff;
}
.rw-confirm-group {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex: none;
}

/* \u5934\u90E8\u544A\u8B66\u5386\u53F2\u6309\u94AE */
.rw-alert-pill {
  border: 1px solid var(--rw-border);
  background: var(--rw-layer2);
  color: var(--rw-fg2);
  border-radius: 999px;
  padding: 2px 7px;
  font-size: 10.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  flex: none;
}
.rw-alert-pill:hover { border-color: var(--rw-accent); color: var(--rw-fg); }
.rw-alert-pill-error {
  border-color: var(--rw-err-border);
  background: var(--rw-err-soft);
  color: var(--rw-err-text);
}
.rw-alert-pill-warn {
  border-color: var(--rw-warn-border);
  background: var(--rw-warn-soft);
  color: var(--rw-warn-text);
}
.rw-alert-pill-info {
  border-color: var(--rw-ok-border);
  background: var(--rw-ok-soft);
  color: var(--rw-ok-text);
}

.rw-scroll {
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 9px 10px 28px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.rw-scroll > * { flex: none; }

/* \u544A\u8B66\u5410\u53F8\u6A2A\u5E45 */
.rw-alert-list { display: flex; flex-direction: column; gap: 5px; }
.rw-alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 7px;
  font-size: 11px;
  line-height: 1.35;
  min-width: 0;
}
.rw-alert-body {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: 1;
  overflow-wrap: anywhere;
}
.rw-alert-error, .rw-alert-offline {
  background: var(--rw-err-soft);
  border: 1px solid var(--rw-err-border);
  color: var(--rw-err-text);
}
.rw-alert-warn {
  background: var(--rw-warn-soft);
  border: 1px solid var(--rw-warn-border);
  color: var(--rw-warn-text);
}
.rw-alert-info, .rw-alert-recovered {
  background: var(--rw-ok-soft);
  border: 1px solid var(--rw-ok-border);
  color: var(--rw-ok-text);
}
.rw-alert-dismiss {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: 0.78;
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 4px;
  flex: none;
}
.rw-alert-dismiss:hover { opacity: 1; background: var(--rw-hover-bg); }

.rw-note-banner {
  font-size: 11px;
  color: var(--rw-fg2);
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--rw-layer1);
  border: 1px solid var(--rw-border);
  overflow-wrap: anywhere;
}
.rw-err-banner {
  font-size: 11px;
  color: var(--rw-err-text);
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--rw-err-soft);
  border: 1px solid var(--rw-err-border);
  overflow-wrap: anywhere;
}
.rw-ok-banner {
  font-size: 11px;
  color: var(--rw-ok-text);
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--rw-ok-soft);
  border: 1px solid var(--rw-ok-border);
  overflow-wrap: anywhere;
}

/* \u7F6E\u9876\u8FDB\u884C\u4E2D / \u6392\u961F\u4E2D\u4EFB\u52A1\u533A */
.rw-active-section {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 9px;
  border-radius: 9px;
  border: 1px solid var(--rw-blue-border);
  background: linear-gradient(180deg, var(--rw-blue-soft), var(--rw-layer1));
  min-width: 0;
}
.rw-active-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11.5px;
  font-weight: 650;
  color: var(--rw-blue-text);
}
.rw-active-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 7px 8px;
  border-radius: 7px;
  background: var(--rw-layer2);
  border: 1px solid var(--rw-blue-border);
  min-width: 0;
}
.rw-active-card.rw-active-queued {
  border-color: var(--rw-orange-border);
}
.rw-active-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.rw-active-title {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: 1;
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
  gap: 4px 6px;
  font-size: 10.5px;
  color: var(--rw-fg2);
  font-variant-numeric: tabular-nums;
  min-width: 0;
}
.rw-active-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  flex-wrap: wrap;
}
.rw-link {
  color: var(--rw-blue-text);
  text-decoration: none;
  font-size: 10.5px;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.rw-link:hover { text-decoration: underline; }

/* Runner \u5206\u7EC4 */
.rw-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.rw-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  border: 0;
  background: transparent;
  padding: 3px 2px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 650;
  font-family: inherit;
  color: var(--rw-fg2);
  letter-spacing: 0.02em;
  cursor: pointer;
  text-align: left;
  min-width: 0;
}
.rw-group-head:hover { color: var(--rw-fg); background: var(--rw-hover-bg); }
.rw-group-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-group-count {
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: 99px;
  background: var(--rw-layer2);
  flex: none;
}
.rw-group-count-ok { color: var(--rw-ok-text); background: var(--rw-ok-soft); }
.rw-group-count-warn { color: var(--rw-orange-text); background: var(--rw-orange-soft); }
.rw-group-count-err { color: var(--rw-err-text); background: var(--rw-err-soft); }

/* Runner \u5361\u7247 */
.rw-card {
  border: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  border-radius: 8px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  transition: border-color .15s;
}
.rw-card:hover { border-color: var(--rw-border-strong); }
.rw-card.rw-card-running {
  border-color: var(--rw-blue-border);
  background: linear-gradient(180deg, var(--rw-blue-soft) 0%, var(--rw-layer1) 100%);
}
.rw-card.rw-card-offline {
  border-color: var(--rw-err-border);
}

.rw-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.rw-card-title {
  font-weight: 600;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-card-title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.rw-card-right {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.rw-status-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.rw-dot-active {
  background: var(--rw-blue);
  box-shadow: 0 0 6px var(--rw-blue);
  animation: rw-pulse 1.8s infinite;
}
.rw-dot-queued { background: var(--rw-orange); }
.rw-dot-idle { background: var(--rw-ok); }
.rw-dot-offline { background: var(--rw-err); }
.rw-dot-unknown { background: var(--rw-fg2); }

@keyframes rw-pulse {
  0% { transform: scale(0.95); opacity: 1; }
  70% { transform: scale(1.12); opacity: 0.72; }
  100% { transform: scale(0.95); opacity: 1; }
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
  background: var(--rw-chip-bg);
  border: 1px solid var(--rw-chip-border);
  color: var(--rw-chip-text);
  white-space: nowrap;
}
.rw-chip-hosted {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--rw-purple-soft);
  border: 1px solid var(--rw-purple-border);
  color: var(--rw-purple-text);
  white-space: nowrap;
}
.rw-chip-self {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--rw-ok-soft);
  border: 1px solid var(--rw-ok-border);
  color: var(--rw-ok-text);
  white-space: nowrap;
}
.rw-tag-probe {
  display: inline-flex;
  align-items: center;
  font-size: 9.5px;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid var(--rw-warn-border);
  background: var(--rw-warn-soft);
  color: var(--rw-warn-text);
  font-weight: 500;
  flex: none;
}

.rw-badge-rps {
  padding: 1.5px 6px;
  border-radius: 4px;
  font-weight: 700;
  font-size: 10px;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.rw-badge-S { background: var(--rw-ok-soft); color: var(--rw-ok-text); border: 1px solid var(--rw-ok-border); }
.rw-badge-A { background: var(--rw-chip-bg); color: var(--rw-chip-text); border: 1px solid var(--rw-chip-border); }
.rw-badge-B { background: var(--rw-purple-soft); color: var(--rw-purple-text); border: 1px solid var(--rw-purple-border); }
.rw-badge-C { background: var(--rw-warn-soft); color: var(--rw-warn-text); border: 1px solid var(--rw-warn-border); }
.rw-badge-D { background: var(--rw-orange-soft); color: var(--rw-orange-text); border: 1px solid var(--rw-orange-border); }
.rw-badge-F { background: var(--rw-err-soft); color: var(--rw-err-text); border: 1px solid var(--rw-err-border); }
.rw-badge-none { background: var(--rw-layer2); color: var(--rw-fg2); border: 1px solid var(--rw-border); }

.rw-card-sub {
  color: var(--rw-fg2);
  font-size: 10.5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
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
  background: var(--rw-layer2);
  color: var(--rw-fg2);
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.rw-pill-green { background: var(--rw-ok-soft); color: var(--rw-ok-text); border: 1px solid var(--rw-ok-border); }
.rw-pill-running { background: var(--rw-blue-soft); color: var(--rw-blue-text); border: 1px solid var(--rw-blue-border); }
.rw-pill-queued { background: var(--rw-orange-soft); color: var(--rw-orange-text); border: 1px solid var(--rw-orange-border); }
.rw-pill-offline { background: var(--rw-err-soft); color: var(--rw-err-text); border: 1px solid var(--rw-err-border); }

.rw-job-box {
  background: var(--rw-blue-soft);
  border: 1px solid var(--rw-blue-border);
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 11px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.rw-job-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
.rw-job-name {
  color: var(--rw-blue-text);
  font-weight: 600;
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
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
  background: var(--rw-step-bg);
  padding: 3px 6px;
  border-radius: 4px;
  min-width: 0;
}

.rw-progress-bar {
  width: 100%;
  height: 5px;
  background: var(--rw-track-bg);
  border-radius: 3px;
  overflow: hidden;
  position: relative;
}
.rw-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--rw-blue), var(--rw-accent));
  transition: width .25s ease-out;
  position: relative;
}
.rw-progress-fill.rw-progress-queued {
  background: linear-gradient(90deg, var(--rw-orange), var(--rw-warn));
}
.rw-progress-fill::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: linear-gradient(
    -45deg,
    rgba(255, 255, 255, .22) 25%,
    transparent 25%,
    transparent 50%,
    rgba(255, 255, 255, .22) 50%,
    rgba(255, 255, 255, .22) 75%,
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

/* \u5C55\u5F00\u8BE6\u60C5\u4E0E\u8FD0\u7EF4\u64CD\u4F5C\u680F */
.rw-card-expanded {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.rw-ops-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  padding: 5px 6px;
  border-radius: 6px;
  background: var(--rw-layer2);
  border: 1px solid var(--rw-border);
}
.rw-ops-hint {
  font-size: 10.5px;
  color: var(--rw-fg2);
  flex: 1 1 120px;
  min-width: 0;
}
.rw-action-feedback {
  font-size: 10.5px;
  padding: 4px 7px;
  border-radius: 5px;
  overflow-wrap: anywhere;
}
.rw-action-feedback-ok {
  background: var(--rw-ok-soft);
  border: 1px solid var(--rw-ok-border);
  color: var(--rw-ok-text);
}
.rw-action-feedback-err {
  background: var(--rw-err-soft);
  border: 1px solid var(--rw-err-border);
  color: var(--rw-err-text);
}

/* Runner \u65E5\u5FD7\u5185\u8054\u67E5\u770B\u5668 */
.rw-log-box {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px 7px;
  border-radius: 6px;
  background: var(--rw-layer2);
  border: 1px solid var(--rw-border);
  min-width: 0;
}
.rw-log-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.rw-log-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  min-width: 0;
}
.rw-log-pre {
  margin: 0;
  padding: 6px 7px;
  border-radius: 5px;
  background: var(--rw-bg);
  border: 1px solid var(--rw-border);
  color: var(--rw-fg);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
  line-height: 1.45;
  max-height: 190px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: normal;
  overflow-wrap: anywhere;
}

.rw-probe-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  font-size: 10.5px;
  color: var(--rw-fg2);
  background: var(--rw-layer2);
  border: 1px solid var(--rw-border);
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
  border: 1px solid var(--rw-border);
}
.rw-sparkline-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
  color: var(--rw-fg2);
  font-variant-numeric: tabular-nums;
}
.rw-bar-track {
  width: 100%;
  height: 5px;
  background: var(--rw-track-bg);
  border-radius: 3px;
  overflow: hidden;
  display: flex;
}
.rw-bar-fill-ok { height: 100%; background: var(--rw-ok); transition: width .3s; }
.rw-bar-fill-fail { height: 100%; background: var(--rw-err); transition: width .3s; }

.rw-radar-strip { display: flex; gap: 4px; margin-top: 2px; }
.rw-radar-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.rw-radar-label { font-size: 9.5px; color: var(--rw-fg2); }
.rw-radar-bar-bg {
  width: 100%; height: 22px; background: var(--rw-track-bg);
  border-radius: 2px; display: flex; flex-direction: column; justify-content: flex-end; overflow: hidden;
}
.rw-radar-bar-val { width: 100%; background: var(--rw-accent); border-radius: 2px 2px 0 0; transition: height .3s; }
.rw-radar-score { font-size: 9.5px; font-weight: 600; color: var(--rw-fg); font-variant-numeric: tabular-nums; }

.rw-history-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  border: 0;
  background: transparent;
  padding: 2px 0 0;
  font-size: 10.5px;
  font-family: inherit;
  color: var(--rw-fg2);
  cursor: pointer;
  user-select: none;
  text-align: left;
}
.rw-history-toggle:hover { color: var(--rw-fg); }
.rw-history-toggle-left {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-history-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-top: 4px;
  border-top: 1px solid var(--rw-border);
}
.rw-history-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
  line-height: 1.35;
  min-width: 0;
}
.rw-step-name {
  display: flex;
  align-items: center;
  gap: 4px;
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
.rw-step-icon { display: inline-flex; align-items: center; justify-content: center; width: 13px; flex: none; }
.rw-step-ok { color: var(--rw-ok-text); }
.rw-step-fail { color: var(--rw-err-text); }
.rw-step-run { color: var(--rw-blue-text); }
.rw-step-queued { color: var(--rw-orange-text); }
.rw-step-skip { color: var(--rw-fg2); }

/* \u6700\u8FD1\u4EFB\u52A1 Recent Runs \u5217\u8868 */
.rw-runs-list { display: flex; flex-direction: column; gap: 5px; }
.rw-run-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 7px;
  border-radius: 6px;
  background: var(--rw-layer2);
  border: 1px solid var(--rw-border);
  color: var(--rw-fg);
  font-size: 11px;
  min-width: 0;
}
.rw-run-row:hover { border-color: var(--rw-border-strong); }
.rw-run-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.rw-run-link {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
  color: inherit;
  text-decoration: none;
}
.rw-run-link:hover .rw-run-title { color: var(--rw-accent-text); }
.rw-run-title {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}
.rw-run-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px 6px;
  font-size: 10px;
  color: var(--rw-fg2);
  padding-left: 17px;
  font-variant-numeric: tabular-nums;
}
.rw-run-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 4px;
}
.rw-run-right {
  flex: none;
  font-size: 10px;
  color: var(--rw-fg2);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

/* ---- \u8BE6\u7EC6\u53EF\u89C6\u5316\uFF1A\u5168\u5C40\u6982\u89C8 & \u77AC\u65F6\u63D0\u793A\u56FE ---- */
.rw-overview { display: flex; flex-direction: column; gap: 8px; }
.rw-kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.rw-kpi {
  display: flex; flex-direction: column; gap: 1px;
  background: var(--rw-layer2); border: 1px solid var(--rw-border);
  border-radius: 8px; padding: 6px 8px; min-width: 0;
}
.rw-kpi-label { font-size: 10px; color: var(--rw-fg2); }
.rw-kpi-val { font-size: 14px; font-weight: 650; color: var(--rw-fg); font-variant-numeric: tabular-nums; }
.rw-kpi-sub { font-size: 10px; color: var(--rw-fg2); }
.rw-tone-ok { color: var(--rw-ok-text); }
.rw-tone-warn { color: var(--rw-warn-text); }
.rw-tone-err { color: var(--rw-err-text); }

.rw-sec { background: var(--rw-layer1); border: 1px solid var(--rw-border); border-radius: 8px; overflow: hidden; min-width: 0; }
.rw-sec-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  width: 100%; border: 0; background: transparent; text-align: left; font-family: inherit;
  padding: 6px 9px; cursor: pointer; user-select: none; min-width: 0;
}
.rw-sec-head:hover { background: var(--rw-hover-bg); }
.rw-sec-title {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 11.5px; font-weight: 600; color: var(--rw-fg); min-width: 0;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.rw-sec-extra { font-size: 10px; color: var(--rw-fg2); font-variant-numeric: tabular-nums; flex: none; }
.rw-sec-body { padding: 4px 9px 8px; min-width: 0; }

.rw-chart-box { position: relative; width: 100%; min-width: 0; }
.rw-spark-box { position: relative; display: inline-flex; align-items: center; flex: none; }
.rw-chart-tip {
  position: absolute;
  top: 2px;
  z-index: 20;
  pointer-events: none;
  max-width: 210px;
  padding: 5px 7px;
  border-radius: 6px;
  background: var(--rw-surface-elevated);
  border: 1px solid var(--rw-border-strong);
  box-shadow: var(--rw-shadow);
  color: var(--rw-fg);
  font-size: 10px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  white-space: normal;
  word-break: break-word;
}
.rw-chart-tip-title { font-weight: 650; color: var(--rw-fg); margin-bottom: 1px; }
.rw-chart-tip-sub { color: var(--rw-fg2); }

.rw-svg { width: 100%; height: auto; display: block; overflow: visible; }
.rw-svg.rw-strip { height: 32px; }
.rw-spark { width: 112px; height: 22px; flex: none; display: block; overflow: visible; }
.rw-gridline { stroke: var(--rw-border); stroke-width: 1; vector-effect: non-scaling-stroke; }
.rw-axis { font-size: 7.5px; fill: var(--rw-fg2); }
.rw-bar-active { opacity: 1; filter: brightness(1.08); }
.rw-bar-dim { opacity: 0.55; }
.rw-legend { display: flex; flex-wrap: wrap; gap: 8px; font-size: 10px; color: var(--rw-fg2); margin-top: 4px; }
.rw-legend span { display: inline-flex; align-items: center; gap: 4px; }
.rw-legend i { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
.rw-legend i.rw-legend-dash { width: 12px; height: 0; border-top: 1.5px dashed var(--rw-accent); border-radius: 0; }
.rw-legend-max { margin-left: auto; }
.rw-empty { font-size: 11px; color: var(--rw-fg2); text-align: center; padding: 12px 8px; overflow-wrap: anywhere; }

.rw-rank { display: flex; flex-direction: column; gap: 5px; }
.rw-rank-row { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.rw-rank-top { display: flex; justify-content: space-between; gap: 8px; font-size: 10.5px; }
.rw-rank-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--rw-fg); min-width: 0; }
.rw-rank-val { flex: none; color: var(--rw-fg2); font-variant-numeric: tabular-nums; }
.rw-rank-track { height: 4px; border-radius: 2px; background: var(--rw-track-bg); overflow: hidden; }
.rw-rank-fill { height: 100%; border-radius: 2px; transition: width .3s; }

/* ---- runner \u5361\u7247\u8BE6\u60C5 ---- */
.rw-rdetail {
  display: flex; flex-direction: column; gap: 5px;
  background: var(--rw-layer2); border: 1px solid var(--rw-border);
  border-radius: 6px; padding: 6px 8px; min-width: 0;
}
.rw-mini-stats { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 10.5px; color: var(--rw-fg2); font-variant-numeric: tabular-nums; }
.rw-mini-stats b { font-weight: 650; }
.rw-lastfail {
  font-size: 10.5px; color: var(--rw-fg2); padding: 4px 6px; border-radius: 4px;
  background: var(--rw-err-soft); border: 1px solid var(--rw-err-border);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.rw-lastfail-head { display: inline-flex; align-items: center; gap: 3px; margin-right: 5px; color: var(--rw-err-text); font-weight: 600; }
.rw-lastfail-step { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 1px; }
.rw-rdetail-steps { display: flex; flex-direction: column; gap: 4px; margin-top: 2px; }

/* ---- \u8FD0\u884C\u4E2D\u4EFB\u52A1\u7684\u6B65\u9AA4\u65F6\u95F4\u7EBF ---- */
.rw-timeline { display: flex; gap: 2px; margin: 2px 0; }
.rw-tl { flex: 1 1 0; min-width: 2px; height: 6px; border-radius: 1.5px; background: var(--rw-track-bg); }
.rw-tl-ok { background: var(--rw-ok); }
.rw-tl-fail { background: var(--rw-err); }
.rw-tl-skip { background: var(--rw-fg2); opacity: 0.45; }
.rw-tl-run { background: var(--rw-blue); animation: rw-tl-blink 1.2s ease-in-out infinite; }
@keyframes rw-tl-blink { 50% { opacity: .35; } }

/* ---- \u544A\u8B66\u5386\u53F2\u62BD\u5C49 & \u8FD0\u7EF4/\u914D\u7F6E\u62BD\u5C49 ---- */
.rw-drawer-backdrop {
  position: absolute;
  inset: 0;
  z-index: 45;
  background: var(--rw-backdrop);
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  padding: 8px;
  overflow: hidden;
}
.rw-drawer {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 100%;
  min-height: 0;
  background: var(--rw-bg);
  border: 1px solid var(--rw-border-strong);
  border-radius: 10px;
  box-shadow: var(--rw-shadow);
  overflow: hidden;
}
.rw-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  flex: none;
  min-width: 0;
}
.rw-drawer-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 650;
  color: var(--rw-fg);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-drawer-head-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: none;
}
.rw-drawer-tabs {
  display: flex;
  border-bottom: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  padding: 0 8px;
  gap: 4px;
  flex: none;
}
.rw-drawer-tab {
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--rw-fg2);
  padding: 6px 8px;
  font-size: 11.5px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
}
.rw-drawer-tab:hover { color: var(--rw-fg); }
.rw-drawer-tab.rw-on {
  color: var(--rw-accent-text);
  border-bottom-color: var(--rw-accent);
  font-weight: 650;
}
.rw-drawer-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 9px 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.rw-drawer-body > * { flex: none; }

/* \u544A\u8B66\u5386\u53F2\u9879 */
.rw-alert-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 8px;
  border-radius: 7px;
  border: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  min-width: 0;
}
.rw-alert-item-error {
  border-color: var(--rw-err-border);
  background: var(--rw-err-soft);
}
.rw-alert-item-warn {
  border-color: var(--rw-warn-border);
  background: var(--rw-warn-soft);
}
.rw-alert-item-info {
  border-color: var(--rw-ok-border);
  background: var(--rw-ok-soft);
}
.rw-alert-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10px;
}
.rw-alert-kind {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10px;
}
.rw-alert-kind-error { color: var(--rw-err-text); background: var(--rw-bg); border: 1px solid var(--rw-err-border); }
.rw-alert-kind-warn { color: var(--rw-warn-text); background: var(--rw-bg); border: 1px solid var(--rw-warn-border); }
.rw-alert-kind-info { color: var(--rw-ok-text); background: var(--rw-bg); border: 1px solid var(--rw-ok-border); }
.rw-alert-time { color: var(--rw-fg2); font-variant-numeric: tabular-nums; white-space: nowrap; }
.rw-alert-msg { font-size: 11.5px; color: var(--rw-fg); line-height: 1.4; overflow-wrap: anywhere; }
.rw-alert-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  font-size: 10px;
  color: var(--rw-fg2);
}

/* \u62BD\u5C49\u5185\u8868\u5355\u4E0E\u5217\u8868 */
.rw-panel-box {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 9px;
  border-radius: 8px;
  border: 1px solid var(--rw-border);
  background: var(--rw-layer1);
  min-width: 0;
}
.rw-panel-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 650;
  color: var(--rw-fg);
}
.rw-bind-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--rw-blue-soft);
  border: 1px solid var(--rw-blue-border);
  color: var(--rw-blue-text);
  font-size: 11px;
  font-weight: 500;
}
.rw-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.rw-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.rw-field-full { grid-column: 1 / -1; }
.rw-field-label {
  font-size: 10.5px;
  font-weight: 500;
  color: var(--rw-fg2);
}
.rw-input, .rw-select, .rw-textarea {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--rw-border);
  border-radius: 6px;
  background: var(--rw-bg);
  color: var(--rw-fg);
  font-size: 11.5px;
  font-family: inherit;
  padding: 4.5px 7px;
  outline: none;
}
.rw-textarea {
  resize: vertical;
  min-height: 54px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
}
.rw-input:focus, .rw-select:focus, .rw-textarea:focus {
  border-color: var(--rw-accent);
}
.rw-rule-row {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.rw-reg-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.rw-reg-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 7px;
  border-radius: 6px;
  background: var(--rw-layer2);
  border: 1px solid var(--rw-border);
  min-width: 0;
}
.rw-reg-info {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}
.rw-reg-name {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--rw-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rw-reg-sub {
  font-size: 10px;
  color: var(--rw-fg2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.rw-webhook-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 10.5px;
  color: var(--rw-fg2);
}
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
var LS_COLLAPSED_GROUPS = "dsh-runner-watcher.collapsedGroups";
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
function readStoredCollapsedGroups() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(LS_COLLAPSED_GROUPS) : null;
    if (!raw) return /* @__PURE__ */ new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x) => typeof x === "string"));
    }
    return /* @__PURE__ */ new Set();
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
function saveCollapsedGroups(set) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LS_COLLAPSED_GROUPS, JSON.stringify([...set]));
    }
  } catch {
  }
}
async function copyText(text) {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    if (typeof document !== "undefined") {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    }
    return false;
  } catch {
    return false;
  }
}
function detectActiveTheme(rootEl) {
  if (typeof document !== "undefined") {
    const tagged = rootEl?.closest("[data-theme]") ?? document.documentElement;
    const attr = tagged?.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    if (rootEl?.closest(".light, .theme-light") || document.documentElement.classList.contains("light")) return "light";
    if (rootEl?.closest(".dark, .theme-dark") || document.documentElement.classList.contains("dark")) return "dark";
  }
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: light)").matches) {
    return "light";
  }
  return "dark";
}
function stepVisual(step) {
  const st = String(step.state ?? "").toLowerCase();
  const res = String(step.result ?? "").toLowerCase();
  if (st === "in_progress") return { icon: (0, import_react5.createElement)(IconPlay, { size: 10 }), cls: "rw-step-run" };
  if (st === "failed" || res === "failed" || res === "failure") return { icon: (0, import_react5.createElement)(IconX, { size: 11 }), cls: "rw-step-fail" };
  if (st === "skipped" || res === "skipped") return { icon: (0, import_react5.createElement)(IconSkip, { size: 11 }), cls: "rw-step-skip" };
  if (st === "cancelled" || res === "cancelled" || res === "canceled") return { icon: (0, import_react5.createElement)(IconStop, { size: 10 }), cls: "rw-step-skip" };
  if (st === "completed" || res === "succeeded" || res === "success") return { icon: (0, import_react5.createElement)(IconCheck, { size: 11 }), cls: "rw-step-ok" };
  if (step.result == null && !st) return { icon: (0, import_react5.createElement)(IconPlay, { size: 10 }), cls: "rw-step-run" };
  return { icon: (0, import_react5.createElement)(IconClock, { size: 11 }), cls: "rw-step-skip" };
}
function runVisual(run) {
  if (run.is_active) {
    return run.status === "in_progress" ? { icon: (0, import_react5.createElement)(IconPlay, { size: 10 }), cls: "rw-step-run" } : { icon: (0, import_react5.createElement)(IconClock, { size: 11 }), cls: "rw-step-queued" };
  }
  switch (run.conclusion) {
    case "success":
      return { icon: (0, import_react5.createElement)(IconCheck, { size: 11 }), cls: "rw-step-ok" };
    case "failure":
    case "timed_out":
      return { icon: (0, import_react5.createElement)(IconX, { size: 11 }), cls: "rw-step-fail" };
    case "cancelled":
      return { icon: (0, import_react5.createElement)(IconStop, { size: 10 }), cls: "rw-step-skip" };
    case "skipped":
      return { icon: (0, import_react5.createElement)(IconSkip, { size: 11 }), cls: "rw-step-skip" };
    default:
      return { icon: (0, import_react5.createElement)(IconClock, { size: 11 }), cls: "rw-step-skip" };
  }
}
function StepRow(props) {
  const { step } = props;
  const { icon, cls } = stepVisual(step);
  const running = step.state === "in_progress";
  const dur = step.duration_sec != null ? formatDuration(step.duration_sec) : running ? "\u8FD0\u884C\u4E2D" : "";
  return (0, import_react5.createElement)(
    "div",
    { className: "rw-history-row" },
    (0, import_react5.createElement)(
      "span",
      { className: "rw-step-name", title: step.name },
      (0, import_react5.createElement)("span", { className: `rw-step-icon ${cls}` }, icon),
      step.name
    ),
    (0, import_react5.createElement)("span", { className: "rw-step-dur" }, dur)
  );
}
function ActiveJobCard(props) {
  const { job, visible, onCancelRun } = props;
  const [stepsOpen, setStepsOpen] = (0, import_react5.useState)(false);
  const [nowMs, setNowMs] = (0, import_react5.useState)(() => Date.now());
  const startMs = Date.parse(job.started_at ?? job.created_at ?? "");
  const shouldTick = visible && !job.completed_at && Number.isFinite(startMs);
  (0, import_react5.useEffect)(() => {
    if (!shouldTick) return;
    setNowMs(Date.now());
    const tid = setInterval(() => setNowMs(Date.now()), 1e3);
    return () => clearInterval(tid);
  }, [shouldTick]);
  const liveElapsed = Number.isFinite(startMs) && !job.completed_at ? Math.max(0, Math.round((nowMs - startMs) / 1e3)) : job.elapsed_sec;
  const rightBadge = job.is_queued ? liveElapsed != null ? `\u6392\u961F ${formatDuration(liveElapsed)}` : "\u6392\u961F\u4E2D" : `${job.progress_percent}%${liveElapsed != null ? ` \xB7 ${formatDuration(liveElapsed)}` : ""}`;
  const runnerText = job.runner_name || (job.is_self_hosted ? "\u7B49\u5F85\u81EA\u6258\u7BA1 Runner" : "GitHub \u6258\u7BA1");
  return (0, import_react5.createElement)(
    "div",
    { className: `rw-active-card ${job.is_queued ? "rw-active-queued" : ""}` },
    (0, import_react5.createElement)(
      "div",
      { className: "rw-active-top" },
      (0, import_react5.createElement)(
        "div",
        { className: "rw-active-title", title: `${job.repo_full_name} / ${job.job_name}` },
        (0, import_react5.createElement)("span", { className: `rw-status-dot ${job.is_queued ? "rw-dot-queued" : "rw-dot-active"}` }),
        `${job.repo_short_name} / ${job.job_name}`
      ),
      (0, import_react5.createElement)(
        "span",
        { className: `rw-pill ${job.is_queued ? "rw-pill-queued" : "rw-pill-running"}` },
        rightBadge
      )
    ),
    (0, import_react5.createElement)(
      "div",
      { className: "rw-active-sub" },
      (0, import_react5.createElement)(
        "span",
        { className: job.is_self_hosted ? "rw-chip-self" : "rw-chip-hosted" },
        job.is_self_hosted ? "\u81EA\u6258\u7BA1" : "GitHub \u6258\u7BA1"
      ),
      (0, import_react5.createElement)("span", null, `${job.workflow_name} #${job.run_number}`),
      job.head_branch && (0, import_react5.createElement)("span", null, job.head_branch),
      (0, import_react5.createElement)("span", null, runnerText),
      (0, import_react5.createElement)(
        "div",
        { className: "rw-active-actions" },
        job.repo_full_name && job.run_id != null && (0, import_react5.createElement)(ConfirmActionButton, {
          label: "\u53D6\u6D88",
          confirmLabel: "\u786E\u8BA4\u53D6\u6D88",
          busyLabel: "\u53D6\u6D88\u4E2D\u2026",
          icon: (0, import_react5.createElement)(IconStop, { size: 10 }),
          variant: "danger",
          size: "xs",
          testId: `rw-active-cancel-${job.id}`,
          onConfirm: () => onCancelRun(job.repo_full_name, job.run_id)
        }),
        job.html_url && (0, import_react5.createElement)(
          "a",
          {
            className: "rw-link",
            href: job.html_url,
            target: "_blank",
            rel: "noopener noreferrer"
          },
          "\u65E5\u5FD7",
          (0, import_react5.createElement)(IconExternalLink, { size: 11 })
        )
      )
    ),
    (0, import_react5.createElement)(
      "div",
      { className: "rw-progress-bar" },
      (0, import_react5.createElement)("div", {
        className: `rw-progress-fill ${job.is_queued ? "rw-progress-queued" : ""}`,
        style: { width: `${job.is_queued ? 15 : job.progress_percent}%` }
      })
    ),
    job.steps.length > 1 && (0, import_react5.createElement)(StepTimeline, { steps: job.steps, current: job.current_step }),
    job.current_step && (0, import_react5.createElement)(
      "div",
      { className: "rw-job-step" },
      (0, import_react5.createElement)("span", { className: "rw-step-icon rw-step-run" }, (0, import_react5.createElement)(IconPlay, { size: 10 })),
      (0, import_react5.createElement)("span", { style: { fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis" } }, job.current_step)
    ),
    job.steps.length > 0 && (0, import_react5.createElement)(
      "div",
      null,
      (0, import_react5.createElement)(
        "button",
        {
          type: "button",
          className: "rw-history-toggle",
          "aria-expanded": stepsOpen,
          onClick: () => setStepsOpen((v) => !v)
        },
        (0, import_react5.createElement)(
          "span",
          { className: "rw-history-toggle-left" },
          stepsOpen ? (0, import_react5.createElement)(IconChevronDown, { size: 11 }) : (0, import_react5.createElement)(IconChevronRight, { size: 11 }),
          stepsOpen ? `\u6536\u8D77\u6B65\u9AA4\u660E\u7EC6 (${job.step_index}/${job.step_total})` : `\u5C55\u5F00\u6B65\u9AA4\u660E\u7EC6 (${job.step_index}/${job.step_total})`
        )
      ),
      stepsOpen && (0, import_react5.createElement)(
        "div",
        { className: "rw-history-list" },
        job.steps.map((st, idx) => (0, import_react5.createElement)(StepRow, { key: `${st.number ?? idx}-${st.name}`, step: st }))
      )
    )
  );
}
function RunnerOpsBar(props) {
  const { runner, busy, onBindProbe, onActionDone } = props;
  const githubOnly = isGithubOnlyRunner(runner);
  const [logsOpen, setLogsOpen] = (0, import_react5.useState)(false);
  const [logsLoading, setLogsLoading] = (0, import_react5.useState)(false);
  const [logsData, setLogsData] = (0, import_react5.useState)(null);
  const [activeLogTab, setActiveLogTab] = (0, import_react5.useState)(0);
  const [logsCopied, setLogsCopied] = (0, import_react5.useState)(false);
  const [troubleshootBusy, setTroubleshootBusy] = (0, import_react5.useState)(false);
  const [feedback, setFeedback] = (0, import_react5.useState)(null);
  const fetchLogs = async () => {
    setLogsLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/dsh-runner-watcher/api/runners/logs?id=${encodeURIComponent(runner.id)}&lines=120`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `\u8BFB\u53D6\u65E5\u5FD7\u5931\u8D25 (${res.status})`);
      setLogsData(data);
      setActiveLogTab(0);
      setLogsOpen(true);
    } catch (e) {
      setFeedback({ ok: false, text: e instanceof Error ? e.message : "\u8BFB\u53D6\u65E5\u5FD7\u5931\u8D25" });
    } finally {
      setLogsLoading(false);
    }
  };
  const handleToggleLogs = () => {
    if (logsOpen) {
      setLogsOpen(false);
      return;
    }
    void fetchLogs();
  };
  const handleRestart = async () => {
    setFeedback(null);
    try {
      const res = await fetch("/dsh-runner-watcher/api/runners/restart", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: runner.id }),
        cache: "no-store"
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `\u91CD\u542F\u5931\u8D25 (${res.status})`);
      setFeedback({
        ok: true,
        text: `\u5DF2\u89E6\u53D1\u91CD\u542F${data.method ? ` (${data.method})` : ""}`
      });
      onActionDone();
    } catch (e) {
      setFeedback({ ok: false, text: e instanceof Error ? e.message : "\u91CD\u542F\u5931\u8D25" });
    }
  };
  const handleCleanWork = async () => {
    setFeedback(null);
    try {
      const res = await fetch("/dsh-runner-watcher/api/runners/clean-work", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: runner.id }),
        cache: "no-store"
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `\u6E05\u7406\u5931\u8D25 (${res.status})`);
      setFeedback({
        ok: true,
        text: `\u6E05\u7406 _work \u5B8C\u6210\uFF0C\u91CA\u653E ${formatBytes(data.freedBytes)}`
      });
      onActionDone();
    } catch (e) {
      setFeedback({ ok: false, text: e instanceof Error ? e.message : "\u6E05\u7406 _work \u5931\u8D25" });
    }
  };
  const handleTroubleshoot = async () => {
    if (troubleshootBusy) return;
    setTroubleshootBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/dsh-runner-watcher/api/runners/troubleshoot?id=${encodeURIComponent(runner.id)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `\u751F\u6210\u6392\u969C\u6458\u8981\u5931\u8D25 (${res.status})`);
      const ok = await copyText(data.aiSummary || "");
      setFeedback({
        ok,
        text: ok ? "\u5DF2\u590D\u5236\u6392\u969C\u6458\u8981\u5230\u526A\u8D34\u677F\uFF0C\u53EF\u76F4\u63A5\u7C98\u8D34\u7ED9 AI" : "\u5DF2\u83B7\u53D6\u6392\u969C\u6458\u8981\uFF0C\u4F46\u526A\u8D34\u677F\u5199\u5165\u5931\u8D25"
      });
    } catch (e) {
      setFeedback({ ok: false, text: e instanceof Error ? e.message : "\u83B7\u53D6\u6392\u969C\u6458\u8981\u5931\u8D25" });
    } finally {
      setTroubleshootBusy(false);
    }
  };
  if (githubOnly) {
    return (0, import_react5.createElement)(
      "div",
      { className: "rw-ops-bar" },
      (0, import_react5.createElement)("span", { className: "rw-ops-hint" }, "\u4EC5\u4E91\u7AEF\u72B6\u6001 \xB7 \u7ED1\u5B9A\u63A2\u9488\u540E\u652F\u6301\u65E5\u5FD7\u3001\u91CD\u542F\u4E0E\u6E05\u7406 _work"),
      (0, import_react5.createElement)(
        "button",
        {
          type: "button",
          className: "rw-btn rw-btn-xs rw-btn-primary",
          "data-testid": `rw-bind-probe-${runner.id}`,
          onClick: () => onBindProbe(runner)
        },
        (0, import_react5.createElement)(IconLink, { size: 11 }),
        "\u7ED1\u5B9A\u63A2\u9488"
      )
    );
  }
  const currentFile = logsData?.files?.[activeLogTab] ?? logsData?.files?.[0] ?? null;
  return (0, import_react5.createElement)(
    "div",
    { style: { display: "flex", flexDirection: "column", gap: "5px" } },
    (0, import_react5.createElement)(
      "div",
      { className: "rw-ops-bar" },
      (0, import_react5.createElement)(
        "button",
        {
          type: "button",
          className: `rw-btn rw-btn-xs ${logsOpen ? "rw-btn-on" : ""}`,
          disabled: logsLoading,
          "data-testid": `rw-runner-logs-${runner.id}`,
          onClick: handleToggleLogs
        },
        (0, import_react5.createElement)(IconTerminal, { size: 11 }),
        logsLoading ? "\u8BFB\u53D6\u4E2D\u2026" : logsOpen ? "\u6536\u8D77\u65E5\u5FD7" : "\u65E5\u5FD7"
      ),
      (0, import_react5.createElement)(ConfirmActionButton, {
        label: "\u91CD\u542F",
        confirmLabel: "\u786E\u8BA4\u91CD\u542F",
        busyLabel: "\u91CD\u542F\u4E2D\u2026",
        icon: (0, import_react5.createElement)(IconRotate, { size: 11 }),
        variant: "warn",
        size: "xs",
        testId: `rw-runner-restart-${runner.id}`,
        onConfirm: handleRestart
      }),
      (0, import_react5.createElement)(ConfirmActionButton, {
        label: "\u6E05\u7406 _work",
        confirmLabel: "\u786E\u8BA4\u6E05\u7406",
        busyLabel: "\u6E05\u7406\u4E2D\u2026",
        icon: (0, import_react5.createElement)(IconTrash, { size: 11 }),
        variant: "danger",
        size: "xs",
        disabled: busy,
        title: busy ? "\u4EFB\u52A1\u8FD0\u884C\u4E2D\uFF0C\u7981\u6B62\u6E05\u7406 _work" : "\u6E05\u7406 runner _work \u76EE\u5F55\uFF08\u9ED8\u8BA4\u4FDD\u7559 _tool\uFF09",
        testId: `rw-runner-clean-${runner.id}`,
        onConfirm: handleCleanWork
      }),
      (0, import_react5.createElement)(
        "button",
        {
          type: "button",
          className: "rw-btn rw-btn-xs",
          disabled: troubleshootBusy,
          "data-testid": `rw-runner-ai-${runner.id}`,
          onClick: handleTroubleshoot
        },
        (0, import_react5.createElement)(IconCopy, { size: 11 }),
        troubleshootBusy ? "\u6536\u96C6\u4E2D\u2026" : "\u590D\u5236\u6392\u969C\u7ED9 AI"
      )
    ),
    feedback && (0, import_react5.createElement)(
      "div",
      { className: `rw-action-feedback ${feedback.ok ? "rw-action-feedback-ok" : "rw-action-feedback-err"}` },
      feedback.text
    ),
    logsOpen && logsData && (0, import_react5.createElement)(
      "div",
      { className: "rw-log-box", "data-testid": `rw-log-viewer-${runner.id}` },
      (0, import_react5.createElement)(
        "div",
        { className: "rw-log-head" },
        (0, import_react5.createElement)(
          "div",
          { className: "rw-log-tabs" },
          (logsData.files ?? []).map(
            (f, idx) => (0, import_react5.createElement)(
              "button",
              {
                key: `${f.kind}-${f.name}`,
                type: "button",
                className: `rw-btn rw-btn-xs ${idx === activeLogTab ? "rw-btn-on" : ""}`,
                onClick: () => setActiveLogTab(idx)
              },
              f.kind === "worker" ? `Worker (${f.lines.length})` : `Listener (${f.lines.length})`
            )
          ),
          logsData.truncated && (0, import_react5.createElement)("span", { className: "rw-pill" }, "\u5DF2\u622A\u65AD")
        ),
        (0, import_react5.createElement)(
          "div",
          { style: { display: "inline-flex", gap: "4px" } },
          currentFile && (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: "rw-btn rw-btn-xs",
              onClick: async () => {
                const ok = await copyText(currentFile.lines.join("\n"));
                setLogsCopied(ok);
              }
            },
            logsCopied ? "\u5DF2\u590D\u5236" : "\u590D\u5236"
          ),
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: "rw-btn rw-btn-xs rw-btn-icon",
              disabled: logsLoading,
              title: "\u5237\u65B0\u65E5\u5FD7",
              onClick: () => void fetchLogs()
            },
            (0, import_react5.createElement)(IconRefresh, { size: 11 })
          ),
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: "rw-btn rw-btn-xs rw-btn-icon",
              title: "\u5173\u95ED\u65E5\u5FD7",
              onClick: () => setLogsOpen(false)
            },
            (0, import_react5.createElement)(IconX, { size: 11 })
          )
        )
      ),
      currentFile ? (0, import_react5.createElement)(
        "pre",
        { className: "rw-log-pre" },
        `${currentFile.name}
${currentFile.lines.join("\n") || "(\u7A7A\u65E5\u5FD7)"}`
      ) : (0, import_react5.createElement)("div", { className: "rw-empty" }, "\u6682\u65E0 _diag \u65E5\u5FD7\u6587\u4EF6")
    )
  );
}
function RunnerWatcherApp(props) {
  ensureStyles();
  const rootRef = (0, import_react5.useRef)(null);
  const [range, setRange] = (0, import_react5.useState)("168");
  const [groupMode, setGroupMode] = (0, import_react5.useState)(() => readStoredGroupMode());
  const [notifyEnabled, setNotifyEnabled] = (0, import_react5.useState)(() => readStoredNotify());
  const [searchQuery, setSearchQuery] = (0, import_react5.useState)("");
  const [statusFilter, setStatusFilter] = (0, import_react5.useState)("all");
  const [collapsedGroups, setCollapsedGroups] = (0, import_react5.useState)(() => readStoredCollapsedGroups());
  const [expandedRunners, setExpandedRunners] = (0, import_react5.useState)(() => /* @__PURE__ */ new Set());
  const [loading, setLoading] = (0, import_react5.useState)(false);
  const [refreshing, setRefreshing] = (0, import_react5.useState)(false);
  const [rescanning, setRescanning] = (0, import_react5.useState)(false);
  const [runners, setRunners] = (0, import_react5.useState)([]);
  const [activeJobs, setActiveJobs] = (0, import_react5.useState)([]);
  const [recentRuns, setRecentRuns] = (0, import_react5.useState)([]);
  const [alerts, setAlerts] = (0, import_react5.useState)([]);
  const [accountLogin, setAccountLogin] = (0, import_react5.useState)(null);
  const [scannedRepoCount, setScannedRepoCount] = (0, import_react5.useState)(0);
  const [rateLimit, setRateLimit] = (0, import_react5.useState)(null);
  const [syncInfo, setSyncInfo] = (0, import_react5.useState)(null);
  const [updatedAt, setUpdatedAt] = (0, import_react5.useState)(null);
  const [toasts, setToasts] = (0, import_react5.useState)([]);
  const [actionBanner, setActionBanner] = (0, import_react5.useState)(null);
  const [analysis, setAnalysis] = (0, import_react5.useState)(null);
  const [recentJobs, setRecentJobs] = (0, import_react5.useState)({});
  const [insights, setInsights] = (0, import_react5.useState)(null);
  const [error, setError] = (0, import_react5.useState)(null);
  const [alertsOpen, setAlertsOpen] = (0, import_react5.useState)(false);
  const [opsOpen, setOpsOpen] = (0, import_react5.useState)(false);
  const [opsTab, setOpsTab] = (0, import_react5.useState)("registry");
  const [bindTarget, setBindTarget] = (0, import_react5.useState)(null);
  const [boardOpen, setBoardOpen] = (0, import_react5.useState)(false);
  const [boardNonce, setBoardNonce] = (0, import_react5.useState)(0);
  const [boardTheme, setBoardTheme] = (0, import_react5.useState)("dark");
  const [copied, setCopied] = (0, import_react5.useState)(false);
  const [serverOrigin, setServerOrigin] = (0, import_react5.useState)(null);
  const [relNowMs, setRelNowMs] = (0, import_react5.useState)(() => Date.now());
  const inflight = (0, import_react5.useRef)(false);
  const slowInflight = (0, import_react5.useRef)(false);
  const lastSlowAt = (0, import_react5.useRef)(0);
  const slowRange = (0, import_react5.useRef)(null);
  const seenAlertSeq = (0, import_react5.useRef)(-1);
  const notifyEnabledRef = (0, import_react5.useRef)(notifyEnabled);
  notifyEnabledRef.current = notifyEnabled;
  const fireBrowserNotification = (alert) => {
    if (typeof Notification === "undefined") return;
    if (Notification.permission !== "granted") return;
    const title = alert.kind === "recovered" ? "Runner \u6062\u590D\u5728\u7EBF" : "GitHub Runner \u544A\u8B66";
    const body = alertMessage(alert);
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
    if (Array.isArray(resStatus.alerts)) {
      const incoming = resStatus.alerts;
      setAlerts(incoming);
      if (seenAlertSeq.current < 0) {
        seenAlertSeq.current = incoming.reduce((m, a) => Math.max(m, Number(a.seq ?? 0)), 0);
      } else if (incoming.length > 0) {
        const fresh = incoming.filter((a) => Number(a.seq ?? 0) > seenAlertSeq.current);
        if (fresh.length > 0) {
          seenAlertSeq.current = fresh.reduce((m, a) => Math.max(m, Number(a.seq ?? 0)), seenAlertSeq.current);
          if (notifyEnabledRef.current) {
            setToasts((prev) => [...fresh, ...prev].slice(0, 5));
            for (const al of fresh) fireBrowserNotification(al);
          }
        }
      }
    }
  };
  const fetchWithTimeout = (url, ms = 8e3, init) => {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), ms);
    return fetch(url, { cache: "no-store", ...init, signal: ctrl.signal }).then((r) => r.ok ? r.json() : null).catch(() => null).finally(() => clearTimeout(tid));
  };
  const loadSlowAnalytics = async (hours, force = false) => {
    const slowDue = force || slowRange.current !== hours || Date.now() - lastSlowAt.current > 3e4;
    if (!slowDue || slowInflight.current) return;
    slowInflight.current = true;
    try {
      const [resAnalyze, resJobs, resInsights] = await Promise.all([
        fetchWithTimeout(`/dsh-runner-watcher/api/analyze?hours=${hours}&summary=1`, 1e4),
        fetchWithTimeout(`/dsh-runner-watcher/api/jobs?hours=${hours}&latest=1`, 1e4),
        fetchWithTimeout(`/dsh-runner-watcher/api/insights?hours=${hours}`, 1e4)
      ]);
      if (resInsights?.totals) setInsights(resInsights);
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
      if (resAnalyze || resJobs || resInsights) {
        lastSlowAt.current = Date.now();
        slowRange.current = hours;
      }
    } finally {
      slowInflight.current = false;
    }
  };
  const loadData = async (hours, forceSlow = false) => {
    if (inflight.current) return;
    inflight.current = true;
    if (!runners.length) setLoading(true);
    try {
      const [resStatus] = await Promise.all([
        fetchWithTimeout("/dsh-runner-watcher/api/status", 5e3),
        loadSlowAnalytics(hours, forceSlow)
      ]);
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
      if (updated) {
        applyStatusPayload(updated);
        await loadSlowAnalytics(range, false);
      } else {
        setError("\u624B\u52A8\u5237\u65B0\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
      }
    } finally {
      setRefreshing(false);
      setRescanning(false);
    }
  };
  const handleCancelRun = async (repo, runId) => {
    setActionBanner(null);
    try {
      const res = await fetch("/dsh-runner-watcher/api/actions/cancel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ repo, runId }),
        cache: "no-store"
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `\u53D6\u6D88\u5931\u8D25 (${res.status})`);
      setActionBanner({ ok: true, text: `\u5DF2\u8BF7\u6C42\u53D6\u6D88 ${repo} #${runId}` });
      await loadData(range, false);
    } catch (e) {
      setActionBanner({ ok: false, text: e instanceof Error ? e.message : "\u53D6\u6D88\u4EFB\u52A1\u5931\u8D25" });
    }
  };
  const handleRerun = async (repo, runId, failedOnly) => {
    setActionBanner(null);
    try {
      const res = await fetch("/dsh-runner-watcher/api/actions/rerun", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ repo, runId, failedOnly }),
        cache: "no-store"
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `\u91CD\u8DD1\u5931\u8D25 (${res.status})`);
      setActionBanner({
        ok: true,
        text: failedOnly ? `\u5DF2\u89E6\u53D1\u91CD\u8DD1\u5931\u8D25\u4EFB\u52A1 (${repo} #${runId})` : `\u5DF2\u89E6\u53D1\u91CD\u8DD1 (${repo} #${runId})`
      });
      await loadData(range, false);
    } catch (e) {
      setActionBanner({ ok: false, text: e instanceof Error ? e.message : "\u91CD\u8DD1\u4EFB\u52A1\u5931\u8D25" });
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
  const handleToggleGroupCollapse = (groupName) => {
    const next = toggleSetItem(collapsedGroups, groupName);
    setCollapsedGroups(next);
    saveCollapsedGroups(next);
  };
  const handleToggleRunnerExpand = (runnerId) => {
    setExpandedRunners((prev) => toggleSetItem(prev, runnerId));
  };
  const handleBindProbe = (r) => {
    setBindTarget({ id: r.id, label: r.label });
    setOpsTab("registry");
    setOpsOpen(true);
  };
  const visible = props.visible !== false;
  const hasActiveWork = activeJobs.length > 0 || runners.some(isRunnerBusy);
  (0, import_react5.useEffect)(() => {
    if (!visible) return;
    return markAppVisible();
  }, [visible]);
  (0, import_react5.useEffect)(() => {
    if (!visible) return;
    void loadData(range);
  }, [range, visible]);
  (0, import_react5.useEffect)(() => {
    if (!visible) return;
    const pollMs = hasActiveWork ? 5e3 : 1e4;
    const timer = setInterval(() => {
      void loadData(range);
    }, pollMs);
    return () => clearInterval(timer);
  }, [range, visible, hasActiveWork]);
  (0, import_react5.useEffect)(() => {
    if (!visible) return;
    const tid = setInterval(() => setRelNowMs(Date.now()), 3e4);
    return () => clearInterval(tid);
  }, [visible]);
  const summary = (0, import_react5.useMemo)(() => computeSummary(runners, activeJobs), [runners, activeJobs]);
  const runningRunnerCount = (0, import_react5.useMemo)(
    () => runners.filter((r) => isRunnerBusy(r) || Boolean(findMatchedActiveJob(r, activeJobs))).length,
    [runners, activeJobs]
  );
  const filteredRunners = (0, import_react5.useMemo)(
    () => filterRunners(runners, searchQuery, statusFilter, activeJobs),
    [runners, searchQuery, statusFilter, activeJobs]
  );
  const grouped = (0, import_react5.useMemo)(() => groupRunners(filteredRunners, groupMode), [filteredRunners, groupMode]);
  const topAlertSeverity = (0, import_react5.useMemo)(() => {
    if (alerts.some((a) => alertSeverity(a) === "error")) return "error";
    if (alerts.some((a) => alertSeverity(a) === "warn")) return "warn";
    if (alerts.length > 0) return "info";
    return "none";
  }, [alerts]);
  const boardSrc = "/dsh-runner-watcher";
  const boardUrl = serverOrigin ? `${serverOrigin}/dsh-runner-watcher` : typeof window !== "undefined" ? `${window.location.origin}/dsh-runner-watcher` : "/dsh-runner-watcher";
  const openBoard = () => {
    setCopied(false);
    setBoardTheme(detectActiveTheme(rootRef.current));
    setBoardNonce((n) => n + 1);
    setBoardOpen(true);
  };
  const copyBoardUrl = async () => {
    setCopied(await copyText(boardUrl));
  };
  return (0, import_react5.createElement)(
    "div",
    { className: "rw-root", ref: rootRef },
    // 顶部紧凑状态头 + 操作栏 + 搜索筛选
    (0, import_react5.createElement)(
      "div",
      { className: "rw-toolbar" },
      (0, import_react5.createElement)(
        "div",
        { className: "rw-header-top" },
        (0, import_react5.createElement)(
          "div",
          { className: `rw-headline rw-headline-${summary.tone}`, title: summary.headline },
          (0, import_react5.createElement)("span", { className: `rw-tab-dot rw-tab-dot-${summary.tone}` }),
          (0, import_react5.createElement)("span", { className: "rw-headline-text" }, summary.headline)
        ),
        (0, import_react5.createElement)(
          "div",
          { className: "rw-header-actions" },
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: `rw-alert-pill ${topAlertSeverity !== "none" ? `rw-alert-pill-${topAlertSeverity}` : ""}`,
              title: `\u67E5\u770B\u544A\u8B66\u5386\u53F2 (${alerts.length})`,
              "aria-label": `\u67E5\u770B\u544A\u8B66\u5386\u53F2 (${alerts.length})`,
              "data-testid": "rw-alerts-btn",
              onClick: () => setAlertsOpen(true)
            },
            (0, import_react5.createElement)(IconAlert, { size: 11 }),
            String(alerts.length)
          ),
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: "rw-btn rw-btn-xs rw-btn-icon",
              title: "Runner \u63A5\u5165\u3001\u53D1\u73B0\u4E0E\u544A\u8B66\u914D\u7F6E",
              "aria-label": "Runner \u63A5\u5165\u4E0E\u914D\u7F6E",
              "data-testid": "rw-ops-btn",
              onClick: () => {
                setBindTarget(null);
                setOpsTab("registry");
                setOpsOpen(true);
              }
            },
            (0, import_react5.createElement)(IconSettings, { size: 12 })
          ),
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: "rw-btn rw-btn-xs",
              title: "\u5728\u5F53\u524D\u9762\u677F\u5185\u6253\u5F00\u5168\u91CF\u4EA4\u4E92\u770B\u677F",
              "data-testid": "rw-board-btn",
              onClick: openBoard
            },
            (0, import_react5.createElement)(IconExternalLink, { size: 11 }),
            "\u770B\u677F"
          )
        )
      ),
      // 账户 / 限额 / 更新时间元信息
      (0, import_react5.createElement)(
        "div",
        { className: "rw-meta-line" },
        accountLogin && (0, import_react5.createElement)("span", null, `@${accountLogin}`),
        scannedRepoCount > 0 && (0, import_react5.createElement)("span", null, `${scannedRepoCount} \u4ED3\u5E93`),
        rateLimit && (0, import_react5.createElement)(
          "span",
          { title: rateLimit.reset_at ? `\u91CD\u7F6E\u4E8E ${formatClock(rateLimit.reset_at)}` : void 0 },
          `API ${rateLimit.remaining}/${rateLimit.limit}`
        ),
        (0, import_react5.createElement)("span", null, `\u66F4\u65B0 ${formatClock(updatedAt)}`),
        syncInfo?.mode === "local-only" && (0, import_react5.createElement)("span", null, "\xB7 \u672C\u5730\u63A2\u9488\u6A21\u5F0F")
      ),
      // 核心操作条：刷新 / 重扫 / 分组 / 通知开关
      (0, import_react5.createElement)(
        "div",
        { className: "rw-toolbar-row" },
        (0, import_react5.createElement)(
          "button",
          {
            type: "button",
            className: "rw-btn rw-btn-xs",
            disabled: refreshing || rescanning,
            onClick: () => void triggerManualRefresh(false),
            title: "\u7ACB\u5373\u5237\u65B0 Runner \u72B6\u6001\u4E0E\u8FDB\u884C\u4E2D\u4EFB\u52A1",
            "data-testid": "rw-refresh-btn"
          },
          (0, import_react5.createElement)(IconRefresh, { size: 11 }),
          refreshing ? "\u5237\u65B0\u4E2D\u2026" : "\u5237\u65B0"
        ),
        (0, import_react5.createElement)(
          "button",
          {
            type: "button",
            className: "rw-btn rw-btn-xs",
            disabled: refreshing || rescanning,
            onClick: () => void triggerManualRefresh(true),
            title: "\u6E05\u7A7A ETag \u7F13\u5B58\u5E76\u5168\u91CF\u91CD\u65B0\u626B\u63CF\u4ED3\u5E93\u4E0E\u7EC4\u7EC7 Runner"
          },
          (0, import_react5.createElement)(IconScan, { size: 11 }),
          rescanning ? "\u626B\u63CF\u4E2D\u2026" : "\u91CD\u626B"
        ),
        (0, import_react5.createElement)(
          "div",
          { className: "rw-seg", title: "\u5207\u6362 Runner \u5206\u7EC4\u65B9\u5F0F" },
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: groupMode === "byHost" ? "rw-on" : "",
              onClick: () => toggleGroupMode("byHost")
            },
            "\u6309\u4E3B\u673A"
          ),
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: groupMode === "byRepo" ? "rw-on" : "",
              onClick: () => toggleGroupMode("byRepo")
            },
            "\u6309\u4ED3\u5E93"
          )
        ),
        (0, import_react5.createElement)(
          "button",
          {
            type: "button",
            className: `rw-btn rw-btn-xs ${notifyEnabled ? "rw-btn-on" : ""}`,
            onClick: toggleNotify,
            title: "\u8FDE\u7EED 2 \u6B21\u68C0\u6D4B\u79BB\u7EBF\u65F6\u63D0\u9192\uFF0C\u6062\u590D\u5728\u7EBF\u65F6\u901A\u77E5",
            style: { marginLeft: "auto" }
          },
          notifyEnabled ? (0, import_react5.createElement)(IconBell, { size: 11 }) : (0, import_react5.createElement)(IconBellOff, { size: 11 }),
          notifyEnabled ? "\u901A\u77E5\u5F00" : "\u901A\u77E5\u5173"
        )
      ),
      // RPS 窗口切换 + 全局摘要
      (0, import_react5.createElement)(
        "div",
        { className: "rw-toolbar-row" },
        (0, import_react5.createElement)(
          "div",
          { className: "rw-seg" },
          (0, import_react5.createElement)("button", { type: "button", className: range === "168" ? "rw-on" : "", onClick: () => setRange("168") }, "7\u5929"),
          (0, import_react5.createElement)("button", { type: "button", className: range === "720" ? "rw-on" : "", onClick: () => setRange("720") }, "30\u5929"),
          (0, import_react5.createElement)("button", { type: "button", className: range === "99999" ? "rw-on" : "", onClick: () => setRange("99999") }, "\u5168\u90E8")
        ),
        analysis && (0, import_react5.createElement)(
          "div",
          { className: "rw-meta-line", style: { marginLeft: "auto" } },
          (0, import_react5.createElement)("span", null, `\u6784\u5EFA ${analysis.completed}`),
          (0, import_react5.createElement)("span", null, `\u6210\u529F ${(analysis.success_rate * 100).toFixed(1)}%`),
          analysis.rps && (0, import_react5.createElement)("span", null, `RPS ${analysis.rps.score} (${analysis.rps.grade})`)
        )
      ),
      // 搜索框 + 状态快捷筛选
      (0, import_react5.createElement)(
        "div",
        { className: "rw-filter-bar" },
        (0, import_react5.createElement)(
          "div",
          { className: "rw-search-box" },
          (0, import_react5.createElement)(IconSearch, { size: 12, className: "rw-search-ico" }),
          (0, import_react5.createElement)("input", {
            type: "text",
            className: "rw-search-input",
            value: searchQuery,
            placeholder: "\u641C\u7D22 Runner / \u4ED3\u5E93 / \u4E3B\u673A / \u6807\u7B7E\u2026",
            "aria-label": "\u641C\u7D22 Runner",
            "data-testid": "rw-search-input",
            onChange: (e) => setSearchQuery(e.target.value)
          }),
          searchQuery && (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: "rw-search-clear",
              title: "\u6E05\u7A7A\u641C\u7D22",
              "aria-label": "\u6E05\u7A7A\u641C\u7D22",
              onClick: () => setSearchQuery("")
            },
            (0, import_react5.createElement)(IconX, { size: 11 })
          )
        ),
        (0, import_react5.createElement)(
          "div",
          { className: "rw-filter-chips" },
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: `rw-filter-chip ${statusFilter === "all" ? "rw-on" : ""}`,
              "data-testid": "rw-filter-all",
              onClick: () => setStatusFilter("all")
            },
            `\u5168\u90E8 (${summary.total})`
          ),
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: `rw-filter-chip ${statusFilter === "running" ? "rw-on" : ""}`,
              "data-testid": "rw-filter-running",
              onClick: () => setStatusFilter("running")
            },
            `\u8FD0\u884C\u4E2D (${runningRunnerCount})`
          ),
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: `rw-filter-chip rw-filter-chip-err ${statusFilter === "offline" ? "rw-on" : ""}`,
              "data-testid": "rw-filter-offline",
              onClick: () => setStatusFilter("offline")
            },
            `\u79BB\u7EBF (${summary.offline})`
          )
        )
      )
    ),
    // 主滚动区
    (0, import_react5.createElement)(
      "div",
      { className: "rw-scroll" },
      // 新告警实时吐司
      toasts.length > 0 && (0, import_react5.createElement)(
        "div",
        { className: "rw-alert-list" },
        toasts.map((al) => {
          const sev = alertSeverity(al);
          return (0, import_react5.createElement)(
            "div",
            { key: `${al.id}-${al.seq}`, className: `rw-alert rw-alert-${sev}` },
            (0, import_react5.createElement)(
              "span",
              { className: "rw-alert-body" },
              sev === "info" ? (0, import_react5.createElement)(IconCheckCircle, { size: 12 }) : (0, import_react5.createElement)(IconAlert, { size: 12 }),
              `${alertMessage(al)} \xB7 ${formatClock(al.at)}`
            ),
            (0, import_react5.createElement)(
              "button",
              {
                type: "button",
                className: "rw-alert-dismiss",
                onClick: () => setToasts((prev) => prev.filter((x) => x.id !== al.id || x.seq !== al.seq)),
                title: "\u5173\u95ED\u63D0\u9192",
                "aria-label": "\u5173\u95ED\u63D0\u9192"
              },
              (0, import_react5.createElement)(IconX, { size: 11 })
            )
          );
        })
      ),
      actionBanner && (0, import_react5.createElement)(
        "div",
        { className: actionBanner.ok ? "rw-ok-banner" : "rw-err-banner" },
        (0, import_react5.createElement)(
          "div",
          { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" } },
          (0, import_react5.createElement)("span", null, actionBanner.text),
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: "rw-alert-dismiss",
              onClick: () => setActionBanner(null),
              "aria-label": "\u5173\u95ED\u63D0\u793A"
            },
            (0, import_react5.createElement)(IconX, { size: 11 })
          )
        )
      ),
      error && (0, import_react5.createElement)("div", { className: "rw-err-banner" }, error),
      syncInfo?.status_note && !error && (0, import_react5.createElement)("div", { className: "rw-note-banner" }, syncInfo.status_note),
      // 1) 独立置顶：进行中 / 排队中任务区
      activeJobs.length > 0 && (0, import_react5.createElement)(
        "div",
        { className: "rw-active-section" },
        (0, import_react5.createElement)(
          "div",
          { className: "rw-active-head" },
          (0, import_react5.createElement)("span", null, `\u8FDB\u884C\u4E2D / \u6392\u961F\u4E2D\u4EFB\u52A1\uFF08${activeJobs.length}\uFF09`),
          (0, import_react5.createElement)(
            "span",
            { className: "rw-meta-line" },
            `${activeJobs.filter((j) => j.is_in_progress).length} \u8FD0\u884C \xB7 ${activeJobs.filter((j) => j.is_queued).length} \u6392\u961F`
          )
        ),
        activeJobs.map(
          (job) => (0, import_react5.createElement)(ActiveJobCard, {
            key: job.id,
            job,
            visible,
            onCancelRun: handleCancelRun
          })
        )
      ),
      // 2) 分组 Runner 列表（可折叠 + 多卡片同时展开）
      grouped.map(([groupName, groupItems]) => {
        const onlineInGroup = groupItems.filter(isRunnerOnline).length;
        const collapsed = collapsedGroups.has(groupName);
        const countCls = onlineInGroup === groupItems.length ? "rw-group-count-ok" : onlineInGroup > 0 ? "rw-group-count-warn" : "rw-group-count-err";
        return (0, import_react5.createElement)(
          "div",
          { key: groupName, className: "rw-group" },
          (0, import_react5.createElement)(
            "button",
            {
              type: "button",
              className: "rw-group-head",
              "aria-expanded": !collapsed,
              onClick: () => handleToggleGroupCollapse(groupName)
            },
            (0, import_react5.createElement)(
              "span",
              { className: "rw-group-label" },
              collapsed ? (0, import_react5.createElement)(IconChevronRight, { size: 11 }) : (0, import_react5.createElement)(IconChevronDown, { size: 11 }),
              groupName
            ),
            (0, import_react5.createElement)("span", { className: `rw-group-count ${countCls}` }, `${onlineInGroup}/${groupItems.length} \u5728\u7EBF`)
          ),
          !collapsed && groupItems.map((r) => {
            const online = isRunnerOnline(r);
            const busy = isRunnerBusy(r);
            const matchedJob = findMatchedActiveJob(r, activeJobs);
            const runnerStats = analysis?.by_runner?.[r.label];
            const grade = runnerStats?.grade || "none";
            const lastJob = recentJobs[r.label];
            const isExpanded = expandedRunners.has(r.id);
            const dotClass = !online ? "rw-dot-offline" : busy || matchedJob ? "rw-dot-active" : "rw-dot-idle";
            const titleText = compactRunnerTitle(r, groupMode);
            const customLabels = r.custom_labels ?? [];
            const probeDisconnected = Boolean(r.probe?.configured && !r.probe.connected);
            const cJob = r.current_job;
            const pct = matchedJob?.progress_percent ?? cJob?.progress_percent ?? (cJob?.step_total ? Math.min(100, Math.round((cJob.step_index ?? 0) / cJob.step_total * 100)) : null);
            const stateLabel = !online ? "\u79BB\u7EBF" : pct != null ? `${pct}%` : busy ? "\u8FD0\u884C\u4E2D" : "\u7A7A\u95F2";
            const statePillCls = !online ? "rw-pill-offline" : busy || matchedJob ? "rw-pill-running" : "rw-pill-green";
            const hasProbeTelemetry = (r.memory_current_bytes ?? 0) > 0 || (r.memory_peak_bytes ?? 0) > 0 || (r.cpu_usage_sec ?? 0) > 0 || Boolean(r.unit);
            return (0, import_react5.createElement)(
              "div",
              {
                key: r.id,
                className: `rw-card ${busy || matchedJob ? "rw-card-running" : ""} ${!online ? "rw-card-offline" : ""}`,
                "data-runner-id": r.id
              },
              (0, import_react5.createElement)(
                "div",
                { className: "rw-card-header" },
                (0, import_react5.createElement)(
                  "div",
                  {
                    className: "rw-card-title",
                    title: `${r.label}${r.identity?.agentId != null ? ` (#${r.identity.agentId})` : ""}`
                  },
                  (0, import_react5.createElement)("span", { className: `rw-status-dot ${dotClass}` }),
                  (0, import_react5.createElement)("span", { className: "rw-card-title-text" }, titleText),
                  probeDisconnected && (0, import_react5.createElement)(
                    "span",
                    {
                      className: "rw-tag-probe",
                      title: "\u5DF2\u914D\u7F6E\u672C\u5730/SSH \u63A2\u9488\u4F46\u5F53\u524D\u672A\u8FDE\u901A\uFF08\u4E91\u7AEF\u72B6\u6001\u4ECD\u6B63\u5E38\u540C\u6B65\uFF09"
                    },
                    "\u63A2\u9488\u672A\u8FDE"
                  )
                ),
                (0, import_react5.createElement)(
                  "div",
                  { className: "rw-card-right" },
                  (0, import_react5.createElement)("span", { className: `rw-pill ${statePillCls}` }, stateLabel),
                  runnerStats && (0, import_react5.createElement)(
                    "span",
                    { className: `rw-badge-rps rw-badge-${grade}` },
                    `${runnerStats.rps} ${runnerStats.grade}`
                  )
                )
              ),
              (0, import_react5.createElement)(
                "div",
                { className: "rw-card-sub" },
                (0, import_react5.createElement)(
                  "span",
                  {
                    className: "rw-card-sub-text",
                    title: r.scope?.full_name || r.identity?.githubUrl || r.source || ""
                  },
                  r.scope?.full_name || r.identity?.githubUrl?.replace(/^https?:\/\/github\.com\//, "") || r.source || "-"
                ),
                r.os && (0, import_react5.createElement)("span", { style: { flex: "none" } }, r.os)
              ),
              customLabels.length > 0 && (0, import_react5.createElement)(
                "div",
                { className: "rw-label-row" },
                customLabels.map((lbl) => (0, import_react5.createElement)("span", { key: lbl, className: "rw-label-chip" }, lbl))
              ),
              (matchedJob || cJob) && (0, import_react5.createElement)(
                "div",
                { className: "rw-job-box" },
                (0, import_react5.createElement)(
                  "div",
                  { className: "rw-job-top" },
                  (0, import_react5.createElement)(
                    "span",
                    { className: "rw-job-name" },
                    (0, import_react5.createElement)(IconPlay, { size: 10 }),
                    matchedJob?.job_name || cJob?.name || "\u8FD0\u884C\u4E2D"
                  ),
                  (matchedJob?.html_url || cJob?.html_url || cJob?.run_url) && (0, import_react5.createElement)(
                    "a",
                    {
                      className: "rw-link",
                      href: matchedJob?.html_url || cJob?.html_url || cJob?.run_url || "#",
                      target: "_blank",
                      rel: "noopener noreferrer"
                    },
                    "\u65E5\u5FD7",
                    (0, import_react5.createElement)(IconExternalLink, { size: 10 })
                  )
                ),
                (0, import_react5.createElement)(
                  "div",
                  { className: "rw-progress-bar" },
                  (0, import_react5.createElement)("div", { className: "rw-progress-fill", style: { width: `${pct ?? 20}%` } })
                ),
                (matchedJob?.current_step || cJob?.current_step) && (0, import_react5.createElement)(
                  "div",
                  { className: "rw-job-step" },
                  (0, import_react5.createElement)("span", { className: "rw-step-icon rw-step-run" }, (0, import_react5.createElement)(IconPlay, { size: 10 })),
                  (0, import_react5.createElement)(
                    "span",
                    { style: { overflow: "hidden", textOverflow: "ellipsis" } },
                    matchedJob?.current_step || cJob?.current_step
                  )
                )
              ),
              (0, import_react5.createElement)(
                "button",
                {
                  type: "button",
                  className: "rw-history-toggle",
                  "aria-expanded": isExpanded,
                  "data-testid": `rw-expand-${r.id}`,
                  onClick: () => handleToggleRunnerExpand(r.id)
                },
                (0, import_react5.createElement)(
                  "span",
                  { className: "rw-history-toggle-left" },
                  isExpanded ? (0, import_react5.createElement)(IconChevronDown, { size: 11 }) : (0, import_react5.createElement)(IconChevronRight, { size: 11 }),
                  isExpanded ? "\u6536\u8D77\u8BE6\u60C5" : runnerStats ? `\u8BE6\u60C5 \xB7 ${runnerStats.count} \u6B21\u6784\u5EFA \xB7 p50 ${formatDuration(runnerStats.duration_p50)}` : "\u67E5\u770B\u8BE6\u60C5\u4E0E\u8FD0\u7EF4\u64CD\u4F5C"
                ),
                r.identity?.agentId != null && (0, import_react5.createElement)("span", { style: { flex: "none" } }, `#${r.identity.agentId}`)
              ),
              isExpanded && (0, import_react5.createElement)(
                "div",
                { className: "rw-card-expanded" },
                (0, import_react5.createElement)(RunnerOpsBar, {
                  runner: r,
                  busy: busy || Boolean(matchedJob),
                  onBindProbe: handleBindProbe,
                  onActionDone: () => void loadData(range, false)
                }),
                hasProbeTelemetry && (0, import_react5.createElement)(
                  "div",
                  { className: "rw-probe-strip" },
                  (0, import_react5.createElement)("span", null, `\u5185\u5B58 ${formatBytes(r.memory_current_bytes)} / \u5CF0\u503C ${formatBytes(r.memory_peak_bytes)}`),
                  (r.cpu_usage_sec ?? 0) > 0 && (0, import_react5.createElement)("span", null, `CPU ${((r.cpu_usage_sec ?? 0) / 60).toFixed(1)}m`),
                  r.unit && (0, import_react5.createElement)("span", { title: r.unit }, "systemd"),
                  (r.work_bytes ?? 0) > 0 && (0, import_react5.createElement)("span", null, `_work ${formatBytes(r.work_bytes)}`)
                ),
                runnerStats && (0, import_react5.createElement)(
                  "div",
                  { className: "rw-sparkline-wrap" },
                  (0, import_react5.createElement)(
                    "div",
                    { className: "rw-sparkline-row" },
                    (0, import_react5.createElement)("span", null, "\u6210\u529F\u7387 (Reliability)"),
                    (0, import_react5.createElement)(
                      "span",
                      {
                        style: {
                          fontWeight: 600,
                          color: runnerStats.success_rate >= 0.9 ? "var(--rw-ok-text)" : "var(--rw-warn-text)"
                        }
                      },
                      `${(runnerStats.success_rate * 100).toFixed(1)}%`
                    )
                  ),
                  (0, import_react5.createElement)(
                    "div",
                    { className: "rw-bar-track" },
                    (0, import_react5.createElement)("div", { className: "rw-bar-fill-ok", style: { width: `${runnerStats.success_rate * 100}%` } }),
                    (0, import_react5.createElement)("div", { className: "rw-bar-fill-fail", style: { width: `${(1 - runnerStats.success_rate) * 100}%` } })
                  ),
                  (0, import_react5.createElement)(
                    "div",
                    { className: "rw-radar-strip" },
                    [
                      { label: "\u53EF\u9760", val: runnerStats.reliability ?? runnerStats.success_rate * 100 },
                      { label: "\u901F\u5EA6", val: runnerStats.speed_score ?? 60 },
                      { label: "\u6548\u7387", val: runnerStats.efficiency_avg ?? 65 },
                      { label: "\u7A33\u5B9A", val: runnerStats.stability ?? 95 }
                    ].map((dim) => {
                      const hPct = Math.min(100, Math.max(10, Math.round(dim.val)));
                      return (0, import_react5.createElement)(
                        "div",
                        { key: dim.label, className: "rw-radar-col", title: `${dim.label}: ${dim.val.toFixed(0)}\u5206` },
                        (0, import_react5.createElement)("span", { className: "rw-radar-score" }, dim.val.toFixed(0)),
                        (0, import_react5.createElement)(
                          "div",
                          { className: "rw-radar-bar-bg" },
                          (0, import_react5.createElement)("div", {
                            className: "rw-radar-bar-val",
                            style: {
                              height: `${hPct}%`,
                              backgroundColor: hPct >= 80 ? "var(--rw-ok)" : hPct >= 60 ? "var(--rw-accent)" : "var(--rw-warn)"
                            }
                          })
                        ),
                        (0, import_react5.createElement)("span", { className: "rw-radar-label" }, dim.label)
                      );
                    })
                  )
                ),
                insights?.runners?.[r.label] && (0, import_react5.createElement)(RunnerDetail, {
                  ins: insights.runners[r.label],
                  days: insights.days,
                  expanded: true
                }),
                (matchedJob?.steps?.length || cJob?.steps?.length || lastJob?.steps?.length) && (0, import_react5.createElement)(
                  "div",
                  { className: "rw-history-list" },
                  (matchedJob?.steps || cJob?.steps || lastJob?.steps || []).map(
                    (st, idx) => (0, import_react5.createElement)(StepRow, { key: `${st.name}-${idx}`, step: st })
                  )
                ),
                (r.scope?.runners_url || r.scope?.actions_url) && (0, import_react5.createElement)(
                  "div",
                  { className: "rw-quick-links" },
                  r.scope?.runners_url && (0, import_react5.createElement)(
                    "a",
                    { className: "rw-link", href: r.scope.runners_url, target: "_blank", rel: "noopener noreferrer" },
                    "Runner \u7BA1\u7406\u9875",
                    (0, import_react5.createElement)(IconExternalLink, { size: 10 })
                  ),
                  r.scope?.actions_url && (0, import_react5.createElement)(
                    "a",
                    { className: "rw-link", href: r.scope.actions_url, target: "_blank", rel: "noopener noreferrer" },
                    "\u4ED3\u5E93 Actions",
                    (0, import_react5.createElement)(IconExternalLink, { size: 10 })
                  )
                )
              )
            );
          })
        );
      }),
      runners.length > 0 && filteredRunners.length === 0 && (0, import_react5.createElement)("div", { className: "rw-empty" }, "\u6CA1\u6709\u5339\u914D\u5F53\u524D\u641C\u7D22\u6216\u7B5B\u9009\u6761\u4EF6\u7684 Runner"),
      runners.length === 0 && !loading && (0, import_react5.createElement)(
        "div",
        { className: "rw-empty" },
        "\u6682\u65E0 Runner\u3002\u53EF\u70B9\u51FB\u53F3\u4E0A\u89D2\u914D\u7F6E\u6309\u94AE\u624B\u52A8\u63A5\u5165\u6216\u81EA\u52A8\u53D1\u73B0\uFF0C\u6216\u914D\u7F6E GITHUB_TOKEN / gh CLI \u81EA\u52A8\u540C\u6B65\u3002"
      ),
      // 3) 最近任务（Recent Runs，带 2 步确认取消/重跑）
      recentRuns.length > 0 && (0, import_react5.createElement)(
        Section,
        { title: "\u6700\u8FD1\u4EFB\u52A1\uFF08Recent Runs\uFF09", extra: `${recentRuns.length} \u6761`, defaultOpen: false },
        (0, import_react5.createElement)(
          "div",
          { className: "rw-runs-list" },
          recentRuns.map((run) => {
            const g = runVisual(run);
            const rel = formatRelativeTime(run.updated_at ?? run.created_at, relNowMs);
            const isFailed = run.conclusion === "failure" || run.conclusion === "timed_out";
            return (0, import_react5.createElement)(
              "div",
              { key: run.id, className: "rw-run-row" },
              (0, import_react5.createElement)(
                "div",
                { className: "rw-run-top" },
                (0, import_react5.createElement)(
                  "a",
                  {
                    className: "rw-run-link",
                    href: run.html_url || "#",
                    target: "_blank",
                    rel: "noopener noreferrer",
                    title: `${run.repo_full_name} \xB7 ${run.display_title} (#${run.run_number})`
                  },
                  (0, import_react5.createElement)(
                    "div",
                    { className: "rw-run-title" },
                    (0, import_react5.createElement)("span", { className: `rw-step-icon ${g.cls}` }, g.icon),
                    `${run.repo_short_name} \xB7 ${run.workflow_name}`
                  ),
                  (0, import_react5.createElement)(
                    "div",
                    { className: "rw-run-meta" },
                    (0, import_react5.createElement)("span", null, `#${run.run_number}`),
                    (0, import_react5.createElement)("span", null, run.head_branch),
                    run.duration_sec != null && (0, import_react5.createElement)("span", null, formatDuration(run.duration_sec))
                  )
                ),
                (0, import_react5.createElement)("span", { className: "rw-run-right" }, rel, (0, import_react5.createElement)(IconExternalLink, { size: 10 }))
              ),
              run.repo_full_name && (0, import_react5.createElement)(
                "div",
                { className: "rw-run-actions" },
                run.is_active ? (0, import_react5.createElement)(ConfirmActionButton, {
                  label: "\u53D6\u6D88",
                  confirmLabel: "\u786E\u8BA4\u53D6\u6D88",
                  icon: (0, import_react5.createElement)(IconStop, { size: 10 }),
                  variant: "danger",
                  size: "xs",
                  testId: `rw-run-cancel-${run.id}`,
                  onConfirm: () => handleCancelRun(run.repo_full_name, run.id)
                }) : (0, import_react5.createElement)(
                  "span",
                  { className: "rw-confirm-group" },
                  isFailed && (0, import_react5.createElement)(ConfirmActionButton, {
                    label: "\u91CD\u8DD1\u5931\u8D25",
                    confirmLabel: "\u786E\u8BA4\u91CD\u8DD1",
                    icon: (0, import_react5.createElement)(IconRotate, { size: 10 }),
                    variant: "warn",
                    size: "xs",
                    testId: `rw-run-rerun-failed-${run.id}`,
                    onConfirm: () => handleRerun(run.repo_full_name, run.id, true)
                  }),
                  (0, import_react5.createElement)(ConfirmActionButton, {
                    label: "\u91CD\u8DD1",
                    confirmLabel: "\u786E\u8BA4\u91CD\u8DD1",
                    icon: (0, import_react5.createElement)(IconRotate, { size: 10 }),
                    variant: "default",
                    size: "xs",
                    testId: `rw-run-rerun-${run.id}`,
                    onConfirm: () => handleRerun(run.repo_full_name, run.id, false)
                  })
                )
              )
            );
          })
        )
      ),
      // 4) RPS 洞察（趋势 / 热力图 / 失败榜 / 慢步骤）
      insights && insights.totals.count > 0 && (0, import_react5.createElement)(
        Section,
        {
          title: `RPS \u6D1E\u5BDF\uFF08${range === "168" ? "7 \u5929" : range === "720" ? "30 \u5929" : "\u5168\u90E8"}\uFF09`,
          extra: `${insights.totals.count} \u6B21`,
          defaultOpen: false
        },
        (0, import_react5.createElement)(Overview, {
          data: insights,
          rangeLabel: range === "168" ? "7 \u5929" : range === "720" ? "30 \u5929" : "\u5168\u90E8"
        })
      )
    ),
    // 告警历史抽屉
    (0, import_react5.createElement)(AlertsDrawer, {
      open: alertsOpen,
      alerts,
      relNowMs,
      onClose: () => setAlertsOpen(false),
      onCleared: () => {
        setAlerts([]);
        setToasts([]);
      }
    }),
    // 接入/发现 与 配置/告警 抽屉
    (0, import_react5.createElement)(OpsDrawer, {
      open: opsOpen,
      initialTab: opsTab,
      bindTarget,
      onClearBindTarget: () => setBindTarget(null),
      onClose: () => {
        setOpsOpen(false);
        setBindTarget(null);
      },
      onChanged: () => void loadData(range, true)
    }),
    // 内嵌全量 HTML 看板浮层
    boardOpen && (0, import_react5.createElement)(
      "div",
      { className: "rw-board-overlay" },
      (0, import_react5.createElement)(
        "div",
        { className: "rw-board-head" },
        (0, import_react5.createElement)("span", { className: "rw-board-title" }, "\u5B8C\u6574\u770B\u677F"),
        (0, import_react5.createElement)("span", { className: "rw-board-url", title: boardUrl }, boardUrl),
        (0, import_react5.createElement)("button", { type: "button", className: "rw-btn rw-btn-xs", onClick: () => void copyBoardUrl() }, copied ? "\u5DF2\u590D\u5236" : "\u590D\u5236\u94FE\u63A5"),
        (0, import_react5.createElement)(
          "button",
          { type: "button", className: "rw-btn rw-btn-xs", onClick: () => setBoardNonce((n) => n + 1), title: "\u91CD\u65B0\u8F7D\u5165\u770B\u677F" },
          "\u91CD\u8F7D"
        ),
        (0, import_react5.createElement)(
          "button",
          {
            type: "button",
            className: "rw-btn rw-btn-xs rw-btn-close",
            onClick: () => setBoardOpen(false),
            title: "\u5173\u95ED\u770B\u677F"
          },
          (0, import_react5.createElement)(IconX, { size: 11 }),
          "\u5173\u95ED"
        )
      ),
      (0, import_react5.createElement)("iframe", {
        key: boardNonce,
        className: "rw-board-frame",
        src: `${boardSrc}?embed=1&theme=${boardTheme}&_=${boardNonce}`,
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
  return (0, import_react6.createElement)(IconRunner, { size });
}
function GuideGlyph(props) {
  return runnerIcon(props.size ?? 16);
}
function NativeBody(props) {
  const visible = resolveNativeTabVisible(props?.useTabInfo);
  return (0, import_react6.createElement)(RunnerWatcherApp, { visible });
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
  const snap = (0, import_react6.useSyncExternalStore)(subscribeBadge, getBadgeSnapshot, getBadgeSnapshot);
  (0, import_react6.useEffect)(() => {
    ensureStyles();
  }, []);
  const text = formatBadgeText(snap);
  return (0, import_react6.createElement)(
    "span",
    { className: "rw-tab-title" },
    snap.loaded && (0, import_react6.createElement)("span", {
      className: `rw-tab-dot rw-tab-dot-${snap.tone}`,
      "aria-hidden": true
    }),
    (0, import_react6.createElement)("span", { className: "rw-tab-text" }, text)
  );
}
function mountRunnerWatcher(ctx) {
  ensureStyles();
  const stopHeartbeat = startBadgeHeartbeat({ intervalMs: 6e4 });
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
    component: (props) => (0, import_react6.createElement)(RunnerWatcherApp, { visible: props?.visible !== false })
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
