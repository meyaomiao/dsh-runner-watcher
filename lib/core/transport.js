/**
 * Runner transports.
 *
 * A transport is "where a runner install directory lives, and how to read it".
 * Three kinds are supported:
 *
 *   local — a directory on the machine running DSH (any OS)
 *   wsl   — a directory inside a WSL distribution, reached over `wsl.exe`
 *   ssh   — a directory on a remote POSIX host, reached over `ssh`
 *
 * Every transport exposes the same tiny surface so the collector does not care
 * which one it is talking to. Local reads use `node:fs` directly (fast, no
 * shell); remote reads run POSIX commands through a single `bash -lc` script.
 * @module dsh-runner-watcher/core/transport
 */

import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_TIMEOUT_MS = 20_000;
export const DEFAULT_MAX_STDOUT_BYTES = 16 * 1024 * 1024;
const DEFAULT_MAX_STDERR_BYTES = 4 * 1024 * 1024;
const SAFE_WSL_DISTRO_RE = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
const SAFE_DOCKER_CONTAINER_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/;

/** POSIX single-quote escaping for values interpolated into a shell script. */
export function shq(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

/** Validate a WSL distribution name against shell metacharacters and option injection. */
export function validateWslDistro(distro) {
  const value = String(distro ?? '');
  if (!SAFE_WSL_DISTRO_RE.test(value)) {
    throw new TypeError(`invalid WSL distro name: ${JSON.stringify(value)}`);
  }
  return value;
}

/** Validate a Docker container name/ID against shell metacharacters and option injection. */
export function validateContainerName(container) {
  const value = String(container ?? '');
  if (!SAFE_DOCKER_CONTAINER_RE.test(value)) {
    throw new TypeError(`invalid docker container name: ${JSON.stringify(value)}`);
  }
  return value;
}

/**
 * Spawn a process and capture its output. Never rejects: a failed spawn, a
 * non-zero exit and a timeout all resolve to a result object, because the
 * collector must keep going when one runner is unreachable.
 */
export function execCapture(
  command,
  args,
  {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    cwd,
    maxStdoutBytes = DEFAULT_MAX_STDOUT_BYTES,
    maxStderrBytes = DEFAULT_MAX_STDERR_BYTES,
  } = {},
) {
  const stdoutLimit =
    maxStdoutBytes === Infinity
      ? Infinity
      : maxStdoutBytes != null && Number.isFinite(Number(maxStdoutBytes)) && Number(maxStdoutBytes) > 0
        ? Math.floor(Number(maxStdoutBytes))
        : DEFAULT_MAX_STDOUT_BYTES;
  const stderrLimit =
    maxStderrBytes === Infinity
      ? Infinity
      : maxStderrBytes != null && Number.isFinite(Number(maxStderrBytes)) && Number(maxStderrBytes) > 0
        ? Math.floor(Number(maxStderrBytes))
        : DEFAULT_MAX_STDERR_BYTES;

  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(command, args, { windowsHide: true, cwd });
    } catch (error) {
      resolve({
        code: -1,
        stdout: '',
        stdoutBuffer: Buffer.alloc(0),
        stderr: String(error?.message ?? error),
        truncated: false,
        failed: true,
      });
      return;
    }
    const outChunks = [];
    const errChunks = [];
    let outBytes = 0;
    let errBytes = 0;
    let truncated = false;
    let settled = false;
    const decode = () => {
      const out = Buffer.concat(outChunks);
      return {
        stdout: out.toString('utf8'),
        stdoutBuffer: out,
        stderr: Buffer.concat(errChunks).toString('utf8'),
        truncated,
      };
    };
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ ...decode(), ...result });
    };
    const timer = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        /* the process is already gone */
      }
      finish({ code: -1, timedOut: true, failed: true });
    }, timeoutMs);
    child.stdout?.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      if (outBytes >= stdoutLimit) {
        truncated = true;
        return;
      }
      const remaining = stdoutLimit - outBytes;
      if (buf.length > remaining) {
        outChunks.push(buf.subarray(0, remaining));
        outBytes += remaining;
        truncated = true;
      } else {
        outChunks.push(buf);
        outBytes += buf.length;
      }
    });
    child.stderr?.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      if (errBytes >= stderrLimit) return;
      const remaining = stderrLimit - errBytes;
      if (buf.length > remaining) {
        errChunks.push(buf.subarray(0, remaining));
        errBytes += remaining;
      } else {
        errChunks.push(buf);
        errBytes += buf.length;
      }
    });
    child.on('error', (error) => {
      finish({ code: -1, spawnError: String(error?.message ?? error), failed: true });
    });
    child.on('close', (code) => {
      finish({ code: code ?? -1, failed: code !== 0 });
    });
  });
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** Normalize a transport spec (unknown keys are dropped). */
export function normalizeTransportSpec(spec) {
  const input = spec && typeof spec === 'object' ? spec : {};
  const kind = String(input.kind || 'local').toLowerCase();
  if (kind === 'wsl') {
    if (!input.distro) throw new TypeError('wsl transport requires "distro"');
    return {
      kind: 'wsl',
      distro: validateWslDistro(input.distro),
      path: String(input.path || ''),
      user: input.user ? String(input.user) : undefined,
    };
  }
  if (kind === 'ssh') {
    if (!input.host) throw new TypeError('ssh transport requires "host"');
    return {
      kind: 'ssh',
      host: String(input.host),
      user: input.user ? String(input.user) : undefined,
      port: input.port ? Number(input.port) : undefined,
      identityFile: input.identityFile ? String(input.identityFile) : undefined,
      wslDistro: input.wslDistro ? validateWslDistro(input.wslDistro) : undefined,
      ...(input.noMux === true ? { noMux: true } : {}),
      path: String(input.path || ''),
    };
  }
  if (kind === 'docker') {
    if (!input.container) throw new TypeError('docker transport requires "container"');
    return {
      kind: 'docker',
      container: validateContainerName(input.container),
      host: input.host ? String(input.host) : undefined,
      user: input.user ? String(input.user) : undefined,
      ...(input.port ? { port: Number(input.port) } : {}),
      ...(input.identityFile ? { identityFile: String(input.identityFile) } : {}),
      ...(input.noMux === true ? { noMux: true } : {}),
      path: String(input.path || ''),
    };
  }
  if (kind !== 'local') throw new TypeError(`unsupported transport kind: ${kind}`);
  return { kind: 'local', path: input.path ? String(input.path) : '' };
}

