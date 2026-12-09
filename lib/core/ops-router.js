/**
 * HTTP API router for Batch 3 operational endpoints under
 * `/dsh-runner-watcher/api/*`.
 *
 * Callers (`lib/index.js`) enforce `auth: 'required'`, `isLoopback(req)`, and
 * `validatePeer(peer)` before delegating to this router.
 *
 * @module dsh-runner-watcher/core/ops-router
 */

const OPS_ROUTES = new Set([
  'api/settings',
  'api/alerts',
  'api/alerts/clear',
  'api/actions/cancel',
  'api/actions/rerun',
  'api/runners/logs',
  'api/runners/restart',
  'api/runners/clean-work',
  'api/runners/troubleshoot',
  'api/registry/add',
  'api/registry/remove',
  'api/registry/discover',
  'api/registry/adopt',
]);

function isGetLike(method) {
  return method === 'GET' || method === 'HEAD';
}

/**
 * Create the Batch 3 ops HTTP router.
 */
export function createOpsRouter({
  settingsStore,
  alertsEngine,
  ops,
  getSession,
  sendJson,
  readJsonBody,
}) {
  return {
    matches(route) {
      return OPS_ROUTES.has(route);
    },

    /**
     * Dispatch one ops API request. Returns `true` if the route was handled,
     * `false` if the route does not belong to this router.
     */
    async handle({ route, method, url, req, res }) {
      if (!OPS_ROUTES.has(route)) return false;

      try {
        // ── Settings ─────────────────────────────────────────────────────────
        if (route === 'api/settings') {
          if (isGetLike(method)) {
            await settingsStore.load();
            sendJson(res, 200, { settings: settingsStore.getPublic() });
            return true;
          }
          if (method === 'PATCH') {
            const payload = await readJsonBody(req);
            const { publicSettings } = await settingsStore.update(payload);
            sendJson(res, 200, { ok: true, settings: publicSettings });
            return true;
          }
          sendJson(res, 405, { error: 'method not allowed' }, { allow: 'GET, HEAD, PATCH' });
          return true;
        }

        // ── Alerts ───────────────────────────────────────────────────────────
        if (route === 'api/alerts') {
          if (!isGetLike(method)) {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'GET, HEAD' });
            return true;
          }
          await alertsEngine.load();
          sendJson(res, 200, { alerts: alertsEngine.getAlerts() });
          return true;
        }

        if (route === 'api/alerts/clear') {
          if (method !== 'POST') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
            return true;
          }
          await alertsEngine.clear();
          sendJson(res, 200, { ok: true });
          return true;
        }

        // ── GitHub Actions Controls ──────────────────────────────────────────
        if (route === 'api/actions/cancel') {
          if (method !== 'POST') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
            return true;
          }
          const payload = await readJsonBody(req);
          const result = await ops.cancelWorkflowRun(payload);
          sendJson(res, 200, result);
          return true;
        }

        if (route === 'api/actions/rerun') {
          if (method !== 'POST') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
            return true;
          }
          const payload = await readJsonBody(req);
          const result = await ops.rerunWorkflowRun(payload);
          sendJson(res, 200, result);
          return true;
        }

        // ── Self-Hosted Runner Ops ───────────────────────────────────────────
        if (route === 'api/runners/logs') {
          if (!isGetLike(method)) {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'GET, HEAD' });
            return true;
          }
          const s = await getSession();
          const result = await ops.readRunnerLogs(s, {
            id: url.searchParams.get('id'),
            lines: url.searchParams.get('lines'),
          });
          sendJson(res, 200, result);
          return true;
        }

        if (route === 'api/runners/restart') {
          if (method !== 'POST') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
            return true;
          }
          const payload = await readJsonBody(req);
          const s = await getSession();
          const result = await ops.restartRunner(s, payload);
          sendJson(res, 200, result);
          return true;
        }

        if (route === 'api/runners/clean-work') {
          if (method !== 'POST') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
            return true;
          }
          const payload = await readJsonBody(req);
          const s = await getSession();
          const result = await ops.cleanRunnerWorkDir(s, payload);
          sendJson(res, 200, result);
          return true;
        }

        if (route === 'api/runners/troubleshoot') {
          if (!isGetLike(method)) {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'GET, HEAD' });
            return true;
          }
          const s = await getSession();
          const result = await ops.buildTroubleshootSummary(s, {
            id: url.searchParams.get('id'),
            runId: url.searchParams.get('runId'),
          });
          sendJson(res, 200, result);
          return true;
        }

        // ── UI Registry CRUD ─────────────────────────────────────────────────
        if (route === 'api/registry/add') {
          if (method !== 'POST') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
            return true;
          }
          const payload = await readJsonBody(req);
          const s = await getSession();
          const result = await ops.registryAdd(s, payload);
          sendJson(res, 200, result);
          return true;
        }

        if (route === 'api/registry/remove') {
          if (method !== 'POST') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
            return true;
          }
          const payload = await readJsonBody(req);
          const s = await getSession();
          const result = await ops.registryRemove(s, payload);
          sendJson(res, 200, result);
          return true;
        }

        if (route === 'api/registry/discover') {
          if (method !== 'POST') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
            return true;
          }
          const payload = await readJsonBody(req);
          const s = await getSession();
          const result = await ops.registryDiscover(s, payload);
          sendJson(res, 200, result);
          return true;
        }

        if (route === 'api/registry/adopt') {
          if (method !== 'POST') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
            return true;
          }
          const payload = await readJsonBody(req);
          const s = await getSession();
          const result = await ops.registryAdopt(s, payload);
          sendJson(res, 200, result);
          return true;
        }

        return false;
      } catch (error) {
        const rawStatus = Number(error?.status);
        const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
        sendJson(res, status, { error: String(error?.message ?? error) });
        return true;
      }
    },
  };
}
