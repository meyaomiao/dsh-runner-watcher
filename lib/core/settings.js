/**
 * Persistent runtime settings store (`<dataDir>/settings.json`) merged over
 * static plugin config, with strict input validation, SSRF protection for
 * alert webhook URLs, and public secret redaction.
 *
 * @module dsh-runner-watcher/core/settings
 */

import fs from 'node:fs/promises';
import path from 'node:path';

export const REPO_FULL_NAME_RE = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;

export const DEFAULT_RUNTIME_SETTINGS = Object.freeze({
  pinnedRepos: [],
  hostGroupRules: [],
  selfHostedLabelPatterns: [],
  alerts: Object.freeze({
    queueStuckMin: 5,
    hungJobMultiplier: 2,
    workDirMaxGb: 20,
    restartSpikeThreshold: 3,
    webhookUrl: '',
  }),
});

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
const BLOCKED_REMOTE_HOSTS = new Set([
  '0.0.0.0',
  '::',
  '[::]',
  '169.254.169.254',
  'metadata.google.internal',
  'metadata.goog',
]);

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

/** Validate `owner/repo` string (rejects traversal segments `.` / `..`). */
export function isValidRepoFullName(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!REPO_FULL_NAME_RE.test(trimmed)) return false;
  const [owner, repo] = trimmed.split('/');
  if (!owner || !repo || owner === '.' || owner === '..' || repo === '.' || repo === '..') return false;
  return true;
}

function validateOptionalRegex(raw, fieldName) {
  if (raw.startsWith('/') && raw.lastIndexOf('/') > 0) {
    const last = raw.lastIndexOf('/');
    const body = raw.slice(1, last);
    const flags = raw.slice(last + 1);
    try {
      // eslint-disable-next-line no-new
      new RegExp(body, flags || 'i');
    } catch {
      throw httpError(400, `${fieldName} contains an invalid regular expression: ${raw}`);
    }
  }
}

/**
 * Validate a webhook URL with strict SSRF protection:
 * - empty string clears the webhook
 * - `https://...` allowed (except link-local metadata / unspecified hosts)
 * - `http://...` allowed ONLY for loopback (`127.0.0.1`, `localhost`, `[::1]`)
 * - all other schemes and non-loopback `http://` targets are rejected with 400
 */
export function validateWebhookUrl(raw) {
  if (raw === '' || raw === null || raw === undefined) return '';
  if (typeof raw !== 'string') {
    throw httpError(400, 'alerts.webhookUrl must be a string');
  }
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > 2048) {
    throw httpError(400, 'alerts.webhookUrl exceeds maximum length (2048)');
  }
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) {
    throw httpError(400, 'alerts.webhookUrl contains control characters');
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw httpError(400, 'alerts.webhookUrl must be a valid URL');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw httpError(400, `alerts.webhookUrl protocol "${parsed.protocol}" is not allowed; use https://`);
  }

  const host = parsed.hostname.toLowerCase();
  if (!host) {
    throw httpError(400, 'alerts.webhookUrl must include a hostname');
  }

  if (parsed.protocol === 'http:') {
    if (!LOOPBACK_HOSTS.has(host)) {
      throw httpError(
        400,
        'alerts.webhookUrl with http:// is restricted to loopback (127.0.0.1, localhost, [::1]); use https:// for remote URLs',
      );
    }
    return trimmed;
  }

  // https: still reject cloud metadata / link-local / unspecified hosts.
  if (BLOCKED_REMOTE_HOSTS.has(host) || host.startsWith('169.254.') || host.startsWith('[fe80:')) {
    throw httpError(400, `alerts.webhookUrl host "${host}" is blocked by SSRF guard`);
  }
  return trimmed;
}

/** Redact path, query, fragment, and userinfo from a webhook URL for UI display. */
export function maskWebhookUrl(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return `${parsed.protocol}//${parsed.host}/***`;
  } catch {
    return '***';
  }
}