/** Human-readable one-liner for a transport spec. */
export function describeTransport(spec) {
  const s = normalizeTransportSpec(spec);
  if (s.kind === 'local') return `local:${s.path || '.'}`;
  if (s.kind === 'wsl') return `wsl:${s.distro}${s.path ? `:${s.path}` : ''}`;
  if (s.kind === 'docker') return `docker:${s.host ? `${s.host}:` : ''}${s.container}${s.path ? `:${s.path}` : ''}`;
  const wsl = s.wslDistro ? `(wsl:${s.wslDistro})` : '';
  return `ssh:${s.user ? `${s.user}@` : ''}${s.host}${wsl}${s.path ? `:${s.path}` : ''}`;
}

/**
 * Wrap a POSIX script so it executes inside a WSL distro on the remote Windows
 * host. The script travels base64-encoded: its text freely contains single
 * quotes, `$` expansions and redirects that PowerShell and cmd.exe would
 * otherwise mangle, while a base64 token is inert in every Windows shell.
 */
export function wrapWslScript(script, distro) {
  const safeDistro = validateWslDistro(distro);
  const encoded = Buffer.from(script, 'utf8').toString('base64');
  return `wsl.exe -d ${safeDistro} -- bash -lc "echo ${encoded} | base64 -d | bash"`;
}

const LOCAL_LOG_MAX_BYTES = 2 * 1024 * 1024;
const LOCAL_LOG_SLICE_BYTES = 512 * 1024;

