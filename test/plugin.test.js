import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {
  apply,
  name as pluginName,
  inject as pluginInject,
  DASHBOARD_PATH,
  isLoopback,
  validatePeer,
} from '../lib/index.js';

/** Minimal cordis context: enough to capture registrations. */
function createMockCtx() {
  const tools = new Map();
  const routes = [];
  const effects = [];
  const injections = [];
  const ctx = {
    logger: { info: () => {}, warn: () => {}, error: () => {} },
    tools: {
      register(definition) {
        if (tools.has(definition.name)) throw new Error(`duplicate tool ${definition.name}`);
        tools.set(definition.name, definition);
        return () => tools.delete(definition.name);
      },
    },
    effect(fn, label) {
      effects.push({ label, dispose: fn() });
      return () => {};
    },
    inject(deps, callback) {
      injections.push(deps);
      const webCtx = {
        logger: ctx.logger,
        effect: ctx.effect,
        webServer: {
          protocol: 'http:',
          getOrigin: () => 'http://127.0.0.1:3080',
          register(route) {
            routes.push(route);
            return () => {};
          },
        },
      };
      callback(webCtx);
      return {};
    },
  };
  return { ctx, tools, routes, effects, injections };
}

async function withRunnerInstall(fn) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'runner-watcher-plugin-'));
  const install = path.join(root, 'actions-runner');
  await fs.mkdir(path.join(install, '_diag'), { recursive: true });
  await fs.writeFile(
    path.join(install, '.runner'),
    JSON.stringify({ agentId: 7, agentName: 'plugin-runner', gitHubUrl: 'https://github.com/a/b' }),
    'utf8',
  );
  try {
    return await fn({ root, install, dataDir: path.join(root, 'data') });
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

function invokeHandler(handler, { url, method = 'GET', remoteAddress = '127.0.0.1', headers = { host: '127.0.0.1:3080' }, body, peer }) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 0,
      headers: null,
      body: '',
      writeHead(code, hdrs) {
        this.statusCode = code;
        this.headers = hdrs;
      },
      end(chunk) {
        this.body = chunk ?? '';
        resolve(this);
      },
      on() {},
    };
    const req = {
      url,
      method,
      headers,
      socket: remoteAddress == null ? undefined : { remoteAddress },
      ...(body !== undefined ? { body } : {}),
    };
    Promise.resolve(handler(req, res, peer)).catch(reject);
  });
}

test('plugin metadata is well formed', () => {
  assert.equal(pluginName, 'dsh-runner-watcher');
  assert.deepEqual(pluginInject, ['tools']);
  assert.equal(DASHBOARD_PATH, '/dsh-runner-watcher');
});

test('isLoopback and validatePeer enforce DSH 0.2.2/0.2.3 security boundaries', () => {
  assert.equal(isLoopback({ socket: { remoteAddress: '127.0.0.1' } }), true);
  assert.equal(isLoopback({ socket: { remoteAddress: '::1' } }), true);
  assert.equal(isLoopback({ socket: { remoteAddress: '::ffff:127.0.0.1' } }), true);
  assert.equal(isLoopback({ socket: { remoteAddress: '127.0.1.1' } }), true);
  assert.equal(isLoopback({ socket: { remoteAddress: '192.168.1.50' } }), false);
  assert.equal(isLoopback({ socket: { remoteAddress: '::ffff:192.168.1.50' } }), false);
  assert.equal(isLoopback({ socket: { remoteAddress: '' } }), false);
  assert.equal(isLoopback({}), false);

  assert.deepEqual(validatePeer(undefined), { ok: true });
  assert.deepEqual(validatePeer({ principal: { kind: 'owner' }, signal: { aborted: false } }), { ok: true });
  assert.equal(validatePeer({ principal: { kind: 'owner' }, signal: { aborted: true } }).status, 401);
  assert.equal(validatePeer({ principal: { kind: 'guest' }, signal: { aborted: false } }).status, 403);
  assert.equal(validatePeer(null).status, 503);
  assert.equal(validatePeer({}).status, 503);
  assert.equal(validatePeer({ principal: {} }).status, 503);
  assert.equal(validatePeer({ principal: { kind: 'owner' }, signal: { aborted: 'nope' } }).status, 503);
});

