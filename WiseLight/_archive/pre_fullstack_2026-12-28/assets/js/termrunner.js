/* WiseLight terminal runner (v1)
 * Turns .code-block[data-wl-term] into an editable Bash sandbox.
 * Engine: just-bash 3.6.5 (virtual Bash + in-memory file system, real grep/sed/awk/sort/cut/find ...),
 * loaded on first Run from assets/vendor/. Nothing touches the learner's computer.
 * Extra commands that need an operating system (ps, kill, free, df, systemctl, apt, journalctl,
 * crontab, curl, ping, ss, ssh ...) are simulated by WLTerm plugins and say so in `help-sim`.
 * Markup: <div class="code-block" data-wl-term="bash" [data-wl-seed="linux"] [data-wl-files='{"/path":"text"}']>
 *           <div class="code-header"><span class="code-label">bash · try it</span></div><pre><code>script</code></pre></div>
 * Each Run starts from a fresh copy of the seed files; the prompt under the output then keeps working on that state.
 */
(function () {
  'use strict';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var BASE = SELF ? SELF.replace(/js\/termrunner\.js(\?.*)?$/, '') : '../assets/';
  var VENDOR = BASE + 'vendor/just-bash-3.6.5.iife.js';
  var TIME_LIMIT = 15000, MAX_OUT = 200000;
  var HOME = '/home/user';

  var WLTerm = window.WLTerm = window.WLTerm || {};
  WLTerm.plugins = WLTerm.plugins || [];
  WLTerm.seeds = WLTerm.seeds || {};
  WLTerm.register = function (fn) { WLTerm.plugins.push(fn); };

  var libPromise = null;
  function loadLib() {
    if (window.WLBashLib) return Promise.resolve(window.WLBashLib);
    if (libPromise) return libPromise;
    libPromise = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = VENDOR;
      s.onload = function () { window.WLBashLib ? res(window.WLBashLib) : rej(new Error('The terminal engine loaded but did not start.')); };
      s.onerror = function () { libPromise = null; rej(new Error('Could not load the terminal engine (' + VENDOR + '). Check that the site files are complete and try again.')); };
      document.head.appendChild(s);
    });
    return libPromise;
  }
  WLTerm.loadLib = loadLib;

  /* ---------------- helpers shared by plugins ---------------- */
  function ok(out) { return { stdout: out == null ? '' : String(out), stderr: '', exitCode: 0 }; }
  function fail(err, code, out) { return { stdout: out || '', stderr: err ? String(err).replace(/\n?$/, '\n') : '', exitCode: code == null ? 1 : code }; }
  function pad(s, n, right) { s = String(s); if (s.length >= n) return s; var p = new Array(n - s.length + 1).join(' '); return right ? p + s : s + p; }
  function table(rows, rightCols) {
    var w = [];
    rows.forEach(function (r) { r.forEach(function (c, i) { w[i] = Math.max(w[i] || 0, String(c).length); }); });
    return rows.map(function (r) { return r.map(function (c, i) { return i === r.length - 1 ? String(c) : pad(c, w[i], rightCols && rightCols.indexOf(i) >= 0); }).join('  ').replace(/\s+$/, ''); }).join('\n') + '\n';
  }
  function shq(a) { return /^[\w@%+=:,.\/-]+$/.test(a) ? a : "'" + String(a).replace(/'/g, "'\\''") + "'"; }
  function stdinText(ctx) { var s = ctx.stdin; if (s == null) return ''; if (typeof s === 'string') return s; try { return new TextDecoder().decode(s); } catch (e) { return String(s); } }
  async function readText(ctx, p) { return String(await ctx.fs.readFile(ctx.fs.resolvePath(ctx.cwd, p))); }
  async function writeText(ctx, p, text) { var full = ctx.fs.resolvePath(ctx.cwd, p); await ctx.fs.writeFile(full, text); return full; }
  WLTerm.util = { ok: ok, fail: fail, pad: pad, table: table, shq: shq, stdinText: stdinText, readText: readText, writeText: writeText };

  /* ---------------- default Linux sample files ---------------- */
  function logLines() {
    var lv = ['INFO', 'INFO', 'DEBUG', 'INFO', 'WARN', 'INFO', 'ERROR', 'INFO', 'DEBUG', 'INFO'];
    var msg = ['pipeline started', 'reading /data/inbox/orders.csv', 'opened connection to postgres:5432', 'loaded 500 rows into staging.orders',
      'disk usage at 85% on /data', 'row count check passed (1024 rows)', 'connection failed: timeout after 30s', 'retrying in 10s (attempt 2 of 3)',
      'schema check passed', 'pipeline finished in 42s'];
    var out = [];
    for (var i = 0; i < 30; i++) {
      var m = i % 10, mm = ('0' + (i * 2)).slice(-2);
      out.push('2025-01-15 02:' + mm + ':00 [' + lv[m] + '] ' + (i === 23 ? 'connection failed: permission denied for table orders' : msg[m]));
    }
    return out.join('\n') + '\n';
  }
  WLTerm.seeds.linux = {
    '/home/user/.bashrc': "# ~/.bashrc\nexport PATH=\"$HOME/bin:$PATH\"\nalias ll='ls -la'\n",
    '/home/user/data/sales.csv': 'id,region,product,amount,sale_date\n1,EU,laptop,1200,2025-01-03\n2,US,phone,650,2025-01-03\n3,EU,phone,700,2025-01-04\n4,APAC,tablet,400,2025-01-04\n5,US,laptop,1350,2025-01-05\n6,EU,tablet,380,2025-01-06\n7,US,phone,640,2025-01-06\n8,APAC,laptop,1100,2025-01-07\n',
    '/home/user/data/orders.csv': 'order_id,customer_id,status,total\n1001,C01,DELIVERED,120.50\n1002,C02,PENDING,89.99\n1003,C01,CANCELLED,15.00\n1004,C03,DELIVERED,240.00\n1005,C04,PENDING,60.25\n',
    '/home/user/data/customers.csv': 'customer_id,name,city\nC01,Alice,London\nC02,Bob,Paris\nC03,Chen,Singapore\nC04,Diana,New York\n',
    '/home/user/scripts/load.sh': '#!/bin/bash\n# Load the daily sales file\nset -euo pipefail\nfile="${1:-$HOME/data/sales.csv}"\necho "Loading $file"\nrows=$(tail -n +2 "$file" | wc -l)\necho "Loaded $rows rows"\n',
    '/home/user/notes.txt': 'Remember: back up /data before the weekly cleanup.\n',
    '/var/log/pipeline.log': logLines(),
    '/var/log/error.log': '2025-01-15 02:12:00 ERROR connection failed: timeout after 30s\n2025-01-15 02:46:00 ERROR connection failed: permission denied for table orders\n2025-01-16 02:12:00 ERROR disk full on /data\n',
    '/etc/hosts': '127.0.0.1   localhost\n10.0.0.12   db.internal postgres\n10.0.0.20   api.internal\n',
    '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nuser:x:1000:1000:Learner:/home/user:/bin/bash\nalice:x:1001:1002:Alice Data Engineer:/home/alice:/bin/bash\nbob:x:1002:1003:Bob Analyst:/home/bob:/bin/bash\npostgres:x:113:120:PostgreSQL:/var/lib/postgresql:/bin/bash\n',
    '/etc/group': 'root:x:0:\nsudo:x:27:user\nuser:x:1000:\ndataeng:x:1002:user,alice\nanalysts:x:1003:bob\n',
    '/opt/etl/config.ini': '[database]\nhost=db.internal\nport=5432\nname=warehouse\n\n[paths]\ninbox=/data/inbox\narchive=/data/archive\n',
    '/data/inbox/.keep': '',
    '/data/archive/.keep': '',
    '/tmp/scratch.txt': 'temporary notes\n'
  };

  /* ---------------- built-in simulated "OS" commands ---------------- */
  WLTerm.register(function (api) {
    var D = api.defineCommand, st = api.state;
    st.root = false;
    st.procs = [
      { pid: 1, ppid: 0, user: 'root', cpu: 0.0, mem: 0.3, rss: 11800, stat: 'Ss', start: '02:00', cmd: '/sbin/init' },
      { pid: 412, ppid: 1, user: 'root', cpu: 0.0, mem: 0.2, rss: 7900, stat: 'Ss', start: '02:00', cmd: '/usr/sbin/sshd -D', svc: 'ssh' },
      { pid: 437, ppid: 1, user: 'root', cpu: 0.0, mem: 0.1, rss: 3100, stat: 'Ss', start: '02:00', cmd: '/usr/sbin/cron -f', svc: 'cron' },
      { pid: 588, ppid: 1, user: 'postgres', cpu: 3.8, mem: 6.4, rss: 262144, stat: 'Ss', start: '02:00', cmd: '/usr/lib/postgresql/16/bin/postgres', svc: 'postgresql' },
      { pid: 1001, ppid: 1, user: 'user', cpu: 82.4, mem: 12.5, rss: 524288, stat: 'R', start: '02:05', cmd: 'python3 etl_loader.py --date 2025-01-15' },
      { pid: 1002, ppid: 1, user: 'user', cpu: 45.1, mem: 25.0, rss: 1048576, stat: 'Sl', start: '02:05', cmd: 'java -Xmx1g spark_worker' },
      { pid: 1003, ppid: 1, user: 'user', cpu: 0.0, mem: 0.4, rss: 16384, stat: 'S', start: '02:10', cmd: 'bash cleanup.sh', ignoreTerm: true },
      { pid: 2001, ppid: 1, user: 'user', cpu: 0.0, mem: 0.1, rss: 5200, stat: 'Ss', start: '09:00', cmd: '-bash' }
    ];
    st.nextPid = 2100;
    st.services = {
      ssh: { desc: 'OpenBSD Secure Shell server', installed: true, active: true, enabled: true, port: 22, pkg: 'openssh-server' },
      cron: { desc: 'Regular background program processing daemon', installed: true, active: true, enabled: true, pkg: 'cron' },
      postgresql: { desc: 'PostgreSQL RDBMS', installed: true, active: true, enabled: true, port: 5432, pkg: 'postgresql' },
      nginx: { desc: 'A high performance web server and a reverse proxy server', installed: false, active: false, enabled: false, port: 80, pkg: 'nginx', bin: '/usr/sbin/nginx' },
      redis: { desc: 'Advanced key-value store', installed: false, active: false, enabled: false, port: 6379, pkg: 'redis-server', unit: 'redis-server', bin: '/usr/bin/redis-server' }
    };
    st.journal = [
      'Jan 15 02:00:01 wiselight systemd[1]: Started cron.service - Regular background program processing daemon.',
      'Jan 15 02:00:02 wiselight systemd[1]: Started postgresql.service - PostgreSQL RDBMS.',
      'Jan 15 02:12:00 wiselight postgres[588]: LOG:  connection received: host=10.0.0.20',
      'Jan 15 02:46:00 wiselight postgres[588]: ERROR:  permission denied for table orders',
      'Jan 15 03:00:01 wiselight CRON[1500]: (user) CMD (/home/user/scripts/load.sh)'
    ];
    st.crontab = null;
    st.apt = { updated: false };

    function sigName(s) {
      var map = { '1': 'HUP', '2': 'INT', '9': 'KILL', '15': 'TERM', '18': 'CONT', '19': 'STOP' };
      s = String(s).toUpperCase().replace(/^SIG/, '');
      return map[s] || s;
    }
    function findProc(pid) { for (var i = 0; i < st.procs.length; i++) if (st.procs[i].pid === pid) return st.procs[i]; return null; }
    function removeProc(pid) { st.procs = st.procs.filter(function (p) { return p.pid !== pid; }); }
    function vsz(p) { return Math.round(p.rss * 1.6); }
    function time(p) { return p.cpu > 40 ? '0:21' : p.cpu > 1 ? '0:03' : '0:00'; }
    function unitName(n) { return String(n || '').replace(/\.service$/, ''); }
    function svcByName(n) {
      n = unitName(n);
      for (var k in st.services) { var s = st.services[k]; if (k === n || s.unit === n) return { key: k, s: s }; }
      return null;
    }
    function journal(line) { st.journal.push('Jan 15 ' + new Date().toTimeString().slice(0, 8) + ' wiselight ' + line); }
    function startSvc(k, s) {
      if (s.active) return;
      s.active = true;
      var pid = st.nextPid++;
      s.pid = pid;
      st.procs.push({ pid: pid, ppid: 1, user: k === 'postgresql' ? 'postgres' : 'root', cpu: 0.1, mem: 0.5, rss: 12000, stat: 'Ss', start: new Date().toTimeString().slice(0, 5), cmd: (s.bin || '/usr/sbin/' + k) + (k === 'nginx' ? ' -g daemon on;' : ''), svc: k });
      journal('systemd[1]: Started ' + (s.unit || k) + '.service - ' + s.desc + '.');
    }
    function stopSvc(k, s) {
      if (!s.active) return;
      s.active = false;
      st.procs = st.procs.filter(function (p) { return p.svc !== k; });
      journal('systemd[1]: Stopped ' + (s.unit || k) + '.service - ' + s.desc + '.');
    }
    WLTerm.util.startSvc = startSvc; WLTerm.util.stopSvc = stopSvc;

    var cmds = [];
    cmds.push(D('help-sim', async function () {
      return ok('Simulated in this sandbox (there is no real operating system or network):\n' +
        '  ps, top -b -n 1, pgrep, pkill, kill, free, df, uptime, id, groups, umask, sudo\n' +
        '  systemctl, journalctl, apt / apt-get, reboot, crontab, cron-next (WiseLight helper)\n' +
        '  curl (only http(s)://api.example.com and http://localhost:8080), ping, ss, netstat, nslookup, dig, nc, ssh, scp, bc\n' +
        'Real implementations (run inside your browser): files and folders, pipes, redirection, variables, loops,\n' +
        '  functions, grep, sed, awk, cut, sort, uniq, wc, head, tail, tr, find, xargs, jq, chmod, ln, tar, gzip and more.\n' + ((window.WLTerm && window.WLTerm.helpExtra) || []).join(''));
    }));

    cmds.push(D('ps', async function (args) {
      var a = args.join(' '), procs = st.procs.slice();
      var sort = (a.match(/--sort[= ]?(-?)(%cpu|%mem|pid|rss)/) || []);
      if (sort[2]) {
        var key = { '%cpu': 'cpu', '%mem': 'mem', pid: 'pid', rss: 'rss' }[sort[2]];
        procs.sort(function (x, y) { return sort[1] === '-' ? y[key] - x[key] : x[key] - y[key]; });
      }
      var pm = a.match(/-p\s*([\d,]+)/);
      if (pm) { var want = pm[1].split(',').map(Number); procs = procs.filter(function (p) { return want.indexOf(p.pid) >= 0; }); }
      var self = { pid: st.nextPid + 50, ppid: 2001, user: 'user', cpu: 0, mem: 0.1, rss: 3600, stat: 'R+', start: new Date().toTimeString().slice(0, 5), cmd: 'ps ' + a };
      if (/(^|\s)(aux|-aux|axu)(\s|$)/.test(a)) {
        var rows = [['USER', 'PID', '%CPU', '%MEM', 'VSZ', 'RSS', 'TTY', 'STAT', 'START', 'TIME', 'COMMAND']];
        procs.concat(pm ? [] : [self]).forEach(function (p) { rows.push([p.user, p.pid, p.cpu.toFixed(1), p.mem.toFixed(1), vsz(p), p.rss, p.pid >= 2000 ? 'pts/0' : '?', p.stat, p.start, time(p), p.cmd]); });
        return ok(table(rows, [1, 2, 3, 4, 5]));
      }
      if (/(^|\s)-(ef|e|A)(\s|$)/.test(a)) {
        var r2 = [['UID', 'PID', 'PPID', 'C', 'STIME', 'TTY', 'TIME', 'CMD']];
        procs.concat(pm ? [] : [self]).forEach(function (p) { r2.push([p.user, p.pid, p.ppid, Math.round(p.cpu), p.start, p.pid >= 2000 ? 'pts/0' : '?', '00:00:' + time(p).slice(2), p.cmd]); });
        return ok(table(r2, [1, 2, 3]));
      }
      if (pm) {
        if (!procs.length) return fail('', 1, '    PID TTY          TIME CMD\n');
        var r3 = [['PID', 'TTY', 'TIME', 'CMD']];
        procs.forEach(function (p) { r3.push([p.pid, '?', '00:00:' + time(p).slice(2), p.cmd.split(' ')[0].split('/').pop()]); });
        return ok(table(r3, [0]));
      }
      return ok(table([['PID', 'TTY', 'TIME', 'CMD'], [2001, 'pts/0', '00:00:00', 'bash'], [self.pid, 'pts/0', '00:00:00', 'ps']], [0]));
    }));

    cmds.push(D('top', async function (args) {
      if (args.indexOf('-b') < 0) return fail('top: the interactive screen is not available here. Use: top -b -n 1', 1);
      var procs = st.procs.slice().sort(function (x, y) { return y.cpu - x.cpu; });
      var used = procs.reduce(function (s, p) { return s + p.rss; }, 0) / 1024;
      var head = 'top - ' + new Date().toTimeString().slice(0, 8) + ' up 7:12,  1 user,  load average: 1.42, 1.10, 0.95\n' +
        'Tasks: ' + procs.length + ' total,   1 running, ' + (procs.length - 1) + ' sleeping,   0 stopped,   0 zombie\n' +
        '%Cpu(s): 32.4 us,  4.1 sy,  0.0 ni, 62.9 id,  0.4 wa,  0.0 hi,  0.2 si,  0.0 st\n' +
        'MiB Mem :   8192.0 total, ' + (8192 - used - 2048).toFixed(1) + ' free, ' + used.toFixed(1) + ' used,   2048.0 buff/cache\n\n';
      var rows = [['PID', 'USER', 'PR', 'NI', 'RES', 'S', '%CPU', '%MEM', 'TIME+', 'COMMAND']];
      procs.forEach(function (p) { rows.push([p.pid, p.user, 20, 0, p.rss, p.stat.charAt(0), p.cpu.toFixed(1), p.mem.toFixed(1), time(p) + '.00', p.cmd.split(' ')[0].split('/').pop()]); });
      return ok(head + table(rows, [0, 4, 6, 7]));
    }));

    cmds.push(D('pgrep', async function (args) {
      var list = args.indexOf('-l') >= 0 || args.indexOf('-a') >= 0, full = args.indexOf('-f') >= 0;
      var pat = args.filter(function (x) { return x.charAt(0) !== '-'; })[0];
      if (!pat) return fail('pgrep: no matching criteria specified', 2);
      var re; try { re = new RegExp(pat); } catch (e) { return fail('pgrep: invalid pattern', 2); }
      var hits = st.procs.filter(function (p) { var name = p.cmd.split(' ')[0].split('/').pop(); return re.test(full ? p.cmd : name) || (!full && re.test(p.cmd.split(' ')[1] || '') && /python|java|bash/.test(name)); });
      if (!hits.length) return { stdout: '', stderr: '', exitCode: 1 };
      return ok(hits.map(function (p) { return list ? p.pid + ' ' + (args.indexOf('-a') >= 0 ? p.cmd : p.cmd.split(' ')[0].split('/').pop()) : p.pid; }).join('\n') + '\n');
    }));

    function signal(p, sig) {
      if (p.pid === 1 || (p.user !== 'user' && !st.root)) return 'kill: (' + p.pid + ') - Operation not permitted';
      if (sig === 'KILL') { removeProc(p.pid); if (p.svc && st.services[p.svc]) st.services[p.svc].active = false; return ''; }
      if (sig === 'TERM' || sig === 'INT') {
        if (p.ignoreTerm) { p.note = 'ignored SIGTERM'; return ''; }
        removeProc(p.pid); if (p.svc && st.services[p.svc]) st.services[p.svc].active = false; return '';
      }
      if (sig === 'STOP') { p.stat = 'T'; p.cpu = 0; return ''; }
      if (sig === 'CONT') { p.stat = 'S'; return ''; }
      if (sig === 'HUP') { if (p.svc) journal(p.svc + '[' + p.pid + ']: received SIGHUP, reloading configuration'); else removeProc(p.pid); return ''; }
      return '';
    }
    cmds.push(D('kill', async function (args) {
      if (args[0] === '-l' || args[0] === '-L') return ok(' 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 9) SIGKILL\n15) SIGTERM\t18) SIGCONT\t19) SIGSTOP\t20) SIGTSTP\n');
      var sig = 'TERM', pids = [], i = 0;
      for (; i < args.length; i++) {
        var a = args[i];
        if (a === '-s' || a === '-n') { sig = sigName(args[++i]); continue; }
        if (/^-/.test(a)) { sig = sigName(a.slice(1)); continue; }
        pids.push(a);
      }
      if (!pids.length) return fail('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid ...', 2);
      var errs = [];
      pids.forEach(function (x) {
        var p = findProc(Number(x));
        if (!/^\d+$/.test(x)) errs.push('kill: ' + x + ': arguments must be process or job IDs');
        else if (!p) errs.push('kill: (' + x + ') - No such process');
        else { var e = signal(p, sig); if (e) errs.push(e); }
      });
      return errs.length ? fail(errs.join('\n'), 1) : ok('');
    }));
    cmds.push(D('pkill', async function (args) {
      var sig = 'TERM', pat = null;
      args.forEach(function (a) { if (/^-/.test(a) && a !== '-f') sig = sigName(a.slice(1)); else if (a !== '-f') pat = a; });
      if (!pat) return fail('pkill: no matching criteria specified', 2);
      var re = new RegExp(pat), hit = st.procs.filter(function (p) { return re.test(p.cmd); });
      if (!hit.length) return { stdout: '', stderr: '', exitCode: 1 };
      hit.forEach(function (p) { signal(p, sig); });
      return ok('');
    }));

    cmds.push(D('free', async function (args) {
      var used = Math.round(st.procs.reduce(function (s, p) { return s + p.rss; }, 0) / 1024), total = 8192, cache = 2048, free = total - used - cache;
      var h = args.indexOf('-h') >= 0, g = args.indexOf('-g') >= 0;
      function f(m) { return h ? (m >= 1024 ? (m / 1024).toFixed(1) + 'Gi' : m + 'Mi') : g ? Math.round(m / 1024) : args.indexOf('-m') >= 0 ? m : m * 1024; }
      return ok(table([['', 'total', 'used', 'free', 'shared', 'buff/cache', 'available'],
        ['Mem:', f(total), f(used), f(free), f(64), f(cache), f(free + cache - 300)],
        ['Swap:', f(2048), f(0), f(2048)]], [1, 2, 3, 4, 5, 6]));
    }));
    cmds.push(D('df', async function (args) {
      var h = args.indexOf('-h') >= 0;
      var rows = [['Filesystem', h ? 'Size' : '1K-blocks', 'Used', 'Avail', 'Use%', 'Mounted on'],
        ['/dev/sda1', h ? '50G' : 52428800, h ? '21G' : 22020096, h ? '29G' : 30408704, '42%', '/'],
        ['/dev/sdb1', h ? '200G' : 209715200, h ? '170G' : 178257920, h ? '30G' : 31457280, '85%', '/data'],
        ['tmpfs', h ? '3.9G' : 4089446, h ? '0' : 0, h ? '3.9G' : 4089446, '0%', '/dev/shm']];
      var path = args.filter(function (x) { return x.charAt(0) !== '-'; })[0];
      if (path) rows = [rows[0]].concat(rows.slice(1).filter(function (r) { return path.indexOf('/data') === 0 ? r[5] === '/data' : r[5] === '/'; }));
      return ok(table(rows, [1, 2, 3, 4]));
    }));
    cmds.push(D('uptime', async function () { return ok(' ' + new Date().toTimeString().slice(0, 8) + ' up  7:12,  1 user,  load average: 1.42, 1.10, 0.95\n'); }));
    cmds.push(D('id', async function (args) {
      var u = args[0] || 'user';
      var ids = { user: 'uid=1000(user) gid=1000(user) groups=1000(user),27(sudo),1002(dataeng)', alice: 'uid=1001(alice) gid=1002(dataeng) groups=1002(dataeng)', bob: 'uid=1002(bob) gid=1003(analysts) groups=1003(analysts)', root: 'uid=0(root) gid=0(root) groups=0(root)' };
      if (st.root && !args[0]) u = 'root';
      return ids[u] ? ok(ids[u] + '\n') : fail('id: \u2018' + u + '\u2019: no such user', 1);
    }));
    cmds.push(D('groups', async function (args) {
      var g = { user: 'user sudo dataeng', alice: 'dataeng', bob: 'analysts', root: 'root' }, u = args[0] || 'user';
      return g[u] ? ok((args[0] ? u + ' : ' : '') + g[u] + '\n') : fail('groups: \u2018' + u + '\u2019: no such user', 1);
    }));
    cmds.push(D('umask', async function (args) { return args.length ? ok('') : ok('0022\n'); }));
    cmds.push(D('sudo', async function (args, ctx) {
      while (args.length && /^-/.test(args[0])) args = args.slice(1);
      if (!args.length) return fail('usage: sudo command', 1);
      var prev = st.root; st.root = true;
      try { return await ctx.exec(args.map(shq).join(' '), { cwd: ctx.cwd, stdin: stdinText(ctx) }); }
      finally { st.root = prev; }
    }));

    /* ---- systemd ---- */
    cmds.push(D('systemctl', async function (args) {
      var opts = args.filter(function (a) { return /^-/.test(a); }), pos = args.filter(function (a) { return !/^-/.test(a); });
      var verb = pos[0], units = pos.slice(1);
      if (!verb) verb = 'list-units';
      if (verb === 'list-units' || verb === 'list-unit-files') {
        var rows = [verb === 'list-units' ? ['UNIT', 'LOAD', 'ACTIVE', 'SUB', 'DESCRIPTION'] : ['UNIT FILE', 'STATE']];
        Object.keys(st.services).forEach(function (k) {
          var s = st.services[k]; if (!s.installed) return;
          if (verb === 'list-units' && !s.active && opts.indexOf('--all') < 0) return;
          rows.push(verb === 'list-units' ? [(s.unit || k) + '.service', 'loaded', s.active ? 'active' : 'inactive', s.active ? 'running' : 'dead', s.desc] : [(s.unit || k) + '.service', s.enabled ? 'enabled' : 'disabled']);
        });
        return ok(table(rows) + '\n' + (rows.length - 1) + ' units listed.\n');
      }
      if (verb === 'daemon-reload') return st.root ? ok('') : fail('Failed to reload daemon: Interactive authentication required.', 1);
      if (!units.length) return fail('Too few arguments.', 1);
      var out = '', err = '', code = 0;
      for (var i = 0; i < units.length; i++) {
        var hit = svcByName(units[i]);
        if (!hit || !hit.s.installed) {
          if (verb === 'is-active') { out += 'inactive\n'; code = 3; continue; }
          if (verb === 'is-enabled') { err += 'Failed to get unit file state for ' + unitName(units[i]) + '.service: No such file or directory\n'; code = 1; continue; }
          err += (verb === 'status' ? 'Unit ' + unitName(units[i]) + '.service could not be found.' : 'Failed to ' + verb + ' ' + unitName(units[i]) + '.service: Unit ' + unitName(units[i]) + '.service not found.') + '\n';
          code = verb === 'status' ? 4 : 5; continue;
        }
        var k = hit.key, s = hit.s, name = (s.unit || k) + '.service';
        if (verb === 'status') {
          out += (s.active ? '\u25cf ' : '\u25cb ') + name + ' - ' + s.desc + '\n' +
            '     Loaded: loaded (/lib/systemd/system/' + name + '; ' + (s.enabled ? 'enabled' : 'disabled') + '; preset: enabled)\n' +
            '     Active: ' + (s.active ? 'active (running) since Wed 2025-01-15 02:00:02 UTC' : 'inactive (dead)') + '\n' +
            (s.active && s.pid ? '   Main PID: ' + s.pid + ' (' + k + ')\n' : '') + '\n';
          if (!s.active) code = 3;
          continue;
        }
        if (verb === 'is-active') { out += (s.active ? 'active' : 'inactive') + '\n'; if (!s.active) code = 3; continue; }
        if (verb === 'is-enabled') { out += (s.enabled ? 'enabled' : 'disabled') + '\n'; if (!s.enabled) code = 1; continue; }
        if (!st.root) { err += 'Failed to ' + verb + ' ' + name + ': Interactive authentication required.\nSee system logs and \'systemctl status ' + name + '\' for details.\n(Tip: run it with sudo.)\n'; code = 1; continue; }
        if (verb === 'start') startSvc(k, s);
        else if (verb === 'stop') stopSvc(k, s);
        else if (verb === 'restart') { stopSvc(k, s); startSvc(k, s); }
        else if (verb === 'reload') { if (!s.active) { err += 'Job for ' + name + ' failed: unit is not active.\n'; code = 1; } else journal(k + '[' + s.pid + ']: reloading configuration'); }
        else if (verb === 'enable' || verb === 'disable') {
          var on = verb === 'enable';
          if (s.enabled !== on) err += (on ? 'Created symlink /etc/systemd/system/multi-user.target.wants/' + name + ' \u2192 /lib/systemd/system/' + name + '.' : 'Removed "/etc/systemd/system/multi-user.target.wants/' + name + '".') + '\n';
          s.enabled = on;
          if (opts.indexOf('--now') >= 0) { if (on) startSvc(k, s); else stopSvc(k, s); }
        }
        else { err += 'Unknown command verb ' + verb + '.\n'; code = 1; }
      }
      return { stdout: out, stderr: err, exitCode: code };
    }));
    cmds.push(D('reboot', async function () {
      if (!st.root) return fail('Call to Reboot failed: Interactive authentication required.\n(Tip: run it with sudo.)', 1);
      var out = 'Rebooting (simulated)...\n';
      Object.keys(st.services).forEach(function (k) { var s = st.services[k]; if (!s.installed) return; stopSvc(k, s); });
      st.procs = st.procs.filter(function (p) { return p.pid < 1000 && !p.svc || p.pid === 1 || p.pid === 2001; });
      Object.keys(st.services).forEach(function (k) { var s = st.services[k]; if (s.installed && s.enabled) startSvc(k, s); });
      Object.keys(st.services).forEach(function (k) { var s = st.services[k]; if (s.installed) out += '  ' + pad((s.unit || k) + '.service', 26) + (s.active ? 'started (enabled)' : 'not started (disabled)') + '\n'; });
      return ok(out + 'System is back up.\n');
    }));
    cmds.push(D('journalctl', async function (args) {
      var unit = null, n = null, prio = null, grepPat = null;
      for (var i = 0; i < args.length; i++) {
        if (args[i] === '-u' || args[i] === '--unit') unit = unitName(args[++i]);
        else if (/^--unit=/.test(args[i])) unit = unitName(args[i].split('=')[1]);
        else if (args[i] === '-n' || args[i] === '--lines') n = Number(args[++i]);
        else if (args[i] === '-p' || args[i] === '--priority') prio = args[++i];
        else if (args[i] === '-g' || args[i] === '--grep') grepPat = args[++i];
        else if (args[i] === '-f' || args[i] === '--follow') return fail('journalctl: --follow keeps running forever; use -n 20 here instead.', 1);
      }
      var lines = st.journal.slice();
      if (unit) { var hit = svcByName(unit); var key = hit ? hit.key : unit; lines = lines.filter(function (l) { return l.indexOf(key) >= 0; }); }
      if (prio && /^(err|3|crit|2|alert|1|emerg|0)$/.test(prio)) lines = lines.filter(function (l) { return /ERROR|failed|FATAL/i.test(l); });
      if (grepPat) { var re = new RegExp(grepPat, 'i'); lines = lines.filter(function (l) { return re.test(l); }); }
      if (n) lines = lines.slice(-n);
      return ok(lines.length ? lines.join('\n') + '\n' : '-- No entries --\n');
    }));

    /* ---- apt ---- */
    async function apt(args) {
      var verb = args.filter(function (a) { return !/^-/.test(a); })[0], pkgs = args.filter(function (a) { return !/^-/.test(a); }).slice(1);
      if (verb === 'list') {
        var rows = Object.keys(st.services).filter(function (k) { return st.services[k].installed; }).map(function (k) { return st.services[k].pkg + '/stable,now 1.0 amd64 [installed]'; });
        return ok('Listing... Done\n' + rows.join('\n') + '\n');
      }
      if (verb === 'search') return ok('Sorting... Done\nFull Text Search... Done\n' + Object.keys(st.services).map(function (k) { return st.services[k].pkg + '/stable 1.0 amd64\n  ' + st.services[k].desc; }).filter(function (l) { return !pkgs[0] || l.indexOf(pkgs[0]) >= 0; }).join('\n') + '\n');
      if (!st.root && /^(update|install|remove|purge|upgrade)$/.test(verb)) return fail('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root? (Tip: use sudo.)', 100);
      if (verb === 'update') { st.apt.updated = true; return ok('Hit:1 http://deb.debian.org/debian bookworm InRelease\nReading package lists... Done\nAll packages are up to date. (simulated)\n'); }
      if (verb === 'upgrade') return ok('Reading package lists... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n');
      if (verb === 'install' || verb === 'remove' || verb === 'purge') {
        var out = 'Reading package lists... Done\nBuilding dependency tree... Done\n', err = '';
        pkgs.forEach(function (p) {
          var k = null; Object.keys(st.services).forEach(function (x) { if (st.services[x].pkg === p || x === p) k = x; });
          if (!k) { if (verb === 'install' && /^(jq|htop|tree|curl|unzip|git|python3|vim|nano|wget)$/.test(p)) { out += p + ' is already the newest version. (simulated)\n'; return; } err += 'E: Unable to locate package ' + p + '\n'; return; }
          var s = st.services[k];
          if (verb === 'install') {
            if (s.installed) { out += p + ' is already the newest version.\n'; return; }
            s.installed = true; s.enabled = true; out += 'Setting up ' + p + ' (1.0) ...\nCreated symlink /etc/systemd/system/multi-user.target.wants/' + (s.unit || k) + '.service.\n'; startSvc(k, s);
          } else { stopSvc(k, s); s.installed = false; s.enabled = false; out += 'Removing ' + p + ' (1.0) ...\n'; }
        });
        return { stdout: out, stderr: err, exitCode: err ? 100 : 0 };
      }
      return fail('E: Invalid operation ' + (verb || ''), 100);
    }
    cmds.push(D('apt', async function (args) { return apt(args); }));
    cmds.push(D('apt-get', async function (args) { return apt(args); }));

    /* ---- cron ---- */
    var NAMES = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
    var RANGES = [[0, 59, 'minute'], [0, 23, 'hour'], [1, 31, 'day of month'], [1, 12, 'month'], [0, 7, 'day of week']];
    function parseField(f, idx) {
      var lo = RANGES[idx][0], hi = RANGES[idx][1], set = {};
      var parts = f.toLowerCase().split(',');
      for (var i = 0; i < parts.length; i++) {
        var m = parts[i].match(/^(\*|[a-z0-9]+(?:-[a-z0-9]+)?)(?:\/(\d+))?$/);
        if (!m) throw new Error('bad ' + RANGES[idx][2] + ' "' + f + '"');
        var step = m[2] ? Number(m[2]) : 1, a, b;
        if (step < 1) throw new Error('bad step in ' + RANGES[idx][2]);
        if (m[1] === '*') { a = lo; b = hi; }
        else {
          var ab = m[1].split('-').map(function (x) { return /^\d+$/.test(x) ? Number(x) : NAMES[x.slice(0, 3)]; });
          if (ab.some(function (x) { return x === undefined; })) throw new Error('bad ' + RANGES[idx][2] + ' "' + f + '"');
          a = ab[0]; b = ab.length > 1 ? ab[1] : (m[2] ? hi : ab[0]);
        }
        if (a < lo || b > hi || a > b) throw new Error('bad ' + RANGES[idx][2] + ' "' + f + '" (allowed ' + lo + '-' + hi + ')');
        for (var v = a; v <= b; v += step) set[idx === 4 && v === 7 ? 0 : v] = true;
      }
      return set;
    }
    var MACROS = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' };
    function parseCron(expr) {
      expr = String(expr).trim(); if (MACROS[expr]) expr = MACROS[expr];
      var f = expr.split(/\s+/);
      if (f.length !== 5) throw new Error('expected 5 time fields (minute hour day-of-month month day-of-week), got ' + f.length);
      return { sets: f.map(parseField), dom: f[2] !== '*', dow: f[4] !== '*' };
    }
    function cronMatch(c, d) {
      var s = c.sets;
      if (!s[0][d.getMinutes()] || !s[1][d.getHours()] || !s[3][d.getMonth() + 1]) return false;
      var domOk = !!s[2][d.getDate()], dowOk = !!s[4][d.getDay()];
      if (c.dom && c.dow) return domOk || dowOk;
      return domOk && dowOk;
    }
    WLTerm.util.parseCron = parseCron; WLTerm.util.cronMatch = cronMatch;
    var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    function fmtDate(d) { return DAYS[d.getDay()] + ' ' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
    cmds.push(D('cron-next', async function (args) {
      var from = null, n = 5, rest = [];
      for (var i = 0; i < args.length; i++) {
        if (args[i] === '--from') from = args[++i]; else if (args[i] === '-n') n = Number(args[++i]); else rest.push(args[i]);
      }
      var expr = rest.join(' ');
      if (!expr) return fail('usage: cron-next "MIN HOUR DOM MON DOW" [-n COUNT] [--from "2025-01-15 10:00"]\n(WiseLight helper: prints the next times cron would run the schedule.)', 2);
      var c; try { c = parseCron(expr); } catch (e) { return fail('cron-next: ' + e.message, 1); }
      var d = from ? new Date(from.replace(' ', 'T')) : new Date(2025, 0, 15, 10, 0);
      if (isNaN(d)) return fail('cron-next: bad --from date, use "YYYY-MM-DD HH:MM"', 1);
      d.setSeconds(0, 0); d = new Date(d.getTime() + 60000);
      var out = [], guard = 0;
      while (out.length < n && guard++ < 600000) { if (cronMatch(c, d)) out.push(fmtDate(d)); d = new Date(d.getTime() + 60000); }
      return ok('Schedule "' + expr + '" from ' + fmtDate(new Date((from ? new Date(from.replace(' ', 'T')) : new Date(2025, 0, 15, 10, 0)).getTime())) + ':\n' + out.map(function (x, i) { return '  ' + (i + 1) + '. ' + x; }).join('\n') + '\n');
    }));
    function validateCrontab(text) {
      var errs = [], lines = text.split('\n');
      lines.forEach(function (l, i) {
        var t = l.trim(); if (!t || t.charAt(0) === '#' || /^[A-Z_]+=/.test(t)) return;
        var m = t.match(/^(@\w+)\s+(.+)$/) || t.match(/^(\S+\s+\S+\s+\S+\s+\S+\s+\S+)\s+(.+)$/);
        if (!m) { errs.push('"-":' + (i + 1) + ': bad minute'); return; }
        try { parseCron(m[1]); } catch (e) { errs.push('"-":' + (i + 1) + ': ' + e.message.replace(/ "[^"]*"/, '')); }
      });
      return errs;
    }
    cmds.push(D('crontab', async function (args, ctx) {
      if (args[0] === '-l') return st.crontab ? ok(st.crontab) : fail('no crontab for user', 1);
      if (args[0] === '-r') { st.crontab = null; return ok(''); }
      if (args[0] === '-e') return fail('crontab: the interactive editor is not available here.\nWrite the lines to a file, then install it with: crontab mycron.txt  (or: echo "0 2 * * * /home/user/scripts/load.sh" | crontab -)', 1);
      var src = args[0];
      if (!src) return fail('usage: crontab [file | -] | -l | -r | -e', 1);
      var text;
      try { text = src === '-' ? stdinText(ctx) : await readText(ctx, src); } catch (e) { return fail('crontab: ' + src + ': No such file or directory', 1); }
      var errs = validateCrontab(text);
      if (errs.length) return fail(errs.join('\n') + '\nerrors in crontab file, can\'t install.', 1);
      st.crontab = text.replace(/\n?$/, '\n');
      journal('crontab[' + (st.nextPid++) + ']: (user) REPLACE (user)');
      return ok('');
    }));

    /* ---- networking ---- */
    var HOSTS = { 'api.example.com': '93.184.216.34', 'localhost': '127.0.0.1', 'db.internal': '10.0.0.12', 'postgres': '10.0.0.12', 'api.internal': '10.0.0.20', 'example.com': '93.184.216.34' };
    function listening() {
      var out = [];
      Object.keys(st.services).forEach(function (k) { var s = st.services[k]; if (s.active && s.port) out.push({ port: s.port, k: k, pid: s.pid || (k === 'ssh' ? 412 : k === 'postgresql' ? 588 : 0) }); });
      out.push({ port: 8080, k: 'mock-api', pid: 777 });
      return out.sort(function (a, b) { return a.port - b.port; });
    }
    cmds.push(D('ss', async function (args) {
      var rows = [['State', 'Recv-Q', 'Send-Q', 'Local Address:Port', 'Peer Address:Port', 'Process']];
      listening().forEach(function (l) { rows.push(['LISTEN', 0, 128, (l.port === 5432 ? '127.0.0.1' : '0.0.0.0') + ':' + l.port, '0.0.0.0:*', 'users:(("' + l.k + '",pid=' + l.pid + '))']); });
      return ok(table(rows, [1, 2]));
    }));
    cmds.push(D('netstat', async function () {
      var rows = [['Proto', 'Recv-Q', 'Send-Q', 'Local Address', 'Foreign Address', 'State', 'PID/Program name']];
      listening().forEach(function (l) { rows.push(['tcp', 0, 0, '0.0.0.0:' + l.port, '0.0.0.0:*', 'LISTEN', l.pid + '/' + l.k]); });
      return ok('Active Internet connections (only servers)\n' + table(rows, [1, 2]));
    }));
    cmds.push(D('ping', async function (args) {
      var n = 4, host = null;
      for (var i = 0; i < args.length; i++) { if (args[i] === '-c') n = Number(args[++i]); else if (args[i].charAt(0) !== '-') host = args[i]; }
      if (!host) return fail('ping: usage error: Destination address required', 2);
      if (n > 10) n = 10;
      var ip = HOSTS[host] || (/^\d+\.\d+\.\d+\.\d+$/.test(host) ? host : null);
      if (!ip) return fail('ping: ' + host + ': Name or service not known', 2);
      var out = 'PING ' + host + ' (' + ip + ') 56(84) bytes of data.\n', times = [];
      for (var k = 0; k < n; k++) { var t = (host === 'localhost' ? 0.04 : 11.2) + ((k * 7) % 5) / 10; times.push(t); out += '64 bytes from ' + ip + ': icmp_seq=' + (k + 1) + ' ttl=56 time=' + t.toFixed(1) + ' ms\n'; }
      var avg = times.reduce(function (a, b) { return a + b; }, 0) / n;
      return ok(out + '\n--- ' + host + ' ping statistics ---\n' + n + ' packets transmitted, ' + n + ' received, 0% packet loss\nrtt min/avg/max = ' + Math.min.apply(null, times).toFixed(1) + '/' + avg.toFixed(1) + '/' + Math.max.apply(null, times).toFixed(1) + ' ms\n');
    }));
    function lookup(args) {
      var host = args.filter(function (a) { return a.charAt(0) !== '-' && a.charAt(0) !== '+'; })[0];
      return { host: host, ip: HOSTS[host] };
    }
    cmds.push(D('nslookup', async function (args) {
      var r = lookup(args); if (!r.host) return fail('usage: nslookup host', 1);
      if (!r.ip) return fail('** server can\'t find ' + r.host + ': NXDOMAIN', 1, 'Server:\t\t10.0.0.2\nAddress:\t10.0.0.2#53\n\n');
      return ok('Server:\t\t10.0.0.2\nAddress:\t10.0.0.2#53\n\nNon-authoritative answer:\nName:\t' + r.host + '\nAddress: ' + r.ip + '\n');
    }));
    cmds.push(D('dig', async function (args) {
      var r = lookup(args); if (!r.host) return fail('usage: dig host', 1);
      if (args.indexOf('+short') >= 0) return ok(r.ip ? r.ip + '\n' : '');
      return ok(';; QUESTION SECTION:\n;' + r.host + '.\t\tIN\tA\n\n' + (r.ip ? ';; ANSWER SECTION:\n' + r.host + '.\t300\tIN\tA\t' + r.ip + '\n' : ';; status: NXDOMAIN\n'));
    }));
    cmds.push(D('nc', async function (args) {
      var pos = args.filter(function (a) { return a.charAt(0) !== '-'; }), host = pos[0], port = Number(pos[1]);
      if (!host || !port) return fail('usage: nc -zv host port', 1);
      if (!HOSTS[host]) return fail('nc: getaddrinfo for host "' + host + '" port ' + port + ': Name or service not known', 1);
      var open = (host === 'localhost' || host === '127.0.0.1') ? listening().some(function (l) { return l.port === port; }) : (host === 'db.internal' || host === 'postgres') ? port === 5432 : (port === 443 || port === 80);
      return open ? { stdout: '', stderr: 'Connection to ' + host + ' (' + HOSTS[host] + ') ' + port + ' port [tcp/*] succeeded!\n', exitCode: 0 } : fail('nc: connect to ' + host + ' (' + HOSTS[host] + ') port ' + port + ' (tcp) failed: Connection refused', 1);
    }));
    cmds.push(D('ssh', async function (args) { var t = args.filter(function (a) { return a.charAt(0) !== '-'; })[0] || ''; return fail('ssh: connect to host ' + (t.split('@')[1] || t || 'host') + ' port 22: this sandbox has no network. Read the command, then try it on a real server.', 255); }));
    cmds.push(D('scp', async function () { return fail('scp: this sandbox has no network, so files cannot be copied to another machine. Use cp to practise the same source/destination pattern.', 1); }));

    /* ---- curl against a mock API ---- */
    var USERS = [{ id: 1, name: 'alice', role: 'engineer' }, { id: 2, name: 'bob', role: 'analyst' }, { id: 3, name: 'chen', role: 'engineer' }];
    function route(method, url, headers, body) {
      var u = url.replace(/^https?:\/\/[^\/]+/, '') || '/', path = u.split('?')[0], qs = {};
      (u.split('?')[1] || '').split('&').forEach(function (kv) { if (kv) { var p = kv.split('='); qs[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); } });
      var auth = headers.authorization || '';
      if (path === '/health' || path === '/api/health') return [200, { status: 'ok', service: 'mock-api', version: '1.4.2' }];
      if (path === '/users' || path === '/api/users') {
        if (method === 'GET') { var list = USERS.filter(function (x) { return !qs.role || x.role === qs.role; }); return [200, { users: list, count: list.length }]; }
        if (method === 'POST') { var j; try { j = JSON.parse(body || ''); } catch (e) { return [400, { error: 'body must be valid JSON' }]; } if (!j.name) return [422, { error: 'field "name" is required' }]; return [201, { id: USERS.length + 1, name: j.name, role: j.role || 'analyst' }]; }
        return [405, { error: 'method not allowed' }];
      }
      var um = path.match(/^\/(?:api\/)?users\/(\d+)$/);
      if (um) { var f = USERS.filter(function (x) { return x.id === Number(um[1]); })[0]; return f ? [200, f] : [404, { error: 'user ' + um[1] + ' not found' }]; }
      if (path === '/ingest' || path === '/api/ingest') {
        if (method !== 'POST') return [405, { error: 'use POST' }];
        if (!/^Bearer\s+\S+/.test(auth)) return [401, { error: 'missing or invalid token. Send -H "Authorization: Bearer <token>"' }];
        var b; try { b = JSON.parse(body || ''); } catch (e) { return [400, { error: 'body must be valid JSON' }]; }
        var rows = Array.isArray(b.rows) ? b.rows.length : 0;
        return [202, { status: 'accepted', rows: rows, batch_id: 'b-' + (1000 + rows) }];
      }
      if (path === '/orders' || path === '/api/orders') return [200, { date: qs.date || '2025-01-15', orders: [{ order_id: 1001, total: 120.5 }, { order_id: 1002, total: 89.99 }] }];
      if (path === '/slow') return [504, { error: 'gateway timeout' }];
      return [404, { error: 'not found: ' + path }];
    }
    var REASON = { 200: 'OK', 201: 'Created', 202: 'Accepted', 400: 'Bad Request', 401: 'Unauthorized', 404: 'Not Found', 405: 'Method Not Allowed', 422: 'Unprocessable Entity', 504: 'Gateway Timeout' };
    cmds.push(D('curl', async function (args, ctx) {
      var method = null, headers = {}, data = null, include = false, head = false, silent = false, outFile = null, writeOut = null, failFlag = false, verbose = false, url = null;
      for (var i = 0; i < args.length; i++) {
        var a = args[i];
        if (a === '-X' || a === '--request') method = String(args[++i]).toUpperCase();
        else if (a === '-H' || a === '--header') { var h = String(args[++i]), c = h.indexOf(':'); if (c > 0) headers[h.slice(0, c).trim().toLowerCase()] = h.slice(c + 1).trim(); }
        else if (a === '-d' || a === '--data' || a === '--data-raw' || a === '--data-binary') { data = String(args[++i]); if (data.charAt(0) === '@' && a !== '--data-raw') { try { data = await readText(ctx, data.slice(1)); } catch (e) { return fail('curl: (26) Failed to open/read local data from file/application', 26); } } }
        else if (a === '-i' || a === '--include') include = true;
        else if (a === '-I' || a === '--head') head = true;
        else if (a === '-o' || a === '--output') outFile = args[++i];
        else if (a === '-w' || a === '--write-out') writeOut = args[++i];
        else if (a === '-f' || a === '--fail') failFlag = true;
        else if (a === '-v' || a === '--verbose') verbose = true;
        else if (a === '--retry' || a === '--max-time' || a === '-m' || a === '--connect-timeout' || a === '-u' || a === '--user') i++;
        else if (/^-[a-zA-Z]+$/.test(a)) { if (a.indexOf('s') >= 0) silent = true; if (a.indexOf('i') >= 0) include = true; if (a.indexOf('f') >= 0) failFlag = true; if (a.indexOf('L') >= 0) {} if (a.indexOf('S') >= 0) {} if (a.indexOf('v') >= 0) verbose = true; if (a.indexOf('I') >= 0) head = true; }
        else if (a.charAt(0) !== '-') url = a;
      }
      if (!url) return fail('curl: no URL specified!\ncurl: try \'curl --help\' for more information', 2);
      var hm = url.match(/^(https?):\/\/([^\/:?#]+)(?::(\d+))?/);
      if (!hm) url = 'http://' + url, hm = url.match(/^(https?):\/\/([^\/:?#]+)(?::(\d+))?/);
      var host = hm[2], port = hm[3];
      var known = host === 'api.example.com' || ((host === 'localhost' || host === '127.0.0.1') && port === '8080');
      if (!HOSTS[host] && host !== '127.0.0.1') return fail('curl: (6) Could not resolve host: ' + host, 6);
      if (!known) return fail('curl: (7) Failed to connect to ' + host + ' port ' + (port || (hm[1] === 'https' ? 443 : 80)) + ': this sandbox only serves the mock API at https://api.example.com and http://localhost:8080', 7);
      method = method || (data != null ? 'POST' : head ? 'HEAD' : 'GET');
      var r = route(method, url, headers, data), code = r[0], json = JSON.stringify(r[1], null, 2) + '\n';
      var hdr = 'HTTP/1.1 ' + code + ' ' + (REASON[code] || '') + '\r\ncontent-type: application/json\r\ncontent-length: ' + json.length + '\r\nserver: mock-api\r\n\r\n';
      var err = '';
      if (verbose) err += '> ' + method + ' ' + url.replace(/^https?:\/\/[^\/]+/, '') + ' HTTP/1.1\n> Host: ' + host + '\n' + Object.keys(headers).map(function (k) { return '> ' + k + ': ' + headers[k] + '\n'; }).join('') + '>\n< HTTP/1.1 ' + code + ' ' + (REASON[code] || '') + '\n';
      if (failFlag && code >= 400) return { stdout: '', stderr: err + (silent && args.join(' ').indexOf('S') < 0 ? '' : 'curl: (22) The requested URL returned error: ' + code + '\n'), exitCode: 22 };
      var body = head ? '' : json, out = (include || head ? hdr.replace(/\r/g, '') : '') + body;
      if (outFile) { if (outFile !== '/dev/null') await writeText(ctx, outFile, body); out = ''; if (!silent) err += '  % Total    % Received\n100  ' + body.length + '  100  ' + body.length + '\n'; }
      if (writeOut) out += writeOut.replace(/%\{http_code\}/g, String(code)).replace(/%\{size_download\}/g, String(body.length)).replace(/%\{time_total\}/g, '0.042').replace(/\\n/g, '\n');
      return { stdout: out, stderr: err, exitCode: 0 };
    }));

    /* ---- bc ---- */
    cmds.push(D('bc', async function (args, ctx) {
      var text = stdinText(ctx), scale = args.indexOf('-l') >= 0 ? 20 : 0, out = [];
      var stmts = text.split(/[;\n]/);
      for (var i = 0; i < stmts.length; i++) {
        var s = stmts[i].trim(); if (!s) continue;
        var sm = s.match(/^scale\s*=\s*(\d+)$/); if (sm) { scale = Number(sm[1]); continue; }
        if (!/^[\d\s+\-*\/%^().]+$/.test(s)) return fail('(standard_in) 1: syntax error', 1);
        var v; try { v = Function('"use strict";return (' + s.replace(/\^/g, '**') + ');')(); } catch (e) { return fail('(standard_in) 1: syntax error', 1); }
        if (!isFinite(v)) return fail('Runtime error (func=(main), adr=5): Divide by zero', 1);
        var t = scale ? (Math.trunc(v * Math.pow(10, scale)) / Math.pow(10, scale)).toFixed(scale) : String(Math.trunc(v));
        if (scale && /^-?0\./.test(t)) t = t.replace(/^(-?)0\./, '$1.');
        out.push(t);
      }
      return ok(out.join('\n') + (out.length ? '\n' : ''));
    }));
    return cmds;
  });

  /* ---------------- highlighting ---------------- */
  var KW = new Set('if then else elif fi for while until do done case esac in function return local export select break continue set unset readonly declare shift exit trap source'.split(' '));
  var TOK = /(#[^\n]*)|('[^']*'?|"(?:\\.|[^"\\])*"?)|(\$\{[^}]*\}|\$\(|\$[A-Za-z_@#?$0-9]\w*)|(\b\d+\b)|([A-Za-z_][\w-]*)/g;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function highlight(code) {
    var out = '', last = 0, m; TOK.lastIndex = 0;
    while ((m = TOK.exec(code))) {
      if (m[1] && m.index > 0 && !/[\s;|&(]/.test(code.charAt(m.index - 1))) { out += esc(code.slice(last, TOK.lastIndex)); last = TOK.lastIndex; continue; }
      out += esc(code.slice(last, m.index));
      var cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'd' : m[4] ? 'n' : (KW.has(m[5]) ? 'k' : '');
      out += cls ? '<span class="wl-t-' + cls + '">' + esc(m[0]) + '</span>' : esc(m[0]);
      last = TOK.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  /* ---------------- sandbox ---------------- */
  function Sandbox(files) { this.files = files; this.state = {}; this.bash = null; this.cwd = HOME; }
  Sandbox.prototype.start = async function () {
    var L = await loadLib(), self = this;
    var fsObj = new L.InMemoryFs(this.files);
    var api = { defineCommand: L.defineCommand, state: this.state, sandbox: this, util: WLTerm.util };
    var cmds = [];
    WLTerm.plugins.forEach(function (p) { try { cmds = cmds.concat(p(api) || []); } catch (e) { if (window.console) console.error('WLTerm plugin failed', e); } });
    this.bash = new L.Bash({ fs: fsObj, cwd: HOME, customCommands: cmds,
      env: { HOME: HOME, USER: 'user', LOGNAME: 'user', SHELL: '/bin/bash', HOSTNAME: 'wiselight', TERM: 'xterm-256color', PATH: '/home/user/bin:/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8' } });
    await this.bash.exec('mkdir -p /tmp /var/tmp /var/log /home/user/bin /data/inbox /data/archive /data/rejected; rm -f /data/inbox/.keep /data/archive/.keep');
    this.cwd = HOME;
    return this;
  };
  Sandbox.prototype.run = async function (script, opts) {
    opts = opts || {};
    var marker = '\u001fWLCWD=';
    var body = opts.separate ? script : 'exec 2>&1\n' + script.replace(/\s+$/, '');
    var full = opts.trackCwd ? body + '\n__wl_rc=$?\nprintf "\\n' + marker + '%s" "$PWD"\nexit $__wl_rc\n' : body;
    var r = await this.bash.exec(full, { cwd: this.cwd, signal: opts.signal, rawScript: true });
    var out = r.stdout || '';
    if (opts.trackCwd) {
      var i = out.lastIndexOf(marker);
      if (i >= 0) { var nc = out.slice(i + marker.length).trim(); if (nc) this.cwd = nc; out = out.slice(0, i).replace(/\n$/, ''); }
    }
    return { stdout: out, stderr: r.stderr || '', exitCode: r.exitCode };
  };
  WLTerm.Sandbox = Sandbox;
  WLTerm.highlight = highlight;

  function findTitle(block) {
    var el = block.previousElementSibling, hops = 0;
    while (el && hops < 3) { if (/^H[2-5]$/.test(el.tagName)) return el.textContent.trim(); el = el.previousElementSibling; hops++; }
    return '';
  }
  function seedFor(block) {
    var name = block.getAttribute('data-wl-seed') || 'linux', base = {}, s = WLTerm.seeds[name] || {};
    if (name !== 'none') for (var k in s) base[k] = s[k];
    var extra = block.getAttribute('data-wl-files');
    if (extra) { try { var j = JSON.parse(extra); for (var p in j) base[p] = j[p]; } catch (e) { if (window.console) console.warn('data-wl-files is not valid JSON', e); } }
    return base;
  }
  var ENGINE_LABEL = { bash: 'Linux sandbox', git: 'Git sandbox', gh: 'GitHub CLI sandbox', act: 'GitHub Actions sandbox (act)' };
  var ENGINE_PILL = { bash: 'Bash', git: 'Git', gh: 'Git + GitHub', act: 'GitHub Actions' };
  WLTerm.panels = WLTerm.panels || [];
  WLTerm.ENGINE_LABEL = ENGINE_LABEL; WLTerm.ENGINE_PILL = ENGINE_PILL;

  var runners = [];
  function Runner(block, index) {
    var pre = block.querySelector('pre');
    this.original = (pre ? pre.textContent : '').replace(/\s+$/, '');
    this.files = seedFor(block);
    this.engine = block.getAttribute('data-wl-term') || 'bash';
    var title = findTitle(block) || 'Terminal example', id = 'wlterm-' + index;
    var root = document.createElement('div');
    root.className = 'wl-run wl-term';
    root.id = id;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Runnable terminal example: ' + title);
    root.innerHTML =
      '<div class="wl-run-head">' +
        '<span class="wl-run-pill wl-term-pill">' + esc(ENGINE_PILL[this.engine] || this.engine) + '</span>' +
        '<span class="wl-run-title">' + esc(title) + '</span>' +
        '<span class="wl-run-fname">' + esc(ENGINE_LABEL[this.engine] || 'Simulated terminal') + ' \u00b7 in your browser</span>' +
        '<span class="wl-run-head-actions">' +
          '<button type="button" class="wl-run-icon" data-act="copy" aria-label="Copy script">Copy</button>' +
          '<button type="button" class="wl-run-icon" data-act="expand" aria-expanded="false">\u2922 Expand</button>' +
        '</span>' +
      '</div>' +
      '<div class="wl-run-editor"><div class="wl-run-layer"><div class="wl-run-gutter" aria-hidden="true"></div><div class="wl-run-code">' +
        '<pre class="wl-run-hl" aria-hidden="true"><code></code></pre>' +
        '<textarea class="wl-run-input" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Script editor: ' + esc(title) + '" aria-describedby="' + id + '-kbd"></textarea>' +
      '</div></div></div>' +
      '<div class="wl-run-bar">' +
        '<button type="button" class="wl-run-btn" data-act="run"><span aria-hidden="true">\u25B7</span> Run script</button>' +
        '<button type="button" class="wl-run-stop" data-act="stop" hidden>\u25A0 Stop</button>' +
        '<span class="wl-run-status" aria-live="polite"></span>' +
        '<button type="button" class="wl-run-reset" data-act="reset"><span aria-hidden="true">\u21BA</span> Reset</button>' +
      '</div>' +
      '<p class="wl-run-kbd" id="' + id + '-kbd"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs the script. Each run starts from fresh sample files. After a run, type more commands at the <code>$</code> prompt below the output. Type <code>help-sim</code> to see which commands are simulated. To leave the editor with the keyboard, press <kbd>Esc</kbd> and then <kbd>Tab</kbd>.</p>' +
      '<div class="wl-run-out wl-term-out" hidden>' +
        '<pre class="wl-term-screen" role="log" aria-live="polite" aria-label="Terminal output"></pre>' +
        '<form class="wl-term-prompt" autocomplete="off"><label class="wl-term-ps1" for="' + id + '-cmd">user@wiselight:<span class="wl-term-cwd">~</span>$</label>' +
          '<input id="' + id + '-cmd" class="wl-term-cmd" type="text" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Type a command and press Enter"></form>' +
      '</div>' +
      '<div class="wl-term-panels" aria-live="polite" hidden></div>';
    block.parentNode.replaceChild(root, block);
    this.root = root;
    this.ta = root.querySelector('.wl-run-input');
    this.hl = root.querySelector('.wl-run-hl code');
    this.gutter = root.querySelector('.wl-run-gutter');
    this.out = root.querySelector('.wl-term-out');
    this.screen = root.querySelector('.wl-term-screen');
    this.cmd = root.querySelector('.wl-term-cmd');
    this.cwdEl = root.querySelector('.wl-term-cwd');
    this.panelsEl = root.querySelector('.wl-term-panels');
    this.statusEl = root.querySelector('.wl-run-status');
    this.runBtn = root.querySelector('[data-act="run"]');
    this.stopBtn = root.querySelector('[data-act="stop"]');
    this.expandBtn = root.querySelector('[data-act="expand"]');
    this.history = []; this.hIdx = 0; this.escMode = false;
    this.ta.value = this.original;
    this.update();
    this.bind();
  }
  Runner.prototype.update = function () {
    var v = this.ta.value;
    this.hl.innerHTML = highlight(v) + '\n';
    var n = v.split('\n').length, g = '';
    for (var i = 1; i <= n; i++) g += i + '\n';
    this.gutter.textContent = g;
  };
  Runner.prototype.insert = function (text) {
    var ta = this.ta, done = false; ta.focus();
    try { done = document.execCommand && document.execCommand('insertText', false, text); } catch (e) { done = false; }
    if (!done) ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    this.update();
  };
  Runner.prototype.bind = function () {
    var self = this, ta = this.ta;
    ta.addEventListener('input', function () { self.update(); });
    ta.addEventListener('scroll', function () { self.hl.parentNode.scrollTop = ta.scrollTop; self.hl.parentNode.scrollLeft = ta.scrollLeft; });
    ta.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); self.run(); return; }
      if (e.key === 'Escape') { if (self.escMode && self.root.classList.contains('wl-run--full')) self.toggleExpand(false); self.escMode = true; return; }
      if (e.key === 'Tab') { if (self.escMode) { self.escMode = false; return; } e.preventDefault(); self.insert('  '); return; }
      self.escMode = false;
    });
    this.root.querySelector('.wl-term-prompt').addEventListener('submit', function (e) { e.preventDefault(); self.runLine(); });
    this.cmd.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' && self.history.length) { e.preventDefault(); self.hIdx = Math.max(0, self.hIdx - 1); self.cmd.value = self.history[self.hIdx] || ''; }
      else if (e.key === 'ArrowDown' && self.history.length) { e.preventDefault(); self.hIdx = Math.min(self.history.length, self.hIdx + 1); self.cmd.value = self.history[self.hIdx] || ''; }
      else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); self.screen.textContent = ''; }
    });
    this.root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]'); if (!btn || !self.root.contains(btn)) return;
      var act = btn.getAttribute('data-act');
      if (act === 'run') self.run(); else if (act === 'stop') self.stop(); else if (act === 'reset') self.reset();
      else if (act === 'expand') self.toggleExpand(); else if (act === 'copy') self.copy(btn);
    });
  };
  Runner.prototype.copy = function (btn) {
    var text = this.ta.value, done = function () { var o = btn.textContent; btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = o; }, 1200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else { this.ta.select(); try { document.execCommand('copy'); } catch (e) {} done(); }
  };
  Runner.prototype.toggleExpand = function (force) {
    var on = typeof force === 'boolean' ? force : !this.root.classList.contains('wl-run--full');
    this.root.classList.toggle('wl-run--full', on);
    document.body.classList.toggle('wl-run-noscroll', on);
    this.expandBtn.setAttribute('aria-expanded', String(on));
    this.expandBtn.textContent = on ? '\u2921 Collapse' : '\u2922 Expand';
    if (on) this.ta.focus();
  };
  Runner.prototype.setStatus = function (t, kind) { this.statusEl.textContent = t; this.statusEl.className = 'wl-run-status' + (kind ? ' is-' + kind : ''); };
  Runner.prototype.print = function (text, cls) {
    if (!text) return;
    if (this.screen.textContent.length > MAX_OUT) { this.screen.textContent = '[earlier output trimmed]\n'; }
    var span = document.createElement('span'); if (cls) span.className = cls; span.textContent = text;
    this.screen.appendChild(span);
    this.screen.scrollTop = this.screen.scrollHeight;
  };
  Runner.prototype.showCwd = function () {
    var c = this.sb ? this.sb.cwd : HOME; this.cwdEl.textContent = c === HOME ? '~' : c.indexOf(HOME + '/') === 0 ? '~' + c.slice(HOME.length) : c;
  };
  Runner.prototype.busyOn = function (on) { this.busy = on; this.runBtn.disabled = on; this.stopBtn.hidden = !on; this.cmd.disabled = on; this.root.classList.toggle('is-running', on); };
  Runner.prototype.exec = async function (script, trackCwd) {
    var self = this, ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    this.ctrl = ctrl;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); self.timedOut = true; }, TIME_LIMIT);
    try { return await this.sb.run(script, { signal: ctrl && ctrl.signal, trackCwd: trackCwd }); }
    finally { clearTimeout(timer); this.ctrl = null; }
  };
  Runner.prototype.run = async function () {
    if (this.busy) return;
    var self = this, t0 = Date.now();
    this.busyOn(true); this.timedOut = false;
    this.out.hidden = false; this.screen.textContent = '';
    this.setStatus(window.WLBashLib ? 'Running\u2026' : 'Loading the terminal engine (first run only)\u2026');
    try {
      this.sb = await new Sandbox(JSON.parse(JSON.stringify(this.files))).start();
      this.setStatus('Running\u2026');
      var r = await this.exec(this.ta.value, true);
      this.print(r.stdout); this.print(r.stderr, 'wl-run-err');
      if (!r.stdout && !r.stderr) this.print('(no output)\n', 'wl-run-note');
      var secs = ((Date.now() - t0) / 1000).toFixed(2);
      if (this.timedOut) this.setStatus('Stopped after ' + TIME_LIMIT / 1000 + ' s. Check for a loop that never ends.', 'error');
      else this.setStatus((r.exitCode === 0 ? 'Finished' : 'Finished with exit code ' + r.exitCode) + ' in ' + secs + ' s', r.exitCode === 0 ? 'ok' : 'warn');
    } catch (e) {
      this.print(String(e && e.message || e) + '\n', 'wl-run-err'); this.setStatus('Could not run', 'error');
    } finally { this.busyOn(false); this.showCwd(); this.renderPanels(); }
  };
  Runner.prototype.runLine = async function () {
    var line = this.cmd.value; if (!line.trim() || this.busy) return;
    this.history.push(line); this.hIdx = this.history.length; this.cmd.value = '';
    if (line.trim() === 'clear') { this.screen.textContent = ''; return; }
    var ps1 = 'user@wiselight:' + this.cwdEl.textContent + '$ ';
    this.print(ps1 + line + '\n', 'wl-term-echo');
    this.busyOn(true); this.timedOut = false;
    try {
      if (!this.sb) this.sb = await new Sandbox(JSON.parse(JSON.stringify(this.files))).start();
      var r = await this.exec(line, true);
      this.print(r.stdout && !/\n$/.test(r.stdout) ? r.stdout + '\n' : r.stdout); this.print(r.stderr, 'wl-run-err');
      this.setStatus(this.timedOut ? 'Stopped after ' + TIME_LIMIT / 1000 + ' s.' : 'Exit code ' + r.exitCode, r.exitCode === 0 ? 'ok' : 'warn');
    } catch (e) { this.print(String(e && e.message || e) + '\n', 'wl-run-err'); }
    finally { this.busyOn(false); this.showCwd(); this.renderPanels(); this.cmd.focus(); }
  };
  Runner.prototype.renderPanels = function () {
    var sb = this.sb, html = '';
    if (sb) WLTerm.panels.forEach(function (fn) { try { var h = fn(sb); if (h) html += h; } catch (e) { if (window.console) console.error('WLTerm panel failed', e); } });
    this.panelsEl.innerHTML = html; this.panelsEl.hidden = !html;
  };
  Runner.prototype.stop = function () { if (this.ctrl) this.ctrl.abort(); this.setStatus('Stopping\u2026', 'warn'); };
  Runner.prototype.reset = function () {
    if (this.ctrl) this.ctrl.abort();
    this.ta.value = this.original; this.update();
    this.sb = null; this.screen.textContent = ''; this.out.hidden = true; this.setStatus(''); this.showCwd();
    this.panelsEl.innerHTML = ''; this.panelsEl.hidden = true;
  };

  function init() {
    Array.prototype.slice.call(document.querySelectorAll('.code-block[data-wl-term]')).forEach(function (b) {
      if (!b.querySelector('pre')) return;
      runners.push(new Runner(b, runners.length + 1));
    });
    document.body.classList.toggle('has-wl-term', runners.length > 0);
  }
  WLTerm.runners = runners;
  WLTerm.init = init;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