async function readBoundedLocalFile(target) {
  const stat = await fs.stat(target);
  if (stat.size <= LOCAL_LOG_MAX_BYTES) {
    return stripBom(await fs.readFile(target, 'utf8'));
  }
  const fh = await fs.open(target, 'r');
  try {
    const headBuf = Buffer.allocUnsafe(LOCAL_LOG_SLICE_BYTES);
    const tailBuf = Buffer.allocUnsafe(LOCAL_LOG_SLICE_BYTES);
    const headRes = await fh.read(headBuf, 0, LOCAL_LOG_SLICE_BYTES, 0);
    const tailOffset = Math.max(0, stat.size - LOCAL_LOG_SLICE_BYTES);
    const tailRes = await fh.read(tailBuf, 0, LOCAL_LOG_SLICE_BYTES, tailOffset);
    const headText = stripBom(headBuf.subarray(0, headRes.bytesRead).toString('utf8'));
    const tailText = tailBuf.subarray(0, tailRes.bytesRead).toString('utf8');
    return `${headText}\n---DSH_TRUNCATED_LOG---\n${tailText}`;
  } finally {
    await fh.close();
  }
}

/** Build a POSIX snippet that prints a file verbatim if <= 2000 lines, else head + tail 1000 lines. */
export function buildBoundedReadSnippet(target) {
  const q = shq(target);
  return (
    `if [ -r ${q} ]; then ` +
    `n=$(wc -l < ${q} 2>/dev/null || echo 0); ` +
    `if [ "\${n:-0}" -le 2000 ]; then cat -- ${q} 2>/dev/null; ` +
    `else head -n 1000 ${q} 2>/dev/null; echo "---DSH_TRUNCATED_LOG---"; tail -n 1000 ${q} 2>/dev/null; fi; ` +
    `fi`
  );
}

function createLocalTransport(spec) {
  return {
    kind: 'local',
    spec,
    describe: () => describeTransport(spec),
    isLocal: true,
    async runScript(script, opts = {}) {
      // Local reads never need a shell; this exists for symmetry only.
      return execCapture(
        process.platform === 'win32' ? 'cmd.exe' : '/bin/sh',
        [process.platform === 'win32' ? '/c' : '-c', script],
        opts,
      );
    },
    async readText(target) {
      try {
        return await readBoundedLocalFile(target);
      } catch {
        return null;
      }
    },
    async readTexts(targets) {
      const map = new Map();
      await Promise.all(
        targets.map(async (t) => {
          try {
            map.set(t, await readBoundedLocalFile(t));
          } catch {}
        })
      );
      return map;
    },
    async readJson(target) {
      const text = await this.readText(target);
      if (text == null) return null;
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    },
    async exists(target) {
      try {
        await fs.stat(target);
        return true;
      } catch {
        return false;
      }
    },
    async listDirs(patterns) {
      const out = new Set();
      for (const rawPattern of patterns) {
        const pattern = expandHome(rawPattern);
        if (!pattern.includes('*')) {
          if (await this.exists(pattern)) out.add(pattern);
          continue;
        }
        const sep = process.platform === 'win32' ? /[\\/]/ : /\//;
        const segments = pattern.split(sep);
        let bases = [pattern.startsWith('/') ? '/' : ''];
        for (let idx = 0; idx < segments.length; idx += 1) {
          const seg = segments[idx];
          if (seg === '' && idx === 0) continue;
          if (!seg) continue;
          const nextBases = [];
          const hasStar = seg.includes('*');
          const re = hasStar
            ? new RegExp(`^${seg.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`)
            : null;
          for (const base of bases) {
            if (!hasStar) {
              const candidate = base ? path.join(base, seg) : seg;
              if (await this.exists(candidate)) nextBases.push(candidate);
              continue;
            }
            let entries = [];
            try {
              entries = await fs.readdir(base || '.', { withFileTypes: true });
            } catch {
              continue;
            }
            for (const entry of entries) {
              if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
              if (re.test(entry.name)) {
                nextBases.push(base ? path.join(base, entry.name) : entry.name);
              }
            }
          }
          bases = nextBases;
          if (!bases.length) break;
        }
        for (const found of bases) out.add(found);
      }
      return [...out];
    },
    async readDir(target) {
      try {
        return await fs.readdir(target);
      } catch {
        return [];
      }
    },
    async readDirWithStats(target) {
      let names;
      try {
        names = await fs.readdir(target);
      } catch {
        return [];
      }
      const entries = await Promise.all(
        names.map(async (name) => {
          try {
            const st = await fs.stat(path.join(target, name));
            return { name, size: st.size, mtimeMs: st.mtimeMs };
          } catch {
            return null;
          }
        }),
      );
      return entries.filter(Boolean);
    },
    async dirSize(target, { timeoutMs = 5000 } = {}) {
      if (process.platform === 'win32') {
        const result = await execCapture('cmd.exe', ['/c', `dir /s /-c "${target}"`], { timeoutMs });
        const m = /(\d+)\s+File\(s\)/.exec(result.stdout.replace(/,/g, ''));
        return m ? Number(m[1]) : 0;
      }
      // GNU du supports -sb; BSD/macOS du only supports -sk (KiB).
      const result = await execCapture(
        '/bin/sh',
        ['-c', `du -sb ${shq(target)} 2>/dev/null | cut -f1 || du -sk ${shq(target)} 2>/dev/null | awk '{print $1 * 1024}'`],
        { timeoutMs },
      );
      if (result.timedOut) return 0;
      const first = result.stdout.trim().split(/\s+/)[0];
      const n = Number(first);
      return Number.isFinite(n) ? n : 0;
    },
  };
}

