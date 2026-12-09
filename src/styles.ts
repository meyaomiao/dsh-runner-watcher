export const STYLE_ID = 'rw-sidebar-styles';

export const CSS = `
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

/* 内嵌完整看板浮层 */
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

/* 顶部状态头与操作条 */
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

/* 告警吐司横幅 */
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

/* 置顶进行中 / 排队中任务区 */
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

/* Runner 分组 */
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

/* Runner 卡片 */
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

/* 展开详情区 */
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

/* 最近任务 Recent Runs 列表 */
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

/* ---- 详细可视化：全局概览 ---- */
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

/* ---- runner 卡片详情 ---- */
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

/* ---- 运行中任务的步骤时间线 ---- */
.rw-timeline { display: flex; gap: 2px; margin: 2px 0; }
.rw-tl { flex: 1 1 0; min-width: 2px; height: 6px; border-radius: 1.5px; background: rgba(128,128,128,.22); }
.rw-tl-ok { background: var(--rw-ok); }
.rw-tl-fail { background: var(--rw-err); }
.rw-tl-skip { background: rgba(148,163,184,.45); }
.rw-tl-run { background: #38bdf8; animation: rw-tl-blink 1.2s ease-in-out infinite; }
@keyframes rw-tl-blink { 50% { opacity: .35; } }
`;

export function ensureStyles(): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (existing) {
    if (existing.textContent !== CSS) existing.textContent = CSS;
    return;
  }
  const tag = document.createElement('style');
  tag.id = STYLE_ID;
  tag.textContent = CSS;
  document.head.appendChild(tag);
}
