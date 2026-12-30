/* WiseLight terminal plugin: GitHub Actions + GitHub CLI simulator (v1)
 * Load after termrunner.js, term-git.js and js-yaml. Adds:
 *   act        run .github/workflows/*.yml locally (like nektos/act): needs, if:, matrix, env, secrets (.secrets)
 *   wf-check   validate a workflow file and print its job graph (simulator helper)
 *   gh         pr create/list/view/checks/review/comment/merge/close, repo view, auth status; gh protect (simulator helper)
 *   pip, flake8, pytest, python  (simulated tools so workflow steps can run; Python code itself does not execute)
 * A job-graph panel is drawn under the terminal after act / wf-check.
 */
(function () {
  'use strict';
  var WLTerm = window.WLTerm; if (!WLTerm) return;
  var U = WLTerm.util;
  WLTerm.panels = WLTerm.panels || [];
  WLTerm.ENGINE_LABEL && (WLTerm.ENGINE_LABEL.act = 'GitHub Actions sandbox (act)');
  WLTerm.ENGINE_PILL && (WLTerm.ENGINE_PILL.act = 'GitHub Actions');
  function keys(o) { return Object.keys(o || {}); }
  function lines(s) { if (!s) return []; var a = String(s).split('\n'); if (a[a.length - 1] === '') a.pop(); return a; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function shq(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'"; }

  /* ---------- GitHub expression evaluator ---------- */
  function tokenize(s) {
    var t = [], i = 0, m;
    while (i < s.length) {
      var r = s.slice(i);
      if ((m = r.match(/^\s+/))) { i += m[0].length; continue; }
      if ((m = r.match(/^'((?:[^']|'')*)'/))) { t.push({ k: 'v', v: m[1].replace(/''/g, "'") }); i += m[0].length; continue; }
      if ((m = r.match(/^(==|!=|<=|>=|&&|\|\||[!<>()\[\],.*])/))) { t.push({ k: 'o', v: m[1] }); i += m[0].length; continue; }
      if ((m = r.match(/^-?\d+(\.\d+)?/))) { t.push({ k: 'v', v: Number(m[0]) }); i += m[0].length; continue; }
      if ((m = r.match(/^(true|false|null)\b/))) { t.push({ k: 'v', v: m[1] === 'true' ? true : m[1] === 'false' ? false : null }); i += m[0].length; continue; }
      if ((m = r.match(/^[A-Za-z_][\w-]*/))) { t.push({ k: 'i', v: m[0] }); i += m[0].length; continue; }
      throw new Error('cannot parse expression near "' + r.slice(0, 12) + '"');
    }
    return t;
  }
  function truthy(v) { return !(v === false || v === null || v === undefined || v === 0 || v === '' || (typeof v === 'number' && isNaN(v))); }
  function looseEq(a, b) {
    if (typeof a === 'string' && typeof b === 'string') return a.toLowerCase() === b.toLowerCase();
    if (a == null && b == null) return true;
    var na = typeof a === 'number' ? a : a === true ? 1 : a === false || a == null ? 0 : Number(a), nb = typeof b === 'number' ? b : b === true ? 1 : b === false || b == null ? 0 : Number(b);
    if (typeof a === 'object' && a !== null || typeof b === 'object' && b !== null) return a === b;
    return na === nb;
  }
  function str(v) { return v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); }
  function evalExpr(src, C) {
    var t = tokenize(src), p = 0;
    function peek(v) { return t[p] && t[p].k === 'o' && t[p].v === v; }
    function eat(v) { if (!peek(v)) throw new Error('expected "' + v + '" in expression: ' + src); p++; }
    function or() { var l = and(); while (peek('||')) { p++; var r = and(); l = truthy(l) ? l : r; } return l; }
    function and() { var l = eq(); while (peek('&&')) { p++; var r = eq(); l = truthy(l) ? r : l; } return l; }
    function eq() { var l = cmp(); while (peek('==') || peek('!=')) { var o = t[p++].v, r = cmp(); l = o === '==' ? looseEq(l, r) : !looseEq(l, r); } return l; }
    function cmp() { var l = un(); while (peek('<') || peek('>') || peek('<=') || peek('>=')) { var o = t[p++].v, r = un(); l = o === '<' ? l < r : o === '>' ? l > r : o === '<=' ? l <= r : l >= r; } return l; }
    function un() { if (peek('!')) { p++; return !truthy(un()); } return prim(); }
    function prim() {
      var tk = t[p++]; if (!tk) throw new Error('unexpected end of expression: ' + src);
      if (tk.k === 'v') return tk.v;
      if (tk.k === 'o' && tk.v === '(') { var v = or(); eat(')'); return v; }
      if (tk.k === 'i') {
        if (peek('(')) {
          p++; var args = []; if (!peek(')')) { args.push(or()); while (peek(',')) { p++; args.push(or()); } } eat(')');
          var f = tk.v.toLowerCase(), F = C.__fn || {};
          if (f === 'success') return F.success ? F.success() : true;
          if (f === 'failure') return F.failure ? F.failure() : false;
          if (f === 'always') return true;
          if (f === 'cancelled') return false;
          if (f === 'contains') return Array.isArray(args[0]) ? args[0].some(function (x) { return looseEq(x, args[1]); }) : str(args[0]).toLowerCase().indexOf(str(args[1]).toLowerCase()) >= 0;
          if (f === 'startswith') return str(args[0]).toLowerCase().indexOf(str(args[1]).toLowerCase()) === 0;
          if (f === 'endswith') { var a0 = str(args[0]).toLowerCase(), a1 = str(args[1]).toLowerCase(); return a0.slice(a0.length - a1.length) === a1; }
          if (f === 'format') { var s0 = str(args[0]); return s0.replace(/\{(\d+)\}/g, function (_, n) { return str(args[Number(n) + 1]); }); }
          if (f === 'join') return Array.isArray(args[0]) ? args[0].map(str).join(args[1] == null ? ',' : str(args[1])) : str(args[0]);
          if (f === 'tojson') return JSON.stringify(args[0], null, 2);
          if (f === 'fromjson') return JSON.parse(str(args[0]));
          if (f === 'hashfiles') return 'a3f1c9e27b5d48e0' + str(args.join('|')).length.toString(16);
          throw new Error('unknown function ' + tk.v + '()');
        }
        var val = C[tk.v];
        if (val === undefined && !(tk.v in C)) throw new Error("Unrecognized named-value: '" + tk.v + "'");
        while (peek('.') || peek('[')) {
          if (peek('.')) { p++; var nm = t[p++]; if (!nm) throw new Error('bad property access'); if (nm.k === 'o' && nm.v === '*') { val = Array.isArray(val) ? val : keys(val || {}).map(function (k) { return val[k]; }); continue; } val = val == null ? null : (Array.isArray(val) && nm.v !== 'length' ? val.map(function (x) { return x && x[nm.v]; }) : val[nm.v]); }
          else { p++; var ix = or(); eat(']'); val = val == null ? null : val[ix]; }
        }
        return val === undefined ? null : val;
      }
      throw new Error('unexpected "' + tk.v + '" in expression: ' + src);
    }
    var res = or(); if (p < t.length) throw new Error('unexpected "' + t[p].v + '" in expression: ' + src);
    return res;
  }
  function interp(s, C) { if (typeof s !== 'string') return s; return s.replace(/\$\{\{([\s\S]*?)\}\}/g, function (_, e) { return str(evalExpr(e.trim(), C)); }); }
  function cond(ifv, C) {
    if (ifv === undefined || ifv === null || ifv === '') return truthy(evalExpr('success()', C));
    if (typeof ifv === 'boolean') return ifv;
    var e = String(ifv).trim(), m = e.match(/^\$\{\{([\s\S]*)\}\}$/); if (m) e = m[1].trim();
    if (!/\b(success|failure|always|cancelled)\s*\(/.test(e)) e = 'success() && (' + e + ')';
    return truthy(evalExpr(e, C));
  }
  WLTerm.ghExpr = { evalExpr: evalExpr, interp: interp, cond: cond };

  /* ---------- workflow validation ---------- */
  var TOP = ['name', 'run-name', 'on', 'jobs', 'env', 'permissions', 'concurrency', 'defaults'];
  var JOBK = ['name', 'runs-on', 'needs', 'steps', 'if', 'env', 'strategy', 'environment', 'timeout-minutes', 'services', 'container', 'outputs', 'permissions', 'concurrency', 'defaults', 'continue-on-error', 'uses', 'with', 'secrets'];
  var STEPK = ['name', 'id', 'uses', 'run', 'with', 'env', 'if', 'shell', 'working-directory', 'continue-on-error', 'timeout-minutes'];
  var EVENTS = ['push', 'pull_request', 'pull_request_target', 'workflow_dispatch', 'schedule', 'release', 'workflow_call', 'workflow_run', 'merge_group', 'repository_dispatch', 'issues', 'issue_comment'];
  function needsOf(j) { var n = j && j.needs; return n == null ? [] : Array.isArray(n) ? n.map(String) : [String(n)]; }
  function checkWorkflow(text, path) {
    var errs = [], warns = [], doc;
    if (!window.jsyaml) return { errs: ['YAML parser not loaded (js-yaml)'], warns: [] };
    try { doc = window.jsyaml.load(text); }
    catch (e) { var mk = e.mark ? ' (line ' + (e.mark.line + 1) + ', column ' + (e.mark.column + 1) + ')' : ''; return { errs: ['YAML syntax error' + mk + ': ' + String(e.reason || e.message).split('\n')[0]], warns: [] }; }
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return { errs: ['the workflow must be a YAML mapping with "on" and "jobs" keys'], warns: [] };
    keys(doc).forEach(function (k) { if (TOP.indexOf(k) < 0) warns.push("unknown top-level key '" + k + "'" + (k === 'true' ? " (write the trigger key as on:, not a YAML 1.1 boolean)" : '')); });
    var on = doc.on;
    if (on == null) errs.push("missing 'on': a workflow needs at least one trigger (for example on: push)");
    else {
      var evs = typeof on === 'string' ? [on] : Array.isArray(on) ? on : keys(on);
      evs.forEach(function (e) { if (EVENTS.indexOf(String(e)) < 0) warns.push("unknown trigger event '" + e + "'"); });
      if (on && typeof on === 'object' && !Array.isArray(on)) keys(on).forEach(function (e) {
        var f = on[e]; if (!f || typeof f !== 'object') return;
        if (f.branches && f['branches-ignore']) errs.push('on.' + e + ": use either 'branches' or 'branches-ignore', not both");
        ['branches', 'branches-ignore', 'tags', 'paths'].forEach(function (k) { if (f[k] != null && !Array.isArray(f[k])) errs.push('on.' + e + '.' + k + ' must be a list, for example [main]'); });
        if (e === 'schedule') { if (!Array.isArray(f)) errs.push('on.schedule must be a list of - cron: entries'); }
      });
      if (on && on.schedule && Array.isArray(on.schedule)) on.schedule.forEach(function (s, i) { if (!s || !s.cron || String(s.cron).trim().split(/\s+/).length !== 5) errs.push('on.schedule[' + i + '].cron must have 5 fields (minute hour day month weekday)'); });
    }
    var jobs = doc.jobs;
    if (!jobs || typeof jobs !== 'object' || Array.isArray(jobs) || !keys(jobs).length) errs.push("missing 'jobs': define at least one job");
    else {
      keys(jobs).forEach(function (id) {
        var j = jobs[id], P = 'jobs.' + id;
        if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(id)) errs.push(P + ': job ids must start with a letter or _ and contain only letters, digits, - and _');
        if (!j || typeof j !== 'object') { errs.push(P + ': a job must be a mapping'); return; }
        keys(j).forEach(function (k) { if (JOBK.indexOf(k) < 0) warns.push(P + ": unknown key '" + k + "'"); });
        if (j.uses) return;
        if (!j['runs-on']) errs.push(P + ": missing 'runs-on' (for example runs-on: ubuntu-latest)");
        if (!Array.isArray(j.steps) || !j.steps.length) errs.push(P + ": 'steps' must be a non-empty list");
        else j.steps.forEach(function (s, i) {
          var SP = P + '.steps[' + i + ']' + (s && s.name ? ' (' + s.name + ')' : '');
          if (!s || typeof s !== 'object') { errs.push(SP + ': each step must be a mapping that starts with "- "'); return; }
          keys(s).forEach(function (k) { if (STEPK.indexOf(k) < 0) warns.push(SP + ": unknown key '" + k + "'"); });
          if (s.uses && s.run) errs.push(SP + ": a step can have 'uses' or 'run', not both");
          else if (!s.uses && !s.run) errs.push(SP + ": a step needs 'uses' or 'run'");
          if (s.uses && !/@/.test(s.uses) && !/^\.\//.test(s.uses) && !/^docker:\/\//.test(s.uses)) errs.push(SP + ": '" + s.uses + "' needs a version, for example " + s.uses + '@v4');
          if (s['with'] && s.run) warns.push(SP + ": 'with' is only used by 'uses' steps");
        });
        needsOf(j).forEach(function (n) { if (!jobs[n]) errs.push(P + ".needs: unknown job '" + n + "'"); });
        if (j.strategy && j.strategy.matrix && typeof j.strategy.matrix !== 'object') errs.push(P + '.strategy.matrix must be a mapping');
        ['if'].forEach(function (k) { if (j[k] && typeof j[k] === 'string') { try { tokenize(j[k].replace(/^\$\{\{|\}\}$/g, '')); } catch (e) { errs.push(P + '.if: ' + e.message); } } });
      });
      /* cycle detection */
      var state = {}, cyc = null;
      function visit(id, path) { if (cyc) return; if (state[id] === 1) { cyc = path.concat(id); return; } if (state[id] === 2 || !jobs[id]) return; state[id] = 1; needsOf(jobs[id]).forEach(function (n) { visit(n, path.concat(id)); }); state[id] = 2; }
      keys(jobs).forEach(function (id) { visit(id, []); });
      if (cyc) errs.push('dependency cycle in needs: ' + cyc.slice(cyc.indexOf(cyc[cyc.length - 1])).join(' -> '));
    }
    return { errs: errs, warns: warns, doc: doc };
  }
  function stages(jobs) {
    var lvl = {};
    function L(id, seen) { if (lvl[id] != null) return lvl[id]; if (seen[id]) return 0; seen[id] = 1; var m = 0; needsOf(jobs[id]).forEach(function (n) { if (jobs[n]) m = Math.max(m, L(n, seen) + 1); }); return (lvl[id] = m); }
    keys(jobs).forEach(function (id) { L(id, {}); });
    return lvl;
  }
  function globRe(p) { return new RegExp('^' + String(p).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\?/g, '.').replace(/\u0000/g, '.*') + '$'); }
  function branchMatch(list, b) { var ok = false; list.forEach(function (p) { p = String(p); if (p.charAt(0) === '!') { if (globRe(p.slice(1)).test(b)) ok = false; } else if (globRe(p).test(b)) ok = true; }); return ok; }
  function triggers(doc, event, branch) {
    var on = doc.on;
    if (typeof on === 'string') return on === event;
    if (Array.isArray(on)) return on.indexOf(event) >= 0;
    if (!on || !(event in on)) return false;
    var f = on[event] || {};
    if (f.branches) return branchMatch(f.branches, branch);
    if (f['branches-ignore']) return !branchMatch(f['branches-ignore'], branch);
    return true;
  }
  function expandMatrix(m) {
    if (!m || typeof m !== 'object') return [null];
    var base = [{}];
    keys(m).forEach(function (k) { if (k === 'include' || k === 'exclude') return; var vals = Array.isArray(m[k]) ? m[k] : [m[k]], nb = []; base.forEach(function (b) { vals.forEach(function (v) { var o = Object.assign({}, b); o[k] = v; nb.push(o); }); }); base = nb; });
    if (Array.isArray(m.exclude)) base = base.filter(function (c) { return !m.exclude.some(function (ex) { return keys(ex).every(function (k) { return looseEq(c[k], ex[k]); }); }); });
    if (Array.isArray(m.include)) m.include.forEach(function (inc) { base.push(Object.assign({}, inc)); });
    if (base.length === 1 && !keys(base[0]).length) return [null];
    return base;
  }

  /* ---------- simulated actions ---------- */
  function simAction(uses, w) {
    var n = String(uses).split('@')[0];
    if (n === 'actions/checkout') return 'checked out the repository (simulated: the workspace already holds the files)';
    if (n === 'actions/setup-python') return 'set up Python ' + (w && w['python-version'] || '3.x') + ' (simulated)';
    if (n === 'actions/setup-node') return 'set up Node ' + (w && w['node-version'] || 'lts') + ' (simulated)';
    if (n === 'actions/setup-java') return 'set up Java ' + (w && w['java-version'] || '') + ' (simulated)';
    if (n === 'actions/cache') return 'cache miss for key ' + (w && w.key || '?') + ' (simulated)';
    if (n === 'actions/upload-artifact') return 'uploaded artifact ' + (w && w.name || 'artifact') + ' (simulated)';
    if (n === 'actions/download-artifact') return 'downloaded artifact ' + (w && w.name || 'artifact') + ' (simulated)';
    return 'ran action ' + uses + ' (simulated)';
  }

  /* ---------- run one workflow ---------- */
  async function runWorkflow(ctx, dir, wfFile, o) {
    var text; try { text = String(await ctx.fs.readFile(wfFile)); } catch (e) { return { fatal: 'workflow file not found: ' + wfFile }; }
    var chk = checkWorkflow(text, wfFile);
    if (chk.errs.length) return { fatal: 'invalid workflow ' + wfFile + ':\n' + chk.errs.map(function (e) { return '  - ' + e; }).join('\n'), check: chk };
    var doc = chk.doc, wfName = doc.name || wfFile.split('/').pop();
    if (!triggers(doc, o.event, /^pull_request/.test(o.event) ? (o.base || 'main') : o.branch)) return { skipped: true, name: wfName, check: chk };
    var jobs = doc.jobs, lvl = stages(jobs), order = keys(jobs).sort(function (a, b) { return lvl[a] - lvl[b]; });
    if (o.job) { var want = {}; (function add(id) { if (want[id] || !jobs[id]) return; want[id] = 1; needsOf(jobs[id]).forEach(add); })(o.job); order = order.filter(function (id) { return want[id]; }); if (!order.length) return { fatal: "job '" + o.job + "' not found in " + wfFile }; }
    var results = {}, instances = [], log = [], secrets = o.secrets || {};
    var github = { ref: 'refs/heads/' + o.branch, ref_name: o.branch, event_name: o.event, sha: o.sha || '0000000', actor: 'learner', repository: o.repo || 'wiselight/sales-pipeline', workspace: dir, base_ref: o.event === 'pull_request' ? o.base : '', head_ref: o.event === 'pull_request' ? o.branch : '', workflow: wfName, run_number: 1, event: {} };
    if (o.event === 'pull_request') github.ref = 'refs/pull/' + (o.pr || 1) + '/merge';
    function P(id) { return '[' + wfName + '/' + id + '] '; }
    function mask(s) { keys(secrets).forEach(function (k) { if (secrets[k]) s = s.split(secrets[k]).join('***'); }); return s; }
    for (var oi = 0; oi < order.length; oi++) {
      var id = order[oi], job = jobs[id], ns = needsOf(job);
      var needsCtx = {}; ns.forEach(function (n) { needsCtx[n] = { result: results[n] || 'skipped', outputs: {} }; });
      var anyFail = ns.some(function (n) { return results[n] !== 'success'; });
      var C0 = { github: github, secrets: secrets, env: Object.assign({}, doc.env || {}), needs: needsCtx, matrix: {}, runner: { os: 'Linux', arch: 'X64', temp: '/tmp' }, vars: {}, inputs: {}, strategy: {}, steps: {}, job: { status: 'success' },
        __fn: { success: function () { return !anyFail; }, failure: function () { return ns.some(function (n) { return results[n] === 'failure'; }); } } };
      var runJob;
      try { runJob = cond(job['if'], C0); } catch (e) { log.push(P(id) + 'error in if: ' + e.message); runJob = false; }
      var combos = expandMatrix(job.strategy && job.strategy.matrix), failFast = !(job.strategy && job.strategy['fail-fast'] === false), jobRes = 'success', anyRun = false;
      if (!runJob) {
        var why = anyFail ? 'needs ' + ns.filter(function (n) { return results[n] !== 'success'; }).join(', ') + ' (' + ns.map(function (n) { return results[n] || 'skipped'; }).filter(function (r) { return r !== 'success'; })[0] + ')' : 'if: condition was false';
        log.push(P(id) + 'Skipped: ' + why);
        results[id] = 'skipped'; instances.push({ id: id, label: id, status: 'skipped', needs: ns, stage: lvl[id], why: why }); continue;
      }
      for (var ci = 0; ci < combos.length; ci++) {
        var mx = combos[ci], label = (job.name ? interp(String(job.name), Object.assign({}, C0, { matrix: mx || {} })) : id) + (mx && !job.name ? ' (' + keys(mx).map(function (k) { return str(mx[k]); }).join(', ') + ')' : '');
        if (jobRes === 'failure' && failFast && combos.length > 1) { log.push(P(label) + 'Cancelled (fail-fast: another matrix job failed)'); instances.push({ id: id, label: label, status: 'cancelled', needs: ns, stage: lvl[id] }); continue; }
        var C = Object.assign({}, C0, { matrix: mx || {}, steps: {} }), stepFailed = false, steps = [], t0 = 0;
        C.env = Object.assign({}, doc.env || {});
        try { keys(job.env || {}).forEach(function (k) { C.env[k] = interp(str(job.env[k]), C); }); } catch (e) { }
        C.__fn = { success: function () { return !stepFailed; }, failure: function () { return stepFailed; } };
        log.push(P(label) + 'Start  runs-on: ' + interp(str(job['runs-on']), C) + (job.environment ? '  environment: ' + str(job.environment.name || job.environment) : '') + '  (simulated runner)');
        anyRun = true;
        for (var si = 0; si < job.steps.length; si++) {
          var s = job.steps[si], sname, ok = true;
          try { sname = s.name ? interp(String(s.name), C) : s.uses ? s.uses : 'Run ' + lines(String(s.run))[0]; } catch (e) { sname = 'step ' + (si + 1); }
          var go; try { go = cond(s['if'], C); } catch (e) { log.push(P(label) + '  ERROR ' + sname + ': ' + e.message); stepFailed = true; steps.push({ name: sname, status: 'failure' }); continue; }
          if (!go) { log.push(P(label) + '  skip  ' + sname); steps.push({ name: sname, status: 'skipped' }); continue; }
          if (s.uses) {
            var w = {}; try { keys(s['with'] || {}).forEach(function (k) { w[k] = interp(str(s['with'][k]), C); }); } catch (e) { }
            log.push(P(label) + '  ok    ' + sname + ' - ' + simAction(s.uses, w)); steps.push({ name: sname, status: 'success' }); continue;
          }
          var script, env = { CI: 'true', GITHUB_ACTIONS: 'true', GITHUB_REF: github.ref, GITHUB_REF_NAME: github.ref_name, GITHUB_EVENT_NAME: github.event_name, GITHUB_SHA: github.sha, GITHUB_WORKSPACE: dir, GITHUB_REPOSITORY: github.repository, RUNNER_OS: 'Linux', HOME: '/home/user', PATH: '/home/user/bin:/usr/local/bin:/usr/bin:/bin' };
          try {
            keys(C.env).forEach(function (k) { env[k] = str(C.env[k]); });
            keys(s.env || {}).forEach(function (k) { env[k] = interp(str(s.env[k]), C); });
            script = interp(String(s.run), C);
          } catch (e) { log.push(P(label) + '  FAIL  ' + sname + ' - ' + e.message); stepFailed = true; steps.push({ name: sname, status: 'failure' }); continue; }
          log.push(P(label) + '  run   ' + sname);
          var wd = s['working-directory'] ? ctx.fs.resolvePath(dir, interp(String(s['working-directory']), C)) : dir;
          var r;
          try { r = await ctx.exec('exec 2>&1\nset -e\n' + script, { cwd: wd, env: env }); }
          catch (e) { r = { stdout: String(e && e.message || e), exitCode: 1 }; }
          var outp = mask(String(r.stdout || '') + String(r.stderr || ''));
          lines(outp).forEach(function (l) { log.push(P(label) + '  | ' + l); });
          if (r.exitCode !== 0) {
            if (s['continue-on-error'] === true) { log.push(P(label) + '  warn  ' + sname + ' failed (exit ' + r.exitCode + ') but continue-on-error is true'); steps.push({ name: sname, status: 'success' }); }
            else { log.push(P(label) + '  FAIL  ' + sname + ' (exit code ' + r.exitCode + ')'); stepFailed = true; steps.push({ name: sname, status: 'failure' }); }
          } else { log.push(P(label) + '  ok    ' + sname); steps.push({ name: sname, status: 'success' }); }
        }
        var st = stepFailed ? (job['continue-on-error'] === true ? 'success' : 'failure') : 'success';
        log.push(P(label) + (st === 'success' ? 'Job succeeded' : 'Job failed'));
        if (st === 'failure') jobRes = 'failure';
        instances.push({ id: id, label: label, status: st, needs: ns, stage: lvl[id], steps: steps });
      }
      results[id] = anyRun ? jobRes : 'cancelled';
    }
    var ok = keys(results).every(function (k) { return results[k] !== 'failure' && results[k] !== 'cancelled'; });
    return { name: wfName, results: results, instances: instances, log: log, ok: ok, check: chk, file: wfFile };
  }
  WLTerm.runWorkflow = runWorkflow; WLTerm.checkWorkflow = checkWorkflow;

  function parseOpts(args, withVal) {
    var o = { _: [] };
    for (var i = 0; i < args.length; i++) {
      var a = args[i], eq = a.match(/^(--[\w-]+)=(.*)$/);
      if (eq) { if (o[eq[1]] !== undefined && withVal && withVal.indexOf(eq[1] + '*') >= 0) o[eq[1]] = [].concat(o[eq[1]], eq[2]); else o[eq[1]] = eq[2]; continue; }
      if (withVal && (withVal.indexOf(a) >= 0 || withVal.indexOf(a + '*') >= 0)) { var v = args[++i]; if (withVal.indexOf(a + '*') >= 0) o[a] = (o[a] || []).concat(v); else o[a] = v; continue; }
      if (/^-/.test(a) && a !== '-') { o[a] = true; continue; }
      o._.push(a);
    }
    return o;
  }
  async function listWorkflows(ctx, dir, W) {
    var target = W ? ctx.fs.resolvePath(ctx.cwd, W) : dir + '/.github/workflows', files = [];
    try { var stt = await ctx.fs.stat(target); if (stt.isFile) return [target]; var names = await ctx.fs.readdir(target); names.sort().forEach(function (n) { if (/\.ya?ml$/.test(n)) files.push(target + '/' + n); }); } catch (e) { }
    return files;
  }
  function repoInfo(sb, cwd) {
    var G = sb.git; if (!G) return null;
    var best = null; for (var k in G.repos) if ((cwd === k || cwd.indexOf(k + '/') === 0) && (!best || k.length > best.length)) best = k;
    return best ? G.repos[best] : null;
  }
  async function readSecrets(ctx, dir, o) {
    var s = {}, f = o['--secret-file'] ? ctx.fs.resolvePath(ctx.cwd, o['--secret-file']) : dir + '/.secrets';
    try { lines(String(await ctx.fs.readFile(f))).forEach(function (l) { var m = l.match(/^\s*([A-Za-z_][\w]*)\s*=\s*(.*)$/); if (m) s[m[1]] = m[2].replace(/^["']|["']$/g, ''); }); } catch (e) { }
    [].concat(o['-s'] || [], o['--secret'] || []).forEach(function (kv) { var i = String(kv).indexOf('='); if (i > 0) s[kv.slice(0, i)] = kv.slice(i + 1); });
    return s;
  }
  function graphAscii(jobs) {
    var lvl = stages(jobs), byL = {}; keys(jobs).forEach(function (id) { (byL[lvl[id]] = byL[lvl[id]] || []).push(id); });
    return keys(byL).sort(function (a, b) { return a - b; }).map(function (l) { return '  stage ' + l + ': ' + byL[l].map(function (id) { var n = needsOf(jobs[id]); return '[' + id + ']' + (n.length ? ' <- ' + n.join(', ') : ''); }).join('   '); }).join('\n') + '\n';
  }

  WLTerm.register(function (api) {
    var D = api.defineCommand, sb = api.sandbox;
    sb.ci = { last: null };
    var cmds = [];

    cmds.push(D('act', async function (args, ctx) {
      var o = parseOpts(args, ['-W', '--workflows', '-j', '--job', '-s*', '--secret*', '--secret-file', '--base']);
      if (o['-h'] || o['--help']) return U.ok('act [event] [flags]   (simulated nektos/act: runs GitHub Actions workflows locally)\n  event            push (default), pull_request, workflow_dispatch\n  -W, --workflows  workflow file or folder (default ./.github/workflows/)\n  -j, --job        run one job (and the jobs it needs)\n  -l, --list       list jobs\n  -g, --graph      show the job graph\n  -n, --dryrun     show the plan without running steps\n  -s, --secret K=V add a secret (also read from ./.secrets)\n  --base BRANCH    base branch for pull_request (default main)\nThe branch comes from the current git branch.\n');
      var repo = repoInfo(sb, ctx.cwd), dir = repo ? repo.root : ctx.cwd;
      var files = await listWorkflows(ctx, dir, o['-W'] || o['--workflows']);
      if (!files.length) return U.fail('Error: no workflow files found in ' + (o['-W'] || o['--workflows'] || dir + '/.github/workflows') + ' (create .github/workflows/ci.yml)', 1);
      var event = o._[0] || 'push', branch = repo ? (repo.head.ref || 'HEAD') : 'main';
      if (o['-l'] || o['--list'] || o['-g'] || o['--graph']) {
        var out = '';
        for (var i = 0; i < files.length; i++) {
          var chk = checkWorkflow(String(await ctx.fs.readFile(files[i])), files[i]);
          if (chk.errs.length) { out += files[i] + ': invalid workflow\n' + chk.errs.map(function (e) { return '  - ' + e; }).join('\n') + '\n'; continue; }
          var jobs = chk.doc.jobs, lvl = stages(jobs), ev = typeof chk.doc.on === 'string' ? chk.doc.on : Array.isArray(chk.doc.on) ? chk.doc.on.join(',') : keys(chk.doc.on).join(',');
          if (o['-g'] || o['--graph']) out += (chk.doc.name || files[i]) + '\n' + graphAscii(jobs);
          else { if (!i) out += U.pad('Stage', 6) + U.pad('Job ID', 14) + U.pad('Job name', 22) + U.pad('Workflow name', 18) + U.pad('Workflow file', 16) + 'Events\n'; keys(jobs).sort(function (a, b) { return lvl[a] - lvl[b]; }).forEach(function (id) { out += U.pad(lvl[id], 6) + U.pad(id, 14) + U.pad(jobs[id].name || id, 22) + U.pad(chk.doc.name || '', 18) + U.pad(files[i].split('/').pop(), 16) + ev + '\n'; }); }
          sb.ci.last = { name: chk.doc.name || files[i], instances: keys(jobs).map(function (id) { return { id: id, label: id, status: 'pending', needs: needsOf(jobs[id]), stage: lvl[id] }; }), event: event, branch: branch };
        }
        return U.ok(out);
      }
      var secrets = await readSecrets(ctx, dir, o), out2 = '', code = 0, ran = 0;
      for (var k = 0; k < files.length; k++) {
        if (o['-n'] || o['--dryrun']) { var c2 = checkWorkflow(String(await ctx.fs.readFile(files[k])), files[k]); if (c2.errs.length) { out2 += 'invalid workflow ' + files[k] + ':\n' + c2.errs.map(function (e) { return '  - ' + e; }).join('\n') + '\n'; code = 1; continue; } out2 += '*DRYRUN* ' + (c2.doc.name || files[k]) + ' would run ' + (triggers(c2.doc, event, /^pull_request/.test(event) ? (o['--base'] || 'main') : branch) ? 'jobs ' + keys(c2.doc.jobs).join(', ') : 'nothing (not triggered by ' + event + ' on ' + branch + ')') + '\n'; continue; }
        var res = await runWorkflow(ctx, dir, files[k], { event: event, branch: branch, base: o['--base'] || 'main', job: o['-j'] || o['--job'], secrets: secrets, sha: repo && (repo.head.ref ? repo.refs[repo.head.ref] : repo.head.detached) || '' });
        if (res.fatal) { out2 += 'Error: ' + res.fatal + '\n'; code = 1; continue; }
        if (res.skipped) { out2 += 'Workflow "' + res.name + '" is not triggered by ' + event + ' on branch ' + branch + ' (see its on: filters)\n'; continue; }
        ran++;
        (res.check.warns || []).forEach(function (w) { out2 += 'warning: ' + w + '\n'; });
        out2 += res.log.join('\n') + '\n\nWorkflow "' + res.name + '" (' + event + ' on ' + branch + '): ' + (res.ok ? 'SUCCESS' : 'FAILURE') + '\n';
        res.instances.forEach(function (j) { out2 += '  ' + U.pad(j.label, 22) + ' ' + U.pad(j.status, 10) + (j.why ? ' ' + j.why : '') + '\n'; });
        sb.ci.last = { name: res.name, instances: res.instances, event: event, branch: branch, ok: res.ok };
        if (!res.ok) code = 1;
      }
      if (!ran && !code && !(o['-n'] || o['--dryrun'])) out2 += 'No workflow ran for ' + event + ' on ' + branch + '.\n';
      return { stdout: out2, stderr: '', exitCode: code };
    }));

    cmds.push(D('wf-check', async function (args, ctx) {
      var repo = repoInfo(sb, ctx.cwd), dir = repo ? repo.root : ctx.cwd;
      var files = args.length ? args.map(function (a) { return ctx.fs.resolvePath(ctx.cwd, a); }) : await listWorkflows(ctx, dir);
      if (!files.length) return U.fail('wf-check: no workflow files (pass a path such as .github/workflows/ci.yml)', 2);
      var out = '', code = 0;
      for (var i = 0; i < files.length; i++) {
        var text; try { text = String(await ctx.fs.readFile(files[i])); } catch (e) { out += files[i] + ': No such file\n'; code = 2; continue; }
        var c = checkWorkflow(text, files[i]);
        if (c.errs.length) { code = 1; out += 'FAIL ' + files[i] + '\n' + c.errs.map(function (e) { return '  error: ' + e; }).join('\n') + '\n'; }
        else out += 'OK   ' + files[i] + ' - workflow "' + (c.doc.name || '') + '", ' + keys(c.doc.jobs).length + ' job(s)\n';
        c.warns.forEach(function (w) { out += '  warning: ' + w + '\n'; });
        if (!c.errs.length) { out += graphAscii(c.doc.jobs); var lv = stages(c.doc.jobs); sb.ci.last = { name: c.doc.name || files[i], instances: keys(c.doc.jobs).map(function (id) { return { id: id, label: id, status: 'pending', needs: needsOf(c.doc.jobs[id]), stage: lv[id] }; }) }; }
      }
      return { stdout: out, stderr: '', exitCode: code };
    }));

    /* simulated Python tooling */
    cmds.push(D('pip', async function (args, ctx) {
      var o = parseOpts(args, ['-r']);
      if (o._[0] === 'install') {
        var pk = o._.slice(1);
        if (o['-r']) { try { pk = pk.concat(lines(String(await ctx.fs.readFile(ctx.fs.resolvePath(ctx.cwd, o['-r'])))).map(function (l) { return l.replace(/#.*/, '').trim(); }).filter(Boolean)); } catch (e) { return U.fail("ERROR: Could not open requirements file: [Errno 2] No such file or directory: '" + o['-r'] + "'", 1); } }
        if (!pk.length) return U.fail('ERROR: You must give at least one requirement to install', 1);
        return U.ok('(simulated) Successfully installed ' + pk.map(function (p) { return p.replace(/[<>=!~].*/, ''); }).join(' ') + '\n');
      }
      if (o._[0] === 'list' || o._[0] === 'freeze') return U.ok('pytest==8.3.2\nflake8==7.1.1\npyyaml==6.0.2\n');
      if (o['--version']) return U.ok('pip 24.2 (simulated)\n');
      return U.ok('(simulated) pip ' + args.join(' ') + '\n');
    }));
    async function pyFiles(ctx, paths) {
      var all = ctx.fs.getAllPaths(), out = [];
      for (var i = 0; i < paths.length; i++) {
        var p = ctx.fs.resolvePath(ctx.cwd, paths[i]), hit = false;
        for (var j = 0; j < all.length; j++) { var f = all[j]; if ((f === p || f.indexOf(p + '/') === 0) && /\.py$/.test(f) && f.indexOf('/.git/') < 0) { try { if ((await ctx.fs.stat(f)).isFile) { out.push(f); hit = true; } } catch (e) { } } }
        if (!hit) out.push({ missing: paths[i] });
      }
      return out;
    }
    function relp(ctx, f) { return f.indexOf(ctx.cwd + '/') === 0 ? f.slice(ctx.cwd.length + 1) : f; }
    cmds.push(D('flake8', async function (args, ctx) {
      var o = parseOpts(args, ['--max-line-length', '--select', '--ignore']), max = Number(o['--max-line-length'] || 79);
      if (o['--version']) return U.ok('7.1.1 (simulated: checks E501, E711, E712, W291, W292, F401)\n');
      var ign = String(o['--ignore'] || '').split(',').filter(Boolean), files = await pyFiles(ctx, o._.length ? o._ : ['.']), probs = [], counts = {};
      function add(f, ln, col, code, msg) { if (ign.some(function (g) { return code.indexOf(g) === 0; })) return; probs.push(f + ':' + ln + ':' + col + ': ' + code + ' ' + msg); counts[code] = (counts[code] || 0) + 1; }
      for (var i = 0; i < files.length; i++) {
        var f = files[i];
        if (f.missing) { add(f.missing, 0, 1, 'E902', 'FileNotFoundError: [Errno 2] No such file or directory: ' + "'" + f.missing + "'"); continue; }
        var text = String(await ctx.fs.readFile(f)), L = text.split('\n'), rp = relp(ctx, f), imports = [];
        if (L[L.length - 1] === '') L.pop(); else if (text.length) add(rp, L.length, L[L.length - 1].length + 1, 'W292', 'no newline at end of file');
        L.forEach(function (l, k) {
          if (l.length > max) add(rp, k + 1, max + 1, 'E501', 'line too long (' + l.length + ' > ' + max + ' characters)');
          if (/[ \t]+$/.test(l)) add(rp, k + 1, l.replace(/[ \t]+$/, '').length + 1, 'W291', 'trailing whitespace');
          var m;
          if ((m = l.match(/[=!]=\s*None\b/))) add(rp, k + 1, l.indexOf(m[0]) + 1, 'E711', "comparison to None should be 'if cond is None:'");
          if ((m = l.match(/==\s*(True|False)\b/))) add(rp, k + 1, l.indexOf(m[0]) + 1, 'E712', "comparison to " + m[1] + " should be 'if cond is " + m[1] + ":' or 'if cond:'");
          if ((m = l.match(/^import ([\w.]+)(?: as (\w+))?\s*$/))) imports.push([k, m[2] || m[1].split('.')[0], m[1]]);
          if ((m = l.match(/^from [\w.]+ import ([\w, ]+)$/))) m[1].split(',').forEach(function (n) { n = n.trim().split(/\s+as\s+/).pop(); if (n) imports.push([k, n, n]); });
        });
        imports.forEach(function (im) { var re = new RegExp('\\b' + im[1] + '\\b'), used = L.some(function (l, k) { return k !== im[0] && re.test(l.replace(/#.*/, '')); }); if (!used) add(rp, im[0] + 1, 1, 'F401', "'" + im[2] + "' imported but unused"); });
      }
      var out = probs.join('\n') + (probs.length ? '\n' : '');
      if (o['--statistics']) keys(counts).sort().forEach(function (c) { out += counts[c] + '     ' + c + '\n'; });
      if (o['--count']) out += probs.length + '\n';
      return { stdout: out, stderr: '', exitCode: probs.length ? 1 : 0 };
    }));
    async function pytest(args, ctx) {
      var o = parseOpts(args, ['-k', '--cov', '--cov-report', '--cov-fail-under']), paths = o._.length ? o._ : ['tests'];
      var files = (await pyFiles(ctx, paths)).filter(function (f) { return typeof f === 'string' && /(^|\/)test_[^\/]*\.py$|_test\.py$/.test(f); });
      var miss = (await pyFiles(ctx, paths)).filter(function (f) { return f.missing; });
      var head = '============================= test session starts ==============================\nplatform linux -- Python 3.11.9, pytest-8.3.2 (simulated: tests are collected, not executed)\nrootdir: ' + ctx.cwd + '\n';
      if (miss.length && !files.length) return { stdout: head + 'ERROR: file or directory not found: ' + miss[0].missing + '\n\n============================ no tests ran in 0.01s =============================\n', stderr: '', exitCode: 4 };
      var tests = [], body = '';
      for (var i = 0; i < files.length; i++) {
        var L = String(await ctx.fs.readFile(files[i])).split('\n'), rp = relp(ctx, files[i]), cur = null;
        L.forEach(function (l) {
          var m = l.match(/^(?:async )?def (test_\w+)\s*\(/);
          if (m) { cur = { file: rp, name: m[1], body: [] }; tests.push(cur); return; }
          if (/^\S/.test(l) && !/^@/.test(l)) cur = null; else if (cur) cur.body.push(l);
        });
      }
      if (o['-k']) tests = tests.filter(function (t) { return t.name.indexOf(o['-k']) >= 0; });
      tests.forEach(function (t) { var b = t.body.join('\n'); t.fail = /\bassert\s+False\b|pytest\.fail\(|raise\s+\w*Error|#\s*simulate[- ]failure/.test(b); t.skip = /pytest\.skip\(/.test(b); });
      var byFile = {}; tests.forEach(function (t) { (byFile[t.file] = byFile[t.file] || []).push(t); });
      var lines2 = keys(byFile).map(function (f) { return f + ' ' + byFile[f].map(function (t) { return t.fail ? 'F' : t.skip ? 's' : '.'; }).join(''); });
      var nf = tests.filter(function (t) { return t.fail; }).length, ns = tests.filter(function (t) { return t.skip; }).length, np = tests.length - nf - ns;
      body = 'collected ' + tests.length + ' item' + (tests.length === 1 ? '' : 's') + '\n\n' + lines2.map(function (l) { return U.pad(l, 72) + '[100%]'; }).join('\n') + '\n';
      if (nf) {
        body += '\n=================================== FAILURES ===================================\n';
        tests.filter(function (t) { return t.fail; }).forEach(function (t) { var al = t.body.filter(function (l) { return /assert\s+False|raise|pytest\.fail|simulate/.test(l); })[0] || ''; body += '_________________________ ' + t.name + ' _________________________\n>' + al.replace(/^\s?/, '   ') + '\nE   AssertionError\n'; });
        body += '=========================== short test summary info ============================\n' + tests.filter(function (t) { return t.fail; }).map(function (t) { return 'FAILED ' + t.file + '::' + t.name + ' - AssertionError'; }).join('\n') + '\n';
      }
      var cov = '';
      if (o['--cov']) { cov = '\n---------- coverage: platform linux, python 3.11.9 -----------\nTOTAL (simulated)                         86%\n'; if (o['--cov-fail-under'] && Number(o['--cov-fail-under']) > 86) { cov += 'FAIL Required test coverage of ' + o['--cov-fail-under'] + '% not reached. Total coverage: 86.00%\n'; nf = nf || 0; } else if (o['--cov-fail-under']) cov += 'Required test coverage of ' + o['--cov-fail-under'] + '% reached. Total coverage: 86.00%\n'; }
      var covFail = o['--cov-fail-under'] && Number(o['--cov-fail-under']) > 86;
      var sum = (nf ? nf + ' failed, ' : '') + np + ' passed' + (ns ? ', ' + ns + ' skipped' : '') + ' in 0.' + (10 + tests.length) + 's';
      if (!tests.length) return { stdout: head + 'collected 0 items\n\n============================ no tests ran in 0.01s =============================\n', stderr: '', exitCode: 5 };
      return { stdout: head + body + cov + '\n' + '='.repeat(Math.max(3, 39 - Math.ceil(sum.length / 2))) + ' ' + sum + ' ' + '='.repeat(Math.max(3, 39 - Math.floor(sum.length / 2))) + '\n', stderr: '', exitCode: nf || covFail ? 1 : 0 };
    }
    cmds.push(D('pytest', pytest));
    async function python(args, ctx) {
      if (args[0] === '--version' || args[0] === '-V') return U.ok('Python 3.11.9 (simulated)\n');
      if (args[0] === '-m' && args[1] === 'pytest') return pytest(args.slice(2), ctx);
      if (args[0] === '-m' && args[1] === 'flake8') return ctx.exec('flake8 ' + args.slice(2).map(shq).join(' '), { cwd: ctx.cwd });
      if (args[0] === '-m' && args[1] === 'pip') return ctx.exec('pip ' + args.slice(2).map(shq).join(' '), { cwd: ctx.cwd });
      return U.fail('python: this terminal simulates CI tools but cannot execute Python code (' + (args.join(' ') || 'REPL') + '). Use the Python runner on Python lessons, or pytest / flake8 here.', 127);
    }
    cmds.push(D('python', python)); cmds.push(D('python3', python));

    /* ---------- gh: pull requests with branch protection ---------- */
    function remoteFor(ctx) {
      var repo = repoInfo(sb, ctx.cwd); if (!repo) return { err: 'failed to run git: fatal: not a git repository (or any of the parent directories): .git' };
      var o = repo.remotes.origin; if (!o) return { err: 'no git remotes found' };
      var G = sb.git, R = G.remotes[o.url]; if (!R) R = G.remotes[o.url] = { objects: {}, refs: {}, head: 'main' };
      R.prs = R.prs || []; R.protection = R.protection || { main: { approvals: 1, checks: true, conversations: true } };
      var slug = o.url.replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
      return { repo: repo, R: R, url: o.url, slug: slug };
    }
    var ME = 'learner';
    function prNum(E, s) { var n = Number(String(s || '').replace(/^#/, '')); return E.R.prs.filter(function (p) { return p.number === n; })[0]; }
    function reviewState(pr, prot) {
      var latest = {}; pr.reviews.forEach(function (r) { if (r.state !== 'COMMENTED') latest[r.by] = r; });
      var ds = prot && prot.dismissStale, approvals = keys(latest).filter(function (k) { return latest[k].state === 'APPROVED' && (!ds || latest[k].sha === pr.head); }).length;
      var changes = keys(latest).filter(function (k) { return latest[k].state === 'CHANGES_REQUESTED'; });
      return { approvals: approvals, changes: changes, stale: ds ? keys(latest).filter(function (k) { return latest[k].state === 'APPROVED' && latest[k].sha !== pr.head; }).length : 0 };
    }
    async function runChecks(ctx, E, pr) {
      var G = sb.git, commit = E.R.objects[pr.head]; pr.checks = []; pr.checksSha = pr.head;
      if (!commit) return;
      var dir = '/tmp/wl-ci/pr-' + pr.number + '-' + pr.head.slice(0, 7);
      try { await ctx.fs.rm(dir, { recursive: true, force: true }); } catch (e) { }
      await ctx.fs.mkdir(dir, { recursive: true });
      var T = commit.tree;
      for (var p in T) { var full = dir + '/' + p; await ctx.fs.mkdir(full.replace(/\/[^\/]*$/, ''), { recursive: true }); await ctx.fs.writeFile(full, T[p]); }
      var files = keys(T).filter(function (p) { return /^\.github\/workflows\/[^\/]+\.ya?ml$/.test(p); }).sort();
      for (var i = 0; i < files.length; i++) {
        var res = await runWorkflow(ctx, dir, dir + '/' + files[i], { event: 'pull_request', branch: pr.headRef, base: pr.base, pr: pr.number, secrets: {}, sha: pr.head, repo: E.slug });
        if (res.fatal) { pr.checks.push({ name: files[i], status: 'failure', why: res.fatal.split('\n')[1] || res.fatal }); continue; }
        if (res.skipped) continue;
        res.instances.forEach(function (j) { pr.checks.push({ name: res.name + ' / ' + j.label, status: j.status, log: res.log.filter(function (l) { return l.indexOf('[' + res.name + '/' + j.label + ']') === 0; }) }); });
        sb.ci.last = { name: res.name + ' (PR #' + pr.number + ')', instances: res.instances, event: 'pull_request', branch: pr.headRef, ok: res.ok };
      }
    }
    function blockers(E, pr) {
      var prot = E.R.protection[pr.base], out = [];
      var rs = reviewState(pr, prot);
      if (pr.conflict) out.push('merge conflict: ' + pr.headRef + ' and ' + pr.base + ' changed the same lines; merge ' + pr.base + ' into your branch, fix, and push');
      if (!prot) return out;
      if (rs.changes.length) out.push('changes requested by ' + rs.changes.join(', '));
      if (rs.approvals < prot.approvals) out.push('needs ' + prot.approvals + ' approving review' + (prot.approvals === 1 ? '' : 's') + ', has ' + rs.approvals + (rs.stale ? ' (' + rs.stale + ' approval dismissed by a newer push)' : ''));
      if (prot.checks) { if (!pr.checks.length) out.push('required status checks have not reported (add .github/workflows/*.yml with a pull_request trigger)'); else { var bad = pr.checks.filter(function (c) { return c.status !== 'success'; }); if (bad.length) out.push('status checks not passing: ' + bad.map(function (c) { return c.name + ' (' + c.status + ')'; }).join(', ')); } }
      if (prot.conversations) { var open = pr.threads.filter(function (t) { return !t.resolved; }).length; if (open) out.push(open + ' unresolved conversation' + (open === 1 ? '' : 's')); }
      return out;
    }
    function ancestorsR(R, id) { var seen = {}, s = id ? [id] : []; while (s.length) { var c = s.pop(); if (seen[c] || !R.objects[c]) continue; seen[c] = 1; R.objects[c].parents.forEach(function (p) { s.push(p); }); } return seen; }
    function conflictCheck(E, pr) {
      var R = E.R, b = R.refs[pr.base], h = R.refs[pr.headRef]; pr.conflict = false; if (!b || !h) return;
      var A = ancestorsR(R, b), B = ancestorsR(R, h), base = null; keys(A).forEach(function (k) { if (B[k] && (!base || R.objects[k].seq > R.objects[base].seq)) base = k; });
      if (!base || base === b || base === h) return;
      var bt = R.objects[base].tree, ot = R.objects[b].tree, tt = R.objects[h].tree;
      pr.conflict = keys(Object.assign({}, bt, ot, tt)).some(function (p) { return ot[p] !== tt[p] && bt[p] !== ot[p] && bt[p] !== tt[p]; });
    }
    async function refresh(ctx, E, pr) {
      var h = E.R.refs[pr.headRef];
      if (h && h !== pr.head) { pr.head = h; }
      if (pr.checksSha !== pr.head) await runChecks(ctx, E, pr);
      conflictCheck(E, pr);
    }
    function mergeTrees(R, base, ours, theirs) {
      var bt = R.objects[base].tree, ot = R.objects[ours].tree, tt = R.objects[theirs].tree, t = {};
      keys(Object.assign({}, bt, ot, tt)).forEach(function (p) { var v = ot[p] === tt[p] ? ot[p] : bt[p] === ot[p] ? tt[p] : ot[p]; if (v != null) t[p] = v; });
      return t;
    }
    function newId(G, s) { var h = 0x811c9dc5, out = ''; for (var k = 0; k < 5; k++) { for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) + k; h = Math.imul(h, 16777619); } out += ('00000000' + (h >>> 0).toString(16)).slice(-8); } return out; }
    function ghTable(rows) { var w = []; rows.forEach(function (r) { r.forEach(function (c, i) { w[i] = Math.max(w[i] || 0, String(c).length); }); }); return rows.map(function (r) { return r.map(function (c, i) { return i === r.length - 1 ? c : U.pad(c, w[i]); }).join('  '); }).join('\n') + '\n'; }

    cmds.push(D('gh', async function (args, ctx) {
      var top = args[0], sub = args[1];
      if (!top || top === '--help' || top === 'help') return U.ok('gh (simulated GitHub CLI)\n  gh auth status | gh repo view\n  gh pr create --title T [--body B] [--base main] [--head BRANCH] [--draft]\n  gh pr list | gh pr view N | gh pr checks N | gh pr diff N\n  gh pr review N --approve|--request-changes|--comment [-b TEXT] --as NAME   (--as picks the simulated reviewer)\n  gh pr comment N -b TEXT [--as NAME]\n  gh pr merge N --merge|--squash|--rebase [--delete-branch] [--admin]\n  gh pr close N | gh pr ready N\nSimulator helpers (not real gh commands):\n  gh protect BRANCH [--approvals N] [--checks|--no-checks] [--conversations|--no-conversations] [--dismiss-stale] | gh protect --show\n  gh pr resolve N [--all | THREAD_ID]   (resolve review conversations; on GitHub you click "Resolve conversation")\n');
      if (top === 'auth') return U.ok('github.com\n  \u2713 Logged in to github.com account ' + ME + ' (simulated)\n  - Active account: true\n  - Git operations protocol: https\n');
      var E = remoteFor(ctx); if (E.err) return U.fail(E.err, 1);
      if (top === 'repo') { var pr0 = E.R.prs.filter(function (p) { return p.state === 'OPEN'; }).length; return U.ok(E.slug + '\nDefault branch: ' + (E.R.head || 'main') + '\nBranches on GitHub: ' + keys(E.R.refs).sort().join(', ') + '\nOpen pull requests: ' + pr0 + '\nURL: https://github.com/' + E.slug + '\n'); }
      if (top === 'protect') {
        var o0 = parseOpts(args.slice(1), ['--approvals']);
        if (o0['--show'] || !o0._.length) return U.ok(keys(E.R.protection).map(function (b) { var p = E.R.protection[b]; return b + ': ' + p.approvals + ' approval(s) required, status checks ' + (p.checks ? 'required' : 'not required') + ', conversation resolution ' + (p.conversations ? 'required' : 'not required') + (p.dismissStale ? ', stale approvals dismissed on push' : ''); }).join('\n') + '\n');
        var b = o0._[0], p = E.R.protection[b] = E.R.protection[b] || { approvals: 1, checks: true, conversations: true };
        if (o0['--approvals'] != null) p.approvals = Math.max(0, Number(o0['--approvals']) || 0);
        if (o0['--checks']) p.checks = true; if (o0['--no-checks']) p.checks = false;
        if (o0['--conversations']) p.conversations = true; if (o0['--no-conversations']) p.conversations = false;
        if (o0['--dismiss-stale']) p.dismissStale = true; if (o0['--no-dismiss-stale']) p.dismissStale = false;
        if (o0['--off']) delete E.R.protection[b];
        return U.ok(E.R.protection[b] ? 'Branch protection for ' + b + ': ' + p.approvals + ' approval(s), checks ' + (p.checks ? 'required' : 'off') + ', conversations ' + (p.conversations ? 'must be resolved' : 'off') + (p.dismissStale ? ', stale approvals dismissed on push' : '') + ' (simulated setting)\n' : 'Branch protection removed from ' + b + '\n');
      }
      if (top !== 'pr') return U.fail('unknown command "' + top + '" for "gh" in this sandbox (try gh help)', 1);
      var o = parseOpts(args.slice(2), ['--title', '-t', '--body', '-b', '--base', '-B', '--head', '-H', '--as', '--state', '-s']);
      var by = o['--as'] || ME;
      if (sub === 'create') {
        var title = o['--title'] || o['-t'], head = o['--head'] || o['-H'] || E.repo.head.ref, base = o['--base'] || o['-B'] || E.R.head || 'main';
        if (!title) return U.fail('must provide `--title` and `--body` (or `--fill`) when not running interactively', 1);
        if (!E.R.refs[head]) return U.fail('aborted: you must first push the current branch to a remote, or use the --head flag\n(hint: git push -u origin ' + head + ')', 1);
        if (!E.R.refs[base]) return U.fail("could not find base branch '" + base + "' on GitHub", 1);
        if (head === base) return U.fail('head branch and base branch are the same (' + head + '); create a feature branch first', 1);
        var dup = E.R.prs.filter(function (p) { return p.state === 'OPEN' && p.headRef === head && p.base === base; })[0];
        if (dup) return U.fail('a pull request for branch "' + head + '" into branch "' + base + '" already exists:\nhttps://github.com/' + E.slug + '/pull/' + dup.number, 1);
        if (ancestorsR(E.R, E.R.refs[base])[E.R.refs[head]]) return U.fail('pull request create failed: GraphQL: No commits between ' + base + ' and ' + head + ' (createPullRequest)', 1);
        var pr = { number: E.R.prs.length + 1, title: title, body: o['--body'] || o['-b'] || '', headRef: head, base: base, head: E.R.refs[head], state: o['--draft'] ? 'DRAFT' : 'OPEN', author: ME, reviews: [], threads: [], checks: [], checksSha: null };
        if (pr.state === 'DRAFT') pr.state = 'OPEN', pr.draft = true;
        E.R.prs.push(pr); await refresh(ctx, E, pr);
        return U.ok('\nCreating pull request for ' + head + ' into ' + base + ' in ' + E.slug + '\n\nhttps://github.com/' + E.slug + '/pull/' + pr.number + '\n');
      }
      if (sub === 'list') {
        var st = String(o['--state'] || o['-s'] || 'open').toUpperCase(), rows = [];
        for (var i = 0; i < E.R.prs.length; i++) { var p1 = E.R.prs[i]; if (st !== 'ALL' && p1.state !== st) continue; await refresh(ctx, E, p1); rows.push(['#' + p1.number, p1.title, p1.headRef, p1.state + (p1.draft ? ' (draft)' : '')]); }
        if (!rows.length) return U.ok('no ' + (st === 'ALL' ? '' : st.toLowerCase() + ' ') + 'pull requests match your search in ' + E.slug + '\n');
        return U.ok('\nShowing ' + rows.length + ' of ' + rows.length + ' pull requests in ' + E.slug + '\n\n' + ghTable([['ID', 'TITLE', 'BRANCH', 'STATE']].concat(rows)));
      }
      var pr2 = prNum(E, o._[0] || (function () { var m = E.R.prs.filter(function (p) { return p.headRef === E.repo.head.ref && p.state === 'OPEN'; })[0]; return m && m.number; })());
      if (!pr2) return U.fail('no pull requests found' + (o._[0] ? ' for ' + o._[0] : ' for branch "' + E.repo.head.ref + '"'), 1);
      await refresh(ctx, E, pr2);
      var prot = E.R.protection[pr2.base];
      if (sub === 'view') {
        var rs = reviewState(pr2, prot), bl = pr2.state === 'OPEN' ? blockers(E, pr2) : [];
        return U.ok(pr2.title + ' #' + pr2.number + '\n' + pr2.state + (pr2.draft ? ' (draft)' : '') + ' \u2022 ' + pr2.author + ' wants to merge ' + pr2.headRef + ' into ' + pr2.base + '\nReviews: ' + rs.approvals + ' approved' + (rs.changes.length ? ', changes requested by ' + rs.changes.join(', ') : '') + '\nChecks: ' + (pr2.checks.length ? pr2.checks.map(function (c) { return c.name + ' ' + c.status; }).join(', ') : 'none reported') + '\nConversations: ' + pr2.threads.filter(function (t) { return !t.resolved; }).length + ' unresolved of ' + pr2.threads.length + '\n' + (pr2.body ? '\n  ' + pr2.body + '\n' : '') + (pr2.state === 'OPEN' ? '\nMerge status: ' + (bl.length ? 'BLOCKED\n' + bl.map(function (x) { return '  - ' + x; }).join('\n') : 'ready to merge (all branch protection rules pass)') + '\n' : '') + '\nView this pull request on GitHub: https://github.com/' + E.slug + '/pull/' + pr2.number + '\n');
      }
      if (sub === 'checks') {
        if (!pr2.checks.length) return U.fail('no checks reported on the \'' + pr2.headRef + '\' branch', 1);
        var bad = pr2.checks.filter(function (c) { return c.status !== 'success' && c.status !== 'skipped'; });
        var outc = (bad.length ? 'Some checks were not successful\n' : 'All checks were successful\n') + pr2.checks.filter(function (c) { return c.status === 'failure'; }).length + ' failing, ' + pr2.checks.filter(function (c) { return c.status === 'success'; }).length + ' successful, ' + pr2.checks.filter(function (c) { return c.status === 'skipped'; }).length + ' skipped, and 0 pending checks\n\n' + ghTable(pr2.checks.map(function (c) { return [c.status === 'success' ? 'pass' : c.status === 'failure' ? 'fail' : c.status, c.name, c.why || '']; }));
        if (o['--verbose'] || o['-v']) pr2.checks.forEach(function (c) { if (c.log) outc += '\n' + c.log.join('\n') + '\n'; });
        return { stdout: outc, stderr: '', exitCode: bad.length ? 1 : 0 };
      }
      if (sub === 'diff') { var R = E.R, b0 = R.refs[pr2.base], A = ancestorsR(R, b0), base0 = null, Bh = ancestorsR(R, pr2.head); keys(A).forEach(function (k) { if (Bh[k] && (!base0 || R.objects[k].seq > R.objects[base0].seq)) base0 = k; }); var t0 = base0 ? R.objects[base0].tree : {}, t1 = R.objects[pr2.head].tree; return U.ok(keys(Object.assign({}, t0, t1)).sort().filter(function (p) { return t0[p] !== t1[p]; }).map(function (p) { return (t0[p] == null ? 'A ' : t1[p] == null ? 'D ' : 'M ') + p; }).join('\n') + '\n'); }
      if (sub === 'review') {
        if (pr2.state !== 'OPEN') return U.fail('pull request #' + pr2.number + ' is ' + pr2.state.toLowerCase(), 1);
        var kind = o['--approve'] || o['-a'] ? 'APPROVED' : o['--request-changes'] || o['-r'] ? 'CHANGES_REQUESTED' : o['--comment'] || o['-c'] ? 'COMMENTED' : null;
        if (!kind) return U.fail('did not understand desired review action: use --approve, --request-changes, or --comment', 1);
        if (by === pr2.author && kind !== 'COMMENTED') return U.fail('failed to create review: GraphQL: Can not ' + (kind === 'APPROVED' ? 'approve' : 'request changes on') + ' your own pull request (addPullRequestReview)\n(simulator: add --as bob to review as a teammate)', 1);
        var body = o['--body'] || o['-b'] || '';
        if (kind !== 'APPROVED' && !body) return U.fail('body cannot be blank for ' + (kind === 'COMMENTED' ? 'comment' : 'request changes') + ' review', 1);
        pr2.reviews.push({ by: by, state: kind, sha: pr2.head, body: body });
        if (body && kind !== 'APPROVED') pr2.threads.push({ id: pr2.threads.length + 1, by: by, body: body, resolved: false });
        return U.ok('- ' + (kind === 'APPROVED' ? 'Approved' : kind === 'CHANGES_REQUESTED' ? 'Requested changes to' : 'Reviewed') + ' pull request ' + E.slug + '#' + pr2.number + (by !== ME ? ' as ' + by : '') + '\n');
      }
      if (sub === 'comment') { var cb = o['--body'] || o['-b']; if (!cb) return U.fail('body cannot be blank', 1); pr2.threads.push({ id: pr2.threads.length + 1, by: by, body: cb, resolved: false }); return U.ok('https://github.com/' + E.slug + '/pull/' + pr2.number + '#issuecomment-' + (1000 + pr2.threads.length) + '\n(conversation ' + pr2.threads.length + ' opened by ' + by + ')\n'); }
      if (sub === 'resolve') { var n0 = 0; pr2.threads.forEach(function (t) { if (!t.resolved && (o['--all'] || String(t.id) === String(o._[1]))) { t.resolved = true; n0++; } }); return U.ok('(simulated) resolved ' + n0 + ' conversation' + (n0 === 1 ? '' : 's') + ' on #' + pr2.number + '; ' + pr2.threads.filter(function (t) { return !t.resolved; }).length + ' still open\n'); }
      if (sub === 'close') { pr2.state = 'CLOSED'; return U.ok('\u2713 Closed pull request ' + E.slug + '#' + pr2.number + ' (' + pr2.title + ')\n'); }
      if (sub === 'ready') { pr2.draft = false; return U.ok('\u2713 Pull request ' + E.slug + '#' + pr2.number + ' is marked as "ready for review"\n'); }
      if (sub === 'merge') {
        if (pr2.state !== 'OPEN') return U.fail('Pull request ' + E.slug + '#' + pr2.number + ' (' + pr2.title + ') can\'t be merged because it is ' + pr2.state.toLowerCase(), 1);
        if (pr2.draft) return U.fail('Pull request ' + E.slug + '#' + pr2.number + ' is still a draft (gh pr ready ' + pr2.number + ')', 1);
        var how = o['--squash'] || o['-s'] ? 'squash' : o['--rebase'] || o['-r'] ? 'rebase' : o['--merge'] || o['-m'] ? 'merge' : null;
        if (!how) return U.fail('--merge, --rebase, or --squash required when not running interactively', 1);
        var bl2 = blockers(E, pr2);
        if (pr2.conflict) return U.fail('X Pull request ' + E.slug + '#' + pr2.number + ' is not mergeable: the merge commit cannot be cleanly created.\n  - ' + bl2[0], 1);
        if (bl2.length && !o['--admin']) return U.fail('X Pull request ' + E.slug + '#' + pr2.number + ' is not mergeable: the base branch policy prohibits the merge.\nBlocked by branch protection on ' + pr2.base + ':\n' + bl2.map(function (x) { return '  - ' + x; }).join('\n') + '\nTo have the pull request merged after all the requirements have been met, add the `--auto` flag.\nTo use administrator privileges to immediately merge the pull request, add the `--admin` flag.', 1);
        var R2 = E.R, bId = R2.refs[pr2.base], hId = pr2.head, A2 = ancestorsR(R2, bId), B2 = ancestorsR(R2, hId), mb = null, G = sb.git;
        keys(A2).forEach(function (k) { if (B2[k] && (!mb || R2.objects[k].seq > R2.objects[mb].seq)) mb = k; });
        var treeM = mergeTrees(R2, mb, bId, hId); G.seq++; G.clock += 60000;
        var msg = how === 'squash' ? pr2.title + ' (#' + pr2.number + ')' : how === 'rebase' ? R2.objects[hId].msg : 'Merge pull request #' + pr2.number + ' from ' + E.slug.split('/')[0] + '/' + pr2.headRef + '\n\n' + pr2.title;
        var nid = newId(G, JSON.stringify([bId, hId, msg, G.seq]));
        R2.objects[nid] = { id: nid, parents: how === 'merge' ? [bId, hId] : [bId], tree: treeM, msg: msg, author: (how === 'merge' ? 'GitHub' : 'Learner') + ' <noreply@github.com>', date: G.clock, seq: G.seq };
        R2.refs[pr2.base] = nid; pr2.state = 'MERGED';
        var outm = '\u2713 ' + (how === 'squash' ? 'Squashed and merged' : how === 'rebase' ? 'Rebased and merged' : 'Merged') + ' pull request ' + E.slug + '#' + pr2.number + ' (' + pr2.title + ')' + (o['--admin'] && bl2.length ? ' using admin override' : '') + '\n';
        if (o['--delete-branch'] || o['-d']) {
          delete R2.refs[pr2.headRef]; var rp = E.repo; outm += '\u2713 Deleted remote branch ' + pr2.headRef + '\n';
          if (rp.head.ref === pr2.headRef) { var sw = await ctx.exec('git switch ' + shq(pr2.base) + ' && git pull -q', { cwd: ctx.cwd }); outm += sw.stdout.split('\n')[0] + '\n'; }
          if (rp.refs[pr2.headRef]) { delete rp.refs[pr2.headRef]; delete rp.upstream[pr2.headRef]; outm += '\u2713 Deleted local branch ' + pr2.headRef + '\n'; }
          if (rp.remotes.origin) delete rp.remotes.origin.refs[pr2.headRef];
        }
        return U.ok(outm);
      }
      return U.fail('unknown command "' + sub + '" for "gh pr" in this sandbox', 1);
    }));
    return cmds;
  });

  /* ---------- job graph panel ---------- */
  var COL = { success: '#22c55e', failure: '#ef4444', skipped: '#94a3b8', cancelled: '#f59e0b', pending: '#60a5fa' };
  WLTerm.panels.push(function (sb) {
    var L = sb.ci && sb.ci.last; if (!L || !L.instances || !L.instances.length) return null;
    var byStage = {}; L.instances.forEach(function (j) { (byStage[j.stage] = byStage[j.stage] || []).push(j); });
    var st = keys(byStage).map(Number).sort(function (a, b) { return a - b; }), BW = 150, BH = 34, GX = 56, GY = 14, pos = {}, maxRows = 0;
    st.forEach(function (s, ci) { byStage[s].forEach(function (j, ri) { var p = { x: 12 + ci * (BW + GX), y: 12 + ri * (BH + GY) }; (pos[j.id] = pos[j.id] || []).push(p); j._p = p; }); maxRows = Math.max(maxRows, byStage[s].length); });
    var W = 24 + st.length * (BW + GX) - GX, H = 24 + maxRows * (BH + GY) - GY, svg = '';
    L.instances.forEach(function (j) { j.needs.forEach(function (n) { (pos[n] || []).forEach(function (q) { var x1 = q.x + BW, y1 = q.y + BH / 2, x2 = j._p.x, y2 = j._p.y + BH / 2, mx = (x1 + x2) / 2; svg += '<path d="M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2 + '" fill="none" stroke="#64748b" stroke-width="1.6" marker-end="url(#wlArrow)"/>'; }); }); });
    L.instances.forEach(function (j) {
      var c = COL[j.status] || COL.pending, sym = j.status === 'success' ? '\u2713' : j.status === 'failure' ? '\u2717' : j.status === 'skipped' ? '\u2298' : j.status === 'cancelled' ? '\u25cb' : '\u2022';
      svg += '<g class="wl-ci-job"><rect x="' + j._p.x + '" y="' + j._p.y + '" width="' + BW + '" height="' + BH + '" rx="8" fill="#0f172a" stroke="' + c + '" stroke-width="2"' + (j.status === 'skipped' ? ' stroke-dasharray="4 3"' : '') + '/><text x="' + (j._p.x + 10) + '" y="' + (j._p.y + 22) + '" fill="' + c + '" font-weight="700">' + sym + '</text><text x="' + (j._p.x + 26) + '" y="' + (j._p.y + 22) + '" class="wl-ci-name">' + esc(j.label.length > 19 ? j.label.slice(0, 18) + '\u2026' : j.label) + '</text><title>' + esc(j.label + ': ' + j.status + (j.why ? ' - ' + j.why : '')) + '</title></g>';
    });
    return '<div class="wl-ci-panel"><div class="wl-git-head">Job graph \u00b7 ' + esc(L.name) + (L.event ? ' \u00b7 ' + esc(L.event) + ' on ' + esc(L.branch) : '') + (L.ok === undefined ? '' : ' \u00b7 ' + (L.ok ? 'success' : 'failure')) + '</div><div class="wl-git-scroll"><svg class="wl-ci-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Workflow job graph"><defs><marker id="wlArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#64748b"/></marker></defs>' + svg + '</svg></div><p class="wl-git-legend"><span style="color:#22c55e">\u2713 success</span> \u00b7 <span style="color:#ef4444">\u2717 failure</span> \u00b7 <span style="color:#94a3b8">\u2298 skipped</span> \u00b7 <span style="color:#f59e0b">\u25cb cancelled</span> \u00b7 <span style="color:#60a5fa">\u2022 not run yet</span> \u00b7 arrows follow needs:</p></div>';
  });
})();
;(function () { var W = window.WLTerm; if (!W) return; W.helpExtra = W.helpExtra || [];
  W.helpExtra.push('GitHub simulation: gh (pr create/list/view/checks/review/merge, plus helpers gh protect and gh pr resolve), act (runs .github/workflows locally), wf-check (validates a workflow).\n  pip, flake8, pytest and python -m are simulated: tests are collected and checked for obvious failures, not executed.\n'); })();
