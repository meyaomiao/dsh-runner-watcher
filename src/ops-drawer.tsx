import {
  createElement as h,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import {
  IconLink,
  IconPlus,
  IconRefresh,
  IconScan,
  IconSettings,
  IconTrash,
  IconX,
} from './icons.tsx';
import type {
  DiscoverResponse,
  HostGroupRule,
  PendingRunnerCandidate,
  RegistryResponse,
  RunnerInfo,
  RuntimeSettings,
} from './types.ts';

export interface ConfirmActionButtonProps {
  label: string;
  confirmLabel: string;
  busyLabel?: string;
  icon?: ReactNode;
  disabled?: boolean;
  title?: string;
  variant?: 'danger' | 'warn' | 'default';
  size?: 'xs' | 'sm';
  testId?: string;
  onConfirm: () => Promise<void> | void;
}

/**
 * Reusable inline 2-step confirmation button (zero window.confirm, StrictMode-safe).
 */
export function ConfirmActionButton(props: ConfirmActionButtonProps): ReactNode {
  const {
    label,
    confirmLabel,
    busyLabel = '执行中…',
    icon,
    disabled = false,
    title,
    variant = 'danger',
    size = 'xs',
    testId,
    onConfirm,
  } = props;

  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!armed) return;
    const tid = setTimeout(() => setArmed(false), 6000);
    return () => clearTimeout(tid);
  }, [armed]);

  useEffect(() => {
    if (disabled && armed) setArmed(false);
  }, [disabled, armed]);

  const sizeCls = size === 'xs' ? 'rw-btn-xs' : '';

  if (armed) {
    const confirmCls = variant === 'warn' ? 'rw-btn-warn-solid' : 'rw-btn-danger-solid';
    return h(
      'span',
      { className: 'rw-confirm-group' },
      h(
        'button',
        {
          type: 'button',
          className: `rw-btn ${sizeCls} ${confirmCls}`,
          disabled: busy || disabled,
          'data-testid': testId ? `${testId}-confirm` : undefined,
          onClick: async () => {
            if (busy || disabled) return;
            setBusy(true);
            setArmed(false);
            try {
              await onConfirm();
            } finally {
              if (mountedRef.current) setBusy(false);
            }
          },
        },
        confirmLabel,
      ),
      h(
        'button',
        {
          type: 'button',
          className: `rw-btn ${sizeCls}`,
          disabled: busy,
          onClick: () => setArmed(false),
        },
        '取消',
      ),
    );
  }

  const baseVariantCls = variant === 'danger' ? 'rw-btn-danger' : '';
  return h(
    'button',
    {
      type: 'button',
      className: `rw-btn ${sizeCls} ${baseVariantCls}`,
      disabled: busy || disabled,
      title,
      'data-testid': testId,
      onClick: () => {
        if (!busy && !disabled) setArmed(true);
      },
    },
    icon,
    busy ? busyLabel : label,
  );
}

export interface OpsDrawerProps {
  open: boolean;
  initialTab: 'registry' | 'settings';
  bindTarget?: { id: string; label: string } | null;
  onClearBindTarget: () => void;
  onClose: () => void;
  onChanged: () => void;
}

const DEFAULT_RUNTIME_SETTINGS: RuntimeSettings = {
  pinnedRepos: [],
  hostGroupRules: [],
  selfHostedLabelPatterns: [],
  alerts: {
    queueStuckMin: 5,
    hungJobMultiplier: 2,
    workDirMaxGb: 20,
    restartSpikeThreshold: 3,
    webhookConfigured: false,
    webhookUrlMasked: '',
  },
};