test('apply registers the documented tools and dashboard route with auth: required', async () => {
  await withRunnerInstall(async ({ dataDir }) => {
    const { ctx, tools, routes, injections } = createMockCtx();
    apply(ctx, { dataDir, githubLive: false });

    const expected = [
      'runner_watcher_status',
      'runner_watcher_list',
      'runner_watcher_add',
      'runner_watcher_remove',
      'runner_watcher_discover',
      'runner_watcher_adopt',
      'runner_watcher_collect',
      'runner_watcher_analyze',
      'runner_watcher_dashboard',
      'runner_watcher_live',
      'runner_watcher_job_log',
    ];
    for (const tool of expected) assert.ok(tools.has(tool), `missing tool ${tool}`);
    assert.ok(tools.get('runner_watcher_add').parameters.properties.wslDistro, 'add tool exposes wslDistro');

    for (const definition of tools.values()) {
      assert.equal(typeof definition.execute, 'function', `${definition.name} needs execute`);
      assert.equal(typeof definition.description, 'string');
      assert.ok(definition.parameters && definition.parameters.type === 'object');
      assert.ok(definition.output, `${definition.name} needs an output contract`);
      assert.equal(definition.output.schema.type, 'string');
      const rendered = definition.output.render({}, 'x');
      assert.deepEqual(rendered, [{ type: 'text', text: 'x' }]);
      assert.ok(definition.output.presentationMeta({}, 'x').title);
    }

    assert.deepEqual(injections, [['webServer']]);
    assert.equal(routes.length, 1);
    assert.equal(routes[0].kind, 'prefix');
    assert.equal(routes[0].path, DASHBOARD_PATH);
    assert.equal(routes[0].auth, 'required');
  });
});

test('empty registry produces guidance instead of a crash', async () => {
  await withRunnerInstall(async ({ dataDir }) => {
    const { ctx, tools } = createMockCtx();
    apply(ctx, { dataDir, githubLive: false });
    const status = await tools.get('runner_watcher_status').execute({}, {});
    assert.match(status, /No runners registered/);
    assert.match(status, /runner_watcher_add/);
    const list = await tools.get('runner_watcher_list').execute({}, {});
    assert.match(list, /registered: 0/);
  });
});

test('add -> collect -> analyze round trip through the tools', async () => {
  await withRunnerInstall(async ({ dataDir, install }) => {
    const { ctx, tools } = createMockCtx();
    apply(ctx, { dataDir, githubLive: false });

    const added = await tools.get('runner_watcher_add').execute(
      { kind: 'local', path: install },
      {},
    );
    assert.match(added, /Registered rn_/);
    assert.match(added, /plugin-runner/);

    const listed = await tools.get('runner_watcher_list').execute({}, {});
    assert.match(listed, /plugin-runner/);
    assert.match(listed, /addedBy=manual/);

    const collected = await tools.get('runner_watcher_collect').execute({ autoDiscover: false }, {});
    assert.match(collected, /store now holds 0/, 'no jobs exist in the fixture');

    const analyzed = await tools.get('runner_watcher_analyze').execute({ hours: 168 }, {});
    assert.match(analyzed, /No completed jobs/);

    const removed = await tools.get('runner_watcher_remove').execute({ selector: 'plugin-runner' }, {});
    assert.match(removed, /Removed rn_/);
    assert.match(await tools.get('runner_watcher_list').execute({}, {}), /registered: 0/);
  });
});