/** Return a safe public copy of settings that never leaks raw webhook secrets. */
export function toPublicSettings(settings) {
  const src = isPlainObject(settings) ? settings : {};
  const alerts = isPlainObject(src.alerts) ? src.alerts : {};
  const rawWebhook = String(alerts.webhookUrl ?? '').trim();
  return {
    pinnedRepos: Array.isArray(src.pinnedRepos) ? [...src.pinnedRepos] : [],
    hostGroupRules: Array.isArray(src.hostGroupRules)
      ? src.hostGroupRules.map((r) => ({ match: String(r.match), group: String(r.group) }))
      : [],
    selfHostedLabelPatterns: Array.isArray(src.selfHostedLabelPatterns) ? [...src.selfHostedLabelPatterns] : [],
    alerts: {
      queueStuckMin: alerts.queueStuckMin ?? DEFAULT_RUNTIME_SETTINGS.alerts.queueStuckMin,
      hungJobMultiplier: alerts.hungJobMultiplier ?? DEFAULT_RUNTIME_SETTINGS.alerts.hungJobMultiplier,
      workDirMaxGb: alerts.workDirMaxGb ?? DEFAULT_RUNTIME_SETTINGS.alerts.workDirMaxGb,
      restartSpikeThreshold: alerts.restartSpikeThreshold ?? DEFAULT_RUNTIME_SETTINGS.alerts.restartSpikeThreshold,
      webhookUrl: undefined,
      webhookConfigured: rawWebhook.length > 0,
      webhookUrlMasked: maskWebhookUrl(rawWebhook),
    },
  };
}

/** Validate a partial `PATCH /api/settings` payload and return normalized updates. */
export function validateSettingsPatch(patch) {
  if (!isPlainObject(patch)) {
    throw httpError(400, 'settings payload must be a JSON object');
  }
  const out = {};

  if (patch.pinnedRepos !== undefined) {
    if (!Array.isArray(patch.pinnedRepos)) {
      throw httpError(400, 'pinnedRepos must be an array of "owner/repo" strings');
    }
    if (patch.pinnedRepos.length > 100) {
      throw httpError(400, 'pinnedRepos exceeds maximum of 100 entries');
    }
    const seen = new Set();
    const list = [];
    for (const item of patch.pinnedRepos) {
      if (typeof item !== 'string') {
        throw httpError(400, 'pinnedRepos entries must be strings');
      }
      const trimmed = item.trim();
      if (!trimmed) continue;
      if (!isValidRepoFullName(trimmed)) {
        throw httpError(400, `invalid repository in pinnedRepos: "${trimmed}" (expected owner/repo)`);
      }
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(trimmed);
      }
    }
    out.pinnedRepos = list;
  }

  if (patch.hostGroupRules !== undefined) {
    if (!Array.isArray(patch.hostGroupRules)) {
      throw httpError(400, 'hostGroupRules must be an array of { match, group } objects');
    }
    if (patch.hostGroupRules.length > 100) {
      throw httpError(400, 'hostGroupRules exceeds maximum of 100 rules');
    }
    const rules = [];
    for (const rule of patch.hostGroupRules) {
      if (!isPlainObject(rule)) {
        throw httpError(400, 'each hostGroupRules entry must be an object with match and group');
      }
      const match = typeof rule.match === 'string' ? rule.match.trim() : '';
      const group = typeof rule.group === 'string' ? rule.group.trim() : '';
      if (!match || !group) {
        throw httpError(400, 'hostGroupRules entries require non-empty "match" and "group" strings');
      }
      if (match.length > 200 || group.length > 100) {
        throw httpError(400, 'hostGroupRules entry exceeds max field length');
      }
      validateOptionalRegex(match, 'hostGroupRules.match');
      rules.push({ match, group });
    }
    out.hostGroupRules = rules;
  }

  if (patch.selfHostedLabelPatterns !== undefined) {
    if (!Array.isArray(patch.selfHostedLabelPatterns)) {
      throw httpError(400, 'selfHostedLabelPatterns must be an array of strings');
    }
    if (patch.selfHostedLabelPatterns.length > 100) {
      throw httpError(400, 'selfHostedLabelPatterns exceeds maximum of 100 entries');
    }
    const seen = new Set();
    const patterns = [];
    for (const item of patch.selfHostedLabelPatterns) {
      if (typeof item !== 'string') {
        throw httpError(400, 'selfHostedLabelPatterns entries must be strings');
      }
      const trimmed = item.trim();
      if (!trimmed) continue;
      if (trimmed.length > 200) {
        throw httpError(400, 'selfHostedLabelPatterns entry exceeds max length (200)');
      }
      validateOptionalRegex(trimmed, 'selfHostedLabelPatterns');
      if (!seen.has(trimmed)) {
        seen.add(trimmed);
        patterns.push(trimmed);
      }
    }
    out.selfHostedLabelPatterns = patterns;
  }

  if (patch.alerts !== undefined) {
    if (!isPlainObject(patch.alerts)) {
      throw httpError(400, 'alerts must be an object');
    }
    const a = patch.alerts;
    const alertsOut = {};

    if (a.queueStuckMin !== undefined) {
      if (typeof a.queueStuckMin !== 'number' || !Number.isFinite(a.queueStuckMin) || a.queueStuckMin <= 0 || a.queueStuckMin > 1440) {
        throw httpError(400, 'alerts.queueStuckMin must be a number between 0 (exclusive) and 1440');
      }
      alertsOut.queueStuckMin = a.queueStuckMin;
    }

    if (a.hungJobMultiplier !== undefined) {
      if (typeof a.hungJobMultiplier !== 'number' || !Number.isFinite(a.hungJobMultiplier) || a.hungJobMultiplier < 1 || a.hungJobMultiplier > 20) {
        throw httpError(400, 'alerts.hungJobMultiplier must be a number between 1 and 20');
      }
      alertsOut.hungJobMultiplier = a.hungJobMultiplier;
    }

    if (a.workDirMaxGb !== undefined) {
      if (typeof a.workDirMaxGb !== 'number' || !Number.isFinite(a.workDirMaxGb) || a.workDirMaxGb <= 0 || a.workDirMaxGb > 10_000) {
        throw httpError(400, 'alerts.workDirMaxGb must be a number between 0 (exclusive) and 10000');
      }
      alertsOut.workDirMaxGb = a.workDirMaxGb;
    }

    if (a.restartSpikeThreshold !== undefined) {
      if (
        typeof a.restartSpikeThreshold !== 'number' ||
        !Number.isInteger(a.restartSpikeThreshold) ||
        a.restartSpikeThreshold < 1 ||
        a.restartSpikeThreshold > 1000
      ) {
        throw httpError(400, 'alerts.restartSpikeThreshold must be an integer between 1 and 1000');
      }
      alertsOut.restartSpikeThreshold = a.restartSpikeThreshold;
    }

    if (a.webhookUrl !== undefined) {
      alertsOut.webhookUrl = validateWebhookUrl(a.webhookUrl === null ? '' : a.webhookUrl);
    }

    out.alerts = alertsOut;
  }

  return out;
}