function expandHome(p) {
  const s = String(p ?? '');
  if (s.startsWith('~')) return path.join(os.homedir(), s.slice(1));
  if (s.startsWith('$HOME/')) return path.join(os.homedir(), s.slice('$HOME/'.length));
  if (s === '$HOME') return os.homedir();
  return s;
}

function createPosixShellTransport(kind, spec, buildArgs) {
  return {
    kind,
    spec,
    describe: () => describeTransport(spec),
    isLocal: false,
    async runScript(script, opts = {}) {
      const [command, args] = buildArgs(script);
      return execCapture(command, args, opts);
    },
    async readText(target) {
      const r = await this.runScript(`cat -- ${shq(target)} 2>/dev/null`);
      return r.code === 0 ? stripBom(r.stdout) : null;
    },
    /** 批量读取多个文本文件（单次调用完成，并对超大日志做首尾 1000 行截断以防 OOM） */
    async readTexts(targets) {
      if (!targets.length) return new Map();
      const delimiter = '---DSH_FILE_DELIM_7b9f---';
      const script = targets.map((t) => `echo ${delimiter} ${shq(t)}; ${buildBoundedReadSnippet(t)}`).join('\n');
      const r = await this.runScript(script);
      const map = new Map();
      const parts = r.stdout.split(delimiter + ' ');
      for (const part of parts) {
        if (!part.trim()) continue;
        const newlineIdx = part.indexOf('\n');
        if (newlineIdx === -1) continue;
        const targetPath = part.slice(0, newlineIdx).trim().replace(/^'|'$/g, '');
        const content = part.slice(newlineIdx + 1);
        map.set(targetPath, stripBom(content));
      }
      return map;
    },
    async readJson(target) {
      const text = await this.readText(target);
      if (text == null) return null;
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    },
    async exists(target) {
      const r = await this.runScript(`test -e ${shq(target)} && echo yes || echo no`);
      return r.stdout.trim() === 'yes';
    },
    async listDirs(patterns) {
      if (!patterns.length) return [];
      const script = patterns.map((p) => `ls -d ${p} 2>/dev/null`).join('\n');
      const r = await this.runScript(script);
      return [
        ...new Set(
          r.stdout
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line && !line.includes('*') && !line.includes('No such')),
        ),
      ];
    },
    async readDir(target) {
      const r = await this.runScript(`ls -1 ${shq(target)} 2>/dev/null`);
      return r.stdout
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
    },
    async readDirWithStats(target) {
      const q = shq(target);
      const script = [
        `cd ${q} 2>/dev/null || exit 0`,
        `if stat -c '%s %Y %n' . >/dev/null 2>&1; then`,
        `  stat -c '%s %Y %n' -- * 2>/dev/null`,
        `elif stat -f '%z %m %N' . >/dev/null 2>&1; then`,
        `  stat -f '%z %m %N' -- * 2>/dev/null`,
        `else`,
        `  ls -1 2>/dev/null | while IFS= read -r f; do [ -e "$f" ] && printf '0 0 %s\\n' "$f"; done`,
        `fi`,
      ].join('\n');
      const r = await this.runScript(script);
      const entries = [];
      for (const rawLine of String(r.stdout ?? '').split('\n')) {
        const line = rawLine.replace(/\r$/, '');
        const m = /^(\d+)\s+(\d+(?:\.\d+)?)\s+(.+)$/.exec(line);
        if (!m) continue;
        const name = m[3];
        if (name === '*' || name === '.' || name === '..') continue;
        entries.push({
          name,
          size: Number(m[1]),
          mtimeMs: Math.round(Number(m[2]) * 1000),
        });
      }
      return entries;
    },
    async dirSize(target, { timeoutMs = 5000 } = {}) {
      const r = await this.runScript(
        `du -sb ${shq(target)} 2>/dev/null | cut -f1 || du -sk ${shq(target)} 2>/dev/null | awk '{print $1 * 1024}'`,
        { timeoutMs },
      );
      if (r.timedOut) return 0;
      const n = Number(r.stdout.trim().split('\n')[0]);
      return Number.isFinite(n) ? n : 0;
    },
    /** Run a small POSIX script and return its stdout (used by discovery). */
    async script(body) {
      const r = await this.runScript(body);
      return r.stdout;
    },
  };
}