function describeTransport(r: RunnerInfo): string {
  const t = r.transport;
  if (!t?.kind) return 'github-only';
  if (t.kind === 'wsl') return `wsl:${t.distro || ''}`;
  if (t.kind === 'docker') return `docker:${t.host ? `${t.host}:` : ''}${t.container || ''}`;
  if (t.kind === 'ssh') {
    return `ssh:${t.user ? `${t.user}@` : ''}${t.host || ''}${t.wslDistro ? `(wsl:${t.wslDistro})` : ''}`;
  }
  return 'local';
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data?.error === 'string' ? data.error : `请求失败 (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export function OpsDrawer(props: OpsDrawerProps): ReactNode {
  const { open, initialTab, bindTarget, onClearBindTarget, onClose, onChanged } = props;
  const [tab, setTab] = useState<'registry' | 'settings'>(initialTab);

  // Registry state
  const [regRunners, setRegRunners] = useState<RunnerInfo[]>([]);
  const [pending, setPending] = useState<PendingRunnerCandidate[]>([]);
  const [regLoading, setRegLoading] = useState(false);
  const [regFeedback, setRegFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Add / Bind form
  const [kind, setKind] = useState<'local' | 'ssh' | 'wsl' | 'docker'>('ssh');
  const [pathVal, setPathVal] = useState('');
  const [hostVal, setHostVal] = useState('');
  const [userVal, setUserVal] = useState('');
  const [portVal, setPortVal] = useState('');
  const [identityFileVal, setIdentityFileVal] = useState('');
  const [distroVal, setDistroVal] = useState('');
  const [wslDistroVal, setWslDistroVal] = useState('');
  const [containerVal, setContainerVal] = useState('');
  const [labelVal, setLabelVal] = useState('');
  const [adding, setAdding] = useState(false);

  // Discover form
  const [discTransports, setDiscTransports] = useState('');
  const [discExtraPaths, setDiscExtraPaths] = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [discSummary, setDiscSummary] = useState<string | null>(null);
  const [adopting, setAdopting] = useState(false);

  // Settings state
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pinnedText, setPinnedText] = useState('');
  const [rules, setRules] = useState<HostGroupRule[]>([]);
  const [labelPatternsText, setLabelPatternsText] = useState('');
  const [queueStuckMin, setQueueStuckMin] = useState('5');
  const [hungJobMultiplier, setHungJobMultiplier] = useState('2');
  const [workDirMaxGb, setWorkDirMaxGb] = useState('20');
  const [restartSpikeThreshold, setRestartSpikeThreshold] = useState('3');
  const [webhookConfigured, setWebhookConfigured] = useState(false);
  const [webhookUrlMasked, setWebhookUrlMasked] = useState('');
  const [webhookInput, setWebhookInput] = useState('');
  const [clearWebhook, setClearWebhook] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setRegFeedback(null);
      setSettingsFeedback(null);
      setDiscSummary(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (open && bindTarget?.id) {
      setTab('registry');
      setRegFeedback(null);
    }
  }, [open, bindTarget?.id]);

  const loadRegistry = async () => {
    setRegLoading(true);
    try {
      const data = await apiJson<RegistryResponse>('/dsh-runner-watcher/api/registry');
      setRegRunners(Array.isArray(data.runners) ? data.runners : []);
      setPending(Array.isArray(data.pending) ? data.pending : []);
    } catch (e: unknown) {
      setRegFeedback({ ok: false, text: e instanceof Error ? e.message : '加载注册表失败' });
    } finally {
      setRegLoading(false);
    }
  };

  const applySettingsForm = (s: RuntimeSettings) => {
    const merged = {
      ...DEFAULT_RUNTIME_SETTINGS,
      ...s,
      alerts: { ...DEFAULT_RUNTIME_SETTINGS.alerts, ...(s?.alerts ?? {}) },
    };
    setPinnedText((merged.pinnedRepos ?? []).join('\n'));
    setRules(Array.isArray(merged.hostGroupRules) ? merged.hostGroupRules.map((r) => ({ ...r })) : []);
    setLabelPatternsText((merged.selfHostedLabelPatterns ?? []).join('\n'));
    setQueueStuckMin(String(merged.alerts.queueStuckMin ?? 5));
    setHungJobMultiplier(String(merged.alerts.hungJobMultiplier ?? 2));
    setWorkDirMaxGb(String(merged.alerts.workDirMaxGb ?? 20));
    setRestartSpikeThreshold(String(merged.alerts.restartSpikeThreshold ?? 3));
    setWebhookConfigured(Boolean(merged.alerts.webhookConfigured));
    setWebhookUrlMasked(String(merged.alerts.webhookUrlMasked ?? ''));
    setWebhookInput('');
    setClearWebhook(false);
  };

  const loadSettings = async () => {
    setSettingsLoading(true);
    try {
      const data = await apiJson<{ settings: RuntimeSettings }>('/dsh-runner-watcher/api/settings');
      if (data?.settings) applySettingsForm(data.settings);
    } catch (e: unknown) {
      setSettingsFeedback({ ok: false, text: e instanceof Error ? e.message : '加载配置失败' });
    } finally {
      setSettingsLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    if (tab === 'registry') void loadRegistry();
    else void loadSettings();
  }, [open, tab]);

  if (!open) return null;

  const handleAddRunner = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (adding) return;
    const trimmedPath = pathVal.trim();
    if (!trimmedPath) {
      setRegFeedback({ ok: false, text: '请填写 Runner 安装路径（包含 .runner 的目录）' });
      return;
    }
    const body: Record<string, unknown> = { kind, path: trimmedPath };
    if (kind === 'ssh' || kind === 'docker') {
      if (hostVal.trim()) body.host = hostVal.trim();
    }
    if (kind === 'ssh') {
      if (userVal.trim()) body.user = userVal.trim();
      const portNum = Number(portVal.trim());
      if (portVal.trim() && Number.isFinite(portNum) && portNum > 0) body.port = portNum;
      if (identityFileVal.trim()) body.identityFile = identityFileVal.trim();
      if (wslDistroVal.trim()) body.wslDistro = wslDistroVal.trim();
    }
    if (kind === 'wsl' && distroVal.trim()) body.distro = distroVal.trim();
    if (kind === 'docker' && containerVal.trim()) body.container = containerVal.trim();
    if (labelVal.trim()) body.label = labelVal.trim();
    if (bindTarget?.id) body.bindRunnerId = bindTarget.id;

    setAdding(true);
    setRegFeedback(null);
    try {
      const res = await apiJson<{ ok: boolean; created?: boolean; probed?: boolean; runner?: RunnerInfo }>(
        '/dsh-runner-watcher/api/registry/add',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        },
      );
      const name = res.runner?.label || bindTarget?.label || trimmedPath;
      setRegFeedback({
        ok: true,
        text: bindTarget?.id
          ? `已将探针绑定到 ${name}`
          : res.created
            ? `已接入 Runner：${name}`
            : `已更新 Runner：${name}`,
      });
      setPathVal('');
      setLabelVal('');
      if (bindTarget?.id) onClearBindTarget();
      await loadRegistry();
      onChanged();
    } catch (err: unknown) {
      setRegFeedback({ ok: false, text: err instanceof Error ? err.message : '接入 Runner 失败' });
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
      const transports = discTransports
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const extraPaths = discExtraPaths
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const payload: Record<string, unknown> = { adopt: false };
      if (transports.length > 0) payload.transports = transports;
      if (extraPaths.length > 0) payload.extraPaths = extraPaths;

      const res = await apiJson<DiscoverResponse>('/dsh-runner-watcher/api/registry/discover', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const foundCount = res.candidates?.length ?? 0;
      const pendingCount = res.association?.pending?.length ?? 0;
      const linkedCount = res.association?.linked?.length ?? 0;
      const errCount = res.errors?.length ?? 0;
      setDiscSummary(
        `发现 ${foundCount} 个安装 · 已关联 ${linkedCount} · 待接入 ${pendingCount}${errCount ? ` · 错误 ${errCount}` : ''}`,
      );
      await loadRegistry();
      onChanged();
    } catch (err: unknown) {
      setRegFeedback({ ok: false, text: err instanceof Error ? err.message : '自动发现失败' });
    } finally {
      setDiscovering(false);
    }
  };

  const handleAdopt = async (selectors?: string[]) => {
    if (adopting) return;
    setAdopting(true);
    setRegFeedback(null);
    try {
      const res = await apiJson<{ ok: boolean; adopted?: RunnerInfo[] }>(
        '/dsh-runner-watcher/api/registry/adopt',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(selectors ? { selectors } : {}),
        },
      );
      const count = res.adopted?.length ?? 0;
      setRegFeedback({ ok: true, text: count > 0 ? `已接入 ${count} 个待确认 Runner` : '没有可接入的候选项' });
      await loadRegistry();
      onChanged();
    } catch (err: unknown) {
      setRegFeedback({ ok: false, text: err instanceof Error ? err.message : '接入候选项失败' });
    } finally {
      setAdopting(false);
    }
  };

  const handleRemove = async (selector: string) => {
    setRegFeedback(null);
    try {
      const res = await apiJson<{ ok: boolean; removed?: { label?: string; id?: string } }>(
        '/dsh-runner-watcher/api/registry/remove',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ selector }),
        },
      );
      setRegFeedback({ ok: true, text: `已移除 ${res.removed?.label || selector}` });
      await loadRegistry();
      onChanged();
    } catch (err: unknown) {
      setRegFeedback({ ok: false, text: err instanceof Error ? err.message : '移除 Runner 失败' });
    }
  };

  const handleSaveSettings = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (settingsSaving) return;
    setSettingsSaving(true);
    setSettingsFeedback(null);
    try {
      const pinnedRepos = pinnedText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const selfHostedLabelPatterns = labelPatternsText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const hostGroupRules = rules
        .map((r) => ({ match: r.match.trim(), group: r.group.trim() }))
        .filter((r) => r.match && r.group);

      const alertsPatch: Record<string, unknown> = {
        queueStuckMin: Number(queueStuckMin),
        hungJobMultiplier: Number(hungJobMultiplier),
        workDirMaxGb: Number(workDirMaxGb),
        restartSpikeThreshold: Number(restartSpikeThreshold),
      };
      if (clearWebhook) {
        alertsPatch.webhookUrl = '';
      } else if (webhookInput.trim()) {
        alertsPatch.webhookUrl = webhookInput.trim();
      }

      const res = await apiJson<{ ok: boolean; settings?: RuntimeSettings }>(
        '/dsh-runner-watcher/api/settings',
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            pinnedRepos,
            hostGroupRules,
            selfHostedLabelPatterns,
            alerts: alertsPatch,
          }),
        },
      );
      if (res.settings) applySettingsForm(res.settings);
      setSettingsFeedback({ ok: true, text: '配置已保存并热生效' });
      onChanged();
    } catch (err: unknown) {
      setSettingsFeedback({ ok: false, text: err instanceof Error ? err.message : '保存配置失败' });
    } finally {
      setSettingsSaving(false);
    }
  };

  return h(
    'div',
    {
      className: 'rw-drawer-backdrop',
      role: 'dialog',
      'aria-modal': true,
      'aria-label': 'Runner 接入与配置',
      onClick: (e: ReactMouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) onClose();
      },
    },
    h(
      'div',
      { className: 'rw-drawer', 'data-testid': 'rw-ops-drawer' },
      h(
        'div',
        { className: 'rw-drawer-head' },
        h(
          'div',
          { className: 'rw-drawer-title' },
          h(IconSettings, { size: 14 }),
          'Runner 接入与配置',
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'rw-btn rw-btn-xs rw-btn-icon',
            onClick: onClose,
            title: '关闭',
            'aria-label': '关闭接入与配置面板',
          },
          h(IconX, { size: 12 }),
        ),
      ),
      h(
        'div',
        { className: 'rw-drawer-tabs', role: 'tablist' },
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            'aria-selected': tab === 'registry',
            className: `rw-drawer-tab ${tab === 'registry' ? 'rw-on' : ''}`,
            onClick: () => setTab('registry'),
          },
          '接入 / 发现',
        ),
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            'aria-selected': tab === 'settings',
            className: `rw-drawer-tab ${tab === 'settings' ? 'rw-on' : ''}`,
            onClick: () => setTab('settings'),
          },
          '配置与告警',
        ),
      ),
      tab === 'registry'
        ? h(
            'div',
            { className: 'rw-drawer-body' },
            regFeedback &&
              h('div', { className: regFeedback.ok ? 'rw-ok-banner' : 'rw-err-banner' }, regFeedback.text),

            // 1) 添加 / 绑定探针表单
            h(
              'form',
              { className: 'rw-panel-box', onSubmit: handleAddRunner },
              h(
                'div',
                { className: 'rw-panel-title' },
                h('span', null, bindTarget ? '绑定本地 / SSH 探针' : '手动接入 Runner'),
              ),
              bindTarget &&
                h(
                  'div',
                  { className: 'rw-bind-banner', 'data-testid': 'rw-bind-banner' },
                  h(
                    'span',
                    { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', minWidth: 0 } },
                    h(IconLink, { size: 12 }),
                    `目标：${bindTarget.label}`,
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'rw-btn rw-btn-xs',
                      onClick: onClearBindTarget,
                    },
                    '取消绑定',
                  ),
                ),
              h(
                'div',
                { className: 'rw-form-grid' },
                h(
                  'label',
                  { className: 'rw-field' },
                  h('span', { className: 'rw-field-label' }, '传输方式'),
                  h(
                    'select',
                    {
                      className: 'rw-select',
                      value: kind,
                      onChange: (e: ChangeEvent<HTMLSelectElement>) => setKind(e.target.value as 'local' | 'ssh' | 'wsl' | 'docker'),
                    },
                    h('option', { value: 'ssh' }, 'SSH 远程'),
                    h('option', { value: 'local' }, '本机 Local'),
                    h('option', { value: 'wsl' }, 'WSL 发行版'),
                    h('option', { value: 'docker' }, 'Docker 容器'),
                  ),
                ),
                h(
                  'label',
                  { className: 'rw-field' },
                  h('span', { className: 'rw-field-label' }, '显示名称（可选）'),
                  h('input', {
                    className: 'rw-input',
                    type: 'text',
                    value: labelVal,
                    placeholder: bindTarget?.label || '默认取 .runner 名称',
                    onChange: (e: ChangeEvent<HTMLInputElement>) => setLabelVal(e.target.value),
                  }),
                ),
                h(
                  'label',
                  { className: 'rw-field rw-field-full' },
                  h('span', { className: 'rw-field-label' }, '安装路径（含 .runner 目录）'),
                  h('input', {
                    className: 'rw-input',
                    type: 'text',
                    value: pathVal,
                    placeholder: '/opt/actions-runner',
                    onChange: (e: ChangeEvent<HTMLInputElement>) => setPathVal(e.target.value),
                  }),
                ),
                (kind === 'ssh' || kind === 'docker') &&
                  h(
                    'label',
                    { className: 'rw-field' },
                    h('span', { className: 'rw-field-label' }, kind === 'docker' ? 'SSH 主机（可选）' : 'SSH 主机'),
                    h('input', {
                      className: 'rw-input',
                      type: 'text',
                      value: hostVal,
                      placeholder: 'build-01',
                      onChange: (e: ChangeEvent<HTMLInputElement>) => setHostVal(e.target.value),
                    }),
                  ),
                kind === 'ssh' &&
                  h(
                    'label',
                    { className: 'rw-field' },
                    h('span', { className: 'rw-field-label' }, 'SSH 用户'),
                    h('input', {
                      className: 'rw-input',
                      type: 'text',
                      value: userVal,
                      placeholder: 'ubuntu',
                      onChange: (e: ChangeEvent<HTMLInputElement>) => setUserVal(e.target.value),
                    }),
                  ),
                kind === 'ssh' &&
                  h(
                    'label',
                    { className: 'rw-field' },
                    h('span', { className: 'rw-field-label' }, 'SSH 端口'),
                    h('input', {
                      className: 'rw-input',
                      type: 'number',
                      value: portVal,
                      placeholder: '22',
                      onChange: (e: ChangeEvent<HTMLInputElement>) => setPortVal(e.target.value),
                    }),
                  ),
                kind === 'ssh' &&
                  h(
                    'label',
                    { className: 'rw-field' },
                    h('span', { className: 'rw-field-label' }, '远程 WSL（可选）'),
                    h('input', {
                      className: 'rw-input',
                      type: 'text',
                      value: wslDistroVal,
                      placeholder: 'Ubuntu',
                      onChange: (e: ChangeEvent<HTMLInputElement>) => setWslDistroVal(e.target.value),
                    }),
                  ),
                kind === 'ssh' &&
                  h(
                    'label',
                    { className: 'rw-field rw-field-full' },
                    h('span', { className: 'rw-field-label' }, 'SSH 私钥路径（可选）'),
                    h('input', {
                      className: 'rw-input',
                      type: 'text',
                      value: identityFileVal,
                      placeholder: '~/.ssh/id_ed25519',
                      onChange: (e: ChangeEvent<HTMLInputElement>) => setIdentityFileVal(e.target.value),
                    }),
                  ),
                kind === 'wsl' &&
                  h(
                    'label',
                    { className: 'rw-field rw-field-full' },
                    h('span', { className: 'rw-field-label' }, 'WSL 发行版'),
                    h('input', {
                      className: 'rw-input',
                      type: 'text',
                      value: distroVal,
                      placeholder: 'Ubuntu',
                      onChange: (e: ChangeEvent<HTMLInputElement>) => setDistroVal(e.target.value),
                    }),
                  ),
                kind === 'docker' &&
                  h(
                    'label',
                    { className: 'rw-field' },
                    h('span', { className: 'rw-field-label' }, '容器名 / ID'),
                    h('input', {
                      className: 'rw-input',
                      type: 'text',
                      value: containerVal,
                      placeholder: 'actions-runner-1',
                      onChange: (e: ChangeEvent<HTMLInputElement>) => setContainerVal(e.target.value),
                    }),
                  ),
              ),
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'flex-end', gap: '6px' } },
                h(
                  'button',
                  { type: 'submit', className: 'rw-btn rw-btn-primary', disabled: adding },
                  bindTarget ? h(IconLink, { size: 12 }) : h(IconPlus, { size: 12 }),
                  adding ? '提交中…' : bindTarget ? '确认绑定探针' : '接入 Runner',
                ),
              ),
            ),

            // 2) 自动发现与待确认列表
            h(
              'div',
              { className: 'rw-panel-box' },
              h(
                'div',
                { className: 'rw-panel-title' },
                h('span', null, '自动发现'),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'rw-btn rw-btn-xs',
                    disabled: discovering,
                    onClick: handleDiscover,
                  },
                  h(IconScan, { size: 11 }),
                  discovering ? '扫描中…' : '开始扫描',
                ),
              ),
              h(
                'div',
                { className: 'rw-form-grid' },
                h(
                  'label',
                  { className: 'rw-field rw-field-full' },
                  h('span', { className: 'rw-field-label' }, '扫描主机（逗号分隔，留空默认扫描）'),
                  h('input', {
                    className: 'rw-input',
                    type: 'text',
                    value: discTransports,
                    placeholder: 'local, ssh:ci@build-01',
                    onChange: (e: ChangeEvent<HTMLInputElement>) => setDiscTransports(e.target.value),
                  }),
                ),
                h(
                  'label',
                  { className: 'rw-field rw-field-full' },
                  h('span', { className: 'rw-field-label' }, '额外目录（可选，逗号分隔）'),
                  h('input', {
                    className: 'rw-input',
                    type: 'text',
                    value: discExtraPaths,
                    placeholder: '/srv/runners/*',
                    onChange: (e: ChangeEvent<HTMLInputElement>) => setDiscExtraPaths(e.target.value),
                  }),
                ),
              ),
              discSummary && h('div', { className: 'rw-note-banner' }, discSummary),
              pending.length > 0 &&
                h(
                  'div',
                  { className: 'rw-reg-list' },
                  h(
                    'div',
                    { className: 'rw-panel-title' },
                    h('span', null, `待接入候选项（${pending.length}）`),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'rw-btn rw-btn-xs rw-btn-primary',
                        disabled: adopting,
                        onClick: () => handleAdopt(),
                      },
                      adopting ? '接入中…' : '全部接入',
                    ),
                  ),
                  pending.map((p) =>
                    h(
                      'div',
                      { key: p.id, className: 'rw-reg-row' },
                      h(
                        'div',
                        { className: 'rw-reg-info' },
                        h('span', { className: 'rw-reg-name' }, p.label || p.identity?.agentName || p.id),
                        h('span', { className: 'rw-reg-sub', title: p.path || '' }, `${p.transport?.kind || 'local'} · ${p.path || '-'}`),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'rw-btn rw-btn-xs',
                          disabled: adopting,
                          onClick: () => handleAdopt([p.id]),
                        },
                        '接入',
                      ),
                    ),
                  ),
                ),
            ),

            // 3) 已注册 Runner 列表与移除
            h(
              'div',
              { className: 'rw-panel-box' },
              h(
                'div',
                { className: 'rw-panel-title' },
                h('span', null, `已注册 Runner（${regRunners.length}）`),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'rw-btn rw-btn-xs rw-btn-icon',
                    disabled: regLoading,
                    onClick: () => void loadRegistry(),
                    title: '刷新注册表',
                  },
                  h(IconRefresh, { size: 11 }),
                ),
              ),
              regRunners.length === 0
                ? h('div', { className: 'rw-empty' }, regLoading ? '加载中…' : '注册表暂无已接入 Runner')
                : h(
                    'div',
                    { className: 'rw-reg-list' },
                    regRunners.map((r) =>
                      h(
                        'div',
                        { key: r.id, className: 'rw-reg-row' },
                        h(
                          'div',
                          { className: 'rw-reg-info' },
                          h('span', { className: 'rw-reg-name', title: r.label }, r.label),
                          h(
                            'span',
                            { className: 'rw-reg-sub', title: r.transport?.path || '' },
                            `${describeTransport(r)}${r.transport?.path ? ` · ${r.transport.path}` : ''}`,
                          ),
                        ),
                        h(ConfirmActionButton, {
                          label: '移除',
                          confirmLabel: '确认移除',
                          icon: h(IconTrash, { size: 11 }),
                          variant: 'danger',
                          size: 'xs',
                          testId: `rw-reg-remove-${r.id}`,
                          onConfirm: () => handleRemove(r.id),
                        }),
                      ),
                    ),
                  ),
            ),
          )
        : h(
            'form',
            { className: 'rw-drawer-body', onSubmit: handleSaveSettings },
            settingsFeedback &&
              h('div', { className: settingsFeedback.ok ? 'rw-ok-banner' : 'rw-err-banner' }, settingsFeedback.text),
            settingsLoading && h('div', { className: 'rw-note-banner' }, '正在加载当前配置…'),

            h(
              'div',
              { className: 'rw-panel-box' },
              h('div', { className: 'rw-panel-title' }, '监控仓库与分组规则'),
              h(
                'label',
                { className: 'rw-field' },
                h('span', { className: 'rw-field-label' }, '置顶监控仓库（pinnedRepos，每行一个 owner/repo）'),
                h('textarea', {
                  className: 'rw-textarea',
                  value: pinnedText,
                  placeholder: 'acme/api\nacme/web',
                  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => setPinnedText(e.target.value),
                }),
              ),
              h(
                'div',
                { className: 'rw-field' },
                h(
                  'div',
                  { className: 'rw-panel-title' },
                  h('span', { className: 'rw-field-label' }, '主机分组规则（match -> group）'),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'rw-btn rw-btn-xs',
                      onClick: () => setRules((prev) => [...prev, { match: '', group: '' }]),
                    },
                    h(IconPlus, { size: 11 }),
                    '添加规则',
                  ),
                ),
                rules.length === 0
                  ? h('div', { className: 'rw-note-banner' }, '未配置自定义分组规则，将按默认主机特征自动分组。')
                  : rules.map((rule, idx) =>
                      h(
                        'div',
                        { key: idx, className: 'rw-rule-row' },
                        h('input', {
                          className: 'rw-input',
                          type: 'text',
                          value: rule.match,
                          placeholder: '匹配关键词/正则',
                          'aria-label': `分组匹配规则 ${idx + 1}`,
                          onChange: (e: ChangeEvent<HTMLInputElement>) => {
                            const val = e.target.value;
                            setRules((prev) => prev.map((item, i) => (i === idx ? { ...item, match: val } : item)));
                          },
                        }),
                        h('input', {
                          className: 'rw-input',
                          type: 'text',
                          value: rule.group,
                          placeholder: '分组名称',
                          'aria-label': `分组名称 ${idx + 1}`,
                          onChange: (e: ChangeEvent<HTMLInputElement>) => {
                            const val = e.target.value;
                            setRules((prev) => prev.map((item, i) => (i === idx ? { ...item, group: val } : item)));
                          },
                        }),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'rw-btn rw-btn-xs rw-btn-icon rw-btn-danger',
                            title: '删除规则',
                            onClick: () => setRules((prev) => prev.filter((_, i) => i !== idx)),
                          },
                          h(IconX, { size: 11 }),
                        ),
                      ),
                    ),
              ),
              h(
                'label',
                { className: 'rw-field' },
                h('span', { className: 'rw-field-label' }, '自托管标签模式（selfHostedLabelPatterns，每行一个）'),
                h('textarea', {
                  className: 'rw-textarea',
                  value: labelPatternsText,
                  placeholder: 'gpu-*\nprod-runner',
                  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => setLabelPatternsText(e.target.value),
                }),
              ),
            ),

            h(
              'div',
              { className: 'rw-panel-box' },
              h('div', { className: 'rw-panel-title' }, '告警阈值与 Webhook'),
              h(
                'div',
                { className: 'rw-form-grid' },
                h(
                  'label',
                  { className: 'rw-field' },
                  h('span', { className: 'rw-field-label' }, '排队超时（分钟）'),
                  h('input', {
                    className: 'rw-input',
                    type: 'number',
                    min: 1,
                    step: 1,
                    value: queueStuckMin,
                    onChange: (e: ChangeEvent<HTMLInputElement>) => setQueueStuckMin(e.target.value),
                  }),
                ),
                h(
                  'label',
                  { className: 'rw-field' },
                  h('span', { className: 'rw-field-label' }, '卡死倍率（× P95）'),
                  h('input', {
                    className: 'rw-input',
                    type: 'number',
                    min: 1,
                    step: 0.5,
                    value: hungJobMultiplier,
                    onChange: (e: ChangeEvent<HTMLInputElement>) => setHungJobMultiplier(e.target.value),
                  }),
                ),
                h(
                  'label',
                  { className: 'rw-field' },
                  h('span', { className: 'rw-field-label' }, '_work 上限（GB）'),
                  h('input', {
                    className: 'rw-input',
                    type: 'number',
                    min: 1,
                    step: 1,
                    value: workDirMaxGb,
                    onChange: (e: ChangeEvent<HTMLInputElement>) => setWorkDirMaxGb(e.target.value),
                  }),
                ),
                h(
                  'label',
                  { className: 'rw-field' },
                  h('span', { className: 'rw-field-label' }, '重启飙升阈值（次）'),
                  h('input', {
                    className: 'rw-input',
                    type: 'number',
                    min: 1,
                    step: 1,
                    value: restartSpikeThreshold,
                    onChange: (e: ChangeEvent<HTMLInputElement>) => setRestartSpikeThreshold(e.target.value),
                  }),
                ),
                h(
                  'div',
                  { className: 'rw-field rw-field-full' },
                  h('span', { className: 'rw-field-label' }, 'Webhook URL（仅支持 HTTPS 或本机回环）'),
                  h(
                    'div',
                    { className: 'rw-webhook-status', 'data-testid': 'rw-webhook-status' },
                    h(
                      'span',
                      null,
                      webhookConfigured
                        ? `当前已配置：${webhookUrlMasked || '已隐藏'}`
                        : '当前未配置 Webhook',
                    ),
                    webhookConfigured &&
                      h(
                        'label',
                        { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
                        h('input', {
                          type: 'checkbox',
                          checked: clearWebhook,
                          onChange: (e: ChangeEvent<HTMLInputElement>) => setClearWebhook(e.target.checked),
                        }),
                        '清空 Webhook',
                      ),
                  ),
                  h('input', {
                    className: 'rw-input',
                    type: 'url',
                    value: webhookInput,
                    disabled: clearWebhook,
                    placeholder: webhookConfigured ? '留空保持原配置，或输入新 https://...' : 'https://hooks.example.com/...',
                    onChange: (e: ChangeEvent<HTMLInputElement>) => setWebhookInput(e.target.value),
                  }),
                ),
              ),
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'flex-end', gap: '6px' } },
                h(
                  'button',
                  {
                    type: 'submit',
                    className: 'rw-btn rw-btn-primary',
                    disabled: settingsSaving || settingsLoading,
                    'data-testid': 'rw-settings-save',
                  },
                  settingsSaving ? '保存中…' : '保存配置',
                ),
              ),
            ),
          ),
    ),
  );
}