function cloneSettings(s) {
  return {
    pinnedRepos: [...(s.pinnedRepos ?? [])],
    hostGroupRules: (s.hostGroupRules ?? []).map((r) => ({ match: r.match, group: r.group })),
    selfHostedLabelPatterns: [...(s.selfHostedLabelPatterns ?? [])],
    alerts: {
      queueStuckMin: s.alerts?.queueStuckMin ?? DEFAULT_RUNTIME_SETTINGS.alerts.queueStuckMin,
      hungJobMultiplier: s.alerts?.hungJobMultiplier ?? DEFAULT_RUNTIME_SETTINGS.alerts.hungJobMultiplier,
      workDirMaxGb: s.alerts?.workDirMaxGb ?? DEFAULT_RUNTIME_SETTINGS.alerts.workDirMaxGb,
      restartSpikeThreshold: s.alerts?.restartSpikeThreshold ?? DEFAULT_RUNTIME_SETTINGS.alerts.restartSpikeThreshold,
      webhookUrl: s.alerts?.webhookUrl ?? '',
    },
  };
}

function mergeSettings(base, override) {
  const next = cloneSettings(base);
  if (!isPlainObject(override)) return next;
  if (override.pinnedRepos !== undefined) next.pinnedRepos = [...override.pinnedRepos];
  if (override.hostGroupRules !== undefined) {
    next.hostGroupRules = override.hostGroupRules.map((r) => ({ match: r.match, group: r.group }));
  }
  if (override.selfHostedLabelPatterns !== undefined) {
    next.selfHostedLabelPatterns = [...override.selfHostedLabelPatterns];
  }
  if (isPlainObject(override.alerts)) {
    next.alerts = {
      ...next.alerts,
      ...override.alerts,
    };
  }
  return next;
}

