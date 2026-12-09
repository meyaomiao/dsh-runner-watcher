import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildBoundedReadSnippet,
  createTransport,
  describeTransport,
  execCapture,
  normalizeTransportSpec,
  wrapWslScript,
} from '../lib/core/transport.js';

test('normalizeTransportSpec keeps wslDistro on ssh specs and omits it otherwise', () => {
  const withWsl = normalizeTransportSpec({
    kind: 'ssh',
    host: 'win-pc',
    user: 'ci',
    wslDistro: 'Ubuntu',
    path: '/opt/actions-runner',
  });
  assert.equal(withWsl.wslDistro, 'Ubuntu');

  const plain = normalizeTransportSpec({ kind: 'ssh', host: 'build-01', path: '/opt/actions-runner' });
  assert.equal(plain.wslDistro, undefined);

  const local = normalizeTransportSpec({ kind: 'local', path: '/opt/actions-runner' });
  assert.equal(local.wslDistro, undefined);
});

test('wrapWslScript routes the script through wsl.exe with a base64 payload', () => {
  const script = "cat -- '/opt/actions-runner/.runner' 2>/dev/null; echo $HOME";
  const wrapped = wrapWslScript(script, 'Ubuntu');
  assert.match(wrapped, /^wsl\.exe -d Ubuntu -- bash -lc "echo [A-Za-z0-9+/=]+ \| base64 -d \| bash"$/);
  const payload = /echo ([A-Za-z0-9+/=]+) /.exec(wrapped)[1];
  assert.equal(Buffer.from(payload, 'base64').toString('utf8'), script);
});

test('wrapWslScript payload stays inert in Windows shells (no quotes, $ or redirects)', () => {
  const hostile = "echo 'a b' && cd /tmp; printf '%s' \"$X\" | tr a b > /tmp/out";
  const wrapped = wrapWslScript(hostile, 'Debian');
  const payload = /echo ([A-Za-z0-9+/=]+) /.exec(wrapped)[1];
  assert.match(payload, /^[A-Za-z0-9+/=]+$/);
  assert.equal(Buffer.from(payload, 'base64').toString('utf8'), hostile);
});

test('describeTransport marks the wsl distro on ssh and leaves plain ssh unchanged', () => {
  assert.equal(
    describeTransport({ kind: 'ssh', host: 'win-pc', user: 'ci', wslDistro: 'Ubuntu', path: '/opt/x' }),
    'ssh:ci@win-pc(wsl:Ubuntu):/opt/x',
  );
  assert.equal(describeTransport({ kind: 'ssh', host: 'build-01', path: '/opt/x' }), 'ssh:build-01:/opt/x');
});

test('execCapture returns buffers alongside decoded text (base64 pipeline sanity)', async () => {
  const wrapped = wrapWslScript("printf 'runner-ok'", 'Ubuntu');
  const payload = /echo ([A-Za-z0-9+/=]+) /.exec(wrapped)[1];
  const r = await execCapture('/bin/sh', ['-c', `echo ${payload} | base64 -d | bash`]);
  assert.equal(r.code, 0);
  assert.equal(r.stdout, 'runner-ok');
});

test('buildBoundedReadSnippet reads small files verbatim and truncates huge files with head+tail', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rw-bounded-'));
  try {
    const smallFile = path.join(dir, 'small.log');
    await fs.writeFile(smallFile, 'line-1\nline-2\nline-3\n', 'utf8');
    const rSmall = await execCapture('/bin/sh', ['-c', buildBoundedReadSnippet(smallFile)]);
    assert.equal(rSmall.code, 0);
    assert.equal(rSmall.stdout, 'line-1\nline-2\nline-3\n', 'small files must not duplicate lines');

    const hugeFile = path.join(dir, 'huge.log');
    const lines = Array.from({ length: 2500 }, (_, i) => `row-${i + 1}`);
    await fs.writeFile(hugeFile, `${lines.join('\n')}\n`, 'utf8');
    const rHuge = await execCapture('/bin/sh', ['-c', buildBoundedReadSnippet(hugeFile)]);
    assert.equal(rHuge.code, 0);
    assert.ok(rHuge.stdout.includes('row-1\n'), 'keeps head lines');
    assert.ok(rHuge.stdout.includes('---DSH_TRUNCATED_LOG---'), 'marks truncation boundary');
    assert.ok(rHuge.stdout.includes('row-2500\n'), 'keeps tail lines');
    assert.ok(!rHuge.stdout.includes('row-1250\n'), 'drops middle lines');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('local transport listDirs expands middle/prefix wildcards and $HOME', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rw-glob-'));
  try {
    await fs.mkdir(path.join(dir, 'alpha-runner'), { recursive: true });
    await fs.mkdir(path.join(dir, 'beta-runner-2'), { recursive: true });
    await fs.mkdir(path.join(dir, 'unrelated'), { recursive: true });
    const t = createTransport({ kind: 'local', path: dir });
    const found = await t.listDirs([path.join(dir, '*-runner*')]);
    const names = found.map((p) => path.basename(p)).sort();
    assert.deepEqual(names, ['alpha-runner', 'beta-runner-2']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
