/* WiseLight terminal plugin: Git simulator (v1)
 * Load after termrunner.js. Adds `git` (init, config, status, add, rm, mv, commit, log [--graph], diff, show,
 * branch, switch, checkout, restore, merge, rebase, cherry-pick, revert, reset, stash, reflog, tag, remote,
 * clone, fetch, pull, push, clean, rev-parse) on the sandbox file system, plus `teammate-commit` to
 * simulate another engineer pushing to the shared remote. Repositories live in memory; remotes are
 * in-memory "GitHub" repos. A commit-graph panel is drawn under the terminal after each run.
 */
(function () {
  'use strict';
  var WLTerm = window.WLTerm; if (!WLTerm) return;
  var U = WLTerm.util;
  WLTerm.panels = WLTerm.panels || [];

  /* ---------- small utilities ---------- */
  function hash40(s) {
    var out = '';
    for (var seed = 1; out.length < 40; seed++) {
      var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
      for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      out += ('00000000' + (h1 >>> 0).toString(16)).slice(-8);
    }
    return out.slice(0, 40);
  }
  function short(id) { return id ? id.slice(0, 7) : ''; }
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function gitDate(t) { var d = new Date(t); function p(n) { return ('0' + n).slice(-2); } return DOW[d.getUTCDay()] + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCDate() + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds()) + ' ' + d.getUTCFullYear() + ' +0000'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function keys(o) { return Object.keys(o || {}); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function lines(s) { if (s == null || s === '') return []; var a = String(s).split('\n'); if (a[a.length - 1] === '') a.pop(); return a; }

  /* ---------- line diff (LCS) ---------- */
  function diffLines(a, b) {
    var n = a.length, m = b.length, ops = [];
    if (n * m > 4000000) { a.forEach(function (x) { ops.push(['-', x]); }); b.forEach(function (x) { ops.push(['+', x]); }); return ops; }
    var dp = []; for (var i = 0; i <= n; i++) { dp.push(new Int32Array(m + 1)); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    i = 0; j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { ops.push([' ', a[i]]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push(['-', a[i]]); i++; } else { ops.push(['+', b[j]]); j++; } }
    while (i < n) ops.push(['-', a[i++]]); while (j < m) ops.push(['+', b[j++]]);
    return ops;
  }
  function countChanges(a, b) { var ins = 0, del = 0; diffLines(lines(a), lines(b)).forEach(function (o) { if (o[0] === '+') ins++; else if (o[0] === '-') del++; }); return [ins, del]; }
  function unified(path, a, b) {
    var A = a == null ? null : lines(a), B = b == null ? null : lines(b);
    var ops = diffLines(A || [], B || []);
    var head = 'diff --git a/' + path + ' b/' + path + '\n' + (A == null ? 'new file mode 100644\n' : B == null ? 'deleted file mode 100644\n' : '') +
      '--- ' + (A == null ? '/dev/null' : 'a/' + path) + '\n+++ ' + (B == null ? '/dev/null' : 'b/' + path) + '\n';
    var out = '', ctxN = 3, idx = [], k;
    for (k = 0; k < ops.length; k++) if (ops[k][0] !== ' ') idx.push(k);
    if (!idx.length) return '';
    var groups = [], g = [idx[0], idx[0]];
    for (k = 1; k < idx.length; k++) { if (idx[k] - g[1] <= ctxN * 2) g[1] = idx[k]; else { groups.push(g); g = [idx[k], idx[k]]; } }
    groups.push(g);
    groups.forEach(function (gr) {
      var s = Math.max(0, gr[0] - ctxN), e = Math.min(ops.length - 1, gr[1] + ctxN);
      var aStart = 1, bStart = 1;
      for (var q = 0; q < s; q++) { if (ops[q][0] !== '+') aStart++; if (ops[q][0] !== '-') bStart++; }
      var aLen = 0, bLen = 0, body = '';
      for (q = s; q <= e; q++) { if (ops[q][0] !== '+') aLen++; if (ops[q][0] !== '-') bLen++; body += ops[q][0] + ops[q][1] + '\n'; }
      out += '@@ -' + (aLen ? aStart : aStart - 1) + (aLen === 1 ? '' : ',' + aLen) + ' +' + (bLen ? bStart : bStart - 1) + (bLen === 1 ? '' : ',' + bLen) + ' @@\n' + body;
    });
    return head + out;
  }
  /* three-way merge of one file; returns {text, conflict} */
  function merge3(base, ours, theirs, oursLabel, theirsLabel) {
    if (ours === theirs) return { text: ours };
    if (base === ours) return { text: theirs };
    if (base === theirs) return { text: ours };
    var B = lines(base || ''), O = lines(ours || ''), T = lines(theirs || '');
    var p = 0; while (p < B.length && p < O.length && p < T.length && B[p] === O[p] && B[p] === T[p]) p++;
    var s = 0; while (s < B.length - p && s < O.length - p && s < T.length - p && B[B.length - 1 - s] === O[O.length - 1 - s] && B[B.length - 1 - s] === T[T.length - 1 - s]) s++;
    var bm = B.slice(p, B.length - s), om = O.slice(p, O.length - s), tm = T.slice(p, T.length - s);
    var mid;
    if (bm.join('\n') === om.join('\n')) mid = tm; else if (bm.join('\n') === tm.join('\n')) mid = om;
    else if (om.join('\n') === tm.join('\n')) mid = om;
    else {
      /* both sides changed different lines? try applying theirs-only lines that ours left equal to base */
      var conflict = ['<<<<<<< ' + oursLabel].concat(om, ['======='], tm, ['>>>>>>> ' + theirsLabel]);
      return { text: O.slice(0, p).concat(conflict, O.slice(O.length - s)).join('\n') + '\n', conflict: true };
    }
    return { text: O.slice(0, p).concat(mid, O.slice(O.length - s)).join('\n') + (O.length || T.length ? '\n' : '') };
  }

  /* ---------- state ---------- */
  WLTerm.gitRemotes = WLTerm.gitRemotes || {};
  function newRepo(root, branch) {
    return { root: root, objects: {}, refs: {}, head: { ref: branch || 'main' }, index: {}, tags: {}, remotes: {}, upstream: {}, stash: [], reflog: [],
      config: {}, merging: null, rebasing: null, lastBranch: null };
  }
  WLTerm.register(function (api) {
    var D = api.defineCommand, st = api.state;
    st.git = { repos: {}, remotes: clone(WLTerm.gitRemotes), clock: Date.UTC(2025, 0, 15, 9, 0, 0), seq: 0, global: { 'user.name': 'Learner', 'user.email': 'learner@example.com', 'init.defaultbranch': 'main' }, last: null };
    api.sandbox.git = st.git;
    var G = st.git;

    function tick() { G.seq++; G.clock += 60000; return G.clock; }
    /* default shared remote so `git clone` works out of the box */
    (function seedRemote() {
      var url = 'https://github.com/wiselight/sales-pipeline.git';
      if (G.remotes[url]) return;
      var R = G.remotes[url] = { objects: {}, refs: {}, head: 'main' }, parent = null, T = {};
      [['README.md', '# sales-pipeline\nDaily sales ETL for the WiseLight course.\n', 'Initial commit', 'Asha Rao <asha@example.com>'],
       ['load.py', "import csv\n\ndef load(path):\n    with open(path) as f:\n        return list(csv.DictReader(f))\n", 'Add CSV loader', 'Asha Rao <asha@example.com>'],
       ['config.yaml', 'source: data/sales.csv\ntarget: warehouse.sales\nbatch_size: 500\n', 'Add pipeline config', 'Bob Analyst <bob@example.com>']].forEach(function (s) {
        T = clone(T); T[s[0]] = s[1];
        G.clock -= 0; var t = tick(), id = hash40(JSON.stringify([parent, s[2], T, t, url]));
        R.objects[id] = { id: id, parents: parent ? [parent] : [], tree: T, msg: s[2], author: s[3], date: t, seq: G.seq }; parent = id;
      });
      R.refs.main = parent;
    })();

    function findRepo(cwd) {
      var p = cwd;
      while (true) { if (G.repos[p]) return G.repos[p]; if (p === '/' || !p) return null; p = p.replace(/\/[^\/]*$/, '') || '/'; }
    }
    function cfg(repo, k) { return (repo && repo.config[k] != null) ? repo.config[k] : G.global[k]; }
    function headId(repo) { return repo.head.ref ? repo.refs[repo.head.ref] || null : repo.head.detached; }
    function tree(repo, id) { return id ? repo.objects[id].tree : {}; }
    function rel(repo, abs) { return abs === repo.root ? '' : abs.slice(repo.root.length + 1); }
    function absP(repo, r) { return repo.root === '/' ? '/' + r : repo.root + '/' + r; }

    function ignoreRules(text) {
      return lines(text).map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== '#'; }).map(function (l) {
        var neg = l.charAt(0) === '!'; if (neg) l = l.slice(1);
        var dir = /\/$/.test(l); l = l.replace(/\/$/, '');
        var anchored = l.indexOf('/') >= 0; l = l.replace(/^\//, '');
        var re = l.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]').replace(/\u0000/g, '.*');
        return { neg: neg, dir: dir, anchored: anchored, re: new RegExp('^' + re + '$') };
      });
    }
    function isIgnored(rules, path) {
      var ign = false, segs = path.split('/');
      rules.forEach(function (r) {
        var hit = false;
        if (r.anchored) { for (var i = 1; i <= segs.length; i++) { if (r.re.test(segs.slice(0, i).join('/')) && (!r.dir || i < segs.length)) hit = true; } }
        else { for (var j = 0; j < segs.length; j++) { if (r.re.test(segs[j]) && (!r.dir || j < segs.length - 1)) hit = true; } }
        if (hit) ign = !r.neg;
      });
      return ign;
    }
    async function work(repo, fs) {
      var all = fs.getAllPaths(), out = {}, pre = repo.root === '/' ? '/' : repo.root + '/';
      for (var i = 0; i < all.length; i++) {
        var p = all[i];
        if (p.indexOf(pre) !== 0 || p === repo.root) continue;
        var r = p.slice(pre.length);
        if (r === '.git' || r.indexOf('.git/') === 0) continue;
        var inner = false; for (var k in G.repos) { if (k !== repo.root && k.indexOf(pre) === 0 && (p === k || p.indexOf(k + '/') === 0)) inner = true; }
        if (inner) continue;
        try { var s = await fs.stat(p); if (!s.isFile) continue; out[r] = String(await fs.readFile(p)); } catch (e) { }
      }
      return out;
    }
    async function rules(repo, fs) { try { return ignoreRules(String(await fs.readFile(absP(repo, '.gitignore')))); } catch (e) { return []; } }
    async function writeTree(repo, fs, files, removeList) {
      for (var i = 0; i < (removeList || []).length; i++) { try { await fs.rm(absP(repo, removeList[i]), { force: true }); } catch (e) { } }
      for (var p in files) {
        var full = absP(repo, p), dir = full.replace(/\/[^\/]*$/, '');
        if (dir) { try { await fs.mkdir(dir, { recursive: true }); } catch (e) { } }
        await fs.writeFile(full, files[p]);
      }
    }
    async function statusOf(repo, fs) {
      var W = await work(repo, fs), I = repo.index, Ht = tree(repo, headId(repo)), R = await rules(repo, fs);
      var staged = [], unstaged = [], untracked = [], conflicts = repo.merging || repo.rebasing ? (repo.merging || repo.rebasing).conflicts || [] : [];
      keys(Object.assign({}, I, Ht)).sort().forEach(function (p) {
        if (conflicts.indexOf(p) >= 0) return;
        if (I[p] !== Ht[p]) staged.push([Ht[p] == null ? 'new file' : I[p] == null ? 'deleted' : 'modified', p]);
      });
      keys(Object.assign({}, I, W)).sort().forEach(function (p) {
        if (conflicts.indexOf(p) >= 0) return;
        if (I[p] != null && W[p] == null) unstaged.push(['deleted', p]);
        else if (I[p] != null && W[p] !== I[p]) unstaged.push(['modified', p]);
        else if (I[p] == null && W[p] != null && !isIgnored(R, p)) untracked.push(p);
      });
      return { staged: staged, unstaged: unstaged, untracked: untracked, conflicts: conflicts, W: W, R: R };
    }
    function record(repo, msg, id) { repo.reflog.unshift({ id: id || headId(repo), msg: msg }); }
    function makeCommit(repo, treeObj, parents, msg, author) {
      var t = tick();
      var id = hash40(JSON.stringify([parents, msg, treeObj, t, G.seq, repo.root]));
      repo.objects[id] = { id: id, parents: parents, tree: clone(treeObj), msg: msg, author: author || (cfg(repo, 'user.name') + ' <' + cfg(repo, 'user.email') + '>'), date: t, seq: G.seq };
      return id;
    }
    function setHead(repo, id) { if (repo.head.ref) repo.refs[repo.head.ref] = id; else repo.head.detached = id; }
    function resolve(repo, spec) {
      if (!spec) return null;
      var rl = spec.match(/^(?:HEAD|@)?@\{(\d+)\}$/); if (rl) { var e = repo.reflog[Number(rl[1])]; return e ? e.id : null; }
      var m = spec.match(/^(.*?)((?:[~^]\d*)*)$/), base = m[1] || 'HEAD', suf = m[2], id = null;
      if (base === 'HEAD' || base === '@') id = headId(repo);
      else if (repo.refs[base]) id = repo.refs[base];
      else if (repo.tags[base]) id = repo.tags[base];
      else if (/^[^\/]+\/.+$/.test(base) && repo.remotes[base.split('/')[0]] && repo.remotes[base.split('/')[0]].refs[base.slice(base.indexOf('/') + 1)]) id = repo.remotes[base.split('/')[0]].refs[base.slice(base.indexOf('/') + 1)];
      else if (/^refs\/heads\//.test(base)) id = repo.refs[base.slice(11)];
      else if (/^[0-9a-f]{4,40}$/.test(base)) { var hits = keys(repo.objects).filter(function (k) { return k.indexOf(base) === 0; }); if (hits.length === 1) id = hits[0]; }
      if (!id) return null;
      var re = /([~^])(\d*)/g, mm;
      while ((mm = re.exec(suf))) {
        var n = mm[2] === '' ? 1 : Number(mm[2]);
        if (mm[1] === '~') { for (var i = 0; i < n; i++) { id = repo.objects[id].parents[0]; if (!id) return null; } }
        else { id = n === 0 ? id : repo.objects[id].parents[n - 1]; if (!id) return null; }
      }
      return id;
    }
    function ancestors(repo, id) { var seen = {}, st2 = id ? [id] : []; while (st2.length) { var c = st2.pop(); if (seen[c]) continue; seen[c] = 1; (repo.objects[c] ? repo.objects[c].parents : []).forEach(function (p) { st2.push(p); }); } return seen; }
    function mergeBase(repo, a, b) {
      var A = ancestors(repo, a), best = null;
      var B = ancestors(repo, b);
      keys(A).forEach(function (k) { if (B[k]) { if (!best || repo.objects[k].seq > repo.objects[best].seq) best = k; } });
      return best;
    }
    function decorations(repo) {
      var d = {};
      function add(id, s) { if (!id) return; (d[id] = d[id] || []).push(s); }
      var hid = headId(repo);
      if (!repo.head.ref && hid) add(hid, 'HEAD');
      keys(repo.refs).sort(function (a, b) { return a === repo.head.ref ? -1 : b === repo.head.ref ? 1 : a < b ? -1 : 1; }).forEach(function (b) { add(repo.refs[b], b === repo.head.ref ? 'HEAD -> ' + b : b); });
      keys(repo.remotes).forEach(function (r) { keys(repo.remotes[r].refs).forEach(function (b) { add(repo.remotes[r].refs[b], r + '/' + b); }); });
      keys(repo.tags).forEach(function (t) { add(repo.tags[t], 'tag: ' + t); });
      return d;
    }
    function topo(repo, tips, limit) {
      var all = {}; tips.forEach(function (t) { var a = ancestors(repo, t); for (var k in a) all[k] = 1; });
      var children = {}; keys(all).forEach(function (k) { children[k] = 0; });
      keys(all).forEach(function (k) { repo.objects[k].parents.forEach(function (p) { if (all[p]) children[p]++; }); });
      var ready = keys(all).filter(function (k) { return children[k] === 0; }), out = [];
      while (ready.length && out.length < (limit || 1e9)) {
        ready.sort(function (a, b) { return repo.objects[b].seq - repo.objects[a].seq; });
        var c = ready.shift(); out.push(c);
        repo.objects[c].parents.forEach(function (p) { if (all[p] && --children[p] === 0) ready.push(p); });
      }
      return out;
    }
    /* lane layout shared by `git log --graph` and the SVG panel */
    function layout(repo, order) {
      var cols = [], rows = [];
      order.forEach(function (c) {
        var idx = cols.indexOf(c); if (idx < 0) { cols.push(c); idx = cols.length - 1; }
        var before = cols.slice(), ps = repo.objects[c].parents, extra = [];
        var row = { id: c, col: idx, cols: before.slice(), post: [] };
        if (!ps.length) cols.splice(idx, 1);
        else {
          cols[idx] = ps[0];
          for (var i = 1; i < ps.length; i++) { if (cols.indexOf(ps[i]) < 0) { cols.splice(idx + i, 0, ps[i]); extra.push(idx + i); } else extra.push(-1 - cols.indexOf(ps[i])); }
        }
        row.extra = extra;
        row.after = cols.slice();
        /* collapse duplicates */
        var collapses = [];
        for (var a = 0; a < cols.length; a++) for (var b = a + 1; b < cols.length; b++) if (cols[a] === cols[b]) { collapses.push([b, cols.length]); cols.splice(b, 1); b--; }
        row.collapses = collapses; row.final = cols.slice();
        rows.push(row);
      });
      return rows;
    }
    function graphText(repo, order, fmt) {
      var rows = layout(repo, order), out = [];
      rows.forEach(function (r) {
        var line = r.cols.map(function (x, i) { return i === r.col ? '*' : '|'; }).join(' ');
        out.push(line + ' ' + fmt(r.id));
        var newCols = r.extra.filter(function (e) { return e >= 0; });
        if (newCols.length) {
          var n = r.after.length, s = '';
          for (var i = 0; i < n; i++) { s += (i <= r.col ? '|' : '\\') + ' '; }
          out.push(s.replace(/\s+$/, '').replace(/\| \\/, '|\\'));
        }
        r.collapses.forEach(function (cpair) {
          var b = cpair[0], n = cpair[1], s = '';
          for (var i = 0; i < n - 1; i++) s += (i < b - 1 ? '| ' : i === b - 1 ? '|/' : ' /');
          if (b - 1 === n - 2) s = s; out.push(s.replace(/\s+$/, ''));
        });
      });
      return out.map(function (l) { return l.replace(/\s+$/, ''); }).join('\n') + '\n';
    }
    G.layout = function (repo) {
      var tips = [];
      keys(repo.refs).forEach(function (b) { tips.push(repo.refs[b]); });
      keys(repo.remotes).forEach(function (r) { keys(repo.remotes[r].refs).forEach(function (b) { tips.push(repo.remotes[r].refs[b]); }); });
      if (headId(repo)) tips.push(headId(repo));
      var order = topo(repo, tips.filter(Boolean), 40);
      return { rows: layout(repo, order), deco: decorations(repo), repo: repo };
    };

    function needRepo(ctx) { var r = findRepo(ctx.cwd); return r; }
    var NOREPO = 'fatal: not a git repository (or any of the parent directories): .git';
    function parseOpts(args, withVal) {
      var o = { _: [] };
      for (var i = 0; i < args.length; i++) {
        var a = args[i];
        if (a === '--') { o['--'] = args.slice(i + 1); break; }
        var eq = a.match(/^(--[\w-]+)=(.*)$/);
        if (eq) { o[eq[1]] = eq[2]; continue; }
        if (withVal && withVal.indexOf(a) >= 0) { o[a] = args[++i]; continue; }
        if (/^-[a-zA-Z]{2,}$/.test(a) && !(withVal && withVal.indexOf(a) >= 0)) {
          var cs = a.slice(1).split('');
          for (var j = 0; j < cs.length; j++) { var f = '-' + cs[j]; if (withVal && withVal.indexOf(f) >= 0) { o[f] = j < cs.length - 1 ? a.slice(j + 2) : args[++i]; break; } o[f] = true; }
          continue;
        }
        if (/^-/.test(a) && a !== '-') { o[a] = true; continue; }
        o._.push(a);
      }
      return o;
    }
    function branchLine(repo) { return repo.head.ref ? 'On branch ' + repo.head.ref : 'HEAD detached at ' + short(repo.head.detached); }
    function trackInfo(repo) {
      var b = repo.head.ref; if (!b || !repo.upstream[b]) return '';
      var up = repo.upstream[b], rid = resolve(repo, up), lid = repo.refs[b];
      if (!rid) return 'Your branch is based on \'' + up + '\', but the upstream is gone.\n';
      var A = ancestors(repo, lid), B = ancestors(repo, rid), ahead = keys(A).filter(function (k) { return !B[k]; }).length, behind = keys(B).filter(function (k) { return !A[k]; }).length;
      if (!ahead && !behind) return 'Your branch is up to date with \'' + up + '\'.\n';
      if (ahead && !behind) return 'Your branch is ahead of \'' + up + '\' by ' + plural(ahead, 'commit') + '.\n  (use "git push" to publish your local commits)\n';
      if (!ahead) return 'Your branch is behind \'' + up + '\' by ' + plural(behind, 'commit') + ', and can be fast-forwarded.\n  (use "git pull" to update your local branch)\n';
      return 'Your branch and \'' + up + '\' have diverged,\nand have ' + ahead + ' and ' + behind + ' different commits each, respectively.\n  (use "git pull" if you want to integrate the remote branch with yours)\n';
    }
    function stats(oldT, newT) {
      var files = [], ins = 0, del = 0, creates = [], deletes = [];
      keys(Object.assign({}, oldT, newT)).sort().forEach(function (p) {
        if (oldT[p] === newT[p]) return;
        var c = countChanges(oldT[p], newT[p]); ins += c[0]; del += c[1]; files.push([p, c[0], c[1]]);
        if (oldT[p] == null) creates.push(p); if (newT[p] == null) deletes.push(p);
      });
      return { files: files, ins: ins, del: del, creates: creates, deletes: deletes };
    }
    function summaryLine(s) {
      if (!s.files.length) return '';
      return ' ' + plural(s.files.length, 'file') + ' changed' + (s.ins ? ', ' + s.ins + ' insertion' + (s.ins === 1 ? '' : 's') + '(+)' : '') + (s.del ? ', ' + s.del + ' deletion' + (s.del === 1 ? '' : 's') + '(-)' : '') + (!s.ins && !s.del ? ', 0 insertions(+), 0 deletions(-)' : '') + '\n';
    }
    function statBlock(s) {
      var w = Math.max.apply(null, s.files.map(function (f) { return f[0].length; }).concat([1]));
      return s.files.map(function (f) { var n = f[1] + f[2]; return ' ' + U.pad(f[0], w) + ' | ' + U.pad(n, 2, true) + ' ' + new Array(Math.min(f[1], 30) + 1).join('+') + new Array(Math.min(f[2], 30) + 1).join('-'); }).join('\n') + '\n' + summaryLine(s);
    }
    async function checkoutTree(repo, fs, fromT, toT, force) {
      var W = await work(repo, fs), bad = [];
      keys(Object.assign({}, fromT, toT)).forEach(function (p) {
        if (fromT[p] === toT[p]) return;
        if (!force && ((W[p] !== fromT[p]) || (repo.index[p] !== fromT[p]))) { if (!(W[p] === toT[p] && repo.index[p] === toT[p])) bad.push(p); }
      });
      if (bad.length) return bad;
      var write = {}, remove = [];
      keys(Object.assign({}, fromT, toT)).forEach(function (p) {
        if (!force && fromT[p] === toT[p]) return;
        if (toT[p] == null) { remove.push(p); delete repo.index[p]; } else { write[p] = toT[p]; repo.index[p] = toT[p]; }
      });
      if (force) { keys(repo.index).forEach(function (p) { if (toT[p] == null) { delete repo.index[p]; if (remove.indexOf(p) < 0) remove.push(p); } }); }
      await writeTree(repo, fs, write, remove);
      return [];
    }
    function overwriteMsg(op, files) { return 'error: Your local changes to the following files would be overwritten by ' + op + ':\n' + files.map(function (f) { return '\t' + f; }).join('\n') + '\nPlease commit your changes or stash them before you ' + (op === 'checkout' ? 'switch branches' : op) + '.\nAborting'; }

    /* merge `theirsId` into HEAD (used by merge, pull, cherry-pick, revert, rebase) */
    async function threeWay(repo, fs, baseT, oursT, theirsT, labels) {
      var result = {}, conflicts = [], notes = [];
      keys(Object.assign({}, baseT, oursT, theirsT)).sort().forEach(function (p) {
        var b = baseT[p], o = oursT[p], t = theirsT[p];
        if (o === t) { if (o != null) result[p] = o; return; }
        if (b === o) { if (t != null) result[p] = t; if (t != null && o !== t) notes.push(p); return; }
        if (b === t) { if (o != null) result[p] = o; return; }
        if (o == null || t == null) { result[p] = o != null ? o : t; conflicts.push(p); notes.push('CONFLICT (modify/delete): ' + p + ' deleted in ' + (o == null ? labels[0] : labels[1]) + ' and modified in ' + (o == null ? labels[1] : labels[0]) + '.'); return; }
        var m = merge3(b, o, t, labels[0], labels[1]);
        result[p] = m.text; notes.push('Auto-merging ' + p);
        if (m.conflict) { conflicts.push(p); notes.push('CONFLICT (content): Merge conflict in ' + p); }
      });
      return { tree: result, conflicts: conflicts, notes: notes.filter(function (n) { return /^(Auto|CONFLICT)/.test(n); }) };
    }
    async function applyResult(repo, fs, oursT, res) {
      var W = await work(repo, fs), write = {}, remove = [];
      keys(Object.assign({}, oursT, res.tree)).forEach(function (p) { if (res.tree[p] == null) { if (oursT[p] != null) remove.push(p); delete repo.index[p]; } else { if (W[p] !== res.tree[p]) write[p] = res.tree[p]; if (res.conflicts.indexOf(p) < 0) repo.index[p] = res.tree[p]; } });
      await writeTree(repo, fs, write, remove);
    }
    function dirtyTracked(repo, W) { var Ht = tree(repo, headId(repo)), bad = []; keys(Object.assign({}, Ht, repo.index)).forEach(function (p) { if (repo.index[p] !== Ht[p] || (W[p] !== repo.index[p])) bad.push(p); }); return bad; }

    async function doMerge(repo, ctx, spec, o) {
      var fs = ctx.fs;
      if (o['--abort']) {
        if (!repo.merging) return U.fail('fatal: There is no merge to abort (MERGE_HEAD missing).', 128);
        var Ht0 = tree(repo, headId(repo)); repo.merging = null;
        await checkoutTree(repo, fs, await work(repo, fs), Ht0, true); repo.index = clone(Ht0);
        return U.ok('');
      }
      if (repo.merging) return U.fail('error: Merging is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add/rm <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.', 128);
      var theirs = resolve(repo, spec), ours = headId(repo);
      if (!theirs) return U.fail('merge: ' + spec + ' - not something we can merge', 1);
      if (!ours) return U.fail('fatal: cannot merge into an empty branch in this sandbox; make a first commit', 128);
      var base = mergeBase(repo, ours, theirs);
      if (base === theirs) return U.ok('Already up to date.\n');
      var W = await work(repo, fs), dirty = dirtyTracked(repo, W);
      var oursT = tree(repo, ours), theirsT = tree(repo, theirs);
      var touched = dirty.filter(function (p) { return oursT[p] !== theirsT[p]; });
      if (touched.length) return U.fail(overwriteMsg('merge', touched), 1);
      if (base === ours && !o['--no-ff']) {
        var s = stats(oursT, theirsT);
        await checkoutTree(repo, fs, oursT, theirsT);
        setHead(repo, theirs); record(repo, 'merge ' + spec + ': Fast-forward');
        return U.ok('Updating ' + short(ours) + '..' + short(theirs) + '\nFast-forward\n' + statBlock(s) + s.creates.map(function (p) { return ' create mode 100644 ' + p + '\n'; }).join(''));
      }
      var res = await threeWay(repo, fs, tree(repo, base), oursT, theirsT, ['HEAD', spec]);
      var msg = o['-m'] || ('Merge ' + (repo.refs[spec] ? 'branch' : /\//.test(spec) ? 'remote-tracking branch' : 'commit') + " '" + spec + "'" + (repo.head.ref && repo.head.ref !== 'main' && repo.head.ref !== 'master' ? ' into ' + repo.head.ref : ''));
      await applyResult(repo, fs, oursT, res);
      if (res.conflicts.length) {
        repo.merging = { theirs: theirs, msg: msg, conflicts: res.conflicts.slice() };
        return { stdout: res.notes.join('\n') + '\nAutomatic merge failed; fix conflicts and then commit the result.\n', stderr: '', exitCode: 1 };
      }
      var id = makeCommit(repo, res.tree, [ours, theirs], msg);
      setHead(repo, id); record(repo, 'merge ' + spec + ": Merge made by the 'ort' strategy.");
      var s2 = stats(oursT, res.tree);
      return U.ok((res.notes.length ? res.notes.join('\n') + '\n' : '') + "Merge made by the 'ort' strategy.\n" + statBlock(s2));
    }
    async function pick(repo, ctx, cid, mode) {
      var fs = ctx.fs, c = repo.objects[cid], ours = headId(repo), oursT = tree(repo, ours);
      var parentT = tree(repo, c.parents[0]), cT = c.tree;
      var res = mode === 'revert' ? await threeWay(repo, fs, cT, oursT, parentT, ['HEAD', 'parent of ' + short(cid) + ' (' + c.msg.split('\n')[0] + ')'])
        : await threeWay(repo, fs, parentT, oursT, cT, ['HEAD', short(cid) + ' (' + c.msg.split('\n')[0] + ')']);
      await applyResult(repo, fs, oursT, res);
      return res;
    }

    var H = {};
    H.init = async function (a, ctx) {
      var o = parseOpts(a, ['-b', '--initial-branch']);
      var dir = o._[0] ? ctx.fs.resolvePath(ctx.cwd, o._[0]) : ctx.cwd;
      await ctx.fs.mkdir(dir, { recursive: true });
      if (G.repos[dir]) return U.ok('Reinitialized existing Git repository in ' + dir + '/.git/\n');
      var repo = G.repos[dir] = newRepo(dir, o['-b'] || o['--initial-branch'] || G.global['init.defaultbranch']);
      await ctx.fs.mkdir(dir + '/.git', { recursive: true });
      await ctx.fs.writeFile(dir + '/.git/HEAD', 'ref: refs/heads/' + repo.head.ref + '\n');
      await ctx.fs.writeFile(dir + '/.git/config', '[core]\n\trepositoryformatversion = 0\n\tbare = false\n');
      G.last = dir;
      return U.ok('Initialized empty Git repository in ' + (dir === '/' ? '' : dir) + '/.git/\n');
    };
    H.config = async function (a, ctx) {
      var repo = findRepo(ctx.cwd), glob = a.indexOf('--global') >= 0; a = a.filter(function (x) { return x !== '--global' && x !== '--local'; });
      if (a[0] === '--list' || a[0] === '-l') { var all = Object.assign({}, G.global, repo ? repo.config : {}); return U.ok(keys(all).map(function (k) { return k + '=' + all[k]; }).join('\n') + '\n'); }
      if (!a.length) return U.fail('usage: git config [--global] <name> [<value>]', 129);
      var k = a[0].toLowerCase();
      if (a.length === 1) { var v = cfg(repo, k); return v == null ? { stdout: '', stderr: '', exitCode: 1 } : U.ok(v + '\n'); }
      if (!glob && repo) repo.config[k] = a.slice(1).join(' '); else G.global[k] = a.slice(1).join(' ');
      return U.ok('');
    };
    H.status = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var s = await statusOf(repo, ctx.fs), o = parseOpts(a);
      if (o['-s'] || o['--short'] || o['--porcelain']) {
        var m = {};
        s.staged.forEach(function (x) { m[x[1]] = (x[0] === 'new file' ? 'A' : x[0] === 'deleted' ? 'D' : 'M') + ' '; });
        s.unstaged.forEach(function (x) { m[x[1]] = (m[x[1]] ? m[x[1]].charAt(0) : ' ') + (x[0] === 'deleted' ? 'D' : 'M'); });
        s.conflicts.forEach(function (p) { m[p] = 'UU'; });
        var out = keys(m).sort().map(function (p) { return m[p] + ' ' + p; }).concat(s.untracked.map(function (p) { return '?? ' + p; }));
        return U.ok((o['-b'] ? '## ' + (repo.head.ref || 'HEAD (no branch)') + (repo.upstream[repo.head.ref] ? '...' + repo.upstream[repo.head.ref] : '') + '\n' : '') + (out.length ? out.join('\n') + '\n' : ''));
      }
      var out2 = branchLine(repo) + '\n';
      if (repo.rebasing) out2 += 'You are currently rebasing.\n';
      out2 += trackInfo(repo);
      if (!headId(repo)) out2 += '\nNo commits yet\n';
      if (s.conflicts.length) out2 += '\nYou have unmerged paths.\n  (fix conflicts and run "git ' + (repo.rebasing ? 'rebase --continue' : 'commit') + '")\n  (use "git merge --abort" to abort the merge)\n';
      if (s.staged.length) out2 += '\nChanges to be committed:\n  (use "git ' + (headId(repo) ? 'restore --staged' : 'rm --cached') + ' <file>..." to unstage)\n' + s.staged.map(function (x) { return '\t' + U.pad(x[0] + ':', 12) + x[1]; }).join('\n') + '\n';
      if (s.conflicts.length) out2 += '\nUnmerged paths:\n  (use "git add <file>..." to mark resolution)\n' + s.conflicts.map(function (p) { return '\tboth modified:   ' + p; }).join('\n') + '\n';
      if (s.unstaged.length) out2 += '\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n' + s.unstaged.map(function (x) { return '\t' + U.pad(x[0] + ':', 12) + x[1]; }).join('\n') + '\n';
      if (s.untracked.length) out2 += '\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n' + s.untracked.map(function (p) { return '\t' + p; }).join('\n') + '\n';
      if (!s.staged.length && !s.unstaged.length && !s.conflicts.length) out2 += s.untracked.length ? '\nnothing added to commit but untracked files present (use "git add" to track)\n' : (headId(repo) ? '\nnothing to commit, working tree clean\n' : '\nnothing to commit (create/copy files and use "git add" to track)\n');
      else if (!s.staged.length && !s.conflicts.length) out2 += '\nno changes added to commit (use "git add" and/or "git commit -a")\n';
      return U.ok(out2);
    };
    function matchPaths(repo, ctx, specs, pool) {
      var out = {}, missing = [];
      specs.forEach(function (sp) {
        var abs = ctx.fs.resolvePath(ctx.cwd, sp), r = rel(repo, abs), hit = false;
        keys(pool).forEach(function (p) { if (r === '' || r === '.' || p === r || p.indexOf(r + '/') === 0 || (/[*?]/.test(r) && new RegExp('^' + r.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '.') + '$').test(p))) { out[p] = 1; hit = true; } });
        if (!hit) missing.push(sp);
      });
      return { paths: keys(out).sort(), missing: missing };
    }
    H.add = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), W = await work(repo, ctx.fs), R = await rules(repo, ctx.fs);
      var specs = o._.slice(); if (o['-A'] || o['--all']) specs = ['.']; if (o['-u']) specs = ['.'];
      if (!specs.length) return U.ok('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?\n');
      var pool = Object.assign({}, W, repo.index), m = matchPaths(repo, ctx, specs, pool), ignoredHit = [];
      specs.forEach(function (sp) { var r = rel(repo, ctx.fs.resolvePath(ctx.cwd, sp)); if (W[r] != null && isIgnored(R, r) && repo.index[r] == null) ignoredHit.push(sp); });
      if (ignoredHit.length && !o['-f']) return U.fail('The following paths are ignored by one of your .gitignore files:\n' + ignoredHit.join('\n') + '\nhint: Use -f if you really want to add them.', 1);
      if (m.missing.length) return U.fail("fatal: pathspec '" + m.missing[0] + "' did not match any files", 128);
      m.paths.forEach(function (p) {
        if (o['-u'] && repo.index[p] == null) return;
        if (W[p] == null) delete repo.index[p];
        else if (repo.index[p] != null || o['-f'] || !isIgnored(R, p)) repo.index[p] = W[p];
      });
      var c = repo.merging || repo.rebasing; if (c) c.conflicts = c.conflicts.filter(function (p) { return m.paths.indexOf(p) < 0; });
      return U.ok('');
    };
    H.rm = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), m = matchPaths(repo, ctx, o._, repo.index), out = '';
      if (m.missing.length) return U.fail("fatal: pathspec '" + m.missing[0] + "' did not match any files", 128);
      for (var i = 0; i < m.paths.length; i++) { var p = m.paths[i]; delete repo.index[p]; if (!o['--cached']) { try { await ctx.fs.rm(absP(repo, p), { force: true }); } catch (e) { } } out += "rm '" + p + "'\n"; }
      return U.ok(out);
    };
    H.mv = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var src = rel(repo, ctx.fs.resolvePath(ctx.cwd, a[0])), dst = rel(repo, ctx.fs.resolvePath(ctx.cwd, a[1]));
      if (repo.index[src] == null) return U.fail('fatal: not under version control, source=' + a[0] + ', destination=' + a[1], 128);
      await ctx.fs.mv(absP(repo, src), absP(repo, dst)); repo.index[dst] = repo.index[src]; delete repo.index[src];
      return U.ok('');
    };
    H.commit = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a, ['-m', '--message']), msg = o['-m'] || o['--message'];
      if (o['-a'] || o['--all']) { var W = await work(repo, ctx.fs); keys(repo.index).forEach(function (p) { if (W[p] == null) delete repo.index[p]; else repo.index[p] = W[p]; }); }
      var c = repo.merging || repo.rebasing;
      if (c && c.conflicts.length) return U.fail('error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add/rm <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.', 128);
      var hid = headId(repo), Ht = tree(repo, hid), amend = o['--amend'];
      if (amend && !hid) return U.fail('fatal: You have nothing to amend.', 128);
      if (!msg && repo.merging) msg = repo.merging.msg;
      if (!msg && amend) msg = repo.objects[hid].msg;
      if (!msg) return U.fail('error: an editor is not available in this sandbox. Use: git commit -m "your message"', 1);
      var same = JSON.stringify(sortObj(repo.index)) === JSON.stringify(sortObj(Ht));
      if (same && !repo.merging && !amend && !o['--allow-empty']) {
        var s = await statusOf(repo, ctx.fs);
        return { stdout: branchLine(repo) + '\n' + trackInfo(repo) + (s.unstaged.length ? 'Changes not staged for commit:\n' + s.unstaged.map(function (x) { return '\t' + U.pad(x[0] + ':', 12) + x[1]; }).join('\n') + '\n\nno changes added to commit (use "git add" and/or "git commit -a")\n' : s.untracked.length ? 'Untracked files:\n' + s.untracked.map(function (p) { return '\t' + p; }).join('\n') + '\n\nnothing added to commit but untracked files present (use "git add" to track)\n' : 'nothing to commit, working tree clean\n'), stderr: '', exitCode: 1 };
      }
      var parents = amend ? repo.objects[hid].parents.slice() : (hid ? [hid] : []);
      if (repo.merging) parents.push(repo.merging.theirs);
      var baseT = amend ? tree(repo, parents[0]) : Ht;
      var id = makeCommit(repo, repo.index, parents, msg);
      setHead(repo, id);
      var wasMerge = !!repo.merging; repo.merging = null;
      record(repo, (amend ? 'commit (amend)' : wasMerge ? 'commit (merge)' : parents.length ? 'commit' : 'commit (initial)') + ': ' + msg.split('\n')[0]);
      var st2 = stats(baseT, repo.index);
      return U.ok('[' + (repo.head.ref || 'detached HEAD') + (parents.length ? '' : ' (root-commit)') + ' ' + short(id) + '] ' + msg.split('\n')[0] + '\n' + summaryLine(st2) + st2.creates.map(function (p) { return ' create mode 100644 ' + p + '\n'; }).join('') + st2.deletes.map(function (p) { return ' delete mode 100644 ' + p + '\n'; }).join(''));
    };
    function sortObj(o) { var r = {}; keys(o).sort().forEach(function (k) { r[k] = o[k]; }); return r; }
    H.log = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a, ['-n', '--max-count']), n = Number(o['-n'] || o['--max-count'] || 0) || null;
      o._.forEach(function (x) { if (/^-\d+$/.test(x)) n = Number(x.slice(1)); });
      keys(o).forEach(function (k) { if (/^-\d+$/.test(k)) n = Number(k.slice(1)); });
      var tips = [];
      if (o['--all']) { keys(repo.refs).forEach(function (b) { tips.push(repo.refs[b]); }); keys(repo.remotes).forEach(function (r) { keys(repo.remotes[r].refs).forEach(function (b) { tips.push(repo.remotes[r].refs[b]); }); }); if (headId(repo)) tips.push(headId(repo)); }
      var range = o._.filter(function (x) { return x.indexOf('..') > 0; })[0], exclude = {};
      if (range) { var pr = range.split('..'); tips.push(resolve(repo, pr[1] || 'HEAD')); exclude = ancestors(repo, resolve(repo, pr[0])); }
      o._.forEach(function (x) { if (x.indexOf('..') < 0 && !/^-\d+$/.test(x)) { var r = resolve(repo, x); if (r) tips.push(r); } });
      if (!tips.length) { var h = headId(repo); if (!h) return U.fail("fatal: your current branch '" + repo.head.ref + "' does not have any commits yet", 128); tips.push(h); }
      var order = topo(repo, tips.filter(Boolean)).filter(function (c) { return !exclude[c]; });
      if (n) order = order.slice(0, n);
      var deco = decorations(repo), one = o['--oneline'];
      function dec(id) { return deco[id] ? ' (' + deco[id].join(', ') + ')' : ''; }
      if (o['--graph']) return U.ok(graphText(repo, order, function (id) { var c = repo.objects[id]; return one ? short(id) + dec(id) + ' ' + c.msg.split('\n')[0] : 'commit ' + id + dec(id) + ' - ' + c.msg.split('\n')[0]; }));
      if (one) return U.ok(order.map(function (id) { return short(id) + dec(id) + ' ' + repo.objects[id].msg.split('\n')[0]; }).join('\n') + (order.length ? '\n' : ''));
      return U.ok(order.map(function (id) { var c = repo.objects[id]; return 'commit ' + id + dec(id) + '\n' + (c.parents.length > 1 ? 'Merge: ' + c.parents.map(short).join(' ') + '\n' : '') + 'Author: ' + c.author + '\nDate:   ' + gitDate(c.date) + '\n\n' + c.msg.split('\n').map(function (l) { return '    ' + l; }).join('\n') + '\n'; }).join('\n'));
    };
    H.diff = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), W = await work(repo, ctx.fs), from, to, revs = [], files = [];
      (o._.concat(o['--'] || [])).forEach(function (x) { if (resolve(repo, x) && (o['--'] || []).indexOf(x) < 0) revs.push(x); else files.push(x); });
      var Ht = tree(repo, headId(repo));
      if (o['--staged'] || o['--cached']) { from = revs[0] ? tree(repo, resolve(repo, revs[0])) : Ht; to = repo.index; }
      else if (revs.length === 2) { from = tree(repo, resolve(repo, revs[0])); to = tree(repo, resolve(repo, revs[1])); }
      else if (revs.length === 1 && revs[0].indexOf('..') < 0) { from = tree(repo, resolve(repo, revs[0])); to = {}; keys(Object.assign({}, repo.index, from)).forEach(function (p) { if (W[p] != null && (repo.index[p] != null || from[p] != null)) to[p] = W[p]; }); }
      else { from = repo.index; to = {}; keys(repo.index).forEach(function (p) { if (W[p] != null) to[p] = W[p]; }); }
      var paths = keys(Object.assign({}, from, to)).sort();
      if (files.length) { var mp = matchPaths(repo, ctx, files, Object.assign({}, from, to)); paths = paths.filter(function (p) { return mp.paths.indexOf(p) >= 0; }); }
      if (o['--stat']) { var sf = {}, st0 = {}; paths.forEach(function (p) { sf[p] = from[p]; st0[p] = to[p]; }); var s = stats(sf, st0); return U.ok(s.files.length ? statBlock(s) : ''); }
      if (o['--name-only']) return U.ok(paths.filter(function (p) { return from[p] !== to[p]; }).map(function (p) { return p + '\n'; }).join(''));
      return U.ok(paths.map(function (p) { return from[p] === to[p] ? '' : unified(p, from[p], to[p]); }).join(''));
    };
    H.show = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), spec = o._[0] || 'HEAD';
      if (spec.indexOf(':') > 0) { var parts = spec.split(':'), t = tree(repo, resolve(repo, parts[0])); return t[parts[1]] != null ? U.ok(t[parts[1]]) : U.fail("fatal: path '" + parts[1] + "' does not exist in '" + parts[0] + "'", 128); }
      var id = resolve(repo, spec); if (!id) return U.fail("fatal: ambiguous argument '" + spec + "': unknown revision or path not in the working tree.", 128);
      var c = repo.objects[id], deco = decorations(repo), head = 'commit ' + id + (deco[id] ? ' (' + deco[id].join(', ') + ')' : '') + '\n' + (c.parents.length > 1 ? 'Merge: ' + c.parents.map(short).join(' ') + '\n' : '') + 'Author: ' + c.author + '\nDate:   ' + gitDate(c.date) + '\n\n' + c.msg.split('\n').map(function (l) { return '    ' + l; }).join('\n') + '\n\n';
      if (o['--oneline']) head = short(id) + ' ' + c.msg.split('\n')[0] + '\n';
      var from = tree(repo, c.parents[0]), to = c.tree;
      if (o['--stat']) return U.ok(head + statBlock(stats(from, to)));
      if (c.parents.length > 1) return U.ok(head);
      return U.ok(head + keys(Object.assign({}, from, to)).sort().map(function (p) { return from[p] === to[p] ? '' : unified(p, from[p], to[p]); }).join(''));
    };
    H.branch = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a, ['-m', '-M', '-u', '--set-upstream-to']);
      if (o['-u'] || o['--set-upstream-to']) { var up = o['-u'] || o['--set-upstream-to'], b0 = o._[0] || repo.head.ref; if (!resolve(repo, up)) return U.fail("error: the requested upstream branch '" + up + "' does not exist", 1); repo.upstream[b0] = up; return U.ok("branch '" + b0 + "' set up to track '" + up + "'.\n"); }
      if (o['-m'] || o['-M']) {
        var args2 = [o['-m'] || o['-M']].concat(o._), oldN = args2.length > 1 ? args2[0] : repo.head.ref, newN = args2.length > 1 ? args2[1] : args2[0];
        if (!repo.refs[oldN] && !(oldN === repo.head.ref)) return U.fail("error: refname refs/heads/" + oldN + " not found", 1);
        if (repo.refs[oldN]) { repo.refs[newN] = repo.refs[oldN]; delete repo.refs[oldN]; }
        if (repo.head.ref === oldN) repo.head.ref = newN;
        return U.ok('');
      }
      if (o['-d'] || o['-D'] || o['--delete']) {
        var out = '';
        for (var i = 0; i < o._.length; i++) {
          var b = o._[i];
          if (!repo.refs[b]) return U.fail("error: branch '" + b + "' not found", 1);
          if (b === repo.head.ref) return U.fail("error: cannot delete branch '" + b + "' used by worktree at '" + repo.root + "'", 1);
          var merged = ancestors(repo, headId(repo))[repo.refs[b]] || (repo.upstream[b] && ancestors(repo, resolve(repo, repo.upstream[b]))[repo.refs[b]]);
          if (!merged && !o['-D']) return U.fail("error: the branch '" + b + "' is not fully merged.\nhint: If you are sure you want to delete it, run 'git branch -D " + b + "'", 1);
          out += 'Deleted branch ' + b + ' (was ' + short(repo.refs[b]) + ').\n'; delete repo.refs[b]; delete repo.upstream[b];
        }
        return U.ok(out);
      }
      if (o._.length) {
        var name = o._[0], start = resolve(repo, o._[1] || 'HEAD');
        if (!/^[\w.\/-]+$/.test(name) || /\.\.|\/\/|^-|\/$/.test(name)) return U.fail("fatal: '" + name + "' is not a valid branch name", 128);
        if (repo.refs[name]) return U.fail("fatal: a branch named '" + name + "' already exists", 128);
        if (!start) return U.fail("fatal: not a valid object name: '" + (o._[1] || repo.head.ref) + "'", 128);
        repo.refs[name] = start; return U.ok('');
      }
      var list = keys(repo.refs).sort(), lines2 = [];
      if (!repo.head.ref && headId(repo)) lines2.push('* (HEAD detached at ' + short(headId(repo)) + ')');
      var mergedSet = o['--merged'] ? ancestors(repo, headId(repo)) : null;
      var w = Math.max.apply(null, list.map(function (b) { return b.length; }).concat([1]));
      list.forEach(function (b) {
        if (mergedSet && !mergedSet[repo.refs[b]]) return;
        var star = b === repo.head.ref ? '* ' : '  ';
        if (o['-v'] || o['-vv']) { var c = repo.objects[repo.refs[b]]; lines2.push(star + U.pad(b, w) + ' ' + short(c.id) + (o['-vv'] && repo.upstream[b] ? ' [' + repo.upstream[b] + ']' : '') + ' ' + c.msg.split('\n')[0]); }
        else lines2.push(star + b);
      });
      if (o['-a'] || o['-r']) { if (o['-r']) lines2 = []; keys(repo.remotes).forEach(function (r) { keys(repo.remotes[r].refs).sort().forEach(function (b) { lines2.push('  remotes/' + r + '/' + b); }); }); }
      return U.ok(lines2.length ? lines2.join('\n') + '\n' : '');
    };
    async function switchTo(repo, ctx, target, create, startSpec, detachOk) {
      var fs = ctx.fs, fromId = headId(repo), out = '';
      if (create) {
        if (repo.refs[target]) return U.fail("fatal: a branch named '" + target + "' already exists", 128);
        var sid = startSpec ? resolve(repo, startSpec) : fromId;
        if (startSpec && !sid) return U.fail("fatal: '" + startSpec + "' is not a commit and a branch '" + target + "' cannot be created from it", 128);
        var bad = await checkoutTree(repo, fs, tree(repo, fromId), tree(repo, sid));
        if (bad.length) return U.fail(overwriteMsg('checkout', bad), 1);
        if (sid) repo.refs[target] = sid;
        repo.lastBranch = repo.head.ref; repo.head = { ref: target };
        if (startSpec && /\//.test(startSpec) && !repo.refs[startSpec]) { repo.upstream[target] = startSpec; out = "branch '" + target + "' set up to track '" + startSpec + "'.\n"; }
        record(repo, 'checkout: moving from ' + (repo.lastBranch || short(fromId)) + ' to ' + target, sid);
        await fs.writeFile(repo.root + '/.git/HEAD', 'ref: refs/heads/' + target + '\n');
        return U.ok(out + "Switched to a new branch '" + target + "'\n");
      }
      if (target === '-') target = repo.lastBranch;
      var id = repo.refs[target], isBranch = !!id;
      if (!isBranch) {
        var rb = null; keys(repo.remotes).forEach(function (r) { if (repo.remotes[r].refs[target]) rb = r + '/' + target; });
        if (rb) return switchTo(repo, ctx, target, true, rb);
        id = resolve(repo, target);
        if (!id || !detachOk) return U.fail(detachOk ? "error: pathspec '" + target + "' did not match any file(s) known to git" : "fatal: invalid reference: " + target, detachOk ? 1 : 128);
      }
      if (isBranch && target === repo.head.ref) return U.ok("Already on '" + target + "'\n" + trackInfo(repo));
      var bad2 = await checkoutTree(repo, fs, tree(repo, fromId), tree(repo, id));
      if (bad2.length) return U.fail(overwriteMsg('checkout', bad2), 1);
      var from = repo.head.ref || short(fromId);
      repo.lastBranch = repo.head.ref || repo.lastBranch;
      repo.head = isBranch ? { ref: target } : { detached: id };
      record(repo, 'checkout: moving from ' + from + ' to ' + target, id);
      await fs.writeFile(repo.root + '/.git/HEAD', isBranch ? 'ref: refs/heads/' + target + '\n' : id + '\n');
      if (!isBranch) return U.ok("Note: switching to '" + target + "'.\n\nYou are in 'detached HEAD' state. You can look around, make experimental\nchanges and commit them, and you can discard any commits you make in this\nstate without impacting any branches by switching back to a branch.\n\n  git switch -c <new-branch-name>   (keep commits you make here)\n  git switch -                      (go back)\n\nHEAD is now at " + short(id) + ' ' + repo.objects[id].msg.split('\n')[0] + '\n');
      return U.ok("Switched to branch '" + target + "'\n" + trackInfo(repo));
    }
    H.switch = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a, ['-c', '-C', '--create']);
      if (o['-c'] || o['--create'] || o['-C']) return switchTo(repo, ctx, o['-c'] || o['--create'] || o['-C'], true, o._[0]);
      if (!o._[0]) return U.fail('fatal: missing branch or commit argument', 128);
      return switchTo(repo, ctx, o._[0], false, null, !!o['--detach'] || !!o['-d']);
    };
    H.restore = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a, ['-s', '--source']), src = o['-s'] || o['--source'], Ht = tree(repo, src ? resolve(repo, src) : headId(repo));
      if (!o._.length) return U.fail('fatal: you must specify path(s) to restore', 128);
      if (o['--staged'] || o['-S']) {
        var m = matchPaths(repo, ctx, o._, Object.assign({}, repo.index, Ht));
        if (m.missing.length) return U.fail("error: pathspec '" + m.missing[0] + "' did not match any file(s) known to git", 1);
        m.paths.forEach(function (p) { if (Ht[p] == null) delete repo.index[p]; else repo.index[p] = Ht[p]; });
        if (!o['--worktree'] && !o['-W']) return U.ok('');
      }
      var from = src ? Ht : repo.index, m2 = matchPaths(repo, ctx, o._, from);
      if (m2.missing.length) return U.fail("error: pathspec '" + m2.missing[0] + "' did not match any file(s) known to git", 1);
      var w = {}; m2.paths.forEach(function (p) { if (from[p] != null) w[p] = from[p]; });
      await writeTree(repo, ctx.fs, w, []);
      return U.ok('');
    };
    H.checkout = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a, ['-b', '-B']);
      if (o['-b'] || o['-B']) return switchTo(repo, ctx, o['-b'] || o['-B'], true, o._[0]);
      if (o['--']) { var src = o._[0]; return H.restore((src ? ['--source', src] : []).concat(o['--']), ctx); }
      if (!o._[0]) return U.fail('error: specify a branch, commit or file', 1);
      var t = o._[0];
      if (!repo.refs[t] && !resolve(repo, t) && !keys(repo.remotes).some(function (r) { return repo.remotes[r].refs[t]; })) return H.restore(o._, ctx);
      return switchTo(repo, ctx, t, false, null, true);
    };
    H.merge = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a, ['-m']);
      if (o['--abort']) return doMerge(repo, ctx, null, o);
      if (o['--continue']) return H.commit([], ctx);
      if (!o._[0]) return U.fail('fatal: No remote for the current branch.', 128);
      return doMerge(repo, ctx, o._[0], o);
    };
    H.reset = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), spec = o._[0], hid = headId(repo);
      var id = spec ? resolve(repo, spec) : hid;
      if (spec && !id) {
        var Ht = tree(repo, hid), m = matchPaths(repo, ctx, o._, Object.assign({}, repo.index, Ht));
        m.paths.forEach(function (p) { if (Ht[p] == null) delete repo.index[p]; else repo.index[p] = Ht[p]; });
        return U.ok(m.paths.length ? 'Unstaged changes after reset:\n' + m.paths.map(function (p) { return 'M\t' + p; }).join('\n') + '\n' : '');
      }
      var T = tree(repo, id), out = '';
      if (o['--hard']) { await checkoutTree(repo, ctx.fs, Object.assign({}, await work(repo, ctx.fs)), T, true); repo.index = clone(T); out = 'HEAD is now at ' + short(id) + ' ' + repo.objects[id].msg.split('\n')[0] + '\n'; }
      else if (!o['--soft']) repo.index = clone(T);
      setHead(repo, id); repo.merging = null;
      record(repo, 'reset: moving to ' + (spec || 'HEAD'));
      if (!o['--hard'] && !o['--soft']) { var s = await statusOf(repo, ctx.fs); if (s.unstaged.length) out = 'Unstaged changes after reset:\n' + s.unstaged.map(function (x) { return (x[0] === 'deleted' ? 'D' : 'M') + '\t' + x[1]; }).join('\n') + '\n'; }
      return U.ok(out);
    };
    H.revert = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), id = resolve(repo, o._[0]);
      if (!id) return U.fail("fatal: bad revision '" + (o._[0] || '') + "'", 128);
      var c = repo.objects[id];
      if (c.parents.length > 1) return U.fail('error: commit ' + short(id) + ' is a merge but no -m option was given.\nfatal: revert failed', 128);
      var res = await pick(repo, ctx, id, 'revert');
      var msg = 'Revert "' + c.msg.split('\n')[0] + '"\n\nThis reverts commit ' + id + '.';
      if (res.conflicts.length) { repo.merging = { theirs: null, msg: msg, conflicts: res.conflicts, single: true }; return { stdout: res.notes.join('\n') + '\nerror: could not revert ' + short(id) + '... ' + c.msg.split('\n')[0] + '\nhint: After resolving the conflicts, mark them with\nhint: "git add/rm <pathspec>", then run "git commit".\n', stderr: '', exitCode: 1 }; }
      var nid = makeCommit(repo, res.tree, [headId(repo)], msg); setHead(repo, nid); record(repo, 'revert: ' + msg.split('\n')[0]);
      return U.ok('[' + (repo.head.ref || 'detached HEAD') + ' ' + short(nid) + '] ' + msg.split('\n')[0] + '\n' + summaryLine(stats(c.tree, res.tree)));
    };
    H['cherry-pick'] = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a);
      if (o['--abort']) { if (!repo.merging) return U.fail('error: no cherry-pick or revert in progress', 128); return doMerge(repo, ctx, null, { '--abort': true }); }
      if (o['--continue']) return H.commit([], ctx);
      var out = '';
      for (var i = 0; i < o._.length; i++) {
        var id = resolve(repo, o._[i]); if (!id) return U.fail("fatal: bad revision '" + o._[i] + "'", 128);
        var c = repo.objects[id], res = await pick(repo, ctx, id, 'pick');
        if (res.conflicts.length) { repo.merging = { theirs: null, msg: c.msg, conflicts: res.conflicts, single: true }; return { stdout: out + res.notes.join('\n') + '\nerror: could not apply ' + short(id) + '... ' + c.msg.split('\n')[0] + '\nhint: After resolving the conflicts, mark them with\nhint: "git add/rm <pathspec>", then run "git cherry-pick --continue".\n', stderr: '', exitCode: 1 }; }
        var nid = makeCommit(repo, res.tree, [headId(repo)], c.msg, c.author); setHead(repo, nid); record(repo, 'cherry-pick: ' + c.msg.split('\n')[0]);
        out += '[' + (repo.head.ref || 'detached HEAD') + ' ' + short(nid) + '] ' + c.msg.split('\n')[0] + '\n Date: ' + gitDate(c.date) + '\n' + summaryLine(stats(tree(repo, c.parents[0]), c.tree));
      }
      return U.ok(out);
    };
    H.rebase = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), R = repo.rebasing;
      if (o['-i'] || o['--interactive']) return U.fail('error: interactive rebase needs an editor, which this sandbox does not have. Use git rebase <branch>, git reset --soft or git commit --amend instead.', 1);
      if (o['--abort']) {
        if (!R) return U.fail('fatal: No rebase in progress?', 128);
        await checkoutTree(repo, ctx.fs, await work(repo, ctx.fs), tree(repo, R.orig), true); repo.index = clone(tree(repo, R.orig));
        repo.refs[R.branch] = R.orig; repo.head = { ref: R.branch }; repo.rebasing = null; return U.ok('');
      }
      async function step(out) {
        var Rb = repo.rebasing;
        while (Rb.todo.length) {
          var cid = Rb.todo[0], c = repo.objects[cid], res = await pick(repo, ctx, cid, 'pick');
          if (res.conflicts.length) { Rb.conflicts = res.conflicts; Rb.cur = cid; return { stdout: out + res.notes.join('\n') + '\nerror: could not apply ' + short(cid) + '... ' + c.msg.split('\n')[0] + '\nhint: Resolve all conflicts manually, mark them as resolved with\nhint: "git add/rm <conflicted_files>", then run "git rebase --continue".\nhint: To abort and get back to the state before "git rebase", run "git rebase --abort".\n', stderr: '', exitCode: 1 }; }
          var nid = makeCommit(repo, res.tree, [headId(repo)], c.msg, c.author); repo.head.detached = nid; Rb.todo.shift();
        }
        repo.refs[Rb.branch] = repo.head.detached; repo.head = { ref: Rb.branch }; repo.rebasing = null;
        record(repo, 'rebase (finish): returning to refs/heads/' + Rb.branch);
        return U.ok(out + 'Successfully rebased and updated refs/heads/' + Rb.branch + '.\n');
      }
      if (o['--continue']) {
        if (!R) return U.fail('fatal: No rebase in progress?', 128);
        if (R.conflicts && R.conflicts.length) return U.fail('error: you must edit all merge conflicts and then\nmark them as resolved using git add', 1);
        var c0 = repo.objects[R.todo[0]], nid0 = makeCommit(repo, repo.index, [headId(repo)], c0.msg, c0.author); repo.head.detached = nid0; R.todo.shift(); R.conflicts = [];
        return step('');
      }
      if (!repo.head.ref) return U.fail('fatal: rebase needs a branch in this sandbox; switch to a branch first', 128);
      var up = resolve(repo, o._[0] || repo.upstream[repo.head.ref]); if (!up) return U.fail('fatal: invalid upstream \'' + (o._[0] || '') + "'", 128);
      var hid = headId(repo), base = mergeBase(repo, hid, up);
      var W = await work(repo, ctx.fs); if (dirtyTracked(repo, W).length) return U.fail('error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.', 1);
      if (base === up) return U.ok('Current branch ' + repo.head.ref + ' is up to date.\n');
      var excl = ancestors(repo, up), todo = topo(repo, [hid]).filter(function (c) { return !excl[c] && repo.objects[c].parents.length < 2; }).reverse();
      repo.rebasing = { branch: repo.head.ref, orig: hid, todo: todo, conflicts: [] };
      await checkoutTree(repo, ctx.fs, tree(repo, hid), tree(repo, up), true); repo.index = clone(tree(repo, up));
      repo.head = { detached: up };
      record(repo, 'rebase (start): checkout ' + (o._[0] || 'upstream'));
      if (base === hid) { repo.refs[repo.rebasing.branch] = up; repo.head = { ref: repo.rebasing.branch }; repo.rebasing = null; return U.ok('Successfully rebased and updated refs/heads/' + repo.head.ref + '.\n'); }
      return step('');
    };
    H.stash = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var sub = a[0] && !/^-/.test(a[0]) ? a[0] : 'push', rest = sub === a[0] ? a.slice(1) : a, o = parseOpts(rest, ['-m', '--message']);
      var hid = headId(repo), Ht = tree(repo, hid);
      if (sub === 'push' || sub === 'save') {
        if (!hid) return U.fail('You do not have the initial commit yet', 1);
        var W = await work(repo, ctx.fs), R = await rules(repo, ctx.fs), saved = {}, any = false, untracked = {};
        keys(Object.assign({}, Ht, repo.index, W)).forEach(function (p) {
          var tracked = repo.index[p] != null || Ht[p] != null;
          if (tracked && (W[p] !== Ht[p] || repo.index[p] !== Ht[p])) { saved[p] = W[p] == null ? null : W[p]; any = true; }
          else if (!tracked && W[p] != null && (o['-u'] || o['--include-untracked']) && !isIgnored(R, p)) { untracked[p] = W[p]; any = true; }
        });
        if (!any) return U.ok('No local changes to save\n');
        var msg = o['-m'] || o['--message'] ? 'On ' + repo.head.ref + ': ' + (o['-m'] || o['--message']) : 'WIP on ' + (repo.head.ref || '(no branch)') + ': ' + short(hid) + ' ' + repo.objects[hid].msg.split('\n')[0];
        repo.stash.unshift({ files: saved, untracked: untracked, msg: msg, base: hid });
        var remove = keys(untracked); keys(saved).forEach(function (p) { if (Ht[p] == null) remove.push(p); });
        await checkoutTree(repo, ctx.fs, W, Ht, true); repo.index = clone(Ht);
        for (var i = 0; i < remove.length; i++) { try { await ctx.fs.rm(absP(repo, remove[i]), { force: true }); } catch (e) { } }
        return U.ok('Saved working directory and index state ' + msg + '\n');
      }
      if (sub === 'list') return U.ok(repo.stash.map(function (s, i) { return 'stash@{' + i + '}: ' + s.msg; }).join('\n') + (repo.stash.length ? '\n' : ''));
      var n = 0, m = (o._[0] || '').match(/stash@\{(\d+)\}/); if (m) n = Number(m[1]);
      if (!repo.stash.length) return U.fail(sub === 'pop' || sub === 'apply' ? 'No stash entries found.' : 'error: No stash entries found.', 1);
      if (!repo.stash[n]) return U.fail('error: stash@{' + n + '} is not a valid reference', 1);
      var s = repo.stash[n];
      if (sub === 'show') { var from = tree(repo, s.base), to = Object.assign({}, from); keys(s.files).forEach(function (p) { if (s.files[p] == null) delete to[p]; else to[p] = s.files[p]; }); return U.ok(o['-p'] ? keys(s.files).map(function (p) { return unified(p, from[p], to[p]); }).join('') : statBlock(stats(from, to))); }
      if (sub === 'drop') { repo.stash.splice(n, 1); return U.ok('Dropped stash@{' + n + '} (' + short(hash40(s.msg)) + ')\n'); }
      if (sub === 'clear') { repo.stash = []; return U.ok(''); }
      if (sub === 'pop' || sub === 'apply') {
        var W2 = await work(repo, ctx.fs), clash = keys(s.files).concat(keys(s.untracked)).filter(function (p) { return W2[p] != null && W2[p] !== Ht[p] && W2[p] !== s.files[p] && W2[p] !== s.untracked[p]; });
        if (clash.length) return U.fail(overwriteMsg('merge', clash).replace('before you merge', 'before you apply the stash'), 1);
        var w = {}, rm = [];
        keys(s.files).forEach(function (p) { if (s.files[p] == null) rm.push(p); else w[p] = s.files[p]; });
        keys(s.untracked).forEach(function (p) { w[p] = s.untracked[p]; });
        await writeTree(repo, ctx.fs, w, rm);
        if (sub === 'pop') repo.stash.splice(n, 1);
        var st3 = await H.status([], ctx);
        return U.ok(st3.stdout + (sub === 'pop' ? 'Dropped stash@{' + n + '} (' + short(hash40(s.msg)) + ')\n' : ''));
      }
      return U.fail('error: unknown subcommand: ' + sub, 129);
    };
    H.reflog = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a, ['-n']), n = Number(o['-n'] || 0) || repo.reflog.length;
      return U.ok(repo.reflog.slice(0, n).map(function (e, i) { return short(e.id) + ' HEAD@{' + i + '}: ' + e.msg; }).join('\n') + (repo.reflog.length ? '\n' : ''));
    };
    H.tag = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a, ['-m']);
      if (o['-d']) { var t = o._[0]; if (!repo.tags[t]) return U.fail("error: tag '" + t + "' not found.", 1); var was = repo.tags[t]; delete repo.tags[t]; return U.ok("Deleted tag '" + t + "' (was " + short(was) + ')\n'); }
      if (!o._.length || o['-l']) return U.ok(keys(repo.tags).sort().map(function (t) { return t + '\n'; }).join(''));
      if (repo.tags[o._[0]]) return U.fail("fatal: tag '" + o._[0] + "' already exists", 128);
      var id = resolve(repo, o._[1] || 'HEAD'); if (!id) return U.fail('fatal: Failed to resolve \'' + (o._[1] || 'HEAD') + "' as a valid ref.", 128);
      repo.tags[o._[0]] = id; return U.ok('');
    };
    H['rev-parse'] = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a);
      if (o['--show-toplevel']) return U.ok(repo.root + '\n');
      if (o['--is-inside-work-tree']) return U.ok('true\n');
      var spec = o._[0] || 'HEAD';
      if (o['--abbrev-ref']) return U.ok((spec === 'HEAD' ? (repo.head.ref || 'HEAD') : spec) + '\n');
      var id = resolve(repo, spec); if (!id) return U.fail(spec + "\nfatal: ambiguous argument '" + spec + "': unknown revision or path not in the working tree.", 128);
      return U.ok((o['--short'] ? short(id) : id) + '\n');
    };
    H.clean = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), s = await statusOf(repo, ctx.fs);
      if (!o['-n'] && !o['-f'] && !o['--dry-run']) return U.fail('fatal: clean.requireForce defaults to true and neither -i, -n, nor -f given; refusing to clean', 128);
      var out = '';
      for (var i = 0; i < s.untracked.length; i++) { var p = s.untracked[i]; if (o['-n'] || o['--dry-run']) out += 'Would remove ' + p + '\n'; else { await ctx.fs.rm(absP(repo, p), { force: true }); out += 'Removing ' + p + '\n'; } }
      return U.ok(out);
    };

    /* ---------- remotes ---------- */
    function remoteRepo(url) { return G.remotes[url]; }
    function copyObjects(from, to) { keys(from.objects).forEach(function (k) { if (!to.objects[k]) to.objects[k] = from.objects[k]; }); }
    H.remote = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var sub = a[0];
      if (!sub || sub === '-v') return U.ok(keys(repo.remotes).map(function (r) { return sub === '-v' ? r + '\t' + repo.remotes[r].url + ' (fetch)\n' + r + '\t' + repo.remotes[r].url + ' (push)' : r; }).join('\n') + (keys(repo.remotes).length ? '\n' : ''));
      if (sub === 'add') { if (repo.remotes[a[1]]) return U.fail('error: remote ' + a[1] + ' already exists.', 3); if (!a[2]) return U.fail('usage: git remote add <name> <url>', 129); repo.remotes[a[1]] = { url: a[2], refs: {} }; return U.ok(''); }
      if (sub === 'remove' || sub === 'rm') { if (!repo.remotes[a[1]]) return U.fail("error: No such remote: '" + a[1] + "'", 2); delete repo.remotes[a[1]]; return U.ok(''); }
      if (sub === 'get-url') return repo.remotes[a[1]] ? U.ok(repo.remotes[a[1]].url + '\n') : U.fail("error: No such remote '" + a[1] + "'", 2);
      if (sub === 'set-url') { if (!repo.remotes[a[1]]) return U.fail("error: No such remote '" + a[1] + "'", 2); repo.remotes[a[1]].url = a[2]; return U.ok(''); }
      return U.fail('error: unknown subcommand: ' + sub, 129);
    };
    function remoteOf(repo, name) { var r = repo.remotes[name]; if (!r) return null; if (!G.remotes[r.url]) G.remotes[r.url] = { objects: {}, refs: {}, head: 'main' }; return G.remotes[r.url]; }
    async function fetchFrom(repo, name) {
      var R = remoteOf(repo, name); if (!R) return { err: "fatal: '" + name + "' does not appear to be a git repository\nfatal: Could not read from remote repository." };
      copyObjects(R, repo);
      var lines3 = [], mine = repo.remotes[name].refs;
      keys(R.refs).forEach(function (b) {
        var old = mine[b], nw = R.refs[b];
        if (old === nw) return;
        lines3.push(old ? '   ' + short(old) + '..' + short(nw) + '  ' + U.pad(b, 10) + ' -> ' + name + '/' + b : ' * [new branch]      ' + U.pad(b, 10) + ' -> ' + name + '/' + b);
        mine[b] = nw;
      });
      keys(mine).forEach(function (b) { if (!R.refs[b] && false) delete mine[b]; });
      return { out: lines3.length ? 'From ' + repo.remotes[name].url + '\n' + lines3.join('\n') + '\n' : '' };
    }
    H.fetch = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), names = o['--all'] ? keys(repo.remotes) : [o._[0] || 'origin'], out = '';
      for (var i = 0; i < names.length; i++) { var r = await fetchFrom(repo, names[i]); if (r.err) return U.fail(r.err, 128); out += r.out; }
      return U.ok(out);
    };
    H.pull = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), b = repo.head.ref;
      var up = o._.length ? (o._[0] + '/' + (o._[1] || b)) : repo.upstream[b];
      if (!up) return U.fail('There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\n\n    git pull <remote> <branch>\n\nIf you wish to set tracking information for this branch you can do so with:\n\n    git branch --set-upstream-to=origin/' + b + ' ' + b, 1);
      var rname = up.split('/')[0], f = await fetchFrom(repo, rname); if (f.err) return U.fail(f.err, 128);
      if (!resolve(repo, up)) return U.fail("fatal: couldn't find remote ref " + up.slice(rname.length + 1), 1);
      if (o['--rebase'] || o['-r']) { var rr = await H.rebase([up], ctx); return { stdout: f.out + rr.stdout, stderr: rr.stderr, exitCode: rr.exitCode }; }
      var hid = headId(repo), tid = resolve(repo, up), base = hid ? mergeBase(repo, hid, tid) : null;
      if (hid && base !== hid && base !== tid && o['--ff-only']) return U.fail(f.out + 'hint: Diverging branches can\'t be fast-forwarded, you need to either:\nhint:\n\thint: git merge --no-ff\n\thint: git rebase\nfatal: Not possible to fast-forward, aborting.', 128);
      var m = await doMerge(repo, ctx, up, { '-m': "Merge branch '" + up.slice(rname.length + 1) + "' of " + repo.remotes[rname].url + (b !== 'main' ? ' into ' + b : '') });
      return { stdout: f.out + m.stdout, stderr: m.stderr, exitCode: m.exitCode };
    };
    H.push = async function (a, ctx) {
      var repo = needRepo(ctx); if (!repo) return U.fail(NOREPO, 128);
      var o = parseOpts(a), setUp = o['-u'] || o['--set-upstream'], force = o['--force'] || o['-f'] || o['--force-with-lease'];
      var b = repo.head.ref, rname, rb, lb;
      if (o['--tags']) { rname = o._[0] || 'origin'; var Rt = remoteOf(repo, rname); if (!Rt) return U.fail("fatal: '" + rname + "' does not appear to be a git repository", 128); copyObjects(repo, Rt); Rt.tags = Object.assign(Rt.tags || {}, repo.tags); return U.ok('To ' + repo.remotes[rname].url + '\n' + keys(repo.tags).map(function (t) { return ' * [new tag]         ' + t + ' -> ' + t; }).join('\n') + '\n'); }
      if (o._.length) { rname = o._[0]; var spec = o._[1] || b; lb = spec.split(':')[0]; rb = spec.split(':')[1] || lb; }
      else { if (!repo.upstream[b]) { if (!keys(repo.remotes).length) return U.fail('fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>\n\nand then push using the remote name\n\n    git push <name>', 128); return U.fail('fatal: The current branch ' + b + ' has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ' + b + '\n', 128); } rname = repo.upstream[b].split('/')[0]; lb = b; rb = repo.upstream[b].slice(rname.length + 1); }
      var R = remoteOf(repo, rname); if (!R) return U.fail("fatal: '" + rname + "' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.", 128);
      if (o['--delete'] || o['-d']) { if (!R.refs[rb]) return U.fail("error: unable to delete '" + rb + "': remote ref does not exist", 1); delete R.refs[rb]; delete repo.remotes[rname].refs[rb]; return U.ok('To ' + repo.remotes[rname].url + '\n - [deleted]         ' + rb + '\n'); }
      var lid = resolve(repo, lb); if (!lid) return U.fail("error: src refspec " + lb + " does not match any\nerror: failed to push some refs to '" + repo.remotes[rname].url + "'", 1);
      var url = repo.remotes[rname].url, old = R.refs[rb], line;
      if (old === lid) { if (setUp) repo.upstream[lb] = rname + '/' + rb; return U.ok('Everything up-to-date\n'); }
      if (old && !ancestors(repo, lid)[old] && !force) {
        var known = !!repo.objects[old];
        return U.fail('To ' + url + '\n ! [rejected]        ' + lb + ' -> ' + rb + ' (' + (known ? 'non-fast-forward' : 'fetch first') + ")\nerror: failed to push some refs to '" + url + "'\nhint: Updates were rejected because " + (known ? 'the tip of your current branch is behind\nhint: its remote counterpart.' : 'the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref.') + " If you want to integrate the remote changes,\nhint: use 'git pull' before pushing again.", 1);
      }
      copyObjects(repo, R);
      line = old ? (force && !ancestors(repo, lid)[old] ? ' + ' + short(old) + '...' + short(lid) + ' ' + U.pad(lb, 10) + ' -> ' + rb + ' (forced update)' : '   ' + short(old) + '..' + short(lid) + '  ' + U.pad(lb, 10) + ' -> ' + rb) : ' * [new branch]      ' + U.pad(lb, 10) + ' -> ' + rb;
      R.refs[rb] = lid; repo.remotes[rname].refs[rb] = lid;
      var out = 'To ' + url + '\n' + line + '\n';
      if (setUp) { repo.upstream[lb] = rname + '/' + rb; out += "branch '" + lb + "' set up to track '" + rname + '/' + rb + "'.\n"; }
      return U.ok(out);
    };
    H.clone = async function (a, ctx) {
      var o = parseOpts(a), url = o._[0];
      if (!url) return U.fail('fatal: You must specify a repository to clone.', 129);
      var R = G.remotes[url]; if (!R) return U.fail("Cloning into '" + (o._[1] || url.replace(/\.git$/, '').split('/').pop()) + "'...\nremote: Repository not found.\nfatal: repository '" + url + "' not found\n(This sandbox knows these remotes: " + keys(G.remotes).join(', ') + ')', 128);
      var name = o._[1] || url.replace(/\.git$/, '').split('/').pop(), dir = ctx.fs.resolvePath(ctx.cwd, name);
      if (G.repos[dir] || await ctx.fs.exists(dir)) return U.fail("fatal: destination path '" + name + "' already exists and is not an empty directory.", 128);
      await H.init([dir], ctx);
      var repo = G.repos[dir], b = R.head || 'main'; repo.head = { ref: b };
      repo.remotes.origin = { url: url, refs: {} };
      await fetchFrom(repo, 'origin');
      if (R.refs[b]) { repo.refs[b] = R.refs[b]; repo.upstream[b] = 'origin/' + b; repo.index = clone(tree(repo, R.refs[b])); await writeTree(repo, ctx.fs, repo.index, []); record(repo, 'clone: from ' + url); }
      await ctx.fs.writeFile(dir + '/.git/HEAD', 'ref: refs/heads/' + b + '\n');
      var n = keys(repo.objects).length;
      return U.ok("Cloning into '" + name + "'...\nremote: Enumerating objects: " + n * 3 + ', done.\nReceiving objects: 100% (' + n * 3 + '/' + n * 3 + '), done.\n');
    };

    var HELP = 'usage: git <command> [<args>]\n\nSupported in this sandbox:\n  start:     init, clone, config\n  changes:   status, add, rm, mv, restore, diff, commit [--amend]\n  history:   log [--oneline --graph --all], show, reflog, tag\n  branches:  branch, switch, checkout, merge, rebase, cherry-pick, revert, reset, stash\n  remotes:   remote, fetch, pull, push\n  other:     clean, rev-parse\nHelpers: teammate-commit (simulate a colleague pushing to the shared remote)\n';
    var cmds = [];
    cmds.push(D('git', async function (args, ctx) {
      while (args[0] === '-C' || args[0] === '-c' || args[0] === '--no-pager') { if (args[0] === '-C') { ctx = Object.assign({}, ctx, { cwd: ctx.fs.resolvePath(ctx.cwd, args[1]) }); args = args.slice(2); } else if (args[0] === '-c') args = args.slice(2); else args = args.slice(1); }
      var sub = args[0];
      if (!sub || sub === 'help' || sub === '--help' || sub === '-h') return U.ok(HELP);
      if (sub === '--version' || sub === 'version') return U.ok('git version 2.43.0 (WiseLight simulator)\n');
      var alias = { co: 'checkout', br: 'branch', st: 'status', ci: 'commit' }; sub = alias[sub] || sub;
      if (!H[sub]) return U.fail("git: '" + sub + "' is not a git command in this sandbox. See 'git help'.", 1);
      try { var r = await H[sub](args.slice(1), ctx); var rp = findRepo(ctx.cwd); if (rp) G.last = rp.root; return r; }
      catch (e) { return U.fail('fatal: ' + (e && e.message || e) + ' (simulator error)', 128); }
    }));
    cmds.push(D('teammate-commit', async function (args, ctx) {
      var o = parseOpts(args, ['--remote', '--branch', '--file', '--append', '--write', '--line', '-m', '--author']);
      var repo = findRepo(ctx.cwd), url = o['--remote'];
      if (!url && repo) { var rn = repo.remotes.origin; url = rn && rn.url; }
      if (!url) return U.fail('usage: teammate-commit --file PATH (--append TEXT | --write TEXT | --line N:TEXT) -m MESSAGE [--branch main] [--author "Bob <bob@example.com>"]\n(run it inside a clone that has an origin remote)', 2);
      if (!G.remotes[url]) G.remotes[url] = { objects: {}, refs: {}, head: 'main' };
      var R = G.remotes[url], b = o['--branch'] || R.head || 'main', parent = R.refs[b] || null, T = parent ? clone(R.objects[parent].tree) : {}, f = o['--file'];
      if (!f || !o['-m']) return U.fail('teammate-commit: --file and -m are required', 2);
      if (o['--write'] != null) T[f] = String(o['--write']).replace(/\\n/g, '\n').replace(/\n?$/, '\n');
      else if (o['--append'] != null) T[f] = (T[f] || '') + String(o['--append']).replace(/\\n/g, '\n').replace(/\n?$/, '\n');
      else if (o['--line'] != null) { var m = String(o['--line']).match(/^(\d+):(.*)$/); if (!m) return U.fail('teammate-commit: --line needs N:TEXT', 2); var L = lines(T[f] || ''); L[Number(m[1]) - 1] = m[2]; T[f] = L.join('\n') + '\n'; }
      else if (o['--delete']) delete T[f];
      var t = tick(), id = hash40(JSON.stringify([parent, o['-m'], T, t, G.seq, url]));
      R.objects[id] = { id: id, parents: parent ? [parent] : [], tree: T, msg: o['-m'], author: o['--author'] || 'Bob Analyst <bob@example.com>', date: t, seq: G.seq };
      R.refs[b] = id;
      return U.ok('[teammate] ' + (o['--author'] || 'Bob').split(' <')[0] + ' pushed ' + short(id) + ' "' + o['-m'] + '" to ' + b + ' on ' + url + '\n');
    }));
    return cmds;
  });

  /* ---------- SVG commit graph panel ---------- */
  var COLORS = ['#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb7185', '#22d3ee'];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  WLTerm.panels.push(function (sb) {
    var G = sb.git; if (!G) return null;
    var root = null, best = -1;
    for (var k in G.repos) { if ((sb.cwd === k || sb.cwd.indexOf(k + '/') === 0) && k.length > best) { root = k; best = k.length; } }
    if (!root) root = G.last && G.repos[G.last] ? G.last : null;
    if (!root) return null;
    var L = G.layout(G.repos[root]), rows = L.rows, repo = L.repo;
    if (!rows.length) return '<div class="wl-git-panel"><div class="wl-git-head">Commit graph \u00b7 ' + esc(root) + '</div><p class="wl-git-empty">No commits yet. Stage files with <code>git add</code> and run <code>git commit -m "..."</code>.</p></div>';
    var DX = 22, DY = 30, X0 = 16, Y0 = 18, pos = {}, maxCol = 0;
    rows.forEach(function (r, i) { pos[r.id] = { x: X0 + r.col * DX, y: Y0 + i * DY, col: r.col }; maxCol = Math.max(maxCol, r.col, r.cols.length - 1); });
    var textX = X0 + (maxCol + 1) * DX + 8, W = textX + 520, Hh = Y0 + rows.length * DY;
    var svg = '';
    rows.forEach(function (r) {
      var c = repo.objects[r.id], p0 = pos[r.id];
      c.parents.forEach(function (p, pi) {
        var q = pos[p]; if (!q) { svg += '<line x1="' + p0.x + '" y1="' + p0.y + '" x2="' + p0.x + '" y2="' + (Hh - 4) + '" stroke="' + COLORS[p0.col % 7] + '" stroke-width="2" stroke-dasharray="3 3"/>'; return; }
        var col = COLORS[(pi === 0 ? p0.col : q.col) % 7];
        if (q.x === p0.x) svg += '<line x1="' + p0.x + '" y1="' + p0.y + '" x2="' + q.x + '" y2="' + q.y + '" stroke="' + col + '" stroke-width="2"/>';
        else { var my = pi === 0 ? q.y - DY / 2 : p0.y + DY / 2; svg += '<path d="M' + p0.x + ' ' + p0.y + (pi === 0 ? ' L' + p0.x + ' ' + my + ' Q' + p0.x + ' ' + (my + DY / 2) + ' ' + q.x + ' ' + q.y : ' Q' + q.x + ' ' + p0.y + ' ' + q.x + ' ' + my + ' L' + q.x + ' ' + q.y) + '" fill="none" stroke="' + col + '" stroke-width="2"/>'; }
      });
    });
    var hid = repo.head.ref ? repo.refs[repo.head.ref] : repo.head.detached;
    rows.forEach(function (r) {
      var c = repo.objects[r.id], p = pos[r.id], col = COLORS[p.col % 7], isHead = r.id === hid;
      svg += '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (isHead ? 7 : 5.5) + '" fill="' + (c.parents.length > 1 ? '#0b1220' : col) + '" stroke="' + col + '" stroke-width="' + (c.parents.length > 1 ? 3 : 2) + '"><title>' + esc(c.id + '\n' + c.author + '\n' + c.msg) + '</title></circle>';
      var tx = textX, badges = '';
      (L.deco[r.id] || []).forEach(function (d) {
        var cls = /^HEAD/.test(d) ? 'h' : /^tag:/.test(d) ? 't' : /\//.test(d) ? 'r' : 'b', w = d.length * 6.6 + 12;
        badges += '<g class="wl-git-badge wl-git-' + cls + '"><rect x="' + tx + '" y="' + (p.y - 9) + '" rx="4" width="' + w + '" height="18"/><text x="' + (tx + 6) + '" y="' + (p.y + 4) + '">' + esc(d) + '</text></g>';
        tx += w + 6;
      });
      svg += badges + '<text class="wl-git-sha" x="' + tx + '" y="' + (p.y + 4) + '">' + c.id.slice(0, 7) + '</text><text class="wl-git-msg" x="' + (tx + 58) + '" y="' + (p.y + 4) + '">' + esc(c.msg.split('\n')[0].slice(0, 60)) + '</text>';
    });
    var status = repo.merging ? ' \u00b7 merge in progress' : repo.rebasing ? ' \u00b7 rebase in progress' : '';
    return '<div class="wl-git-panel"><div class="wl-git-head">Commit graph \u00b7 ' + esc(root) + ' \u00b7 on ' + esc(repo.head.ref || 'detached HEAD') + status + '</div>' +
      '<div class="wl-git-scroll"><svg class="wl-git-svg" width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Commit graph with ' + rows.length + ' commits">' + svg + '</svg></div>' +
      '<p class="wl-git-legend"><span class="wl-git-k wl-git-h">HEAD</span> current position <span class="wl-git-k wl-git-b">branch</span> local branch <span class="wl-git-k wl-git-r">origin/x</span> remote-tracking <span class="wl-git-k wl-git-t">tag</span> tag \u00b7 hollow circle = merge commit</p></div>';
  });
})();
;(function () { var W = window.WLTerm; if (!W) return; W.helpExtra = W.helpExtra || [];
  W.helpExtra.push('Git sandbox: git (type `git help` for supported subcommands; state lives in memory), teammate-commit (WiseLight helper: a colleague pushes to the shared remote).\n  Remote https://github.com/wiselight/sales-pipeline.git is simulated; nothing leaves your browser.\n'); })();
