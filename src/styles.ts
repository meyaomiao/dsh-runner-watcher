export const STYLE_ID = 'rw-sidebar-styles';

const LIGHT_VARS = `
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

const DARK_VARS = `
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

/* 内嵌完整看板浮层 */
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

/* 顶部状态头与紧凑操作条 */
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

/* 搜索与状态快捷筛选栏 */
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

/* 按钮与分段器 */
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

/* 头部告警历史按钮 */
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

/* 告警吐司横幅 */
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

/* 置顶进行中 / 排队中任务区 */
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

/* Runner 分组 */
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

/* Runner 卡片 */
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

/* 展开详情与运维操作栏 */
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

/* Runner 日志内联查看器 */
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

/* 最近任务 Recent Runs 列表 */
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

/* ---- 详细可视化：全局概览 & 瞬时提示图 ---- */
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

/* ---- runner 卡片详情 ---- */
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

/* ---- 运行中任务的步骤时间线 ---- */
.rw-timeline { display: flex; gap: 2px; margin: 2px 0; }
.rw-tl { flex: 1 1 0; min-width: 2px; height: 6px; border-radius: 1.5px; background: var(--rw-track-bg); }
.rw-tl-ok { background: var(--rw-ok); }
.rw-tl-fail { background: var(--rw-err); }
.rw-tl-skip { background: var(--rw-fg2); opacity: 0.45; }
.rw-tl-run { background: var(--rw-blue); animation: rw-tl-blink 1.2s ease-in-out infinite; }
@keyframes rw-tl-blink { 50% { opacity: .35; } }

/* ---- 告警历史抽屉 & 运维/配置抽屉 ---- */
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

/* 告警历史项 */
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

/* 抽屉内表单与列表 */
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
