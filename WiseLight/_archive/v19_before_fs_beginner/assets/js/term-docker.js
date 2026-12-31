/* WiseLight terminal plugin: Docker + Docker Compose simulator (v1)
 * Load after termrunner.js and js-yaml. Engine name: docker  (data-wl-term="docker").
 * Simulated: docker pull/images/rmi/tag/push/build/history/run/ps/stop/start/restart/rm/logs/exec/inspect,
 *            docker network ls|create|rm|inspect|connect, docker volume ls|create|rm|inspect, docker system df,
 *            docker compose up|down|ps|logs|config|build (reads compose.yaml / docker-compose.yml).
 * Builds read the real Dockerfile from the sandbox and cache layers by instruction + copied file contents.
 * No containers really run: `docker run` prints the program's known output (hello-world, echo, python -c "print(..)").
 */
(function () {
  'use strict';
  var WLTerm = window.WLTerm; if (!WLTerm) return;
  var U = WLTerm.util;
  WLTerm.ENGINE_LABEL.docker = 'Docker sandbox (simulated engine)';
  WLTerm.ENGINE_PILL.docker = 'Docker';
  var REG = { 'hello-world:latest': 13, 'python:3.11-slim': 131, 'python:3.12-slim': 124, 'python:3.11': 1010, 'nginx:latest': 187, 'nginx:alpine': 43,
    'postgres:16': 432, 'postgres:15': 412, 'redis:7': 117, 'ubuntu:22.04': 77, 'alpine:3.19': 7, 'alpine:latest': 7, 'ubuntu:latest': 77, 'python:latest': 1010, 'postgres:latest': 432, 'redis:latest': 117, 'python:3.12': 1020, 'busybox:latest': 4, 'node:20-slim': 199,
    'apache/airflow:2.9.0': 1400, 'bitnami/kafka:3.7': 450, 'confluentinc/cp-kafka:7.6.0': 830, 'adminer:latest': 118, 'grafana/grafana:latest': 410 };
  function hex(n, seed) { var h = 2166136261 >>> 0, s = String(seed), out = ''; while (out.length < n) { for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } out += ('00000000' + h.toString(16)).slice(-8); s += out; } return out.slice(0, n); }
  function norm(img) { if (!img) return img; if (img.indexOf('@') > 0) return img; var last = img.split('/').pop(); return last.indexOf(':') >= 0 ? img : img + ':latest'; }
  function opts(args, withVal) {
    var o = { _: [] }, i = 0;
    for (; i < args.length; i++) {
      var a = args[i];
      if (o._.length && o.stopAtPos) { o._.push(a); continue; }
      if (a === '--') { o._ = o._.concat(args.slice(i + 1)); break; }
      var m = /^(--?[\w-]+)=(.*)$/.exec(a);
      if (m) { (o[m[1]] = o[m[1]] || []).push(m[2]); continue; }
      if (/^-[a-zA-Z]{2,}$/.test(a) && withVal.indexOf(a) < 0) { a.slice(1).split('').forEach(function (ch) { (o['-' + ch] = o['-' + ch] || []).push(true); }); continue; }
      if (/^--?[\w-]+$/.test(a)) { if (withVal.indexOf(a) >= 0) { (o[a] = o[a] || []).push(args[++i]); } else (o[a] = o[a] || []).push(true); continue; }
      o._.push(a);
    }
    return o;
  }
  function one(o, a, b) { var v = (o[a] || o[b] || []); return v.length ? v[v.length - 1] : undefined; }
  function many(o, a, b) { return (o[a] || []).concat(b ? (o[b] || []) : []); }
  function ago(t) { var s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + ' seconds ago' : s < 3600 ? Math.round(s / 60) + ' minutes ago' : s < 86400 ? Math.round(s / 3600) + ' hours ago' : Math.round(s / 86400) + ' days ago'; }
  function up(t) { var s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + ' seconds' : Math.round(s / 60) + ' minutes'; }
  var NAMES_A = ['brave', 'calm', 'eager', 'happy', 'jolly', 'keen', 'lucid', 'quirky', 'sharp', 'vivid'], NAMES_B = ['turing', 'hopper', 'curie', 'lovelace', 'knuth', 'ritchie', 'shannon', 'noether'];

  WLTerm.register(function (api) {
    var D = api.defineCommand, sb = api.sandbox;
    var st = sb.docker = { images: {}, containers: [], networks: { bridge: { driver: 'bridge', builtin: true }, host: { driver: 'host', builtin: true }, none: { driver: 'null', builtin: true } }, volumes: {}, cache: {}, seq: 0, pushed: {} };
    function img(ref) { ref = norm(ref); if (st.images[ref]) return st.images[ref]; for (var k in st.images) if (st.images[k].id.indexOf(ref.replace(/:latest$/, '')) === 0) return st.images[k]; return null; }
    function pull(ref, out) {
      ref = norm(ref);
      var base = ref.split('@')[0];
      if (!(base in REG)) { out.push('Error response from daemon: pull access denied for ' + base.split(':')[0] + ', repository does not exist or may require \'docker login\''); return null; }
      var repo = base.split(':')[0], tag = base.split(':')[1];
      out.push(tag + ': Pulling from ' + (repo.indexOf('/') < 0 ? 'library/' + repo : repo));
      var n = Math.max(1, Math.min(6, Math.round(REG[base] / 80) + 1));
      for (var i = 0; i < n; i++) out.push(hex(12, base + i) + ': Pull complete');
      out.push('Digest: sha256:' + hex(64, 'dg' + base)); out.push('Status: Downloaded newer image for ' + base);
      st.images[base] = { repo: repo, tag: tag, id: hex(12, 'img' + base), size: REG[base], created: Date.now() - 86400000 * 9, layers: n, history: [] };
      return st.images[base];
    }
    function cont(q) { return st.containers.filter(function (c) { return c.name === q || c.id.indexOf(q) === 0; })[0]; }
    function newName() { var n; do { n = NAMES_A[st.seq % NAMES_A.length] + '_' + NAMES_B[(st.seq * 3) % NAMES_B.length]; st.seq++; } while (cont(n)); return n; }
    function programOutput(image, cmd, c) {
      var r = image.repo;
      if (r === 'hello-world') return '\nHello from Docker!\nThis message shows that your installation appears to be working correctly.\n\nTo generate this message, Docker took the following steps:\n 1. The Docker client contacted the Docker daemon.\n 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.\n 3. The Docker daemon created a new container from that image which runs the\n    executable that produces the output you are currently reading.\n 4. The Docker daemon streamed that output to the Docker client, which sent it\n    to your terminal.\n';
      var s = cmd.join(' ');
      if (!s && image.cmd) s = image.cmd;
      var m;
      if ((m = /^echo\s+(.*)$/.exec(s))) return m[1].replace(/^["']|["']$/g, '').replace(/\$(\w+)/g, function (_, k) { return c.env[k] || ''; }) + '\n';
      if ((m = /^python3?\s+-c\s+["']?print\((["'])(.*)\1\)["']?$/.exec(s))) return m[2] + '\n';
      if (/^(env|printenv)$/.test(s)) return Object.keys(c.env).map(function (k) { return k + '=' + c.env[k]; }).join('\n') + '\n';
      if (/^python3?\s+--version$/.test(s)) return 'Python ' + (r === 'python' ? (image.tag.match(/\d+\.\d+/) || ['3.11'])[0] + '.9' : '3.11.9') + '\n';
      if (/^(cat\s+\/etc\/os-release)$/.test(s)) return r === 'alpine' ? 'NAME="Alpine Linux"\nVERSION_ID=3.19.1\n' : 'PRETTY_NAME="Ubuntu 22.04.4 LTS"\nVERSION_ID="22.04"\n';
      if ((m = /^ls\s*(.*)$/.exec(s))) { var p = (m[1] || '/').trim(), mounts = c.mounts.filter(function (x) { return x.target === p; }); if (mounts.length) { var v = st.volumes[mounts[0].source]; return v ? Object.keys(v.files).join('\n') + (Object.keys(v.files).length ? '\n' : '') : '(bind mount from host: ' + mounts[0].source + ')\n'; } return 'bin  dev  etc  home  lib  proc  root  tmp  usr  var\n'; }
      if ((m = /^(?:sh|bash)\s+-c\s+["']?echo\s+(.+?)\s*>>?\s*(\S+?)["']?$/.exec(s))) { var mt = c.mounts.filter(function (x) { return m[2].indexOf(x.target + '/') === 0; })[0]; if (mt && st.volumes[mt.source]) { var fn = m[2].slice(mt.target.length + 1), vf = st.volumes[mt.source].files; vf[fn] = (vf[fn] || '') + m[1].replace(/^["']|["']$/g, '') + '\n'; } return ''; }
      if ((m = /^cat\s+(\S+)$/.exec(s))) { var mt2 = c.mounts.filter(function (x) { return m[1].indexOf(x.target + '/') === 0; })[0]; if (mt2 && st.volumes[mt2.source]) { var t = st.volumes[mt2.source].files[m[1].slice(mt2.target.length + 1)]; if (t != null) return t; } return 'cat: ' + m[1] + ': No such file or directory\n'; }
      return '';
    }
    function longRunning(image, cmd) { if (cmd.length) return /^(sleep|tail\s+-f|python3?\s+-m\s+http\.server|nginx|postgres|redis-server|bash|sh)\b/.test(cmd.join(' ')) && !/^(sh|bash)\s+-c/.test(cmd.join(' ')); return /^(nginx|postgres|redis|grafana\/grafana|apache\/airflow|bitnami\/kafka|confluentinc\/cp-kafka|adminer)$/.test(image.repo) || !!image.serve; }
    function serviceLog(image, c) {
      var r = image.repo;
      if (r === 'nginx') return '/docker-entrypoint.sh: Configuration complete; ready for start up\n' + new Date(c.started).toISOString().slice(0, 19).replace('T', ' ') + ' [notice] 1#1: nginx/1.27.0 start worker processes\n';
      if (r === 'postgres') return (c.env.POSTGRES_PASSWORD ? '' : 'Error: Database is uninitialized and superuser password is not specified.\n       You must specify POSTGRES_PASSWORD to a non-empty value for the superuser.\n') + (c.env.POSTGRES_PASSWORD ? 'PostgreSQL init process complete; ready for start up.\nLOG:  database system is ready to accept connections\n' : '');
      if (r === 'redis') return '1:M * Ready to accept connections tcp\n';
      if (image.serve) return image.serve + '\n';
      return '';
    }
    function run(o, out) {
      var ref = o._[0]; if (!ref) return U.fail('"docker run" requires at least 1 argument.\nUsage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]');
      var name = one(o, '--name');
      if (name && cont(name)) return U.fail('docker: Error response from daemon: Conflict. The container name "/' + name + '" is already in use by container "' + cont(name).id + '". You have to remove (or rename) that container to be able to reuse that name.');
      var image = img(ref), lines = [];
      if (!image) { lines.push("Unable to find image '" + norm(ref) + "' locally"); image = pull(ref, lines); if (!image) return U.fail(lines.join('\n'), 125); }
      var env = {}; (image.env || []).forEach(function (kv) { var i = kv.indexOf('='); env[kv.slice(0, i)] = kv.slice(i + 1); });
      many(o, '-e', '--env').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) env[kv.slice(0, i)] = kv.slice(i + 1); });
      var ports = many(o, '-p', '--publish').map(function (p) { var a = String(p).split(':'); return { host: a.length > 1 ? a[a.length - 2] : a[0], cont: a[a.length - 1] }; });
      for (var pi = 0; pi < ports.length; pi++) { var clash = st.containers.filter(function (x) { return x.status === 'running' && x.ports.some(function (q) { return q.host === ports[pi].host; }); })[0]; if (clash) return U.fail('docker: Error response from daemon: driver failed programming external connectivity: Bind for 0.0.0.0:' + ports[pi].host + ' failed: port is already allocated.', 125); }
      var mounts = many(o, '-v', '--volume').map(function (v) { var a = String(v).split(':'); var src = a[0], named = !/^[\/.~$]/.test(src); if (named && !st.volumes[src]) st.volumes[src] = { driver: 'local', files: {}, created: Date.now() }; return { source: src, target: a[1], type: named ? 'volume' : 'bind' }; });
      many(o, '--tmpfs').forEach(function (p) { mounts.push({ source: 'tmpfs', target: p, type: 'tmpfs' }); });
      var net = one(o, '--network', '--net') || 'bridge';
      if (!st.networks[net]) return U.fail('docker: Error response from daemon: network ' + net + ' not found.', 125);
      var cmd = o._.slice(1);
      var c = { id: hex(12, 'c' + st.seq + ref + Date.now()), name: name || newName(), image: image, imageRef: image.repo + ':' + image.tag, cmd: cmd, env: env, ports: ports, mounts: mounts, networks: [net], created: Date.now(), started: Date.now(), logs: '', restart: one(o, '--restart') || 'no' };
      var lr = longRunning(image, cmd), outText = lr ? serviceLog(image, c) : programOutput(image, cmd, c);
      if (image.repo === 'postgres' && !env.POSTGRES_PASSWORD) { lr = false; c.exit = 1; }
      c.logs = outText; c.status = lr ? 'running' : 'exited'; if (!lr && c.exit == null) c.exit = 0; c.finished = Date.now();
      mounts.filter(function (m) { return m.type === 'tmpfs'; }).forEach(function () {});
      if (one(o, '--rm') && !lr) { /* removed after exit */ } else st.containers.push(c);
      if (one(o, '-d', '--detach')) { lines.push(c.id + hex(52, c.id)); return U.ok(lines.join('\n') + '\n'); }
      return U.ok((lines.length ? lines.join('\n') + '\n' : '') + outText + (lr ? '(simulated: the container keeps running in the background; use docker logs ' + c.name + ' or docker stop ' + c.name + ')\n' : ''));
    }
    function psTable(list) {
      var rows = [['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES']];
      list.forEach(function (c) {
        var cmdS = '"' + ((c.cmd.join(' ') || c.image.cmd || ({ 'hello-world': '/hello', postgres: 'docker-entrypoint.s…', redis: 'docker-entrypoint.s…', alpine: '/bin/sh', ubuntu: '/bin/bash', busybox: 'sh', python: 'python3' }[c.image.repo]) || '/docker-entrypoint.…').slice(0, 20)) + '"';
        rows.push([c.id, c.imageRef, cmdS, ago(c.created), c.status === 'running' ? 'Up ' + up(c.started) : c.status === 'paused' ? 'Up ' + up(c.started) + ' (Paused)' : c.status === 'created' ? 'Created' : 'Exited (' + c.exit + ') ' + ago(c.finished), c.ports.map(function (p) { return '0.0.0.0:' + p.host + '->' + p.cont + '/tcp'; }).join(', '), c.name]);
      });
      return U.table(rows);
    }
    async function build(o, ctx, out, tagOverride) {
      var ctxDir = o._[0] || '.', file = one(o, '-f', '--file') || (ctxDir.replace(/\/$/, '') + '/Dockerfile');
      var text; try { text = await U.readText(ctx, file); } catch (e) { return U.fail('ERROR: failed to solve: failed to read dockerfile: open ' + file + ': no such file or directory'); }
      var tag = tagOverride || one(o, '-t', '--tag'); var noCache = !!one(o, '--no-cache'), target = one(o, '--target');
      var raw = text.replace(/\\\n/g, ' ').split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l && l[0] !== '#'; });
      var stages = [], cur = null, buildArgs = {};
      many(o, '--build-arg').forEach(function (kv) { var i = kv.indexOf('='); buildArgs[kv.slice(0, i)] = kv.slice(i + 1); });
      raw.forEach(function (l) { var m = /^(\w+)\s+(.*)$/.exec(l); if (!m) return; var ins = m[1].toUpperCase(), arg = m[2]; if (ins === 'FROM') { var fm = /^(\S+)(?:\s+AS\s+(\S+))?/i.exec(arg); cur = { base: fm[1], name: fm[2] || String(stages.length), steps: [] }; stages.push(cur); } else if (cur) cur.steps.push({ ins: ins, arg: arg }); });
      if (!stages.length) return U.fail('ERROR: failed to solve: dockerfile parse error: no FROM instruction');
      var bad = raw.filter(function (l) { return !/^(FROM|RUN|COPY|ADD|CMD|ENTRYPOINT|WORKDIR|ENV|ARG|EXPOSE|USER|LABEL|VOLUME|HEALTHCHECK|SHELL|STOPSIGNAL|ONBUILD)\b/i.test(l); });
      if (bad.length) return U.fail('ERROR: failed to solve: dockerfile parse error: unknown instruction: ' + bad[0].split(/\s/)[0]);
      if (target) { var ti = stages.map(function (s) { return s.name; }).indexOf(target); if (ti < 0) return U.fail('ERROR: failed to solve: target stage "' + target + '" could not be found'); stages = stages.slice(0, ti + 1); }
      var multi = stages.length > 1;
      function SL(s) { return multi ? s.name + ' ' : ''; }
      var total = stages.reduce(function (a, s) { return a + 1 + s.steps.length; }, 0), n = 0, cached = 0, built = 0, t0 = 0;
      out.push('[+] Building ' + (1 + total * 0.3).toFixed(1) + 's (' + (total + 1) + '/' + (total + 1) + ') FINISHED');
      out.push(' => [internal] load build definition from ' + file.split('/').pop());
      var result = null, finalStage = stages[stages.length - 1], stageImgs = {};
      for (var si = 0; si < stages.length; si++) {
        var s = stages[si], baseRef = norm(s.base), parentKey, size, env = [], cmd = null, workdir = '/', layers = 0, expose = [], user = 'root', hist = [];
        if (stageImgs[s.base]) { var p = stageImgs[s.base]; parentKey = p.key; size = p.size; env = p.env.slice(); layers = p.layers; }
        else {
          var bimg = img(baseRef); if (!bimg) { var tmp = []; bimg = pull(baseRef, tmp); if (!bimg) return U.fail('ERROR: failed to solve: ' + baseRef + ': failed to resolve source metadata: pull access denied, repository does not exist'); }
          parentKey = bimg.id; size = bimg.size; layers = bimg.layers;
        }
        n++; out.push(' => [' + SL(s) + n + '/' + total + '] FROM ' + baseRef + (s.name !== String(si) ? ' AS ' + s.name : ''));
        for (var k = 0; k < s.steps.length; k++) {
          var step = s.steps[k], key = parentKey + '|' + step.ins + ' ' + step.arg, label = step.ins + ' ' + step.arg;
          if (step.ins === 'COPY' || step.ins === 'ADD') {
            var parts = step.arg.split(/\s+/).filter(function (x) { return !/^--/.test(x); }), from = (/--from=(\S+)/.exec(step.arg) || [])[1], srcs = parts.slice(0, -1), sig = '';
            if (from) { sig = 'stage:' + (stageImgs[from] ? stageImgs[from].key : from); }
            else for (var q = 0; q < srcs.length; q++) {
              var sp = ctxDir.replace(/\/$/, '') + '/' + srcs[q];
              try { if (srcs[q] === '.' || /\*/.test(srcs[q])) { var lsr = await ctx.exec('find ' + U.shq(ctxDir) + ' -type f -not -path "*/.git/*" | sort | xargs cat 2>/dev/null | md5sum', { cwd: ctx.cwd }); sig += lsr.stdout; } else sig += await U.readText(ctx, sp); }
              catch (e) { return U.fail(' => ERROR [' + SL(s) + (n + 1) + '/' + total + '] ' + label + '\nERROR: failed to solve: failed to compute cache key: "/' + srcs[q] + '": not found'); }
            }
            key += '|' + hex(16, sig);
          }
          if (step.ins === 'RUN') key += '|' + JSON.stringify(buildArgs);
          n++;
          var hit = !noCache && st.cache[key];
          if (step.ins === 'ENV') { step.arg.replace(/(\w+)[= ]("[^"]*"|\S+)/g, function (_, a, b) { env.push(a + '=' + b.replace(/^"|"$/g, '')); }); }
          if (step.ins === 'CMD' || step.ins === 'ENTRYPOINT') { try { cmd = JSON.parse(step.arg).join(' '); } catch (e) { cmd = step.arg; } }
          if (step.ins === 'WORKDIR') workdir = step.arg; if (step.ins === 'EXPOSE') expose.push(step.arg); if (step.ins === 'USER') user = step.arg;
          var isLayer = /^(RUN|COPY|ADD)$/.test(step.ins);
          if (isLayer) {
            var add = step.ins === 'RUN' ? (/pip install/.test(step.arg) ? (/--no-cache-dir/.test(step.arg) ? 38 : 61) : /apt-get install/.test(step.arg) ? (/rm -rf \/var\/lib\/apt/.test(step.arg) ? 45 : 92) : 2) : 1;
            size += add; layers++;
            if (hit) { cached++; out.push(' => CACHED [' + SL(s) + n + '/' + total + '] ' + label); }
            else { built++; var secs = step.ins === 'RUN' ? (/pip install|apt-get/.test(step.arg) ? 14.2 : 0.6) : 0.1; t0 += secs; out.push(' => [' + SL(s) + n + '/' + total + '] ' + label + (' ').repeat(2) + secs.toFixed(1) + 's'); }
            hist.push({ by: label, size: add });
          } else out.push(' => [' + SL(s) + n + '/' + total + '] ' + label);
          st.cache[key] = true; parentKey = hex(12, key);
        }
        stageImgs[s.name] = stageImgs[String(si)] = { key: parentKey, size: size, env: env, layers: layers };
        if (s === finalStage) result = { id: parentKey, size: size, env: env, cmd: cmd, workdir: workdir, layers: layers, expose: expose, user: user, history: hist, stages: stages.length };
      }
      out.push(' => exporting to image');
      out.push(' => => writing image sha256:' + hex(64, result.id));
      if (tag) { var tt = norm(tag); out.push(' => => naming to docker.io/library/' + tt); var a = tt.split(':'); var tg = a.pop(); st.images[tt] = { repo: a.join(':'), tag: tg, id: result.id, size: result.size, created: Date.now(), layers: result.layers, env: result.env, cmd: result.cmd, history: result.history, user: result.user, expose: result.expose, serve: result.cmd && /flask|uvicorn|gunicorn|http\.server|app\.py|serve/.test(result.cmd) ? ' * Serving app (' + result.cmd + ') on 0.0.0.0:' + (result.expose[0] || '8000') : '' }; }
      out.push('Summary: ' + built + ' step(s) built, ' + cached + ' step(s) from cache. Final image: ' + result.layers + ' layers, ~' + result.size + 'MB' + (stages.length > 1 ? ' (only the last stage ships; ' + (stages.length - 1) + ' build stage(s) discarded)' : '') + '.');
      if (result.user === 'root' && tag) out.push('Hint: the image runs as root. Add a USER instruction for production images.');
      return U.ok(out.join('\n') + '\n');
    }
    function inspectContainer(c) { return JSON.stringify([{ Id: c.id + hex(52, c.id), Name: '/' + c.name, State: { Status: c.status, Running: c.status === 'running', ExitCode: c.exit || 0 }, Config: { Image: c.imageRef, Env: Object.keys(c.env).map(function (k) { return k + '=' + c.env[k]; }), Cmd: c.cmd.length ? c.cmd : (c.image.cmd ? [c.image.cmd] : null) }, HostConfig: { RestartPolicy: { Name: c.restart }, PortBindings: c.ports.reduce(function (a, p) { a[p.cont + '/tcp'] = [{ HostPort: p.host }]; return a; }, {}) }, Mounts: c.mounts.map(function (m) { return { Type: m.type, Name: m.type === 'volume' ? m.source : undefined, Source: m.type === 'volume' ? '/var/lib/docker/volumes/' + m.source + '/_data' : m.source, Destination: m.target }; }), NetworkSettings: { Networks: c.networks.reduce(function (a, n, i) { a[n] = { IPAddress: '172.' + (17 + Object.keys(st.networks).indexOf(n)) + '.0.' + (2 + st.containers.indexOf(c)) }; return a; }, {}) } }], null, 2) + '\n'; }
    function fmtFilter(list, o) { var f = one(o, '-f', '--filter'); if (!f) return list; var m = /^(\w+)=(.*)$/.exec(f); if (!m) return list; return list.filter(function (c) { return m[1] === 'status' ? c.status === m[2] : m[1] === 'name' ? c.name.indexOf(m[2]) >= 0 : true; }); }

    async function compose(args, ctx) {
      var o = opts(args, ['-f', '--file', '-p', '--project-name']), sub = o._[0], rest = o._.slice(1);
      var files = many(o, '-f', '--file'); var text = null, fname = null;
      var cands = files.length ? files : ['compose.yaml', 'compose.yml', 'docker-compose.yml', 'docker-compose.yaml'];
      for (var i = 0; i < cands.length && text == null; i++) { try { text = await U.readText(ctx, cands[i]); fname = cands[i]; } catch (e) {} }
      if (!sub || sub === '--help') return U.ok('Usage:  docker compose [-f FILE] COMMAND\n  up [-d] [--build] [SERVICE...]   create and start services in dependency order\n  down [-v]                        stop and remove containers (and named volumes with -v)\n  ps                               list services\n  logs [SERVICE]                   show service output\n  config                           validate and print the resolved file\n  build                            build services that have a build: section\n');
      if (text == null) return U.fail('no configuration file provided: not found');
      var doc; try { doc = window.jsyaml.load(text); } catch (e) { return U.fail('yaml: ' + String(e.message).split('\n')[0]); }
      if (!doc || !doc.services) return U.fail('validating ' + fname + ': services must be a mapping');
      var proj = one(o, '-p', '--project-name') || ctx.cwd.split('/').pop().replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'app';
      var svcs = doc.services, names = Object.keys(svcs);
      for (var nI = 0; nI < names.length; nI++) { var dd = svcs[names[nI]].depends_on; var dl = Array.isArray(dd) ? dd : dd ? Object.keys(dd) : []; for (var j = 0; j < dl.length; j++) if (!svcs[dl[j]]) return U.fail('service "' + names[nI] + '" depends on undefined service "' + dl[j] + '": invalid compose project'); if (!svcs[names[nI]].image && !svcs[names[nI]].build) return U.fail('service "' + names[nI] + '" has neither an image nor a build context specified: invalid compose project'); }
      var order = [], state = {};
      function visit(n, path) { if (state[n] === 2) return; if (state[n] === 1) throw new Error('dependency cycle detected: ' + path.concat(n).join(' -> ')); state[n] = 1; var d = svcs[n].depends_on; (Array.isArray(d) ? d : d ? Object.keys(d) : []).forEach(function (x) { visit(x, path.concat(n)); }); state[n] = 2; order.push(n); }
      try { names.forEach(function (n) { visit(n, []); }); } catch (e) { return U.fail(e.message); }
      function cname(n) { return svcs[n].container_name || proj + '-' + n + '-1'; }
      var out = [];
      if (sub === 'config') { return U.ok(window.jsyaml.dump({ name: proj, services: svcs, networks: doc.networks || { default: { name: proj + '_default' } }, volumes: doc.volumes || undefined }, { lineWidth: 120 })); }
      if (sub === 'up' || sub === 'build') {
        var want = rest.filter(function (x) { return x[0] !== '-'; });
        var list = want.length ? order.filter(function (n) { var need = {}; (function add(x) { need[x] = 1; var d = svcs[x].depends_on; (Array.isArray(d) ? d : d ? Object.keys(d) : []).forEach(add); })(n); return true; }) : order;
        if (want.length) { var need = {}; want.forEach(function add(x) { if (!svcs[x]) return; need[x] = 1; var d = svcs[x].depends_on; (Array.isArray(d) ? d : d ? Object.keys(d) : []).forEach(add); }); list = order.filter(function (n) { return need[n]; }); }
        var netName = proj + '_default';
        if (!st.networks[netName]) { st.networks[netName] = { driver: 'bridge', created: Date.now() }; out.push(' Network ' + netName + '  Created'); }
        Object.keys(doc.volumes || {}).forEach(function (v) { var vn = proj + '_' + v; if (!st.volumes[vn]) { st.volumes[vn] = { driver: 'local', files: {}, created: Date.now() }; out.push(' Volume "' + vn + '"  Created'); } });
        for (var li = 0; li < list.length; li++) {
          var n = list[li], s = svcs[n], ref;
          if (s.build) { var bctx = typeof s.build === 'string' ? s.build : (s.build.context || '.'); var bfile = (typeof s.build === 'object' && s.build.dockerfile) ? bctx.replace(/\/$/, '') + '/' + s.build.dockerfile : null; ref = proj + '-' + n + ':latest'; if (!st.images[ref] || rest.indexOf('--build') >= 0 || sub === 'build') { var bo = { _: [bctx] }; if (bfile) bo['-f'] = [bfile]; var r = await build(bo, ctx, [], ref); if (r.exitCode) return U.fail('failed to build service "' + n + '":\n' + r.stderr); var sm = /Summary: (\d+) step\(s\) built, (\d+) step\(s\) from cache/.exec(r.stdout); out.push(' Image ' + ref + '  Built' + (sm ? ' (' + sm[1] + ' step(s) built, ' + sm[2] + ' cached)' : '')); } }
          else { ref = norm(s.image); if (!img(ref)) { var tmp = []; if (!pull(ref, tmp)) return U.fail(' ' + n + ' Error pull access denied for ' + ref); out.push(' ' + n + ' Pulled'); } }
          if (sub === 'build') continue;
          var existing = cont(cname(n));
          if (existing && existing.status === 'running') { out.push(' Container ' + cname(n) + '  Running'); continue; }
          if (existing) st.containers.splice(st.containers.indexOf(existing), 1);
          var env = {}; var e = s.environment || {}; if (Array.isArray(e)) e.forEach(function (kv) { var i2 = String(kv).indexOf('='); env[String(kv).slice(0, i2)] = String(kv).slice(i2 + 1); }); else for (var ek in e) env[ek] = String(e[ek]);
          if (s.env_file) { var efs = [].concat(s.env_file); for (var q = 0; q < efs.length; q++) { try { (await U.readText(ctx, efs[q])).split('\n').forEach(function (l) { var mm = /^\s*([\w.]+)\s*=\s*(.*)$/.exec(l); if (mm) env[mm[1]] = mm[2]; }); } catch (er) { return U.fail('env file ' + efs[q] + ' not found'); } } }
          var dotenv = {}; try { (await U.readText(ctx, '.env')).split('\n').forEach(function (l) { var mm = /^\s*([\w.]+)\s*=\s*(.*)$/.exec(l); if (mm) dotenv[mm[1]] = mm[2]; }); } catch (er) {}
          for (var k2 in env) env[k2] = env[k2].replace(/\$\{(\w+)(?::-([^}]*))?\}/g, function (_, a, def) { return dotenv[a] != null ? dotenv[a] : (def || ''); });
          var vo = { _: [ref], '--name': [cname(n)], '-d': [true], '--network': [netName] };
          vo['-e'] = Object.keys(env).map(function (k) { return k + '=' + env[k]; });
          vo['-p'] = (s.ports || []).map(String);
          vo['-v'] = (s.volumes || []).map(function (v) { v = String(v); var a = v.split(':'); return (doc.volumes && doc.volumes[a[0]]) ? proj + '_' + v : v; });
          var cmdA = s.command ? (Array.isArray(s.command) ? s.command : String(s.command).split(' ')) : [];
          vo._ = vo._.concat(cmdA);
          var rr = run(vo, []);
          if (rr.exitCode) return U.fail(' Container ' + cname(n) + '  Error\n' + rr.stderr);
          var cc = cont(cname(n)); cc.service = n; cc.project = proj; cc.health = s.healthcheck ? 'healthy' : null;
          var dep = s.depends_on && !Array.isArray(s.depends_on) ? s.depends_on : null;
          if (dep) Object.keys(dep).forEach(function (d) { if (dep[d] && dep[d].condition === 'service_healthy') out.push(' Container ' + cname(d) + '  Healthy'); });
          out.push(' Container ' + cname(n) + '  Started');
        }
        if (sub === 'up' && !one(o, '-d') && rest.indexOf('-d') < 0) out.push('(simulated: services keep running in the background; use docker compose logs or docker compose down)');
        return U.ok(out.join('\n') + '\n');
      }
      var mine = st.containers.filter(function (c) { return c.project === proj; });
      if (sub === 'ps') { var rows = [['NAME', 'IMAGE', 'SERVICE', 'STATUS', 'PORTS']]; order.forEach(function (n) { var c = cont(cname(n)); if (c) rows.push([c.name, c.imageRef, n, c.status === 'running' ? 'Up ' + up(c.started) + (c.health ? ' (' + c.health + ')' : '') : 'Exited (' + c.exit + ')', c.ports.map(function (p) { return '0.0.0.0:' + p.host + '->' + p.cont + '/tcp'; }).join(', ')]); }); return U.ok(U.table(rows)); }
      if (sub === 'logs') { var w = rest.filter(function (x) { return x[0] !== '-'; }); return U.ok(order.filter(function (n) { return !w.length || w.indexOf(n) >= 0; }).map(function (n) { var c = cont(cname(n)); return c ? c.logs.split('\n').filter(Boolean).map(function (l) { return n + '-1  | ' + l; }).join('\n') : ''; }).filter(Boolean).join('\n') + '\n'); }
      if (sub === 'down') { order.slice().reverse().forEach(function (n) { var c = cont(cname(n)); if (c) { st.containers.splice(st.containers.indexOf(c), 1); out.push(' Container ' + c.name + '  Removed'); } }); if (st.networks[proj + '_default']) { delete st.networks[proj + '_default']; out.push(' Network ' + proj + '_default  Removed'); } if (rest.indexOf('-v') >= 0 || one(o, '-v') || rest.indexOf('--volumes') >= 0) Object.keys(doc.volumes || {}).forEach(function (v) { if (st.volumes[proj + '_' + v]) { delete st.volumes[proj + '_' + v]; out.push(' Volume ' + proj + '_' + v + '  Removed'); } }); return U.ok(out.join('\n') + '\n'); }
      if (sub === 'stop' || sub === 'start' || sub === 'restart') { mine.forEach(function (c) { c.status = sub === 'stop' ? 'exited' : 'running'; c.exit = 0; c.started = Date.now(); out.push(' Container ' + c.name + '  ' + (sub === 'stop' ? 'Stopped' : 'Started')); }); return U.ok(out.join('\n') + '\n'); }
      return U.fail('unknown docker compose command: ' + sub);
    }

    var cmds = [];
    cmds.push(D('docker', async function (args, ctx) {
      var sub = args[0], rest = args.slice(1), out = [];
      if (!sub || sub === '--help' || sub === 'help') return U.ok('Usage:  docker COMMAND   (simulated Docker engine, nothing really runs)\n  run, ps, stop, start, restart, rm, logs, exec, inspect\n  pull, images, rmi, tag, push, build, history\n  network ls|create|rm|inspect|connect, volume ls|create|rm|inspect\n  compose up|down|ps|logs|config|build, system df, version\n');
      if (sub === 'version' || sub === '--version' || sub === '-v') return U.ok('Docker version 26.1.4, build 5650f9b (WiseLight simulator)\n');
      if (sub === 'compose') return compose(rest, ctx);
      if (sub === 'image' && rest[0] === 'ls') { sub = 'images'; rest = rest.slice(1); }
      if (sub === 'container') { var map = { ls: 'ps', rm: 'rm', inspect: 'inspect', prune: 'container-prune' }; sub = map[rest[0]] || rest[0]; rest = rest.slice(1); }
      if (sub === 'image' && rest[0]) { sub = { rm: 'rmi', pull: 'pull', build: 'build', inspect: 'image-inspect', history: 'history', prune: 'image-prune' }[rest[0]] || rest[0]; rest = rest.slice(1); }
      var o;
      switch (sub) {
        case 'pull': if (!rest[0]) return U.fail('"docker pull" requires exactly 1 argument.'); var im = pull(rest[0], out); return im ? U.ok(out.join('\n') + '\ndocker.io/' + (im.repo.indexOf('/') < 0 ? 'library/' : '') + im.repo + ':' + im.tag + '\n') : U.fail(out.join('\n'));
        case 'images': { var rows = [['REPOSITORY', 'TAG', 'IMAGE ID', 'CREATED', 'SIZE']]; Object.keys(st.images).forEach(function (k) { var i = st.images[k]; rows.push([i.repo, i.tag, i.id, ago(i.created), i.size + 'MB']); }); return U.ok(U.table(rows)); }
        case 'rmi': { o = opts(rest, []); var msgs = []; for (var a = 0; a < o._.length; a++) { var ref = norm(o._[a]), i = st.images[ref] ? ref : null; if (!i) { for (var k in st.images) if (st.images[k].id.indexOf(o._[a]) === 0) i = k; } if (!i) return U.fail('Error response from daemon: No such image: ' + o._[a]); var user = st.containers.filter(function (c) { return c.imageRef === i; })[0]; if (user && !one(o, '-f', '--force')) return U.fail('Error response from daemon: conflict: unable to remove repository reference "' + i + '" (must force) - container ' + user.id + ' is using its referenced image ' + st.images[i].id); msgs.push('Untagged: ' + i); msgs.push('Deleted: sha256:' + hex(64, st.images[i].id)); delete st.images[i]; } return U.ok(msgs.join('\n') + '\n'); }
        case 'tag': { var src = img(rest[0]); if (!src) return U.fail('Error response from daemon: No such image: ' + rest[0]); var dst = norm(rest[1]); var p = dst.split(':'), tg = p.pop(); st.images[dst] = Object.assign({}, src, { repo: p.join(':'), tag: tg }); return U.ok(''); }
        case 'push': { var pi = img(rest[0]); if (!pi) return U.fail('An image does not exist locally with the tag: ' + rest[0]); if (pi.repo.indexOf('/') < 0) return U.fail('denied: requested access to the resource is denied (tag the image as <registry or user>/' + pi.repo + ':' + pi.tag + ' first)'); var lines = ['The push refers to repository [' + (pi.repo.split('/').length > 2 || /\./.test(pi.repo.split('/')[0]) ? '' : 'docker.io/') + pi.repo + ']']; for (var l = 0; l < pi.layers; l++) lines.push(hex(12, pi.id + l) + ': ' + (st.pushed[pi.id + l] ? 'Layer already exists' : 'Pushed')); for (l = 0; l < pi.layers; l++) st.pushed[pi.id + l] = 1; lines.push(pi.tag + ': digest: sha256:' + hex(64, pi.id + pi.tag) + ' size: ' + (pi.layers * 527)); return U.ok(lines.join('\n') + '\n'); }
        case 'build': { o = opts(rest, ['-t', '--tag', '-f', '--file', '--target', '--build-arg']); if (!o._.length) return U.fail('ERROR: "docker buildx build" requires exactly 1 argument.'); return build(o, ctx, out); }
        case 'history': { var hi = img(rest[0]); if (!hi) return U.fail('Error response from daemon: No such image: ' + rest[0]); var rr = [['IMAGE', 'CREATED BY', 'SIZE']]; (hi.history || []).slice().reverse().forEach(function (h, i) { rr.push([i === 0 ? hi.id : '<missing>', h.by.slice(0, 60), h.size + 'MB']); }); rr.push(['<missing>', '(base image layers)', (hi.size - (hi.history || []).reduce(function (a, h) { return a + h.size; }, 0)) + 'MB']); return U.ok(U.table(rr)); }
        case 'run': return run(opts(rest, ['--name', '-p', '--publish', '-e', '--env', '-v', '--volume', '--network', '--net', '-w', '--workdir', '--restart', '--tmpfs', '--memory', '-m', '--cpus', '--env-file', '--entrypoint', '-u', '--user']).stopAtPos ? null : (function () { var withVal = ['--name', '-p', '--publish', '-e', '--env', '-v', '--volume', '--network', '--net', '-w', '--workdir', '--restart', '--tmpfs', '--memory', '-m', '--cpus', '--env-file', '--entrypoint', '-u', '--user']; var i = 0, flags = []; while (i < rest.length && rest[i][0] === '-') { flags.push(rest[i]); if (withVal.indexOf(rest[i]) >= 0) flags.push(rest[++i]); i++; } var oo = opts(flags, withVal); oo._ = rest.slice(i); return oo; })(), out);
        case 'ps': { o = opts(rest, ['-f', '--filter', '--format']); var list = one(o, '-a', '--all') ? st.containers : st.containers.filter(function (c) { return c.status === 'running' || c.status === 'paused'; }); list = fmtFilter(list, o); if (one(o, '-q', '--quiet')) return U.ok(list.map(function (c) { return c.id; }).join('\n') + (list.length ? '\n' : '')); return U.ok(psTable(list)); }
        case 'stop': case 'start': case 'restart': case 'kill': case 'pause': case 'unpause': {
          var names = rest.filter(function (x) { return x[0] !== '-'; }); if (!names.length) return U.fail('"docker ' + sub + '" requires at least 1 argument.'); var res = [];
          for (var n2 = 0; n2 < names.length; n2++) { var c = cont(names[n2]); if (!c) return U.fail('Error response from daemon: No such container: ' + names[n2]); if (sub === 'stop' || sub === 'kill') { if (c.status === 'running' || c.status === 'paused') { c.status = 'exited'; c.exit = sub === 'kill' ? 137 : (c.image.repo === 'nginx' ? 0 : 143); c.finished = Date.now(); } } else if (sub === 'pause') { if (c.status !== 'running') return U.fail('Error response from daemon: container ' + c.id + ' is not running'); c.status = 'paused'; } else if (sub === 'unpause') c.status = 'running'; else { c.status = longRunning(c.image, c.cmd) ? 'running' : 'exited'; c.started = Date.now(); c.logs += c.status === 'running' ? serviceLog(c.image, c) : programOutput(c.image, c.cmd, c); c.finished = Date.now(); } res.push(names[n2]); }
          return U.ok(res.join('\n') + '\n'); }
        case 'rm': { o = opts(rest, []); var res2 = []; for (var r3 = 0; r3 < o._.length; r3++) { var c3 = cont(o._[r3]); if (!c3) return U.fail('Error response from daemon: No such container: ' + o._[r3]); if (c3.status === 'running' && !one(o, '-f', '--force')) return U.fail('Error response from daemon: cannot remove container "/' + c3.name + '": container is running: stop the container before removing or force remove'); st.containers.splice(st.containers.indexOf(c3), 1); res2.push(o._[r3]); } return U.ok(res2.join('\n') + '\n'); }
        case 'logs': { o = opts(rest, ['--tail', '-n', '--since']); var c4 = cont(o._[0] || ''); if (!c4) return U.fail('Error response from daemon: No such container: ' + (o._[0] || '')); var L = c4.logs.split('\n'); if (L[L.length - 1] === '') L.pop(); var tl = one(o, '--tail', '-n'); if (tl) L = L.slice(-Number(tl)); return U.ok(L.join('\n') + (L.length ? '\n' : '')); }
        case 'exec': { var i5 = 0; while (rest[i5] && rest[i5][0] === '-') { if (/^(-e|--env|-w|--workdir|-u|--user)$/.test(rest[i5])) i5++; i5++; } var c5 = cont(rest[i5] || ''); if (!c5) return U.fail('Error response from daemon: No such container: ' + (rest[i5] || '')); if (c5.status !== 'running') return U.fail('Error response from daemon: container ' + c5.id + ' is not running'); var ecmd = rest.slice(i5 + 1); if (/^(bash|sh)$/.test(ecmd.join(' '))) return U.ok('(simulated: an interactive shell would open inside ' + c5.name + '; run single commands instead, e.g. docker exec ' + c5.name + ' env)\n'); if (c5.image.repo === 'postgres' && ecmd[0] === 'psql') return U.ok(' ?column? \n----------\n        1\n(1 row)\n'); return U.ok(programOutput(c5.image, ecmd, c5)); }
        case 'inspect': { var c6 = cont(rest[rest.length - 1] || ''); if (c6) { var fm = rest.indexOf('--format') >= 0 ? rest[rest.indexOf('--format') + 1] : rest.indexOf('-f') >= 0 ? rest[rest.indexOf('-f') + 1] : null; var j = JSON.parse(inspectContainer(c6))[0]; if (fm) { var path = (/\{\{\s*\.([\w.]+)\s*\}\}/.exec(fm) || [])[1]; var v = path ? path.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, j) : null; return U.ok((typeof v === 'object' ? JSON.stringify(v) : String(v)) + '\n'); } return U.ok(inspectContainer(c6)); } var i6 = img(rest[rest.length - 1] || ''); if (i6) return U.ok(JSON.stringify([{ Id: 'sha256:' + hex(64, i6.id), RepoTags: [i6.repo + ':' + i6.tag], Size: i6.size * 1048576, Config: { Env: i6.env || [], Cmd: i6.cmd ? [i6.cmd] : null, User: i6.user || '' }, RootFS: { Layers: Array.apply(null, Array(i6.layers)).map(function (_, i) { return 'sha256:' + hex(64, i6.id + i); }) } }], null, 2) + '\n'); return U.fail('Error: No such object: ' + rest[rest.length - 1]); }
        case 'network': {
          var ns = rest[0], nn = rest.filter(function (x) { return x[0] !== '-'; })[1];
          if (ns === 'ls') { var rows2 = [['NETWORK ID', 'NAME', 'DRIVER', 'SCOPE']]; Object.keys(st.networks).forEach(function (k) { rows2.push([hex(12, 'net' + k), k, st.networks[k].driver, 'local']); }); return U.ok(U.table(rows2)); }
          if (ns === 'create') { if (st.networks[nn]) return U.fail('Error response from daemon: network with name ' + nn + ' already exists'); st.networks[nn] = { driver: 'bridge', created: Date.now() }; return U.ok(hex(64, 'net' + nn) + '\n'); }
          if (ns === 'rm') { if (!st.networks[nn]) return U.fail('Error response from daemon: network ' + nn + ' not found'); if (st.networks[nn].builtin) return U.fail('Error response from daemon: ' + nn + ' is a pre-defined network and cannot be removed'); var usedBy = st.containers.filter(function (c) { return c.networks.indexOf(nn) >= 0 && c.status === 'running'; }); if (usedBy.length) return U.fail('Error response from daemon: error while removing network: network ' + nn + ' has active endpoints (' + usedBy.map(function (c) { return c.name; }).join(', ') + ')'); delete st.networks[nn]; return U.ok(nn + '\n'); }
          if (ns === 'connect') { var c7 = cont(rest[2]); if (!st.networks[rest[1]]) return U.fail('Error response from daemon: network ' + rest[1] + ' not found'); if (!c7) return U.fail('Error response from daemon: No such container: ' + rest[2]); if (c7.networks.indexOf(rest[1]) < 0) c7.networks.push(rest[1]); return U.ok(''); }
          if (ns === 'inspect') { if (!st.networks[nn]) return U.fail('Error: No such network: ' + nn); var members = st.containers.filter(function (c) { return c.networks.indexOf(nn) >= 0 && c.status === 'running'; }); return U.ok(JSON.stringify([{ Name: nn, Driver: st.networks[nn].driver, Containers: members.reduce(function (a, c, i) { a[c.id] = { Name: c.name, IPv4Address: '172.' + (17 + Object.keys(st.networks).indexOf(nn)) + '.0.' + (2 + i) + '/16' }; return a; }, {}), Note: nn === 'bridge' ? 'default bridge: containers reach each other by IP only' : 'user-defined network: containers reach each other by name (built-in DNS)' }], null, 2) + '\n'); }
          return U.fail('Usage:  docker network ls|create|rm|inspect|connect');
        }
        case 'volume': {
          var vs = rest[0], vn = rest[1];
          if (vs === 'ls') { var rows3 = [['DRIVER', 'VOLUME NAME']]; Object.keys(st.volumes).forEach(function (k) { rows3.push([st.volumes[k].driver, k]); }); return U.ok(U.table(rows3)); }
          if (vs === 'create') { if (!vn) vn = hex(64, 'anon' + Date.now()); if (!st.volumes[vn]) st.volumes[vn] = { driver: 'local', files: {}, created: Date.now() }; return U.ok(vn + '\n'); }
          if (vs === 'rm') { if (!st.volumes[vn]) return U.fail('Error response from daemon: get ' + vn + ': no such volume'); var inUse = st.containers.filter(function (c) { return c.mounts.some(function (m) { return m.source === vn; }); })[0]; if (inUse) return U.fail('Error response from daemon: remove ' + vn + ': volume is in use - [' + inUse.id + ']'); delete st.volumes[vn]; return U.ok(vn + '\n'); }
          if (vs === 'inspect') { if (!st.volumes[vn]) return U.fail('Error: No such volume: ' + vn); return U.ok(JSON.stringify([{ Name: vn, Driver: 'local', Mountpoint: '/var/lib/docker/volumes/' + vn + '/_data', Files: Object.keys(st.volumes[vn].files) }], null, 2) + '\n'); }
          if (vs === 'prune') { var gone = Object.keys(st.volumes).filter(function (k) { return !st.containers.some(function (c) { return c.mounts.some(function (m) { return m.source === k; }); }); }); gone.forEach(function (k) { delete st.volumes[k]; }); return U.ok('Deleted Volumes:\n' + gone.join('\n') + (gone.length ? '\n' : '') + '\nTotal reclaimed space: ' + gone.length * 12 + 'MB\n'); }
          return U.fail('Usage:  docker volume ls|create|rm|inspect|prune');
        }
        case 'container-prune': { var g = st.containers.filter(function (c) { return c.status === 'exited'; }); st.containers = st.containers.filter(function (c) { return c.status !== 'exited'; }); return U.ok('Deleted Containers:\n' + g.map(function (c) { return c.id; }).join('\n') + '\n'); }
        case 'system': if (rest[0] === 'df') { var tot = Object.keys(st.images).reduce(function (a, k) { return a + st.images[k].size; }, 0); return U.ok(U.table([['TYPE', 'TOTAL', 'ACTIVE', 'SIZE'], ['Images', Object.keys(st.images).length, Object.keys(st.images).filter(function (k) { return st.containers.some(function (c) { return c.imageRef === k; }); }).length, tot + 'MB'], ['Containers', st.containers.length, st.containers.filter(function (c) { return c.status === 'running'; }).length, '0B'], ['Local Volumes', Object.keys(st.volumes).length, '-', Object.keys(st.volumes).length * 12 + 'MB'], ['Build Cache', Object.keys(st.cache).length, 0, Object.keys(st.cache).length * 3 + 'MB']])); } return U.fail('Usage:  docker system df');
        default: return U.fail("docker: '" + sub + "' is not a docker command in this simulator.\nSee 'docker --help'.");
      }
    }));
    cmds.push(D('docker-compose', async function (args, ctx) { var r = await compose(args, ctx); return r; }));
    return cmds;
  });
})();