/**
 * Ensure a private per-user temp directory (mode 0700) for OpenSSH ControlPath
 * sockets. Keeps the path short enough for Unix domain `sun_path` limits
 * (104 bytes on macOS, accounting for OpenSSH's 17-char bind suffix).
 */
export function ensureSshMuxDir({
  tmpDir = os.tmpdir(),
  uid = typeof process.getuid === 'function' ? process.getuid() : null,
} = {}) {
  const tag = uid != null ? String(uid) : 'user';
  const candidates = [path.join(tmpDir, `rw-ssh-${tag}`)];
  if (tmpDir !== '/tmp') candidates.push(path.join('/tmp', `rw-ssh-${tag}`));
  for (const dir of candidates) {
    // 66 bytes + "/m-<16hex>" (19) + OpenSSH bind suffix (17) = 102 <= 104 bytes.
    if (Buffer.byteLength(dir, 'utf8') > 66) continue;
    try {
      fsSync.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const st = fsSync.lstatSync(dir);
      if (!st.isDirectory() || st.isSymbolicLink()) continue;
      if (uid != null && st.uid !== uid) continue;
      fsSync.chmodSync(dir, 0o700);
      return dir;
    } catch {
      /* try fallback candidate */
    }
  }
  return null;
}

/** Build OpenSSH multiplexing flags for non-Windows SSH transports unless opted out. */
export function sshMuxArgs(spec, { env = process.env, platform = process.platform, tmpDir = os.tmpdir() } = {}) {
  if (platform === 'win32') return [];
  if (env?.DSH_RUNNER_WATCHER_NO_SSH_MUX === '1') return [];
  if (spec?.noMux === true) return [];
  const muxDir = ensureSshMuxDir({ tmpDir });
  if (!muxDir) return [];
  const key = `${spec?.user ?? ''}@${spec?.host ?? ''}:${spec?.port ?? ''}:${spec?.identityFile ?? ''}`;
  const hash = crypto.createHash('sha256').update(key).digest('hex').slice(0, 16);
  const controlPath = path.join(muxDir, `m-${hash}`);
  return [
    '-o',
    'ControlMaster=auto',
    '-o',
    'ControlPersist=60',
    '-o',
    `ControlPath=${controlPath}`,
  ];
}