function sanitizeConfigLayer(raw) {
  if (!isPlainObject(raw)) return {};
  const candidate = {};
  if (Array.isArray(raw.pinnedRepos)) {
    candidate.pinnedRepos = raw.pinnedRepos
      .map((s) => (typeof s === 'string' ? s.trim() : ''))
      .filter((s) => isValidRepoFullName(s));
  }
  if (Array.isArray(raw.hostGroupRules)) {
    candidate.hostGroupRules = raw.hostGroupRules
      .filter((r) => isPlainObject(r) && typeof r.match === 'string' && typeof r.group === 'string')
      .map((r) => ({ match: r.match.trim(), group: r.group.trim() }))
      .filter((r) => r.match && r.group);
  }
  if (Array.isArray(raw.selfHostedLabelPatterns)) {
    candidate.selfHostedLabelPatterns = raw.selfHostedLabelPatterns
      .map((s) => (typeof s === 'string' ? s.trim() : ''))
      .filter(Boolean);
  }
  if (isPlainObject(raw.alerts)) {
    const a = raw.alerts;
    const alerts = {};
    if (typeof a.queueStuckMin === 'number' && Number.isFinite(a.queueStuckMin) && a.queueStuckMin > 0 && a.queueStuckMin <= 1440) {
      alerts.queueStuckMin = a.queueStuckMin;
    }
    if (typeof a.hungJobMultiplier === 'number' && Number.isFinite(a.hungJobMultiplier) && a.hungJobMultiplier >= 1 && a.hungJobMultiplier <= 20) {
      alerts.hungJobMultiplier = a.hungJobMultiplier;
    }
    if (typeof a.workDirMaxGb === 'number' && Number.isFinite(a.workDirMaxGb) && a.workDirMaxGb > 0 && a.workDirMaxGb <= 10_000) {
      alerts.workDirMaxGb = a.workDirMaxGb;
    }
    if (typeof a.restartSpikeThreshold === 'number' && Number.isInteger(a.restartSpikeThreshold) && a.restartSpikeThreshold >= 1 && a.restartSpikeThreshold <= 1000) {
      alerts.restartSpikeThreshold = a.restartSpikeThreshold;
    }
    if (typeof a.webhookUrl === 'string' && a.webhookUrl.trim()) {
      try {
        alerts.webhookUrl = validateWebhookUrl(a.webhookUrl);
      } catch {
        /* ignore unsafe static config webhook URL instead of crashing startup */
      }
    }
    if (Object.keys(alerts).length) candidate.alerts = alerts;
  }
  return candidate;
}

async function writeJsonAtomic(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  await fs.rename(tmp, file);
}

/**
 * Create a runtime settings store backed by `<dataDir>/settings.json`,
 * initialized with `DEFAULT_RUNTIME_SETTINGS` merged with static plugin `config`.
 */
export function createSettingsStore({ dataDir, config = {}, onUpdate } = {}) {
  const settingsPath = path.join(dataDir, 'settings.json');
  const baseline = mergeSettings(DEFAULT_RUNTIME_SETTINGS, sanitizeConfigLayer(config));
  let current = cloneSettings(baseline);
  let loaded = false;
  let loadPromise = null;

  async function load(force = false) {
    if (loaded && !force) return cloneSettings(current);
    if (loadPromise && !force) return loadPromise;
    loadPromise = (async () => {
      try {
        const text = await fs.readFile(settingsPath, 'utf8');
        const parsed = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
        current = mergeSettings(baseline, sanitizeConfigLayer(parsed));
      } catch {
        current = cloneSettings(baseline);
      }
      loaded = true;
      onUpdate?.(cloneSettings(current));
      return cloneSettings(current);
    })();
    try {
      return await loadPromise;
    } finally {
      loadPromise = null;
    }
  }

  async function update(patch) {
    if (!loaded) await load();
    const validated = validateSettingsPatch(patch);
    current = mergeSettings(current, validated);
    await writeJsonAtomic(settingsPath, current);
    onUpdate?.(cloneSettings(current));
    return {
      settings: cloneSettings(current),
      publicSettings: toPublicSettings(current),
    };
  }

  return {
    settingsPath,
    load,
    get: () => cloneSettings(current),
    getPublic: () => toPublicSettings(current),
    update,
  };
}