test('dashboard route enforces loopback + DSH 0.2.3 peer validation and serves all APIs', async () => {
  await withRunnerInstall(async ({ dataDir, install }) => {
    const { ctx, tools, routes } = createMockCtx();
    apply(ctx, { dataDir, refreshSeconds: 0, liveIntervalSec: 0, githubLive: false });
    await tools.get('runner_watcher_add').execute({ kind: 'local', path: install }, {});

    const handler = routes[0].handler;

    // 1) Non-loopback denied with 403
    const remoteDenied = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/status`,
      remoteAddress: '192.168.1.99',
      peer: { principal: { kind: 'owner' }, signal: { aborted: false } },
    });
    assert.equal(remoteDenied.statusCode, 403);

    // 2) DSH 0.2.3 peer checks
    const aborted = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/status`,
      peer: { principal: { kind: 'owner' }, signal: { aborted: true } },
    });
    assert.equal(aborted.statusCode, 401);

    const nonOwner = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/status`,
      peer: { principal: { kind: 'guest' }, signal: { aborted: false } },
    });
    assert.equal(nonOwner.statusCode, 403);

    const malformed = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/status`,
      peer: { bad: true },
    });
    assert.equal(malformed.statusCode, 503);

    // 3) Valid owner peer and undefined loopback peer both succeed
    const ownerPeer = { principal: { kind: 'owner' }, signal: { aborted: false } };
    const html = await invokeHandler(handler, { url: DASHBOARD_PATH, peer: ownerPeer });
    assert.equal(html.statusCode, 200);
    assert.match(html.headers['content-type'], /text\/html/);
    assert.match(html.body, /Runner Watcher/);
    assert.doesNotMatch(html.body, /http-equiv="refresh"/, 'must respect refreshSeconds=0, not hardcode 5');

    const registry = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/registry` });
    assert.equal(registry.statusCode, 200);
    assert.equal(JSON.parse(registry.body).runners.length, 1);

    const status = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/status`, peer: ownerPeer });
    assert.equal(status.statusCode, 200);
    const statusJson = JSON.parse(status.body);
    assert.equal(statusJson.runners.length, 1);
    assert.ok(Array.isArray(statusJson.active_jobs));
    assert.ok(Array.isArray(statusJson.recent_runs));
    assert.ok(Array.isArray(statusJson.alerts));

    const refresh = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/refresh`,
      method: 'POST',
      body: { forceDiscovery: false },
      peer: ownerPeer,
    });
    assert.equal(refresh.statusCode, 200);

    const refreshGetDenied = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/refresh`,
      method: 'GET',
      peer: ownerPeer,
    });
    assert.equal(refreshGetDenied.statusCode, 405);

    const live = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/live`, peer: ownerPeer });
    assert.equal(live.statusCode, 200);
    assert.ok(JSON.parse(live.body).autoCollect);

    const analyzeSummary = await invokeHandler(handler, {
      url: `${DASHBOARD_PATH}/api/analyze?hours=24&summary=1`,
      peer: ownerPeer,
    });
    assert.equal(analyzeSummary.statusCode, 200);
    const analyzeObj = JSON.parse(analyzeSummary.body);
    assert.equal(analyzeObj.windowHours, 24);
    assert.equal(analyzeObj.score_series, undefined, 'summary=1 omits heavy curve arrays');

    const insights = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/insights?hours=168`, peer: ownerPeer });
    assert.equal(insights.statusCode, 200);
    assert.ok(JSON.parse(insights.body).totals);

    const origin = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/origin`, peer: ownerPeer });
    assert.equal(origin.statusCode, 200);
    assert.equal(JSON.parse(origin.body).origin, 'http://127.0.0.1:3080');

    const missing = await invokeHandler(handler, { url: `${DASHBOARD_PATH}/api/nope`, peer: ownerPeer });
    assert.equal(missing.statusCode, 404);
  });
});

test('built lib/client.js registers ModuleLoader id matching package.json and mounts cleanly', async () => {
  const pkg = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const bundle = await fs.readFile(new URL('../lib/client.js', import.meta.url), 'utf8');

  let loadedId = null;
  let clientMod = null;
  const fakeWindow = {
    __ModuleLoader__: {
      load({ id, factory }) {
        loadedId = id;
        clientMod = factory((reqId) => {
          if (reqId === 'react') {
            return {
              createElement: (type, props, ...children) => ({ type, props, children }),
              useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
              useEffect: () => {},
              useRef: (v) => ({ current: v }),
            };
          }
          return {};
        });
      },
    },
  };
  vm.runInNewContext(bundle, {
    window: fakeWindow,
    globalThis: fakeWindow,
    console,
    setInterval,
    clearInterval,
    setTimeout,
    clearTimeout,
  });

  assert.equal(loadedId, pkg.name);
  assert.equal(clientMod.name, pkg.name);
  assert.deepEqual([...clientMod.inject], pkg.dsh.client.inject);
  assert.equal(typeof clientMod.apply, 'function');

  // Mount against mock official sidebarRightTabs + sidebarRight + slots
  let tabRegistered = null;
  const slotsInjected = [];
  let disposedCount = 0;
  let effectCleanup = null;

  const mockClientCtx = {
    slots: {
      inject(slotName, fn) {
        slotsInjected.push(slotName);
        const unreg = fn();
        return () => {
          unreg?.();
          disposedCount += 1;
        };
      },
      register(_spec, _comp) {
        return () => {
          disposedCount += 1;
        };
      },
    },
    inject(names, cb) {
      assert.deepEqual([...names], ['sidebarRightTabs', 'sidebarRight']);
      const disposer = cb({
        get(serviceName) {
          if (serviceName === 'sidebarRightTabs') {
            return {
              register(def) {
                tabRegistered = def;
                return () => {
                  disposedCount += 1;
                };
              },
            };
          }
          if (serviceName === 'sidebarRight') {
            return { openTab() {} };
          }
          return undefined;
        },
      });
      return { dispose: () => disposer?.() };
    },
    plugin() {
      return { dispose: () => {} };
    },
    effect(fn) {
      effectCleanup = fn();
    },
  };

  clientMod.apply(mockClientCtx);
  assert.ok(tabRegistered, 'native sidebar tab registered');
  assert.equal(tabRegistered.id, 'dsh-runner-watcher');
  assert.deepEqual(slotsInjected, ['sidebar.right.pane.tab', 'sidebar.right.pane.tab.title']);
  assert.equal(typeof effectCleanup, 'function');
  effectCleanup();
  assert.ok(disposedCount >= 3, 'all slot and tab registrations disposed cleanly');
});