/** Build `[command, args]` for an SSH transport invocation. */
export function buildSshArgs(spec, script, opts = {}) {
  const s = normalizeTransportSpec(spec);
  const target = s.user ? `${s.user}@${s.host}` : s.host;
  const base = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=5', ...sshMuxArgs(s, opts)];
  if (s.port) base.push('-p', String(s.port));
  if (s.identityFile) base.push('-i', s.identityFile);
  base.push('--', target, s.wslDistro ? wrapWslScript(script, s.wslDistro) : script);
  return ['ssh', base];
}

/** Build `[command, args]` for a local or SSH-tunneled Docker transport invocation. */
export function buildDockerArgs(spec, script, opts = {}) {
  const s = normalizeTransportSpec(spec);
  const container = validateContainerName(s.container);
  if (s.host) {
    const base = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=5', ...sshMuxArgs(s, opts)];
    if (s.identityFile) base.push('-i', s.identityFile);
    if (s.port) base.push('-p', String(s.port));
    base.push('--', s.host, `docker exec ${shq(container)} bash -lc ${shq(script)}`);
    return ['ssh', base];
  }
  return ['docker', ['exec', container, 'bash', '-lc', script]];
}

function createWslTransport(spec) {
  const args = (script) => {
    const base = ['-d', validateWslDistro(spec.distro)];
    if (spec.user) base.push('-u', spec.user);
    base.push('--', 'bash', '-lc', script);
    return ['wsl.exe', base];
  };
  return createPosixShellTransport('wsl', spec, args);
}

function createSshTransport(spec) {
  return createPosixShellTransport('ssh', spec, (script) => buildSshArgs(spec, script));
}

function createDockerTransport(spec) {
  const t = createPosixShellTransport('docker', spec, (script) => buildDockerArgs(spec, script));
  t.readTexts = async (targets) => {
    if (!targets.length) return new Map();
    const delimiter = '---DSH_FILE_DELIM_7b9f---';
    const script = targets.map((file) => `echo ${delimiter} ${shq(file)}; ${buildBoundedReadSnippet(file)}`).join('; ');
    const r = await t.runScript(script);
    const map = new Map();
    const parts = r.stdout.split(delimiter + ' ');
    for (const part of parts) {
      if (!part.trim()) continue;
      const newlineIdx = part.indexOf('\n');
      if (newlineIdx === -1) continue;
      const targetPath = part.slice(0, newlineIdx).trim().replace(/^'|'$/g, '');
      const content = part.slice(newlineIdx + 1);
      map.set(targetPath, stripBom(content));
    }
    return map;
  };
  return t;
}

/** Build a transport from a spec. Throws on an unsupported kind. */
export function createTransport(spec) {
  const normalized = normalizeTransportSpec(spec);
  if (normalized.kind === 'local') return createLocalTransport(normalized);
  if (normalized.kind === 'wsl') return createWslTransport(normalized);
  if (normalized.kind === 'docker') return createDockerTransport(normalized);
  return createSshTransport(normalized);
}

/** Cache so one collect run reuses the same transport per spec. */
export function createTransportPool() {
  const cache = new Map();
  return {
    get(spec) {
      const key = describeTransport(spec);
      if (!cache.has(key)) cache.set(key, createTransport(spec));
      return cache.get(key);
    },
  };
}

/**
 * List WSL distributions available on this Windows host. Returns [] anywhere
 * else (or when `wsl.exe` is missing).
 */
export async function listWslDistros() {
  if (process.platform !== 'win32') return [];
  const r = await execCapture('wsl.exe', ['-l', '-q'], { timeoutMs: 8000 });
  const raw = r.stdoutBuffer ?? Buffer.from(r.stdout, 'utf8');
  // `wsl.exe -l -q` emits UTF-16LE on every Windows build we care about; a
  // UTF-8 host would show NUL bytes between characters.
  const looksUtf16 = raw.length > 1 && raw[1] === 0;
  const text = looksUtf16 ? raw.toString('utf16le') : raw.toString('utf8');
  return [
    ...new Set(
      text
        .split(/\r?\n/)
        .map((line) => line.replace(/\u0000/g, '').replace(/^\uFEFF/, '').trim())
        .filter(Boolean),
    ),
  ];
}
