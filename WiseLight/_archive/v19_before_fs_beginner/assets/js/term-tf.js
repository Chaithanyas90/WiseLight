/* WiseLight terminal plugin: Terraform simulator (v1)
 * Load after termrunner.js. Engine name: terraform (data-wl-term="terraform").
 * Reads the real *.tf / *.tfvars files in the sandbox, evaluates a large HCL subset (variables, locals,
 * resources, data sources, outputs, modules from local paths, count, for_each, dynamic-free nested blocks,
 * lifecycle, moved blocks, conditionals, for-expressions, common functions) and keeps a real
 * terraform.tfstate JSON file. Providers are simulated: nothing is created in any cloud.
 * Commands: init, fmt, validate, plan, apply, destroy, show, output, state list|show|mv|rm|pull,
 *           import, workspace new|select|list|show|delete, force-unlock, graph, providers, version.
 */
(function () {
  'use strict';
  var WLTerm = window.WLTerm; if (!WLTerm) return;
  var U = WLTerm.util;
  WLTerm.ENGINE_LABEL.terraform = 'Terraform sandbox (simulated providers)';
  WLTerm.ENGINE_PILL.terraform = 'Terraform';
  var TFV = '1.9.5', ACCOUNT = '123456789012';
  var UNK = { __unknown: true };
  function isU(v) { return v === UNK; }
  function hasU(v) { if (isU(v)) return true; if (Array.isArray(v)) return v.some(hasU); if (v && typeof v === 'object') return Object.keys(v).some(function (k) { return hasU(v[k]); }); return false; }
  function hex(n, seed) { var h = 2166136261 >>> 0, s = String(seed), out = ''; while (out.length < n) { for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } out += ('00000000' + h.toString(16)).slice(-8); s += out; } return out.slice(0, n); }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function TFErr(msg) { var e = new Error(msg); e.tf = true; return e; }

  /* ------------------------------------------------------------- lexer */
  function lex(src, file) {
    var toks = [], i = 0, line = 1, n = src.length;
    function push(t, v, extra) { var o = { t: t, v: v, line: line }; if (extra) for (var k in extra) o[k] = extra[k]; toks.push(o); }
    while (i < n) {
      var c = src[i];
      if (c === '\n') { line++; push('nl'); i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '#' || (c === '/' && src[i + 1] === '/')) { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { var e = src.indexOf('*/', i + 2); if (e < 0) e = n; for (var q = i; q < e; q++) if (src[q] === '\n') line++; i = e + 2; continue; }
      if (c === '<' && src[i + 1] === '<' && /[-A-Z_a-z]/.test(src[i + 2] || '')) {
        var m = /^<<(-?)([A-Za-z_]\w*)\n/.exec(src.slice(i));
        if (m) {
          var body = [], j = i + m[0].length, strip = m[1] === '-'; line++;
          while (j < n) { var le = src.indexOf('\n', j); if (le < 0) le = n; var ln = src.slice(j, le); j = le + 1; if (ln.trim() === m[2]) { line++; break; } body.push(ln); line++; }
          if (strip) { var ind = Math.min.apply(null, body.filter(function (x) { return x.trim(); }).map(function (x) { return /^\s*/.exec(x)[0].length; }).concat([1e9])); body = body.map(function (x) { return x.slice(ind === 1e9 ? 0 : ind); }); }
          push('str', parseTemplate(body.join('\n') + '\n', file, line)); i = j; push('nl'); continue;
        }
      }
      if (c === '"') {
        var j2 = i + 1, raw = '', depth = 0;
        while (j2 < n) {
          var ch = src[j2];
          if (ch === '\\' && depth === 0) { raw += ch + src[j2 + 1]; j2 += 2; continue; }
          if (ch === '$' && src[j2 + 1] === '{') { depth++; raw += '${'; j2 += 2; continue; }
          if (depth > 0 && ch === '{') { depth++; raw += ch; j2++; continue; }
          if (depth > 0 && ch === '}') { depth--; raw += ch; j2++; continue; }
          if (depth > 0 && ch === '"') { var k2 = j2 + 1; raw += ch; while (k2 < n && src[k2] !== '"') { if (src[k2] === '\\') { raw += src[k2]; k2++; } raw += src[k2]; k2++; } raw += '"'; j2 = k2 + 1; continue; }
          if (ch === '"' && depth === 0) break;
          if (ch === '\n') throw TFErr('Error: Unterminated template string\n\n  on ' + file + ' line ' + line + ':\n\nNo closing marker was found for the string.');
          raw += ch; j2++;
        }
        push('str', parseTemplate(raw, file, line, true)); i = j2 + 1; continue;
      }
      if (/[0-9]/.test(c)) { var mm = /^[0-9]+(\.[0-9]+)?([eE][-+]?[0-9]+)?/.exec(src.slice(i)); push('num', Number(mm[0])); i += mm[0].length; continue; }
      if (/[A-Za-z_]/.test(c)) { var mi = /^[A-Za-z_][\w-]*/.exec(src.slice(i)); push('id', mi[0]); i += mi[0].length; continue; }
      var two = src.substr(i, 2);
      if (['==', '!=', '<=', '>=', '&&', '||', '=>', '..'].indexOf(two) >= 0) { if (two === '..' && src[i + 2] === '.') { push('op', '...'); i += 3; continue; } push('op', two); i += 2; continue; }
      if ('{}[]()=,.:?!+-*/%<>'.indexOf(c) >= 0) { push('op', c); i++; continue; }
      throw TFErr('Error: Invalid character\n\n  on ' + file + ' line ' + line + ':\n\nThis character is not used within the language: ' + JSON.stringify(c));
    }
    push('eof'); return toks;
  }
  function unescape(s) { return s.replace(/\\(n|t|"|\\|r)/g, function (_, c) { return { n: '\n', t: '\t', '"': '"', '\\': '\\', r: '\r' }[c]; }); }
  function parseTemplate(raw, file, line, esc) {
    var parts = [], i = 0;
    while (i < raw.length) {
      var j = raw.indexOf('${', i);
      if (j >= 0 && raw[j - 1] === '$') { parts.push(raw.slice(i, j - 1) + '${'); i = j + 2; continue; }
      if (j < 0) { parts.push(esc ? unescape(raw.slice(i)) : raw.slice(i)); break; }
      if (j > i) parts.push(esc ? unescape(raw.slice(i, j)) : raw.slice(i, j));
      var d = 1, k = j + 2, inS = false;
      while (k < raw.length && d > 0) { var ch = raw[k]; if (ch === '"') inS = !inS; else if (!inS && ch === '{') d++; else if (!inS && ch === '}') d--; k++; }
      var inner = raw.slice(j + 2, k - 1);
      var p = new Parser(lex(inner, file), file); p.skip(); var ex = p.expr(); parts.push({ expr: ex });
      i = k;
    }
    return { k: 'tmpl', parts: parts, line: line };
  }

  /* ------------------------------------------------------------- parser */
  function Parser(toks, file) { this.toks = toks; this.i = 0; this.file = file; }
  Parser.prototype.peek = function () { return this.toks[this.i]; };
  Parser.prototype.next = function () { return this.toks[this.i++]; };
  Parser.prototype.skip = function () { while (this.toks[this.i].t === 'nl') this.i++; };
  Parser.prototype.is = function (t, v) { var k = this.toks[this.i]; return k.t === t && (v === undefined || k.v === v); };
  Parser.prototype.isOp = function (v) { this.skipNlIfNested(); return this.is('op', v); };
  Parser.prototype.skipNlIfNested = function () { if (this.depth > 0) this.skip(); };
  Parser.prototype.err = function (msg) { var tk = this.peek(); throw TFErr('Error: ' + msg + '\n\n  on ' + this.file + ' line ' + tk.line + ':'); };
  Parser.prototype.expect = function (v) { this.skipNlIfNested(); if (!this.is('op', v)) this.err('Invalid expression: expected "' + v + '"'); return this.next(); };
  Parser.prototype.body = function (end) {
    var items = [];
    for (;;) {
      this.skip(); var tk = this.peek();
      if (end && tk.t === 'op' && tk.v === '}') { this.next(); return items; }
      if (tk.t === 'eof') { if (end) this.err('Unclosed configuration block'); return items; }
      if (tk.t !== 'id') this.err('Argument or block definition required');
      var name = this.next().v, line = tk.line;
      if (this.is('op', '=') || this.is('op', ':')) { this.next(); this.depth = 0; var ex = this.expr(); items.push({ k: 'attr', name: name, expr: ex, line: line }); continue; }
      var labels = [];
      while (this.is('str') || this.is('id')) { var lt = this.next(); labels.push(lt.t === 'str' ? tmplStatic(lt.v) : lt.v); }
      if (!this.is('op', '{')) this.err('Invalid block definition: a block definition must have block content delimited by "{" and "}"');
      this.next(); var b = this.body(true); items.push({ k: 'block', type: name, labels: labels, body: b, line: line });
    }
  };
  function tmplStatic(t) { return t.parts.map(function (p) { return typeof p === 'string' ? p : ''; }).join(''); }
  Parser.prototype.expr = function () {
    var c = this.binary(0);
    this.skipNlIfNested();
    if (this.is('op', '?')) { this.next(); this.skipAll(); var a = this.expr(); this.skipAll(); this.expect(':'); this.skipAll(); var b = this.expr(); return { k: 'cond', c: c, a: a, b: b }; }
    return c;
  };
  Parser.prototype.skipAll = function () { this.skip(); };
  var PREC = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
  Parser.prototype.binary = function (lvl) {
    if (lvl >= PREC.length) return this.unary();
    var l = this.binary(lvl + 1);
    for (;;) { this.skipNlIfNested(); var tk = this.peek(); if (tk.t === 'op' && PREC[lvl].indexOf(tk.v) >= 0) { this.next(); this.skip(); var r = this.binary(lvl + 1); l = { k: 'bin', op: tk.v, l: l, r: r }; } else return l; }
  };
  Parser.prototype.unary = function () { if (this.is('op', '!') || this.is('op', '-')) { var op = this.next().v; return { k: 'un', op: op, e: this.unary() }; } return this.postfix(this.primary()); };
  Parser.prototype.postfix = function (e) {
    for (;;) {
      if (this.is('op', '.')) { this.next(); if (this.is('op', '*')) { this.next(); e = { k: 'splat', e: e, rest: [] }; continue; } if (this.is('num')) { e = { k: 'idx', e: e, i: { k: 'lit', v: this.next().v } }; continue; } var nm = this.next(); e = { k: 'get', e: e, name: nm.v }; continue; }
      if (this.is('op', '[')) {
        this.next(); this.depth = (this.depth || 0) + 1; this.skip();
        if (this.is('op', '*')) { this.next(); this.skip(); this.expect(']'); this.depth--; var s = { k: 'splat', e: e, rest: [] }; while (this.is('op', '.') && this.toks[this.i + 1].t === 'id') { this.next(); s.rest.push(this.next().v); } e = s; continue; }
        var ix = this.expr(); this.skip(); this.expect(']'); this.depth--; e = { k: 'idx', e: e, i: ix }; continue;
      }
      return e;
    }
  };
  Parser.prototype.primary = function () {
    this.skipNlIfNested();
    var tk = this.next();
    if (tk.t === 'num') return { k: 'lit', v: tk.v };
    if (tk.t === 'str') return tk.v;
    if (tk.t === 'id') {
      if (tk.v === 'true') return { k: 'lit', v: true }; if (tk.v === 'false') return { k: 'lit', v: false }; if (tk.v === 'null') return { k: 'lit', v: null };
      if (this.is('op', '(')) {
        this.next(); this.depth = (this.depth || 0) + 1; var args = [], expand = false; this.skip();
        while (!this.is('op', ')')) { args.push(this.expr()); this.skip(); if (this.is('op', '...')) { this.next(); expand = true; this.skip(); } if (this.is('op', ',')) { this.next(); this.skip(); } else if (!this.is('op', ')')) this.err('Missing argument separator'); }
        this.next(); this.depth--; return { k: 'call', fn: tk.v, args: args, expand: expand, line: tk.line };
      }
      return { k: 'ref', name: tk.v, line: tk.line };
    }
    if (tk.t === 'op' && tk.v === '(') { this.depth = (this.depth || 0) + 1; this.skip(); var e = this.expr(); this.skip(); this.expect(')'); this.depth--; return e; }
    if (tk.t === 'op' && tk.v === '[') {
      this.depth = (this.depth || 0) + 1; this.skip();
      if (this.is('id', 'for')) { this.next(); var f = this.forHead(); this.skip(); var v = this.expr(); var cond = null; this.skip(); if (this.is('id', 'if')) { this.next(); cond = this.expr(); } this.skip(); this.expect(']'); this.depth--; return { k: 'forl', f: f, v: v, cond: cond }; }
      var items = [];
      while (!this.is('op', ']')) { items.push(this.expr()); this.skip(); if (this.is('op', ',')) { this.next(); this.skip(); } else if (!this.is('op', ']')) this.err('Missing item separator'); }
      this.next(); this.depth--; return { k: 'tuple', items: items };
    }
    if (tk.t === 'op' && tk.v === '{') {
      this.depth = (this.depth || 0) + 1; this.skip();
      if (this.is('id', 'for')) { this.next(); var f2 = this.forHead(); this.skip(); var ke = this.expr(); this.skip(); this.expect('=>'); this.skip(); var ve = this.expr(); var grp = false; if (this.is('op', '...')) { this.next(); grp = true; } var cond2 = null; this.skip(); if (this.is('id', 'if')) { this.next(); cond2 = this.expr(); } this.skip(); this.expect('}'); this.depth--; return { k: 'form', f: f2, ke: ke, ve: ve, cond: cond2, grp: grp }; }
      var pairs = [];
      while (!this.is('op', '}')) {
        var kt = this.peek(), key;
        if (kt.t === 'id' && (this.toks[this.i + 1].v === '=' || this.toks[this.i + 1].v === ':')) { this.next(); key = { k: 'lit', v: kt.v }; }
        else key = this.expr();
        this.skip(); if (this.is('op', '=') || this.is('op', ':')) this.next(); else this.err('Missing key/value separator'); this.skip();
        var val = this.expr(); pairs.push([key, val]); this.skip(); if (this.is('op', ',')) { this.next(); this.skip(); }
      }
      this.next(); this.depth--; return { k: 'obj', pairs: pairs };
    }
    this.i--; this.err('Invalid expression');
  };
  Parser.prototype.forHead = function () { var a = this.next().v, b = null; if (this.is('op', ',')) { this.next(); b = this.next().v; } if (!this.is('id', 'in')) this.err('Invalid "for" expression'); this.next(); this.skip(); var coll = this.expr(); this.skip(); this.expect(':'); return { a: a, b: b, coll: coll }; };
  function parseHCL(src, file) { var p = new Parser(lex(src, file), file); p.depth = 0; return p.body(false); }

  /* ------------------------------------------------------------- functions */
  function tostr(v) { if (v === null || v === undefined) return ''; if (typeof v === 'boolean' || typeof v === 'number') return String(v); if (typeof v === 'string') return v; throw TFErr('Error: Invalid template interpolation value\n\nCannot include a ' + (Array.isArray(v) ? 'tuple' : 'object') + ' value in a string template.'); }
  function fmtStr(f, args) { var i = 0; return f.replace(/%(-?\d*)([sdvqf%])/g, function (_, w, c) { if (c === '%') return '%'; var a = args[i++]; if (c === 'd') a = String(Math.trunc(Number(a))); else if (c === 'q') a = JSON.stringify(a); else if (c === 'f') a = String(Number(a)); else a = typeof a === 'object' ? JSON.stringify(a) : tostr(a); var wd = Math.abs(parseInt(w || '0', 10)); if (wd && a.length < wd) a = w[0] === '-' ? a + Array(wd - a.length + 1).join(' ') : (c === 'd' && w[0] === '0' ? Array(wd - a.length + 1).join('0') + a : Array(wd - a.length + 1).join(' ') + a); return a; }); }
  function ipToN(ip) { return ip.split('.').reduce(function (a, o) { return a * 256 + Number(o); }, 0); }
  function nToIp(n) { return [24, 16, 8, 0].map(function (s) { return Math.floor(n / Math.pow(2, s)) % 256; }).join('.'); }
  var FN = {
    toset: function (l) { var o = []; (l || []).forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o.sort(); },
    tolist: function (l) { return (l || []).slice(); }, tomap: function (m) { return m; }, tostring: function (v) { return tostr(v); }, tonumber: function (v) { return Number(v); }, tobool: function (v) { return v === true || v === 'true'; },
    merge: function () { var o = {}; for (var i = 0; i < arguments.length; i++) Object.assign(o, arguments[i] || {}); return o; },
    concat: function () { var o = []; for (var i = 0; i < arguments.length; i++) o = o.concat(arguments[i] || []); return o; },
    length: function (v) { if (typeof v === 'string') return v.length; if (Array.isArray(v)) return v.length; return Object.keys(v || {}).length; },
    lower: function (s) { return String(s).toLowerCase(); }, upper: function (s) { return String(s).toUpperCase(); }, title: function (s) { return String(s).replace(/\b\w/g, function (c) { return c.toUpperCase(); }); },
    trimspace: function (s) { return String(s).trim(); }, trim: function (s, c) { var r = new RegExp('^[' + c.replace(/[-\]\\^]/g, '\\$&') + ']+|[' + c.replace(/[-\]\\^]/g, '\\$&') + ']+$', 'g'); return String(s).replace(r, ''); },
    format: function (f) { return fmtStr(f, [].slice.call(arguments, 1)); }, formatlist: function (f) { var lists = [].slice.call(arguments, 1), n = 0; lists.forEach(function (l) { if (Array.isArray(l)) n = Math.max(n, l.length); }); var o = []; for (var i = 0; i < n; i++) o.push(fmtStr(f, lists.map(function (l) { return Array.isArray(l) ? l[i] : l; }))); return o; },
    join: function (sep, l) { return (l || []).map(tostr).join(sep); }, split: function (sep, s) { return String(s).split(sep); },
    replace: function (s, a, b) { if (/^\/.*\/$/.test(a)) return String(s).replace(new RegExp(a.slice(1, -1), 'g'), b.replace(/\$\{(\d+)\}/g, '$$$1')); return String(s).split(a).join(b); },
    substr: function (s, o, l) { return l < 0 ? String(s).substr(o) : String(s).substr(o, l); },
    startswith: function (s, p) { return String(s).indexOf(p) === 0; }, endswith: function (s, p) { s = String(s); return s.slice(s.length - p.length) === p; }, strcontains: function (s, p) { return String(s).indexOf(p) >= 0; },
    lookup: function (m, k, d) { if (m && Object.prototype.hasOwnProperty.call(m, k)) return m[k]; if (arguments.length > 2) return d; throw TFErr('Error: Invalid function argument\n\nThe given key "' + k + '" does not exist in the map.'); },
    keys: function (m) { return Object.keys(m || {}).sort(); }, values: function (m) { return Object.keys(m || {}).sort().map(function (k) { return m[k]; }); },
    contains: function (l, v) { return (l || []).some(function (x) { return JSON.stringify(x) === JSON.stringify(v); }); },
    coalesce: function () { for (var i = 0; i < arguments.length; i++) if (arguments[i] !== null && arguments[i] !== '' && arguments[i] !== undefined) return arguments[i]; return null; },
    element: function (l, i) { return l[i % l.length]; }, index: function (l, v) { return l.indexOf(v); },
    flatten: function (l) { var o = []; (function f(x) { x.forEach(function (y) { if (Array.isArray(y)) f(y); else o.push(y); }); })(l || []); return o; },
    distinct: function (l) { var o = []; (l || []).forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; },
    compact: function (l) { return (l || []).filter(function (x) { return x !== null && x !== ''; }); },
    sort: function (l) { return (l || []).slice().sort(); }, reverse: function (l) { return (l || []).slice().reverse(); },
    max: function () { return Math.max.apply(null, arguments); }, min: function () { return Math.min.apply(null, arguments); }, abs: Math.abs, ceil: Math.ceil, floor: Math.floor, pow: Math.pow,
    sum: function (l) { return (l || []).reduce(function (a, b) { return a + b; }, 0); },
    range: function (a, b, s) { if (b === undefined) { b = a; a = 0; } s = s || 1; var o = []; for (var i = a; s > 0 ? i < b : i > b; i += s) o.push(i); return o; },
    zipmap: function (k, v) { var o = {}; k.forEach(function (x, i) { o[x] = v[i]; }); return o; },
    slice: function (l, a, b) { return l.slice(a, b); }, one: function (l) { return l && l.length ? l[0] : null; },
    jsonencode: function (v) { return JSON.stringify(v); }, jsondecode: function (s) { return JSON.parse(s); },
    yamlencode: function (v) { return window.jsyaml ? window.jsyaml.dump(v) : JSON.stringify(v); },
    base64encode: function (s) { return btoa(unescape2(s)); }, md5: function (s) { return hex(32, 'md5' + s); }, sha256: function (s) { return hex(64, 'sha' + s); }, uuid: function () { return hex(8, 'u') + '-' + hex(4, 'v') + '-4' + hex(3, 'w') + '-a' + hex(3, 'x') + '-' + hex(12, 'y'); },
    timestamp: function () { return '2026-12-28T09:00:00Z'; },
    cidrsubnet: function (cidr, nb, num) { var p = cidr.split('/'), base = ipToN(p[0]), pl = Number(p[1]) + nb; return nToIp(base + num * Math.pow(2, 32 - pl)) + '/' + pl; },
    cidrhost: function (cidr, num) { return nToIp(ipToN(cidr.split('/')[0]) + num); },
    regex: function (re, s) { var m = new RegExp(re).exec(s); if (!m) throw TFErr('Error: Invalid function argument\n\npattern did not match any part of the given string.'); return m.length > 1 ? m.slice(1) : m[0]; },
    can: null, try: null, file: null, templatefile: null, fileexists: null
  };
  function unescape2(s) { return unescape(encodeURIComponent(s)); }

  /* ------------------------------------------------------------- config loading */
  async function listFiles(ctx, dir) {
    var r = await ctx.exec('find ' + U.shq(dir) + ' -type f -not -path "*/.terraform/*" 2>/dev/null | sort', { cwd: ctx.cwd });
    return (r.stdout || '').split('\n').filter(Boolean).map(function (p) { return p.replace(/^\.\//, ''); });
  }
  async function loadFiles(ctx) { var fl = await listFiles(ctx, '.'), m = {}; for (var i = 0; i < fl.length; i++) { try { m[fl[i]] = await U.readText(ctx, fl[i]); } catch (e) {} } return m; }
  function normPath(p) { var o = []; p.split('/').forEach(function (s) { if (!s || s === '.') return; if (s === '..') o.pop(); else o.push(s); }); return o.join('/'); }
  function loadModule(files, dir) {
    var pre = dir ? dir + '/' : '', mod = { dir: dir, variables: {}, locals: [], resources: [], data: [], outputs: {}, modules: {}, providers: [], terraform: [], moved: [], files: [] };
    Object.keys(files).sort().forEach(function (f) {
      if (f.indexOf(pre) !== 0 || !/\.tf$/.test(f) || f.slice(pre.length).indexOf('/') >= 0) return;
      mod.files.push(f);
      parseHCL(files[f], f).forEach(function (b) {
        if (b.k !== 'block') throw TFErr('Error: Unsupported argument\n\n  on ' + f + ' line ' + b.line + ':\n\nAn argument named "' + b.name + '" is not expected here.');
        b.file = f;
        if (b.type === 'variable') { if (mod.variables[b.labels[0]]) throw TFErr('Error: Duplicate variable declaration\n\n  on ' + f + ' line ' + b.line + ':\n\nA variable named "' + b.labels[0] + '" was already declared.'); mod.variables[b.labels[0]] = b; }
        else if (b.type === 'locals') mod.locals = mod.locals.concat(b.body.filter(function (x) { return x.k === 'attr'; }));
        else if (b.type === 'resource' || b.type === 'data') {
          var list = b.type === 'resource' ? mod.resources : mod.data;
          if (list.some(function (r) { return r.labels[0] === b.labels[0] && r.labels[1] === b.labels[1]; })) throw TFErr('Error: Duplicate resource "' + b.labels[0] + '" configuration\n\n  on ' + f + ' line ' + b.line + ':\n\nA ' + b.labels[0] + ' resource named "' + b.labels[1] + '" was already declared.');
          list.push(b);
        }
        else if (b.type === 'output') mod.outputs[b.labels[0]] = b;
        else if (b.type === 'module') mod.modules[b.labels[0]] = b;
        else if (b.type === 'provider') mod.providers.push(b);
        else if (b.type === 'terraform') mod.terraform.push(b);
        else if (b.type === 'moved') mod.moved.push(b);
        else if (b.type === 'import' || b.type === 'check') {}
        else throw TFErr('Error: Unsupported block type\n\n  on ' + f + ' line ' + b.line + ':\n\nBlocks of type "' + b.type + '" are not expected here.');
      });
    });
    return mod;
  }
  function attrOf(body, name) { for (var i = 0; i < body.length; i++) if (body[i].k === 'attr' && body[i].name === name) return body[i]; return null; }
  function blocksOf(body, type) { return body.filter(function (x) { return x.k === 'block' && x.type === type; }); }
  function staticVal(e) { if (!e) return undefined; if (e.k === 'lit') return e.v; if (e.k === 'tmpl') return tmplStatic(e); if (e.k === 'tuple') return e.items.map(staticVal); if (e.k === 'obj') { var o = {}; e.pairs.forEach(function (p) { o[staticVal(p[0]) || (p[0].name)] = staticVal(p[1]); }); return o; } if (e.k === 'ref') return e.name; return undefined; }
  function refPath(e) { var parts = []; while (e) { if (e.k === 'get') { parts.unshift(e.name); e = e.e; } else if (e.k === 'idx') { var v = staticVal(e.i); parts.unshift(typeof v === 'number' ? '[' + v + ']' : '["' + v + '"]'); e = e.e; } else if (e.k === 'ref') { parts.unshift(e.name); break; } else return null; } return parts.join('.').replace(/\.\[/g, '['); }

  /* ------------------------------------------------------------- type handling */
  function typeStr(e) { if (!e) return 'any'; if (e.k === 'ref') return e.name; if (e.k === 'call') return e.fn + '(' + e.args.map(typeStr).join(', ') + ')'; if (e.k === 'obj') return 'object'; return 'any'; }
  function convert(v, t, name) {
    if (v === null || v === undefined || isU(v)) return v;
    var base = t.split('(')[0];
    if (base === 'number') { var n = Number(v); if (typeof v === 'boolean' || isNaN(n)) throw TFErr('Error: Invalid value for input variable\n\nThe given value is not suitable for var.' + name + ': a number is required.'); return n; }
    if (base === 'bool') { if (v === true || v === 'true') return true; if (v === false || v === 'false') return false; throw TFErr('Error: Invalid value for input variable\n\nThe given value is not suitable for var.' + name + ': a bool is required.'); }
    if (base === 'string') { if (typeof v === 'object') throw TFErr('Error: Invalid value for input variable\n\nThe given value is not suitable for var.' + name + ': string required.'); return String(v); }
    if (base === 'list' || base === 'set' || base === 'tuple') { if (!Array.isArray(v)) throw TFErr('Error: Invalid value for input variable\n\nThe given value is not suitable for var.' + name + ': list of ' + t.slice(5, -1) + ' required.'); var inner = t.slice(base.length + 1, -1); return v.map(function (x) { return inner ? convert(x, inner, name) : x; }); }
    if (base === 'map') { if (typeof v !== 'object' || Array.isArray(v)) throw TFErr('Error: Invalid value for input variable\n\nThe given value is not suitable for var.' + name + ': map of ' + t.slice(4, -1) + ' required.'); return v; }
    return v;
  }
  function parseCliValue(s) { try { var p = new Parser(lex(s, '<value for var>'), '<value>'); p.depth = 1; var ex = p.expr(); if (p.peek().t !== 'eof') return s; var v = evalStatic(ex); return v === undefined ? s : v; } catch (e) { return s; } }
  function evalStatic(ex) { try { return evaluate(ex, { scope: {}, noRefs: true }); } catch (e) { return undefined; } }

  /* ------------------------------------------------------------- evaluator */
  function evaluate(e, env) {
    switch (e.k) {
      case 'lit': return e.v;
      case 'tmpl': {
        if (e.parts.length === 1 && typeof e.parts[0] !== 'string') return evaluate(e.parts[0].expr, env);
        var s = '';
        for (var i = 0; i < e.parts.length; i++) { var p = e.parts[i]; if (typeof p === 'string') s += p; else { var v = evaluate(p.expr, env); if (isU(v)) return UNK; s += tostr(v); } }
        return s;
      }
      case 'tuple': return e.items.map(function (x) { return evaluate(x, env); });
      case 'obj': { var o = {}; e.pairs.forEach(function (pr) { var k = pr[0].k === 'ref' ? pr[0].name : evaluate(pr[0], env); o[k] = evaluate(pr[1], env); }); return o; }
      case 'cond': { var c = evaluate(e.c, env); if (isU(c)) return UNK; return c ? evaluate(e.a, env) : evaluate(e.b, env); }
      case 'un': { var u = evaluate(e.e, env); if (isU(u)) return UNK; return e.op === '!' ? !u : -u; }
      case 'bin': {
        if (e.op === '&&') { var la = evaluate(e.l, env); if (la === false) return false; var ra = evaluate(e.r, env); return isU(la) || isU(ra) ? UNK : !!(la && ra); }
        if (e.op === '||') { var lo = evaluate(e.l, env); if (lo === true) return true; var ro = evaluate(e.r, env); return isU(lo) || isU(ro) ? UNK : !!(lo || ro); }
        var l = evaluate(e.l, env), r = evaluate(e.r, env); if (isU(l) || isU(r)) return UNK;
        switch (e.op) { case '==': return JSON.stringify(l) === JSON.stringify(r); case '!=': return JSON.stringify(l) !== JSON.stringify(r); case '<': return l < r; case '>': return l > r; case '<=': return l <= r; case '>=': return l >= r;
          case '+': return Number(l) + Number(r); case '-': return l - r; case '*': return l * r; case '/': return l / r; case '%': return l % r; }
        return null;
      }
      case 'forl': case 'form': {
        var coll = evaluate(e.f.coll, env); if (isU(coll)) return UNK;
        var entries = Array.isArray(coll) ? coll.map(function (v, i) { return [i, v]; }) : Object.keys(coll || {}).sort().map(function (k) { return [k, coll[k]]; });
        var outL = [], outM = {};
        entries.forEach(function (kv) {
          var sc = Object.create(env.scope); if (e.f.b) { sc[e.f.a] = kv[0]; sc[e.f.b] = kv[1]; } else sc[e.f.a] = kv[1];
          var en = Object.assign({}, env, { scope: sc });
          if (e.cond && !evaluate(e.cond, en)) return;
          if (e.k === 'forl') outL.push(evaluate(e.v, en));
          else { var kk = evaluate(e.ke, en), vv = evaluate(e.ve, en); if (e.grp) (outM[kk] = outM[kk] || []).push(vv); else { if (kk in outM) throw TFErr('Error: Duplicate object key\n\nTwo different items produced the key "' + kk + '" in this \'for\' expression. If duplicate keys are expected, use the ellipsis (...) after the value expression to enable grouping by key.'); outM[kk] = vv; } }
        });
        return e.k === 'forl' ? outL : outM;
      }
      case 'call': {
        if (e.fn === 'try') { for (var t = 0; t < e.args.length; t++) { try { var tv = evaluate(e.args[t], env); if (tv !== undefined) return tv; } catch (err) { if (!err.tf) throw err; } } throw TFErr('Error: Error in function call\n\nCall to function "try" failed: no expression succeeded.'); }
        if (e.fn === 'can') { try { evaluate(e.args[0], env); return true; } catch (err2) { if (!err2.tf) throw err2; return false; } }
        var args = e.args.map(function (a) { return evaluate(a, env); });
        if (e.expand) args = args.slice(0, -1).concat(args[args.length - 1]);
        if (e.fn === 'file' || e.fn === 'fileexists' || e.fn === 'templatefile') {
          var fp = normPath((env.moddir ? env.moddir + '/' : '') + String(args[0]).replace(/^\$\{path\.module\}\//, '')), txt = env.files ? env.files[fp] : undefined;
          if (e.fn === 'fileexists') return txt !== undefined;
          if (txt === undefined) throw TFErr('Error: Invalid function argument\n\n  on line ' + e.line + ':\n\nInvalid value for "path" parameter: no file exists at "' + args[0] + '".');
          if (e.fn === 'file') return txt;
          var tm = parseTemplate(txt, fp, 1), sc2 = Object.create(env.scope); Object.keys(args[1] || {}).forEach(function (k) { sc2[k] = args[1][k]; });
          return evaluate(tm, Object.assign({}, env, { scope: sc2, tmplOnly: true }));
        }
        if (!FN[e.fn]) throw TFErr('Error: Call to unknown function\n\n  on line ' + e.line + ':\n\nThere is no function named "' + e.fn + '".');
        if (args.some(hasU)) return UNK;
        return FN[e.fn].apply(null, args);
      }
      case 'ref': {
        if (env.scope && e.name in env.scope) return env.scope[e.name];
        if (env.tmplOnly) throw TFErr('Error: Invalid reference\n\nVariables may not be used here: "' + e.name + '" is not defined in the template variables.');
        if (env.noRefs) throw TFErr('Error: Variables not allowed');
        return env.resolve(e, []);
      }
      case 'get': case 'idx': {
        var chain = [], node = e;
        while (node.k === 'get' || node.k === 'idx') { chain.unshift(node); node = node.e; }
        var base;
        if (node.k === 'ref' && !(env.scope && node.name in env.scope) && env.resolve && !env.tmplOnly) {
          var r2 = env.resolve(node, chain); base = r2.value; chain = chain.slice(r2.used);
        } else base = evaluate(node, env);
        for (var c2 = 0; c2 < chain.length; c2++) {
          if (isU(base)) return UNK;
          var st = chain[c2], key = st.k === 'get' ? st.name : evaluate(st.i, env);
          if (isU(key)) return UNK;
          if (base === null || base === undefined) throw TFErr('Error: Attempt to get attribute from null value\n\nThis value is null, so it does not have any attributes.');
          if (Array.isArray(base) && st.k === 'get') throw TFErr('Error: Unsupported attribute\n\nCan\'t access attributes on a list of objects. Did you mean to access attribute "' + key + '" for a specific element of the list, or across all elements of the list?');
          if (!(key in Object(base))) { if (Array.isArray(base)) throw TFErr('Error: Invalid index\n\nThe given key does not identify an element in this collection value: the collection has ' + base.length + ' elements.'); throw TFErr(st.k === 'get' ? 'Error: Unsupported attribute\n\nThis object does not have an attribute named "' + key + '".' : 'Error: Invalid index\n\nThe given key does not identify an element in this collection value.'); }
          base = base[key];
        }
        return base;
      }
      case 'splat': { var b = evaluate(e.e, env); if (isU(b)) return UNK; if (b === null) return []; if (!Array.isArray(b)) b = Object.keys(b).map(function (k) { return b[k]; }); return b.map(function (x) { return e.rest.reduce(function (a, k) { return isU(a) ? UNK : a[k]; }, x); }); }
    }
    throw TFErr('Error: Unsupported expression');
  }

  /* ------------------------------------------------------------- provider simulation */
  var FORCE = { name: 1, bucket: 1, location: 1, region: 1, cidr_block: 1, availability_zone: 1, resource_group_name: 1, engine: 1, project: 1, dataset_id: 1, table_id: 1, account_tier: 0, vpc_id: 1, function_name: 1, filename: 1, content: 1, byte_length: 1, length: 1, keepers: 1, catalog_name: 1, storage_account_name: 1, database_name: 1 };
  function svc(type) { var p = type.split('_'); return p[1] || 'svc'; }
  function computed(type, a, addr, ws) {
    var o = {}, nm = a.bucket || a.name || a.function_name || a.cluster_identifier || a.role || addr.split('.').pop().replace(/\W/g, '');
    if (/^aws_/.test(type)) {
      o.id = type === 'aws_s3_bucket' ? a.bucket : (/^aws_(vpc|subnet|security_group|instance|internet_gateway|route_table|nat_gateway)$/.test(type) ? ({ vpc: 'vpc-', subnet: 'subnet-', security_group: 'sg-', instance: 'i-', internet_gateway: 'igw-', route_table: 'rtb-', nat_gateway: 'nat-' }[type.slice(4)]) + hex(17, addr + ws) : (a.bucket && /^aws_s3_bucket_/.test(type) ? a.bucket : nm || hex(10, addr)));
      if (type === 'aws_s3_bucket') { o.arn = 'arn:aws:s3:::' + a.bucket; o.bucket_domain_name = a.bucket + '.s3.amazonaws.com'; o.region = 'eu-west-2'; }
      else if (/^aws_iam_/.test(type)) o.arn = 'arn:aws:iam::' + ACCOUNT + ':' + type.replace('aws_iam_', '').replace('_policy_attachment', '').replace(/_/g, '-') + '/' + nm;
      else o.arn = 'arn:aws:' + svc(type) + ':eu-west-2:' + ACCOUNT + ':' + type.replace(/^aws_[a-z0-9]+_/, '').replace(/_/g, '-') + '/' + (nm || o.id);
      if (type === 'aws_instance') { o.private_ip = '10.0.1.' + (parseInt(hex(2, addr), 16) % 200 + 10); o.public_ip = '35.178.' + (parseInt(hex(2, addr + 'p'), 16) % 250) + '.' + (parseInt(hex(2, addr + 'q'), 16) % 250); }
      if (type === 'aws_db_instance') o.endpoint = nm + '.c' + hex(10, addr) + '.eu-west-2.rds.amazonaws.com:5432';
      if (type === 'aws_kms_key') { o.key_id = hex(8, addr) + '-' + hex(4, addr + 1) + '-' + hex(4, addr + 2) + '-' + hex(4, addr + 3) + '-' + hex(12, addr + 4); o.id = o.key_id; o.arn = 'arn:aws:kms:eu-west-2:' + ACCOUNT + ':key/' + o.key_id; }
    } else if (/^azurerm_/.test(type)) {
      var rg = a.resource_group_name || a.name;
      o.id = '/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/' + rg + (type === 'azurerm_resource_group' ? '' : '/providers/Microsoft.' + svc(type) + '/' + type.replace('azurerm_', '') + '/' + nm);
      if (type === 'azurerm_storage_account') { o.primary_dfs_endpoint = 'https://' + a.name + '.dfs.core.windows.net/'; o.primary_blob_endpoint = 'https://' + a.name + '.blob.core.windows.net/'; }
    } else if (/^google_/.test(type)) {
      o.id = 'projects/' + (a.project || 'wiselight-dev') + '/' + type.replace('google_', '').replace(/_/g, '-') + 's/' + (nm || a.dataset_id || a.account_id);
      if (type === 'google_storage_bucket') { o.url = 'gs://' + a.name; o.self_link = 'https://www.googleapis.com/storage/v1/b/' + a.name; }
      if (type === 'google_service_account') o.email = a.account_id + '@' + (a.project || 'wiselight-dev') + '.iam.gserviceaccount.com';
    } else if (type === 'random_id') { var h = hex((a.byte_length || 4) * 2, addr + ws + JSON.stringify(a.keepers || {})); o.hex = h; o.id = h; o.dec = String(parseInt(h.slice(0, 12), 16)); o.b64_url = h; }
    else if (type === 'random_string' || type === 'random_password') { var rs = hex(a.length || 16, addr + ws); if (a.upper === false || type === 'random_string') rs = rs.toLowerCase(); o.result = rs; o.id = type === 'random_password' ? 'none' : rs; }
    else if (type === 'random_pet') { var W1 = ['brave', 'calm', 'eager', 'gentle', 'jolly', 'lucky'], W2 = ['otter', 'falcon', 'panda', 'lynx', 'heron', 'koala']; o.id = W1[parseInt(hex(2, addr + ws), 16) % 6] + (a.separator || '-') + W2[parseInt(hex(2, addr + ws + 'x'), 16) % 6]; }
    else if (type === 'local_file') { o.id = hex(40, a.content); o.content_md5 = hex(32, 'md5' + a.content); }
    else if (type === 'null_resource' || type === 'terraform_data') o.id = String(parseInt(hex(8, addr + ws), 16));
    else o.id = hex(12, addr);
    return o;
  }
  function dataSource(type, a) {
    switch (type) {
      case 'aws_caller_identity': return { account_id: ACCOUNT, arn: 'arn:aws:iam::' + ACCOUNT + ':user/learner', user_id: 'AIDA' + hex(16, 'u').toUpperCase(), id: ACCOUNT };
      case 'aws_region': return { name: 'eu-west-2', id: 'eu-west-2', description: 'Europe (London)' };
      case 'aws_availability_zones': return { names: ['eu-west-2a', 'eu-west-2b', 'eu-west-2c'], id: 'eu-west-2' };
      case 'aws_iam_policy_document': {
        var sts = (a.statement || []).map(function (s) { var o = { Effect: s.effect || 'Allow' }; if (s.sid) o.Sid = s.sid; if (s.actions) o.Action = s.actions.length === 1 ? s.actions[0] : s.actions; if (s.resources) o.Resource = s.resources.length === 1 ? s.resources[0] : s.resources; if (s.principals) { o.Principal = {}; s.principals.forEach(function (p) { o.Principal[p.type] = p.identifiers.length === 1 ? p.identifiers[0] : p.identifiers; }); } return o; });
        var j = JSON.stringify({ Version: '2012-10-17', Statement: sts }, null, 2); return { json: j, id: hex(10, j) };
      }
      case 'aws_ami': return { id: 'ami-0' + hex(16, 'ami'), name: 'al2023-ami-2023.6.20261201.0-kernel-6.1-x86_64', architecture: 'x86_64' };
      case 'aws_vpc': return { id: 'vpc-0' + hex(16, 'defaultvpc'), cidr_block: '172.31.0.0/16' };
      case 'azurerm_client_config': return { tenant_id: '11111111-1111-1111-1111-111111111111', subscription_id: '00000000-0000-0000-0000-000000000000', object_id: '22222222-2222-2222-2222-222222222222', client_id: '33333333-3333-3333-3333-333333333333' };
      case 'azurerm_resource_group': return { name: a.name, location: 'uksouth', id: '/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/' + a.name };
      case 'google_project': return { project_id: a.project_id || 'wiselight-dev', number: '481516234200', name: 'WiseLight Dev' };
      case 'google_client_config': return { project: 'wiselight-dev', region: 'europe-west2' };
      case 'local_file': return null;
    }
    return { id: hex(12, type + JSON.stringify(a)) };
  }
  function providerOf(type) { var p = type.split('_')[0]; return p === 'terraform' ? 'terraform' : p; }
  var PROVIDERS = { aws: ['hashicorp/aws', '5.82.2'], azurerm: ['hashicorp/azurerm', '4.14.0'], google: ['hashicorp/google', '6.14.1'], random: ['hashicorp/random', '3.6.3'], local: ['hashicorp/local', '2.5.2'], null: ['hashicorp/null', '3.2.3'], databricks: ['databricks/databricks', '1.62.0'], kubernetes: ['hashicorp/kubernetes', '2.35.0'], helm: ['hashicorp/helm', '2.17.0'], snowflake: ['snowflake-labs/snowflake', '1.0.1'], tls: ['hashicorp/tls', '4.0.6'], archive: ['hashicorp/archive', '2.7.0'] };

  /* ------------------------------------------------------------- body evaluation (nested blocks) */
  function evalBody(body, env, skipNames) {
    var o = {};
    body.forEach(function (it) {
      if (skipNames && skipNames[it.k === 'attr' ? it.name : it.type]) return;
      if (it.k === 'attr') o[it.name] = evaluate(it.expr, env);
      else if (it.type === 'dynamic') {
        var lab = it.labels[0], fe = attrOf(it.body, 'for_each'), iter = attrOf(it.body, 'iterator'), content = blocksOf(it.body, 'content')[0];
        var coll = evaluate(fe.expr, env); var nm = iter ? iter.expr.name : lab; o[lab] = o[lab] || [];
        if (isU(coll)) { o[lab] = UNK; return; }
        var ents = Array.isArray(coll) ? coll.map(function (v, i) { return [i, v]; }) : Object.keys(coll).sort().map(function (k) { return [k, coll[k]]; });
        ents.forEach(function (kv) { var sc = Object.create(env.scope || {}); sc[nm] = { key: kv[0], value: kv[1] }; o[lab].push(evalBody(content.body, Object.assign({}, env, { scope: sc }))); });
      } else { (o[it.type] = o[it.type] || []).push(evalBody(it.body, env)); }
    });
    return o;
  }

  /* ------------------------------------------------------------- the planner */
  function Planner(files, opts) {
    this.files = files; this.opts = opts; this.mods = {}; this.instances = {}; this.order = []; this.deps = {}; this.dataVals = {}; this.outputs = {}; this.diags = []; this.validateOnly = !!opts.validateOnly;
  }
  Planner.prototype.mod = function (dir) { if (!(dir in this.mods)) this.mods[dir] = loadModule(this.files, dir); return this.mods[dir]; };
  Planner.prototype.run = function (rootVars) {
    this.root = { path: '', dir: '', varValues: rootVars, parent: null };
    this.walk(this.root);
  };
  Planner.prototype.walk = function (mi) {
    var self = this, mod = this.mod(mi.dir);
    if (!mod.files.length) throw TFErr(mi.path ? 'Error: Unreadable module directory\n\nUnable to evaluate directory symlink: lstat ' + mi.dir + ': no such file or directory' : 'Error: No configuration files\n\nApply requires configuration to be present. Applying without a configuration would mark everything for destruction, which is normally not what is desired.');
    mi.mod = mod; mi.cache = {}; mi.children = {};
    Object.keys(mod.modules).forEach(function (n) {
      var b = mod.modules[n], src = staticVal(attrOf(b.body, 'source') && attrOf(b.body, 'source').expr);
      if (!/^\.\.?\//.test(src || '')) { mi.children[n] = { remote: src, block: b }; return; }
      var dir = normPath((mi.dir ? mi.dir + '/' : '') + src);
      mi.children[n] = { path: (mi.path ? mi.path + '.' : '') + 'module.' + n, dir: dir, block: b, parent: mi, name: n };
    });
    // resources
    mod.resources.forEach(function (r) { self.expand(mi, r, 'managed'); });
    Object.keys(mi.children).forEach(function (n) { var c = mi.children[n]; if (!c.remote) { self.prepChild(mi, c); self.walk(c); } });
    Object.keys(mod.outputs).forEach(function (n) { self.outputOf(mi, n); });
  };
  Planner.prototype.prepChild = function (mi, c) {
    var self = this, cm = this.mod(c.dir), args = {};
    if (!cm.files.length) throw TFErr('Error: Unreadable module directory\n\n  on ' + c.block.file + ' line ' + c.block.line + ', in module "' + c.name + '":\n\nThe directory ' + c.dir + ' does not exist or cannot be read.');
    c.block.body.forEach(function (it) {
      if (it.k !== 'attr' || ['source', 'version', 'providers', 'depends_on', 'count', 'for_each'].indexOf(it.name) >= 0) return;
      if (!cm.variables[it.name]) throw TFErr('Error: Unsupported argument\n\n  on ' + c.block.file + ' line ' + it.line + ', in module "' + c.name + '":\n\nAn argument named "' + it.name + '" is not expected here.');
      args[it.name] = { expr: it.expr };
    });
    Object.keys(cm.variables).forEach(function (v) { if (!args[v] && !attrOf(cm.variables[v].body, 'default')) throw TFErr('Error: Missing required argument\n\n  on ' + c.block.file + ' line ' + c.block.line + ', in module "' + c.name + '":\n\nThe argument "' + v + '" is required, but no definition was found.'); });
    c.argExprs = args;
  };
  Planner.prototype.envFor = function (mi, scope, selfAddr) {
    var self = this;
    return { scope: scope || {}, files: this.files, moddir: mi.dir, resolve: function (node, chain) { return self.resolveRef(mi, node, chain, selfAddr); } };
  };
  Planner.prototype.varValue = function (mi, name, line) {
    var mod = mi.mod, vb = mod.variables[name];
    if (!vb) throw TFErr('Error: Reference to undeclared input variable\n\n  on ' + (mi.dir ? mi.dir + '/' : '') + 'configuration line ' + line + ':\n\nAn input variable with the name "' + name + '" has not been declared. This variable can be declared with a variable "' + name + '" {} block.');
    if ('v:' + name in mi.cache) return mi.cache['v:' + name];
    var t = typeStr(attrOf(vb.body, 'type') && attrOf(vb.body, 'type').expr), v;
    var defA = attrOf(vb.body, 'default');
    if (mi.parent) { var ae = mi.argExprs[name]; v = ae ? evaluate(ae.expr, this.envFor(mi.parent, {}, 'module:' + mi.path)) : (defA ? evaluate(defA.expr, { scope: {} }) : null); }
    else {
      if (name in mi.varValues) v = mi.varValues[name];
      else if (defA) v = evaluate(defA.expr, { scope: {} });
      else if (this.validateOnly) v = UNK;
      else throw TFErr('Error: No value for required variable\n\n  on ' + vb.file + ' line ' + vb.line + ':\n\nThe root module input variable "' + name + '" is not set, and has no default value. Use a -var or -var-file command line argument to provide a value for this variable.');
    }
    v = convert(v, t, name);
    var nul = attrOf(vb.body, 'nullable');
    blocksOf(vb.body, 'validation').forEach(function (vb2) {
      if (isU(v)) return;
      var sc = { var: {} }; sc.var[name] = v;
      var ok = evaluate(attrOf(vb2.body, 'condition').expr, { scope: { var: (function () { var o = {}; o[name] = v; return o; })() } });
      if (ok === false) { var em = evaluate(attrOf(vb2.body, 'error_message').expr, { scope: { var: (function () { var o = {}; o[name] = v; return o; })() } }); throw TFErr('Error: Invalid value for variable\n\n  on ' + vb.file + ' line ' + vb.line + ':\n\n' + em + '\n\nThis was checked by the validation rule at ' + vb.file + ':' + vb2.line + ',3-13.'); }
    });
    if (attrOf(vb.body, 'sensitive') && evaluate(attrOf(vb.body, 'sensitive').expr, { scope: {} })) this.sensitiveVals = (this.sensitiveVals || []).concat([v]);
    mi.cache['v:' + name] = v; return v;
  };
  Planner.prototype.localValue = function (mi, name) {
    if ('l:' + name in mi.cache) { if (mi.cache['l:' + name] === '__cycle') throw TFErr('Error: Cycle: local.' + name); return mi.cache['l:' + name]; }
    var a = mi.mod.locals.filter(function (x) { return x.name === name; })[0];
    if (!a) throw TFErr('Error: Reference to undeclared local value\n\nA local value with the name "' + name + '" has not been declared.');
    mi.cache['l:' + name] = '__cycle'; var v = evaluate(a.expr, this.envFor(mi)); mi.cache['l:' + name] = v; return v;
  };
  Planner.prototype.resolveRef = function (mi, node, chain, selfAddr) {
    var nm = node.name, g = function (i) { return chain[i] && chain[i].k === 'get' ? chain[i].name : null; };
    if (nm === 'var') { if (!g(0)) throw TFErr('Error: Invalid reference'); return { value: this.varValue(mi, g(0), node.line), used: 1 }; }
    if (nm === 'local') return { value: this.localValue(mi, g(0)), used: 1 };
    if (nm === 'path') return { value: { module: mi.dir || '.', root: '.', cwd: '.' }, used: 0 };
    if (nm === 'terraform') return { value: { workspace: this.opts.workspace }, used: 0 };
    if (nm === 'each' || nm === 'count' || nm === 'self') throw TFErr('Error: Reference to "' + nm + '" in context without ' + (nm === 'self' ? 'a provisioner' : nm === 'each' ? 'for_each' : 'count') + '\n\nThe "' + nm + '" object can be used only in "module" or "resource" blocks, and only if the "' + (nm === 'self' ? 'self' : nm === 'each' ? 'for_each' : 'count') + '" argument is set.');
    if (nm === 'module') {
      var c = mi.children[g(0)]; if (!c) throw TFErr('Error: Reference to undeclared module\n\nNo module call named "' + g(0) + '" is declared in ' + (mi.path || 'the root module') + '.');
      if (c.remote) return { value: UNK, used: chain.length };
      if (!c.mod) { this.prepChild(mi, c); c.mod = this.mod(c.dir); c.cache = c.cache || {}; c.children = c.children || {}; }
      if (!g(1)) { var all = {}, self2 = this; Object.keys(c.mod.outputs).forEach(function (o) { all[o] = self2.outputOf(c, o); }); return { value: all, used: 1 }; }
      if (!c.mod.outputs[g(1)]) throw TFErr('Error: Unsupported attribute\n\nThis object does not have an attribute named "' + g(1) + '".');
      this.noteDep(selfAddr, 'module:' + c.path);
      return { value: this.outputOf(c, g(1)), used: 2 };
    }
    if (nm === 'data') {
      var dt = g(0), dn = g(1), db = mi.mod.data.filter(function (r) { return r.labels[0] === dt && r.labels[1] === dn; })[0];
      if (!db) throw TFErr('Error: Reference to undeclared resource\n\nA data resource "' + dt + '" "' + dn + '" has not been declared in ' + (mi.path || 'the root module') + '.');
      var key = (mi.path ? mi.path + '.' : '') + 'data.' + dt + '.' + dn;
      if (!(key in this.dataVals)) { var a = evalBody(db.body, this.envFor(mi)); this.dataVals[key] = hasU(a) ? UNK : dataSource(dt, a); }
      return { value: this.dataVals[key], used: 2 };
    }
    var rb = mi.mod.resources.filter(function (r) { return r.labels[0] === nm && r.labels[1] === g(0); })[0];
    if (!rb) {
      if (g(0) && /_/.test(nm)) throw TFErr('Error: Reference to undeclared resource\n\n  on line ' + node.line + ':\n\nA managed resource "' + nm + '" "' + g(0) + '" has not been declared in ' + (mi.path || 'the root module') + '.');
      throw TFErr('Error: Invalid reference\n\n  on line ' + node.line + ':\n\nA reference to a resource type must be followed by at least one attribute access, specifying the resource name.');
    }
    var res = this.expand(mi, rb, 'managed');
    this.noteDep(selfAddr, res.addr);
    return { value: res.value(), used: 1 };
  };
  Planner.prototype.noteDep = function (from, to) { if (!from || from === to) return; (this.deps[from] = this.deps[from] || {})[to] = 1; };
  Planner.prototype.expand = function (mi, rb, mode) {
    var self = this, addr = (mi.path ? mi.path + '.' : '') + rb.labels[0] + '.' + rb.labels[1];
    if (this.instances[addr]) { if (this.instances[addr].busy) throw TFErr('Error: Cycle: ' + addr); return this.instances[addr]; }
    var R = { addr: addr, type: rb.labels[0], name: rb.labels[1], block: rb, mi: mi, insts: {}, busy: true };
    this.instances[addr] = R;
    var env = this.envFor(mi, {}, addr), cnt = attrOf(rb.body, 'count'), fe = attrOf(rb.body, 'for_each');
    var lc = blocksOf(rb.body, 'lifecycle')[0];
    R.lifecycle = lc ? evalBody(lc.body.filter(function (x) { return x.name !== 'ignore_changes' && x.name !== 'replace_triggered_by'; }), { scope: {} }) : {};
    if (lc && attrOf(lc.body, 'ignore_changes')) { var ic = attrOf(lc.body, 'ignore_changes').expr; R.lifecycle.ignore_changes = ic.k === 'ref' && ic.name === 'all' ? ['*'] : (ic.items || []).map(function (x) { return refPath(x); }); }
    var keys;
    if (cnt) { var n = evaluate(cnt.expr, env); if (isU(n)) throw TFErr('Error: Invalid count argument\n\n  on ' + rb.file + ' line ' + cnt.line + ', in resource "' + R.type + '" "' + R.name + '":\n\nThe "count" value depends on resource attributes that cannot be determined until apply, so Terraform cannot predict how many instances will be created.'); keys = []; for (var i = 0; i < n; i++) keys.push(i); R.mode = 'count'; }
    else if (fe) {
      var c = evaluate(fe.expr, env);
      if (isU(c) || hasU(Array.isArray(c) ? c : Object.keys(c || {}))) throw TFErr('Error: Invalid for_each argument\n\n  on ' + rb.file + ' line ' + fe.line + ', in resource "' + R.type + '" "' + R.name + '":\n\nThe "for_each" map includes keys derived from resource attributes that cannot be determined until apply, and so Terraform cannot determine the full set of keys that will identify the instances of this resource.');
      if (Array.isArray(c)) { if (c.some(function (x) { return typeof x !== 'string'; })) throw TFErr('Error: Invalid for_each argument\n\n  on ' + rb.file + ' line ' + fe.line + ', in resource "' + R.type + '" "' + R.name + '":\n\nThe given "for_each" argument value is unsuitable: the "for_each" argument must be a map, or set of strings, and you have provided a value of type tuple.'); var m = {}; c.forEach(function (x) { m[x] = x; }); c = m; }
      R.feMap = c; keys = Object.keys(c).sort(); R.mode = 'for_each';
    } else { keys = [null]; R.mode = 'single'; }
    keys.forEach(function (k) {
      var sc = {}; if (R.mode === 'count') sc.count = { index: k }; if (R.mode === 'for_each') sc.each = { key: k, value: R.feMap[k] };
      var ia = addr + (k === null ? '' : (typeof k === 'number' ? '[' + k + ']' : '["' + k + '"]'));
      var cfg = evalBody(rb.body, self.envFor(mi, sc, addr), { count: 1, for_each: 1, lifecycle: 1, depends_on: 1, provider: 1, provisioner: 1, connection: 1 });
      R.insts[ia] = { addr: ia, key: k, cfg: cfg };
    });
    var dep = attrOf(rb.body, 'depends_on'); if (dep) dep.expr.items.forEach(function (x) { var p = refPath(x); if (p) { var parts = p.split('.'); if (parts[0] === 'module') self.noteDep(addr, 'module:' + (mi.path ? mi.path + '.' : '') + 'module.' + parts[1]); else self.noteDep(addr, (mi.path ? mi.path + '.' : '') + parts[0] + '.' + parts[1]); } });
    R.busy = false;
    R.value = function () {
      var vals = {}; Object.keys(R.insts).forEach(function (ia) { vals[ia] = self.instValue(R.insts[ia], R); });
      if (R.mode === 'single') return vals[addr];
      if (R.mode === 'count') return Object.keys(R.insts).map(function (ia) { return vals[ia]; });
      var o = {}; Object.keys(R.insts).forEach(function (ia) { o[R.insts[ia].key] = vals[ia]; }); return o;
    };
    this.order.push(addr);
    return R;
  };
  Planner.prototype.instValue = function (inst, R) {
    var applied = this.opts.applied && this.opts.applied[inst.addr];
    if (applied) return applied;
    var prior = this.opts.prior[inst.addr], cfg = inst.cfg, comp = computed(R.type, cfg, inst.addr, this.opts.workspace);
    var v = Object.assign({}, cfg);
    var unchanged = prior && !this.isReplace(R, prior, cfg);
    Object.keys(comp).forEach(function (k) { if (!(k in cfg)) v[k] = unchanged && k in prior ? prior[k] : (hasU(cfg) ? UNK : UNK); });
    if (R.type === 'random_id' || R.type === 'random_string' || R.type === 'random_pet' || R.type === 'local_file') Object.keys(comp).forEach(function (k) { if (!(k in cfg)) v[k] = unchanged && prior ? prior[k] : (hasU(cfg) ? UNK : UNK); });
    return v;
  };
  Planner.prototype.isReplace = function (R, prior, cfg) {
    var ign = (R.lifecycle.ignore_changes || []);
    return Object.keys(cfg).some(function (k) { if (ign.indexOf(k) >= 0 || ign.indexOf('*') >= 0) return false; return (FORCE[k] || (R.type === 'random_id' && k === 'keepers')) && !isU(cfg[k]) && JSON.stringify(prior[k]) !== JSON.stringify(cfg[k]); });
  };
  Planner.prototype.outputOf = function (mi, name) {
    var key = (mi.path ? mi.path + '.' : '') + 'output.' + name;
    if (key in this.outputs) return this.outputs[key].value;
    var ob = mi.mod.outputs[name], va = attrOf(ob.body, 'value'), sens = attrOf(ob.body, 'sensitive');
    var v = evaluate(va.expr, this.envFor(mi, {}, 'module:' + (mi.path || '')));
    var isSens = sens ? !!evaluate(sens.expr, { scope: {} }) : false;
    if (!isSens && this.sensitiveVals && this.sensitiveVals.length && !mi.parent) { var js = JSON.stringify(v); if (this.sensitiveVals.some(function (s) { return s !== '' && js.indexOf(JSON.stringify(s).slice(1, -1)) >= 0; })) throw TFErr('Error: Output refers to sensitive values\n\n  on ' + ob.file + ' line ' + ob.line + ':\n\nTo reduce the risk of accidentally exporting sensitive data that was intended to be only internal, Terraform requires that any root module output containing sensitive data be explicitly marked as sensitive, to confirm your intent.\n\nIf you do intend to export this data, annotate the output value as sensitive by adding the following argument:\n    sensitive = true'); }
    this.outputs[key] = { value: v, sensitive: isSens, root: !mi.parent, name: name };
    return v;
  };

  /* ------------------------------------------------------------- rendering */
  function q(v) { return JSON.stringify(v); }
  function render(v, ind) {
    if (isU(v)) return '(known after apply)';
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'string') { if (v.indexOf('\n') >= 0 && v.length > 0) return '<<-EOT\n' + v.replace(/\n$/, '').split('\n').map(function (l) { return ind + '        ' + l; }).join('\n') + '\n' + ind + '    EOT'; return q(v); }
    if (typeof v !== 'object') return String(v);
    if (Array.isArray(v)) { if (!v.length) return '[]'; return '[\n' + v.map(function (x) { return ind + '      ' + render(x, ind + '    ') + ','; }).join('\n') + '\n' + ind + '    ]'; }
    var ks = Object.keys(v).sort(); if (!ks.length) return '{}';
    var w = Math.max.apply(null, ks.map(function (k) { return q(k).length; }));
    return '{\n' + ks.map(function (k) { return ind + '      ' + U.pad(q(k), w) + ' = ' + render(v[k], ind + '    '); }).join('\n') + '\n' + ind + '    }';
  }
  function renderOut(v, ind) {
    ind = ind || '';
    if (v && typeof v === 'object' && !isU(v)) {
      if (Array.isArray(v)) { if (!v.length) return '[]'; return '[\n' + v.map(function (x) { return ind + '  ' + renderOut(x, ind + '  ') + ','; }).join('\n') + '\n' + ind + ']'; }
      var ks = Object.keys(v).sort(); if (!ks.length) return '{}'; var w = Math.max.apply(null, ks.map(function (k) { return q(k).length; }));
      return '{\n' + ks.map(function (k) { return ind + '  ' + U.pad(q(k), w) + ' = ' + renderOut(v[k], ind + '  '); }).join('\n') + '\n' + ind + '}';
    }
    return render(v, ind);
  }
  function stateBody(vals) {
    var ks = Object.keys(vals || {}).filter(function (k) { return vals[k] !== null && vals[k] !== undefined && !isU(vals[k]); }).sort();
    var w = ks.length ? Math.max.apply(null, ks.map(function (k) { return k.length; })) : 0;
    return ks.map(function (k) { return '  ' + U.pad(k, w) + ' = ' + renderOut(vals[k], '  '); });
  }
  function isBlockList(v) { return Array.isArray(v) && v.length && v.every(function (x) { return x && typeof x === 'object' && !Array.isArray(x) && !isU(x); }); }
  function renderAttrs(obj, sym, ind, hideKeys) {
    var ks = Object.keys(obj).filter(function (k) { return obj[k] !== null && !(hideKeys && hideKeys[k]); }).sort(), simple = ks.filter(function (k) { return !isBlockList(obj[k]); }), blocks = ks.filter(function (k) { return isBlockList(obj[k]); });
    var w = simple.length ? Math.max.apply(null, simple.map(function (k) { return k.length; })) : 0, out = [];
    simple.forEach(function (k) { out.push(ind + sym + ' ' + U.pad(k, w) + ' = ' + renderSym(obj[k], sym, ind)); });
    blocks.forEach(function (k) { obj[k].forEach(function (b) { out.push(''); out.push(ind + sym + ' ' + k + ' {'); out = out.concat(renderAttrs(b, sym, ind + '    ')); out.push(ind + '  }'); }); });
    return out;
  }
  function renderSym(v, sym, ind) {
    if (v && typeof v === 'object' && !Array.isArray(v) && !isU(v)) { var ks = Object.keys(v).sort(); if (!ks.length) return '{}'; var w = Math.max.apply(null, ks.map(function (k) { return q(k).length; })); return '{\n' + ks.map(function (k) { return ind + '    ' + sym + ' ' + U.pad(q(k), w) + ' = ' + render(v[k], ind + '    '); }).join('\n') + '\n' + ind + '  }'; }
    if (Array.isArray(v) && v.length) return '[\n' + v.map(function (x) { return ind + '    ' + sym + ' ' + render(x, ind + '    ') + ','; }).join('\n') + '\n' + ind + '  ]';
    return render(v, ind);
  }
  function renderUpdate(prior, next, ind, ign, forceShow) {
    var ks = {}; Object.keys(prior).forEach(function (k) { ks[k] = 1; }); Object.keys(next).forEach(function (k) { ks[k] = 1; });
    var out = [], hidden = 0, keys = Object.keys(ks).sort(), w = Math.max.apply(null, keys.map(function (k) { return k.length; }).concat([2]));
    keys.forEach(function (k) {
      var a = prior[k], b = k in next ? next[k] : (k in prior && !isU(a) ? null : undefined);
      if (k === 'id' || k === 'arn' || k === 'name' || k === 'bucket') { if (JSON.stringify(a) === JSON.stringify(b) || !(k in next)) { if (k === 'id' || k === 'name' || k === 'bucket') out.push(ind + '    ' + U.pad(k, w) + ' = ' + render(a, ind)); else hidden++; return; } }
      if (!(k in next)) { hidden++; return; }
      if (JSON.stringify(a) === JSON.stringify(b)) { hidden++; return; }
      var forced = forceShow && forceShow[k] ? ' # forces replacement' : '';
      if (a === undefined || a === null) { out.push(ind + '  + ' + U.pad(k, w) + ' = ' + renderSym(b, '+', ind) + forced); return; }
      if (b === null) { out.push(ind + '  - ' + U.pad(k, w) + ' = ' + render(a, ind) + ' -> null' + forced); return; }
      if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b) && !isU(b)) {
        var mk = {}; Object.keys(a).forEach(function (x) { mk[x] = 1; }); Object.keys(b).forEach(function (x) { mk[x] = 1; });
        var ml = Object.keys(mk).sort(), mw = Math.max.apply(null, ml.map(function (x) { return q(x).length; })), lines = [], mh = 0;
        ml.forEach(function (x) { if (!(x in a)) lines.push(ind + '      + ' + U.pad(q(x), mw) + ' = ' + render(b[x], ind)); else if (!(x in b)) lines.push(ind + '      - ' + U.pad(q(x), mw) + ' = ' + render(a[x], ind) + ' -> null'); else if (JSON.stringify(a[x]) !== JSON.stringify(b[x])) lines.push(ind + '      ~ ' + U.pad(q(x), mw) + ' = ' + render(a[x], ind) + ' -> ' + render(b[x], ind)); else mh++; });
        if (mh) lines.push(ind + '        # (' + mh + ' unchanged element' + (mh > 1 ? 's' : '') + ' hidden)');
        out.push(ind + '  ~ ' + U.pad(k, w) + ' = {\n' + lines.join('\n') + '\n' + ind + '    }' + forced); return;
      }
      out.push(ind + '  ~ ' + U.pad(k, w) + ' = ' + render(a, ind) + ' -> ' + render(b, ind) + forced);
    });
    if (hidden) out.push(ind + '    # (' + hidden + ' unchanged attribute' + (hidden > 1 ? 's' : '') + ' hidden)');
    return out;
  }

  /* ------------------------------------------------------------- state */
  function statePath(ws, backend) { if (backend) return '.terraform/remote/' + (ws === 'default' ? '' : 'env:/' + ws + '/') + 'terraform.tfstate'; return ws === 'default' ? 'terraform.tfstate' : 'terraform.tfstate.d/' + ws + '/terraform.tfstate'; }
  async function readJSON(ctx, p) { try { return JSON.parse(await U.readText(ctx, p)); } catch (e) { return null; } }
  async function exists(ctx, p) { try { await U.readText(ctx, p); return true; } catch (e) { return false; } }
  function flatState(s) { var o = {}; if (!s) return o; (s.resources || []).forEach(function (r) { if (r.mode !== 'managed') return; var base = (r.module ? r.module + '.' : '') + r.type + '.' + r.name; r.instances.forEach(function (i) { var a = i.index_key === undefined ? base : base + (typeof i.index_key === 'number' ? '[' + i.index_key + ']' : '["' + i.index_key + '"]'); o[a] = i.attributes; }); }); return o; }
  function splitAddr(a) { var m = /^((?:module\.[\w-]+(?:\[[^\]]+\])?\.)*)([\w-]+)\.([\w-]+)(\[(?:"([^"]*)"|(\d+))\])?$/.exec(a); if (!m) return null; return { module: m[1] ? m[1].replace(/\.$/, '') : '', type: m[2], name: m[3], key: m[5] !== undefined ? m[5] : (m[6] !== undefined ? Number(m[6]) : undefined) }; }
  function buildState(flat, outputs, prev, deps) {
    var res = {}, order = [];
    Object.keys(flat).forEach(function (a) { var p = splitAddr(a), k = (p.module ? p.module + '.' : '') + p.type + '.' + p.name; if (!res[k]) { res[k] = { module: p.module || undefined, mode: 'managed', type: p.type, name: p.name, provider: 'provider["registry.terraform.io/' + (PROVIDERS[providerOf(p.type)] || ['hashicorp/' + providerOf(p.type)])[0] + '"]' + '', instances: [] }; order.push(k); } var inst = { schema_version: 0, attributes: flat[a] }; if (p.key !== undefined) inst.index_key = p.key; var dd = deps && deps[k] ? Object.keys(deps[k]).filter(function (x) { return x.indexOf('module:') !== 0; }) : []; if (dd.length) inst.dependencies = dd; res[k].instances.push(inst); });
    order.sort();
    var outs = {}; Object.keys(outputs || {}).forEach(function (n) { outs[n] = { value: outputs[n].value, type: Array.isArray(outputs[n].value) ? 'tuple' : typeof outputs[n].value === 'object' && outputs[n].value !== null ? 'object' : typeof outputs[n].value }; if (outputs[n].sensitive) outs[n].sensitive = true; });
    return { version: 4, terraform_version: TFV, serial: ((prev && prev.serial) || 0) + 1, lineage: (prev && prev.lineage) || hex(8, 'lin') + '-' + hex(4, 'a') + '-' + hex(4, 'b') + '-' + hex(4, 'c') + '-' + hex(12, 'd'), outputs: outs, resources: order.map(function (k) { var r = res[k]; if (!r.module) delete r.module; return r; }), check_results: null };
  }

  /* ------------------------------------------------------------- CLI */
  function parseArgs(args) {
    var o = { _: [], vars: [], varFiles: [], targets: [], replace: [] };
    for (var i = 0; i < args.length; i++) {
      var a = args[i], m = /^-{1,2}([\w-]+)(?:=(.*))?$/.exec(a);
      if (!m || /^-\d/.test(a)) { o._.push(a); continue; }
      var k = m[1], v = m[2];
      var needs = ['var', 'var-file', 'target', 'out', 'replace', 'state', 'lock-timeout', 'chdir', 'backend-config', 'parallelism', 'json-x'];
      if (v === undefined && needs.indexOf(k) >= 0) v = args[++i];
      if (k === 'var') o.vars.push(v); else if (k === 'var-file') o.varFiles.push(v); else if (k === 'target') o.targets.push(v); else if (k === 'replace') o.replace.push(v); else o[k] = v === undefined ? true : v;
    }
    return o;
  }
  function envOf(ctx) { var e = ctx.env; if (!e) return {}; if (typeof e.get === 'function' && typeof e.forEach === 'function') { var o = {}; e.forEach(function (v, k) { o[k] = v; }); return o; } return e; }
  async function collectVars(ctx, files, o) {
    var vals = {}, src = {};
    var env = envOf(ctx); Object.keys(env).forEach(function (k) { if (k.indexOf('TF_VAR_') === 0) { vals[k.slice(7)] = parseCliValue(env[k]); src[k.slice(7)] = 'environment variable ' + k; } });
    function applyFile(name, text) { parseHCL(text, name).forEach(function (it) { if (it.k !== 'attr') throw TFErr('Error: Unexpected "' + it.type + '" block\n\n  on ' + name + ' line ' + it.line + ':\n\nBlocks are not allowed here.'); vals[it.name] = evaluate(it.expr, { scope: {}, noRefs: true }); src[it.name] = name; }); }
    if (files['terraform.tfvars'] !== undefined) applyFile('terraform.tfvars', files['terraform.tfvars']);
    if (files['terraform.tfvars.json'] !== undefined) { var j = JSON.parse(files['terraform.tfvars.json']); Object.keys(j).forEach(function (k) { vals[k] = j[k]; src[k] = 'terraform.tfvars.json'; }); }
    Object.keys(files).filter(function (f) { return /^[^/]+\.auto\.tfvars$/.test(f); }).sort().forEach(function (f) { applyFile(f, files[f]); });
    for (var i = 0; i < o.varFiles.length; i++) { var vf = normPath(o.varFiles[i]); if (files[vf] === undefined) throw TFErr('Error: Failed to read variables file\n\nGiven variables file ' + o.varFiles[i] + ' does not exist.'); applyFile(o.varFiles[i], files[vf]); }
    o.vars.forEach(function (s) { var eq = s.indexOf('='); if (eq < 0) throw TFErr('Error: Invalid -var option\n\nThe given -var option "' + s + '" is not correctly specified. Must be a variable name and value separated by an equals sign, like -var="key=value".'); var k = s.slice(0, eq).trim(); vals[k] = parseCliValue(s.slice(eq + 1)); src[k] = '-var'; });
    return { vals: vals, src: src };
  }
  async function wsName(ctx) { try { return (await U.readText(ctx, '.terraform/environment')).trim() || 'default'; } catch (e) { return 'default'; } }
  function backendOf(rootMod) { var b = null; rootMod.terraform.forEach(function (t) { blocksOf(t.body, 'backend').forEach(function (bb) { b = { type: bb.labels[0], cfg: evalBody(bb.body, { scope: {}, noRefs: true }) }; }); }); return b; }
  function reqProviders(files) {
    var need = {}, mods = {};
    Object.keys(files).forEach(function (f) { if (!/\.tf$/.test(f)) return; var dir = f.indexOf('/') >= 0 ? f.slice(0, f.lastIndexOf('/')) : ''; mods[dir] = 1; });
    Object.keys(mods).forEach(function (dir) { var m; try { m = loadModule(files, dir); } catch (e) { throw e; } m.resources.concat(m.data).forEach(function (r) { var p = providerOf(r.labels[0]); if (p !== 'terraform') need[p] = 1; }); m.providers.forEach(function (p) { need[p.labels[0]] = 1; }); m.terraform.forEach(function (t) { blocksOf(t.body, 'required_providers').forEach(function (rp) { rp.body.forEach(function (a) { if (a.k === 'attr') { need[a.name] = staticVal(a.expr); } }); }); }); });
    return need;
  }
  async function checkLock(ctx, op) {
    var li = await readJSON(ctx, '.terraform.tfstate.lock.info');
    if (!li) return null;
    return U.fail('\u2577\n\u2502 Error: Error acquiring the state lock\n\u2502\n\u2502 Error message: ' + (li.Backend === 's3' ? 'operation error DynamoDB: PutItem, ConditionalCheckFailedException: The conditional request failed' : 'resource temporarily unavailable') + '\n\u2502 Lock Info:\n\u2502   ID:        ' + li.ID + '\n\u2502   Path:      ' + (li.Path || 'terraform.tfstate') + '\n\u2502   Operation: ' + (li.Operation || 'OperationTypeApply') + '\n\u2502   Who:       ' + (li.Who || 'teammate@ci-runner') + '\n\u2502   Version:   ' + (li.Version || TFV) + '\n\u2502   Created:   ' + (li.Created || '2026-12-28 08:57:12.000000000 +0000 UTC') + '\n\u2502   Info:      ' + (li.Info || '') + '\n\u2502\n\u2502 Terraform acquires a state lock to protect the state from being written\n\u2502 by multiple users at the same time. Please resolve the issue above and try\n\u2502 again. For most commands, you can disable locking with the "-lock=false"\n\u2502 flag, but this is not recommended.\n\u2575', 1);
  }
  function box(msg) { var lines = msg.replace(/\n+$/, '').split('\n'); return '\u2577\n' + lines.map(function (l) { return '\u2502 ' + l; }).join('\n').replace(/ +$/gm, '') + '\n\u2575'; }
  function errOut(e) { if (e && e.tf) return U.fail(box(e.message), 1); return U.fail(box('Error: internal simulator error: ' + (e && e.message)), 1); }

  async function prepare(ctx, o, need) {
    var files = await loadFiles(ctx);
    var tfs = Object.keys(files).filter(function (f) { return /\.tf$/.test(f) && f.indexOf('/') < 0; });
    if (!tfs.length) throw TFErr('Error: No configuration files\n\n' + (need === 'plan' ? 'Plan' : 'Apply') + ' requires configuration to be present. Planning without a configuration would mark everything for destruction, which is normally not what is desired. If you would like to destroy everything, run plan with the -destroy option. Otherwise, create a Terraform configuration file (.tf file) and try again.');
    var rootMod = loadModule(files, '');
    var lockTxt = files['.terraform.lock.hcl'];
    var installed = await readJSON(ctx, '.terraform/modules/modules.json');
    var initRecord = await readJSON(ctx, '.terraform/wl-init.json');
    var provs = reqProviders(files), missing = Object.keys(provs).filter(function (p) { return !lockTxt || lockTxt.indexOf('"registry.terraform.io/' + ((PROVIDERS[p] || ['hashicorp/' + p])[0]) + '"') < 0; });
    if (missing.length) throw TFErr('Error: Inconsistent dependency lock file\n\nThe following dependency selections recorded in the lock file are inconsistent with the current configuration:\n' + missing.map(function (p) { return '  - provider registry.terraform.io/' + (PROVIDERS[p] || ['hashicorp/' + p])[0] + ': required by this configuration but no version is selected'; }).join('\n') + '\n\nTo make the initial dependency selections that will initialize the dependency lock file, run:\n  terraform init');
    var mods = allModuleCalls(files, rootMod, '');
    var known = (installed && installed.Modules || []).map(function (m) { return m.Key + '|' + m.Source; });
    for (var i = 0; i < mods.length; i++) if (known.indexOf(mods[i].key + '|' + mods[i].source) < 0) throw TFErr('Error: Module not installed\n\n  on ' + mods[i].file + ' line ' + mods[i].line + ':\n\nThis module is not yet installed. Run "terraform init" to install all modules required by this configuration.');
    var be = backendOf(rootMod), beSig = be ? JSON.stringify(be) : 'local';
    if (initRecord && initRecord.backend !== beSig) throw TFErr('Error: Backend initialization required, please run "terraform init"\n\nReason: ' + (be ? 'Unsetting the previously set backend "local"' : 'Unsetting the previously set backend "' + JSON.parse(initRecord.backend).type + '"') + '\n\nThe "backend" is the interface that Terraform uses to store state,\nperform operations, etc. If this message is showing up, it means that the\nTerraform configuration you\'re using is using a custom configuration for\nthe Terraform backend.\n\nChanges to backend configurations require reinitialization. This allows\nTerraform to set up the new configuration, copy existing state, etc. Please run\n"terraform init" with either the "-reconfigure" or "-migrate-state" flags to\nuse the current configuration.');
    var ws = await wsName(ctx), sp = statePath(ws, be);
    var state = await readJSON(ctx, sp);
    return { files: files, rootMod: rootMod, ws: ws, sp: sp, state: state, backend: be };
  }
  function allModuleCalls(files, mod, path, out) {
    out = out || [];
    Object.keys(mod.modules).forEach(function (n) { var b = mod.modules[n], src = staticVal(attrOf(b.body, 'source').expr), key = (path ? path + '.' : '') + n; out.push({ key: key, source: src, file: b.file, line: b.line }); if (/^\.\.?\//.test(src)) { var d = normPath((mod.dir ? mod.dir + '/' : '') + src); var cm = loadModule(files, d); if (cm.files.length) allModuleCalls(files, cm, key, out); } });
    return out;
  }

  function computePlan(P, prior, o, destroy) {
    var actions = [], self = P;
    var moved = [];
    function collectMoved(mi) { (mi.mod.moved || []).forEach(function (mb) { var f = (mi.path ? mi.path + '.' : '') + refPath(attrOf(mb.body, 'from').expr), t = (mi.path ? mi.path + '.' : '') + refPath(attrOf(mb.body, 'to').expr); moved.push([f, t]); }); Object.keys(mi.children || {}).forEach(function (n) { if (mi.children[n].mod) collectMoved(mi.children[n]); }); }
    collectMoved(P.root);
    var movedNote = [];
    moved.forEach(function (mv) { Object.keys(prior).forEach(function (a) { if (a === mv[0] || a.indexOf(mv[0] + '[') === 0 || a.indexOf(mv[0] + '.') === 0) { var na = mv[1] + a.slice(mv[0].length); if (!prior[na]) { prior[na] = prior[a]; delete prior[a]; movedNote.push([a, na]); } } }); });
    var wanted = {};
    if (!destroy) Object.keys(P.instances).forEach(function (ra) { var R = P.instances[ra]; Object.keys(R.insts).forEach(function (ia) { wanted[ia] = { R: R, inst: R.insts[ia] }; }); });
    var forceRep = {}; (o.replace || []).forEach(function (a) { forceRep[a] = 1; });
    Object.keys(wanted).forEach(function (ia) {
      var w = wanted[ia], R = w.R, cfg = w.inst.cfg, pr = prior[ia];
      var next = P.instValue(w.inst, R);
      if (!pr) { actions.push({ addr: ia, act: 'create', R: R, next: next }); return; }
      var ign = R.lifecycle.ignore_changes || [];
      var changed = Object.keys(cfg).filter(function (k) { if (ign.indexOf('*') >= 0 || ign.indexOf(k) >= 0) return false; return JSON.stringify(pr[k]) !== JSON.stringify(cfg[k]); });
      Object.keys(pr).forEach(function (k) { if (!(k in cfg) && !(k in computed(R.type, cfg, ia, o.workspace)) && pr[k] !== null && ign.indexOf(k) < 0 && ign.indexOf('*') < 0) changed.push(k); });
      var rep = forceRep[ia] || P.isReplace(R, pr, cfg);
      if (rep) { var fs2 = {}; changed.forEach(function (k) { if (FORCE[k] || forceRep[ia]) fs2[k] = 1; }); actions.push({ addr: ia, act: R.lifecycle.create_before_destroy ? 'cbd' : 'replace', R: R, prior: pr, next: next, forced: fs2, why: forceRep[ia] ? 'replace' : 'force' }); return; }
      if (changed.length) { var nx = Object.assign({}, pr, next); Object.keys(pr).forEach(function (k) { if (!(k in cfg) && !(k in computed(R.type, cfg, ia, o.workspace))) nx[k] = null; }); actions.push({ addr: ia, act: 'update', R: R, prior: pr, next: nx }); return; }
      actions.push({ addr: ia, act: 'noop', R: R, prior: pr, next: pr });
    });
    Object.keys(prior).forEach(function (ia) { if (!wanted[ia]) { var p = splitAddr(ia), ra = (p.module ? p.module + '.' : '') + p.type + '.' + p.name; actions.push({ addr: ia, act: 'delete', prior: prior[ia], R: P.instances[ra] || null, type: p.type, name: p.name, reason: destroy ? '' : (P.instances[ra] ? (p.key !== undefined ? 'its key ' + (typeof p.key === 'number' ? '[' + p.key + ']' : '["' + p.key + '"]') + ' is not in ' + (P.instances[ra].mode === 'count' ? 'count' : 'for_each') : 'it is no longer in configuration') : (p.module && !moduleExists(P, p.module) ? 'its containing module is not in configuration' : 'its resource block was removed from the configuration')) }); } });
    if (o.targets && o.targets.length) actions = actions.filter(function (a) { return o.targets.some(function (t) { return a.addr === t || a.addr.indexOf(t + '[') === 0 || a.addr.indexOf(t + '.') === 0; }); });
    actions.forEach(function (a) { var pd = a.R && a.R.lifecycle.prevent_destroy; if (pd && (a.act === 'delete' || a.act === 'replace' || a.act === 'cbd')) throw TFErr('Error: Instance cannot be destroyed\n\n  on ' + a.R.block.file + ' line ' + a.R.block.line + ':\n   ' + a.R.block.line + ': resource "' + a.R.type + '" "' + a.R.name + '" {\n\nResource ' + a.addr + ' has lifecycle.prevent_destroy set, but the plan calls for this resource to be destroyed. To avoid this error and continue with the plan, either disable lifecycle.prevent_destroy or reduce the scope of the plan using the -target option.'); });
    return { actions: actions, moved: movedNote };
  }
  function moduleExists(P, path) { var found = false; (function f(mi) { if (mi.path === path) found = true; Object.keys(mi.children || {}).forEach(function (n) { if (mi.children[n].mod) f(mi.children[n]); }); })(P.root); return found; }
  function tq(a) { var p = splitAddr(a); return { type: p.type, name: p.name }; }
  function renderPlan(plan, outputsChange, opts) {
    var acts = plan.actions.filter(function (a) { return a.act !== 'noop'; }), out = [];
    var sym = { create: '+', update: '~', delete: '-', replace: '-/+', cbd: '+/-' };
    plan.moved.forEach(function (m) { out.push('  # ' + m[0] + ' has moved to ' + m[1]); var pr = plan.actions.filter(function (a) { return a.addr === m[1]; })[0]; if (pr && pr.act === 'noop') { var t = tq(m[1]); out.push('    resource "' + t.type + '" "' + t.name + '" {'); out.push('        id     = ' + q(pr.prior.id)); out.push('        # (' + Math.max(0, Object.keys(pr.prior).length - 1) + ' unchanged attributes hidden)'); out.push('    }'); out.push(''); } });
    if (!acts.length && !outputsChange.length) {
      if (plan.moved.length) { out.push('Plan: 0 to add, 0 to change, 0 to destroy.'); return out.join('\n'); }
      return (opts.destroy ? 'No changes. No objects need to be destroyed.\n\nEither you have not created any objects yet or the existing objects were\nalready deleted outside of Terraform.' : 'No changes. Your infrastructure matches the configuration.\n\nTerraform has compared your real infrastructure against your configuration\nand found no differences, so no changes are needed.');
    }
    var used = {}; acts.forEach(function (a) { used[a.act] = 1; });
    var head = ['Terraform used the selected providers to generate the following execution', 'plan. Resource actions are indicated with the following symbols:'];
    if (used.create) head.push('  + create'); if (used.update) head.push('  ~ update in-place'); if (used.delete) head.push('  - destroy'); if (used.replace) head.push('-/+ destroy and then create replacement'); if (used.cbd) head.push('+/- create replacement and then destroy');
    var body = [];
    if (acts.length) { body.push(''); body.push('Terraform will perform the following actions:'); body.push(''); }
    acts.forEach(function (a) {
      var t = tq(a.addr), hdr = '  # ' + a.addr;
      if (a.act === 'create') { body.push(hdr + ' will be created'); body.push('  + resource "' + t.type + '" "' + t.name + '" {'); body = body.concat(renderAttrs(a.next, '+', '      ')); body.push('    }'); }
      else if (a.act === 'update') { body.push(hdr + ' will be updated in-place'); body.push('  ~ resource "' + t.type + '" "' + t.name + '" {'); body = body.concat(renderUpdate(a.prior, a.next, '    ', [])); body.push('    }'); }
      else if (a.act === 'delete') { body.push(hdr + ' will be destroyed'); if (a.reason) body.push('  # (because ' + a.reason + ')'); body.push('  - resource "' + t.type + '" "' + t.name + '" {'); body = body.concat(renderAttrs(a.prior, '-', '      ')); body.push('    }'); }
      else { body.push(hdr + (a.why === 'replace' ? ' will be replaced, as requested' : ' must be replaced')); body.push((a.act === 'cbd' ? '+/-' : '-/+') + ' resource "' + t.type + '" "' + t.name + '" {'); body = body.concat(renderUpdate(a.prior, a.next, '    ', [], a.forced)); body.push('    }'); }
      body.push('');
    });
    var add = acts.filter(function (a) { return a.act === 'create' || a.act === 'replace' || a.act === 'cbd'; }).length, chg = acts.filter(function (a) { return a.act === 'update'; }).length, del = acts.filter(function (a) { return a.act === 'delete' || a.act === 'replace' || a.act === 'cbd'; }).length;
    if (acts.length || true) body.push('Plan: ' + add + ' to add, ' + chg + ' to change, ' + del + ' to destroy.');
    if (outputsChange.length) { body.push(''); body.push('Changes to Outputs:'); var w = Math.max.apply(null, outputsChange.map(function (x) { return x.name.length; })); outputsChange.forEach(function (x) { body.push('  ' + x.sym + ' ' + U.pad(x.name, w) + ' = ' + (x.sensitive ? '(sensitive value)' : (x.sym === '-' ? renderOut(x.old, '    ') + ' -> null' : (x.sym === '~' ? renderOut(x.old, '    ') + ' -> ' : '') + renderOut(x.value, '    ')))); }); }
    return (out.length ? out.join('\n') + '\n' : '') + head.join('\n') + '\n' + body.join('\n');
  }
  function outputChanges(P, stateOuts, destroy) {
    var ch = [], roots = {};
    Object.keys(P.outputs).forEach(function (k) { var o = P.outputs[k]; if (o.root) roots[o.name] = o; });
    Object.keys(roots).sort().forEach(function (n) { var o = roots[n], old = stateOuts && stateOuts[n]; if (destroy) { if (old) ch.push({ name: n, sym: '-', old: old.value, sensitive: old.sensitive }); return; } if (!old) ch.push({ name: n, sym: '+', value: o.value, sensitive: o.sensitive }); else if (JSON.stringify(old.value) !== JSON.stringify(o.value)) ch.push({ name: n, sym: '~', old: old.value, value: o.value, sensitive: o.sensitive }); });
    if (!destroy) Object.keys(stateOuts || {}).forEach(function (n) { if (!roots[n]) ch.push({ name: n, sym: '-', old: stateOuts[n].value, sensitive: stateOuts[n].sensitive }); });
    return ch;
  }
  function topo(actions, deps) {
    var resOf = function (a) { var p = splitAddr(a); return (p.module ? p.module + '.' : '') + p.type + '.' + p.name; };
    var byRes = {}; actions.forEach(function (a) { (byRes[resOf(a.addr)] = byRes[resOf(a.addr)] || []).push(a); });
    var modDeps = function (r) { var out = {}, srcs = Object.keys(deps[r] || {}); var segs = r.split('.'), pref = ''; for (var si = 0; si + 1 < segs.length; si += 2) { if (segs[si] !== 'module') break; pref = (pref ? pref + '.' : '') + 'module.' + segs[si + 1]; srcs = srcs.concat(Object.keys(deps['module:' + pref] || {})); } srcs.forEach(function (d) { if (d.indexOf('module:') === 0) { var mp = d.slice(7); if (r.indexOf(mp + '.') === 0) return; Object.keys(byRes).forEach(function (x) { if (x.indexOf(mp + '.') === 0) out[x] = 1; }); } else out[d] = 1; }); var p = splitAddr(r + '.x'); return out; };
    var seen = {}, order = [];
    function visit(r, stack) { if (seen[r]) return; if (stack[r]) return; stack[r] = 1; Object.keys(modDeps(r)).forEach(function (d) { if (byRes[d]) visit(d, stack); }); seen[r] = 1; order.push(r); }
    Object.keys(byRes).sort().forEach(function (r) { visit(r, {}); });
    return order.map(function (r) { return byRes[r]; });
  }

  async function runPlan(ctx, o, mode) {
    var lk = await checkLock(ctx); if (lk && o.lock !== 'false') return lk;
    var pc; try { pc = await prepare(ctx, o, mode === 'plan' ? 'plan' : 'apply'); } catch (e) { return errOut(e); }
    var prior = flatState(pc.state), destroy = mode === 'destroy' || !!o.destroy, refreshOnly = !!o['refresh-only'];
    var P, plan, och, vars;
    var refreshLines = Object.keys(prior).sort().map(function (a) { return a + ': Refreshing state... [id=' + prior[a].id + ']'; });
    try {
      vars = await collectVars(ctx, pc.files, o);
      P = new Planner(pc.files, { prior: prior, workspace: pc.ws }); P.run(vars.vals);
      if (refreshOnly) {
        var lines = refreshLines.concat(['', 'No changes. Your infrastructure still matches the configuration.', '', 'Terraform has checked that the real remote objects still match the result of', 'your most recent changes, and found no differences.']);
        return U.ok(lines.join('\n').replace(/^\n/, '') + '\n' + (mode === 'apply' ? '\nApply complete! Resources: 0 added, 0 changed, 0 destroyed.\n' : ''));
      }
      plan = computePlan(P, Object.assign({}, prior), Object.assign({ workspace: pc.ws }, o), destroy);
      och = outputChanges(P, pc.state && pc.state.outputs, destroy);
    } catch (e) { return errOut(e); }
    var text = renderPlan(plan, och, { destroy: destroy });
    var pre = refreshLines.length ? refreshLines.join('\n') + '\n\n' : '';
    var acts = plan.actions.filter(function (a) { return a.act !== 'noop'; });
    if (mode === 'plan') {
      var tail = '';
      if (o.out) { await U.writeText(ctx, o.out, JSON.stringify({ wlPlan: 1, actions: acts.map(function (a) { return a.addr + ':' + a.act; }), vars: vars.vals, workspace: pc.ws, destroy: destroy, serial: pc.state ? pc.state.serial : 0 })); tail = '\n\n\u2500'.repeat(1) + '\u2500'.repeat(76) + '\n\nSaved the plan to: ' + o.out + '\n\nTo perform exactly these actions, run the following command to apply:\n    terraform apply "' + o.out + '"\n'; }
      else if (acts.length || och.length) tail = '\n\n' + '\u2500'.repeat(77) + '\n\nNote: You didn\'t use the -out option to save this plan, so Terraform can\'t\nguarantee to take exactly these actions if you run "terraform apply" now.\n';
      else tail = '\n';
      var code = 0; if (o['detailed-exitcode']) code = (acts.length || och.length) ? 2 : 0;
      return { stdout: pre + text + tail, stderr: '', exitCode: code };
    }
    // apply / destroy
    if (!acts.length && !och.length && !plan.moved.length) return U.ok(pre + text + '\n\n' + (destroy ? 'Destroy complete! Resources: 0 destroyed.' : 'Apply complete! Resources: 0 added, 0 changed, 0 destroyed.') + '\n');
    var approved = !!o['auto-approve'];
    if (!approved) {
      var ans = (U.stdinText(ctx) || '').trim();
      var prompt = '\n\n' + (destroy ? 'Do you really want to destroy all resources' + (pc.ws !== 'default' ? ' in workspace "' + pc.ws + '"' : '') + '?\n  Terraform will destroy all your managed infrastructure, as shown above.\n  There is no undo. Only \'yes\' will be accepted to confirm.' : 'Do you want to perform these actions' + (pc.ws !== 'default' ? ' in workspace "' + pc.ws + '"' : '') + '?\n  Terraform will perform the actions described above.\n  Only \'yes\' will be accepted to approve.') + '\n\n  Enter a value: ' + ans + '\n';
      if (ans !== 'yes') return U.fail(pre + text + prompt + '\n' + (destroy ? 'Destroy cancelled.' : 'Apply cancelled.'), 1);
      text += prompt;
    }
    var newFlat = Object.assign({}, prior), log = [], applied = {}, counts = { add: 0, chg: 0, del: 0 };
    plan.moved.forEach(function (m) { if (newFlat[m[0]]) { newFlat[m[1]] = newFlat[m[0]]; delete newFlat[m[0]]; } });
    var P2 = new Planner(pc.files, { prior: newFlat, workspace: pc.ws, applied: applied });
    try { P2.run(vars.vals); } catch (e) { return errOut(e); }
    P2.instances = P.instances; // reuse expansion, but values resolved through applied map
    var groups = topo(acts, P.deps);
    var dels = acts.filter(function (a) { return a.act === 'delete'; }).reverse();
    var others = []; groups.forEach(function (g) { g.forEach(function (a) { if (a.act !== 'delete') others.push(a); }); });
    async function doDelete(a) { log.push(a.addr + ': Destroying... [id=' + a.prior.id + ']'); log.push(a.addr + ': Destruction complete after ' + (1 + parseInt(hex(1, a.addr), 16) % 3) + 's'); delete newFlat[a.addr]; counts.del++; if (a.type === 'local_file' || (a.R && a.R.type === 'local_file')) { try { await ctx.exec('rm -f ' + U.shq(a.prior.filename), { cwd: ctx.cwd }); } catch (e) {} } }
    try {
      for (var i = 0; i < others.length; i++) {
        var a = others[i], R = a.R, inst = R.insts[a.addr];
        // re-evaluate config now that upstream resources are known
        var P3 = new Planner(pc.files, { prior: newFlat, workspace: pc.ws, applied: applied }); P3.run(vars.vals);
        var cfg = P3.instances[R.addr].insts[a.addr].cfg, comp = computed(R.type, cfg, a.addr, pc.ws), fin;
        if (a.act === 'update') { fin = Object.assign({}, a.prior, cfg); Object.keys(a.prior).forEach(function (k) { if (!(k in cfg) && !(k in comp)) delete fin[k]; }); var ig = R.lifecycle.ignore_changes || []; ig.forEach(function (k) { if (k === '*') fin = Object.assign({}, a.prior); else if (k in a.prior) fin[k] = a.prior[k]; }); }
        else if (a.act === 'noop') { applied[a.addr] = a.prior; continue; }
        else fin = Object.assign({}, comp, cfg);
        var secs = 1 + parseInt(hex(1, a.addr), 16) % 3;
        if (a.act === 'replace') { log.push(a.addr + ': Destroying... [id=' + a.prior.id + ']'); log.push(a.addr + ': Destruction complete after 1s'); }
        if (a.act === 'update') { log.push(a.addr + ': Modifying... [id=' + a.prior.id + ']'); log.push(a.addr + ': Modifications complete after ' + secs + 's [id=' + fin.id + ']'); counts.chg++; }
        else { log.push(a.addr + ': Creating...'); log.push(a.addr + ': Creation complete after ' + secs + 's [id=' + fin.id + ']'); counts.add++; }
        if (a.act === 'cbd') { log.push(a.addr + ' (deposed object ' + hex(8, a.addr) + '): Destroying... [id=' + a.prior.id + ']'); log.push(a.addr + ': Destruction complete after 1s'); }
        if (a.act === 'replace' || a.act === 'cbd') counts.del++;
        if (R.type === 'local_file') { await U.writeText(ctx, fin.filename, fin.content || ''); }
        newFlat[a.addr] = fin; applied[a.addr] = fin;
      }
      for (var d = 0; d < dels.length; d++) await doDelete(dels[d]);
      // outputs with final values
      var Pf = new Planner(pc.files, { prior: newFlat, workspace: pc.ws, applied: newFlat }); var outs = {};
      if (!destroy) { Pf.run(vars.vals); Object.keys(Pf.outputs).forEach(function (k) { var ov = Pf.outputs[k]; if (ov.root) outs[ov.name] = ov; }); }
    } catch (e) { return errOut(e); }
    var ns = buildState(newFlat, outs, pc.state, P.deps);
    if (pc.state) await U.writeText(ctx, pc.backend ? pc.sp + '.backup' : (pc.sp + '.backup'), JSON.stringify(pc.state, null, 2) + '\n');
    await ctx.exec('mkdir -p ' + U.shq(pc.sp.indexOf('/') >= 0 ? pc.sp.slice(0, pc.sp.lastIndexOf('/')) : '.'), { cwd: ctx.cwd });
    await U.writeText(ctx, pc.sp, JSON.stringify(ns, null, 2) + '\n');
    var res = pre + text + '\n\n' + log.join('\n') + (log.length ? '\n' : '') + '\n' + (destroy ? 'Destroy complete! Resources: ' + counts.del + ' destroyed.' : 'Apply complete! Resources: ' + counts.add + ' added, ' + counts.chg + ' changed, ' + counts.del + ' destroyed.') + '\n';
    var on = Object.keys(outs).sort();
    if (on.length) { res += '\nOutputs:\n\n' + on.map(function (n) { return n + ' = ' + (outs[n].sensitive ? '<sensitive>' : renderOut(outs[n].value, '')); }).join('\n') + '\n'; }
    return U.ok(res);
  }

  /* ------------------------------------------------------------- fmt */
  function fmtText(src) {
    var lines = src.replace(/\t/g, '  ').split('\n'), out = [], depth = 0;
    lines.forEach(function (raw) {
      var l = raw.trim();
      if (!l) { out.push(''); return; }
      var closers = (/^[}\]\)]/.test(l)) ? 1 : 0;
      var d2 = Math.max(0, depth - closers);
      out.push(Array(d2 + 1).join('  ') + l.replace(/\s*=\s*(?!=|>)/, function (m) { return /^[\w"-]+\s*=/.test(l) ? ' = ' : m; }));
      var opens = (l.replace(/"(?:[^"\\]|\\.)*"/g, '').replace(/#.*$/, '').match(/[{\[\(]/g) || []).length, closes = (l.replace(/"(?:[^"\\]|\\.)*"/g, '').replace(/#.*$/, '').match(/[}\]\)]/g) || []).length;
      depth = Math.max(0, depth + opens - closes);
    });
    // align = in consecutive single-line attribute runs at same indent
    var res = [], i = 0;
    while (i < out.length) {
      var m = /^(\s*)([\w-]+|"[^"]*")\s=\s(.*)$/.exec(out[i]);
      if (!m || /[{\[\(]\s*$/.test(m[3]) && !/^\s*\{\s*\}$/.test(m[3])) { res.push(out[i]); i++; continue; }
      var run = [], ind = m[1];
      while (i < out.length) { var mm = /^(\s*)([\w-]+|"[^"]*")\s=\s(.*)$/.exec(out[i]); if (!mm || mm[1] !== ind) break; run.push(mm); i++; if (/[{\[\(]\s*$/.test(mm[3])) break; }
      var w = Math.max.apply(null, run.map(function (r) { return r[2].length; }));
      run.forEach(function (r) { res.push(r[1] + U.pad(r[2], w) + ' = ' + r[3]); });
    }
    return res.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '') + '\n';
  }

  /* ------------------------------------------------------------- validate (static reference check) */
  function validateAll(files) {
    var dirs = {}; Object.keys(files).forEach(function (f) { if (/\.tf$/.test(f)) dirs[f.indexOf('/') >= 0 ? f.slice(0, f.lastIndexOf('/')) : ''] = 1; });
    var P = new Planner(files, { prior: {}, workspace: 'default', validateOnly: true });
    P.validateOnly = true; P.run({});
    return P;
  }

  WLTerm.register(function (api) {
    var D = api.defineCommand;
    return [D('terraform', async function (args, ctx) {
      var sub = args[0], rest = args.slice(1), o = parseArgs(rest);
      if (o.chdir) return U.fail('Error: -chdir is not supported in this sandbox; cd into the directory first.', 1);
      try {
        switch (sub) {
          case undefined: case '-help': case '--help': case 'help':
            return U.ok('Usage: terraform [global options] <subcommand> [args]\n\nMain commands:\n  init          Prepare your working directory for other commands\n  validate      Check whether the configuration is valid\n  plan          Show changes required by the current configuration\n  apply         Create or update infrastructure\n  destroy       Destroy previously-created infrastructure\n\nAll other commands:\n  fmt           Reformat your configuration in the standard style\n  force-unlock  Release a stuck lock on the current workspace\n  graph         Generate a Graphviz graph of the steps in an operation\n  import        Associate existing infrastructure with a Terraform resource\n  output        Show output values from your root module\n  providers     Show the providers required for this configuration\n  show          Show the current state or a saved plan\n  state         Advanced state management\n  version       Show the current Terraform version\n  workspace     Workspace management\n\n(WiseLight sandbox: providers are simulated; nothing is created in a real cloud.)\n');
          case 'version': case '-version': case '--version': {
            var files0 = await loadFiles(ctx), lk = files0['.terraform.lock.hcl'] || '', pv = [];
            lk.replace(/provider "registry\.terraform\.io\/([^"]+)" \{\s*version\s*=\s*"([^"]+)"/g, function (_, n, v) { pv.push('+ provider registry.terraform.io/' + n + ' v' + v); });
            return U.ok('Terraform v' + TFV + '\non linux_amd64' + (pv.length ? '\n' + pv.join('\n') : '') + '\n');
          }
          case 'init': {
            var files = await loadFiles(ctx), tfs = Object.keys(files).filter(function (f) { return /\.tf$/.test(f) && f.indexOf('/') < 0; });
            if (!tfs.length) return U.ok('Terraform initialized in an empty directory!\n\nThe directory has no Terraform configuration files. You may begin working\nwith Terraform immediately by creating Terraform configuration files.\n');
            var rootMod = loadModule(files, ''), out = [], be = backendOf(rootMod), beSig = be ? JSON.stringify(be) : 'local';
            var prev = await readJSON(ctx, '.terraform/wl-init.json');
            if (prev && prev.backend !== beSig && !o.reconfigure && !o['migrate-state']) return errOut(TFErr('Error: Backend configuration changed\n\nA change in the backend configuration has been detected, which may require\nmigrating existing state.\n\nIf you wish to attempt automatic migration of the state, use "terraform init -migrate-state".\nIf you wish to store the current configuration with no changes to the state, use "terraform init -reconfigure".'));
            out.push('Initializing the backend...');
            if (be) { out.push(''); out.push('Successfully configured the backend "' + be.type + '"! Terraform will automatically'); out.push('use this backend unless the backend configuration changes.'); }
            var mods = allModuleCalls(files, rootMod, '');
            if (mods.length) { out.push('Initializing modules...'); for (var i = 0; i < mods.length; i++) { var m = mods[i]; if (/^\.\.?\//.test(m.source)) { var dir = normPath(m.source); out.push('- ' + m.key + ' in ' + m.source.replace(/^\.\//, '')); } else { out.push('Downloading registry.terraform.io/' + m.source + ' for ' + m.key + '...'); out.push('- ' + m.key + ' in .terraform/modules/' + m.key); } } }
            var provs = reqProviders(files), names = Object.keys(provs).sort();
            out.push('Initializing provider plugins...');
            names.forEach(function (p) { var pr = PROVIDERS[p] || ['hashicorp/' + p, '1.0.0']; var c = provs[p] && provs[p].version ? provs[p].version : null; out.push('- Finding ' + pr[0] + ' versions matching "' + (c || '>= 0.0.0') + '"...'); });
            names.forEach(function (p) { var pr = PROVIDERS[p] || ['hashicorp/' + p, '1.0.0']; out.push('- Installing ' + pr[0] + ' v' + pr[1] + '...'); out.push('- Installed ' + pr[0] + ' v' + pr[1] + ' (signed by ' + (/^hashicorp/.test(pr[0]) ? 'HashiCorp' : 'a HashiCorp partner') + ')'); });
            out.push('Terraform has created a lock file .terraform.lock.hcl to record the provider');
            out.push('selections it made above. Include this file in your version control repository');
            out.push('so that Terraform can guarantee to make the same selections by default when');
            out.push('you run "terraform init" in the future.');
            out.push(''); out.push('Terraform has been successfully initialized!'); out.push('');
            out.push('You may now begin working with Terraform. Try running "terraform plan" to see'); out.push('any changes that are required for your infrastructure. All Terraform commands'); out.push('should now work.');
            var lock = '# This file is maintained automatically by "terraform init".\n# Manual edits may be lost in future updates.\n\n' + names.map(function (p) { var pr = PROVIDERS[p] || ['hashicorp/' + p, '1.0.0']; return 'provider "registry.terraform.io/' + pr[0] + '" {\n  version     = "' + pr[1] + '"\n  constraints = "' + ((provs[p] && provs[p].version) || pr[1]) + '"\n  hashes = [\n    "h1:' + hex(43, pr[0] + pr[1]) + '=",\n  ]\n}\n'; }).join('\n');
            await ctx.exec('mkdir -p .terraform/modules .terraform/providers', { cwd: ctx.cwd });
            await U.writeText(ctx, '.terraform.lock.hcl', lock);
            await U.writeText(ctx, '.terraform/modules/modules.json', JSON.stringify({ Modules: [{ Key: '', Source: '', Dir: '.' }].concat(mods.map(function (m) { return { Key: m.key, Source: m.source, Dir: /^\.\.?\//.test(m.source) ? normPath(m.source) : '.terraform/modules/' + m.key }; })) }));
            await U.writeText(ctx, '.terraform/wl-init.json', JSON.stringify({ backend: beSig }));
            if (be) await U.writeText(ctx, '.terraform/terraform.tfstate', JSON.stringify({ version: 3, backend: { type: be.type, config: be.cfg } }, null, 2) + '\n');
            if (be && o['migrate-state'] && await exists(ctx, 'terraform.tfstate')) { var local = await U.readText(ctx, 'terraform.tfstate'); await ctx.exec('mkdir -p .terraform/remote', { cwd: ctx.cwd }); await U.writeText(ctx, '.terraform/remote/terraform.tfstate', local); out.splice(1, 0, 'Terraform detected that the backend type changed from "local" to "' + be.type + '".', 'Successfully migrated the existing "default" workspace state to the new backend.'); }
            return U.ok(out.join('\n') + '\n');
          }
          case 'fmt': {
            var fl = await listFiles(ctx, '.'), changed = [], recursive = !!o.recursive;
            for (var f = 0; f < fl.length; f++) { if (!/\.(tf|tfvars)$/.test(fl[f]) || (!recursive && fl[f].indexOf('/') >= 0)) continue; var src = await U.readText(ctx, fl[f]); try { parseHCL(src, fl[f]); } catch (e) { return errOut(e); } var nf = fmtText(src); if (nf !== src) { changed.push(fl[f]); if (!o.check) await U.writeText(ctx, fl[f], nf); } }
            if (o.diff && changed.length) return U.ok(changed.join('\n') + '\n');
            return { stdout: changed.length ? changed.join('\n') + '\n' : '', stderr: '', exitCode: o.check && changed.length ? 3 : 0 };
          }
          case 'validate': {
            var pc; try { pc = await prepare(ctx, o, 'plan'); } catch (e) { if (/terraform init/.test(e.message)) return errOut(e); throw e; }
            try { validateAll(pc.files); } catch (e) { return errOut(e); }
            return U.ok('Success! The configuration is valid.\n');
          }
          case 'plan': return await runPlan(ctx, o, 'plan');
          case 'apply': {
            if (o._[0]) { var pl = await readJSON(ctx, o._[0]); if (!pl || !pl.wlPlan) return errOut(TFErr('Error: Failed to load "' + o._[0] + '" as a plan file\n\nThe file is not a saved Terraform plan.')); var st0 = await prepare(ctx, o, 'apply'); if ((st0.state ? st0.state.serial : 0) !== pl.serial) return errOut(TFErr('Error: Saved plan is stale\n\nThe given plan file can no longer be applied because the state was changed by\nanother operation after the plan was created.')); o['auto-approve'] = true; o.vars = Object.keys(pl.vars).map(function (k) { return k + '=' + JSON.stringify(pl.vars[k]); }); o.varFiles = []; if (pl.destroy) return await runPlan(ctx, o, 'destroy'); }
            return await runPlan(ctx, o, 'apply');
          }
          case 'destroy': return await runPlan(ctx, o, 'destroy');
          case 'show': case 'output': case 'state': case 'import': case 'workspace': case 'force-unlock': case 'graph': case 'providers':
            return await other(sub, o, rest, ctx);
          default: return U.fail('Terraform has no command named "' + sub + '".\n\nTo see all of Terraform\'s top-level commands, run:\n  terraform -help', 1);
        }
      } catch (e) { return errOut(e); }
    })];
  });

  async function other(sub, o, rest, ctx) {
    var be = null, files = await loadFiles(ctx);
    try { be = backendOf(loadModule(files, '')); } catch (e) {}
    var ws = await wsName(ctx), sp = statePath(ws, be), state = await readJSON(ctx, sp), flat = flatState(state);
    function save(s) { s.serial = (s.serial || 0) + 1; return U.writeText(ctx, sp, JSON.stringify(s, null, 2) + '\n'); }
    if (sub === 'show') {
      if (o._[0]) { var pl = await readJSON(ctx, o._[0]); if (pl && pl.wlPlan) return U.ok('Saved plan for workspace "' + pl.workspace + '":\n' + pl.actions.map(function (a) { return '  ' + a; }).join('\n') + '\n'); }
      if (!state || !Object.keys(flat).length && !Object.keys(state.outputs || {}).length) return U.ok('No state.\n');
      if (o.json) return U.ok(JSON.stringify({ format_version: '1.0', terraform_version: TFV, values: { outputs: state.outputs, root_module: { resources: Object.keys(flat).map(function (a) { var p = splitAddr(a); return { address: a, type: p.type, name: p.name, values: flat[a] }; }) } } }) + '\n');
      var out = [];
      Object.keys(flat).sort().forEach(function (a) { var t = tq(a); out.push('# ' + a + ':'); out.push('resource "' + t.type + '" "' + t.name + '" {'); out = out.concat(stateBody(flat[a])); out.push('}'); out.push(''); });
      var on = Object.keys(state.outputs || {}).sort(); if (on.length) { out.push(''); out.push('Outputs:'); out.push(''); on.forEach(function (n) { out.push(n + ' = ' + (state.outputs[n].sensitive ? '(sensitive value)' : renderOut(state.outputs[n].value, ''))); }); }
      return U.ok(out.join('\n').replace(/\n+$/, '') + '\n');
    }
    if (sub === 'output') {
      var outs = (state && state.outputs) || {};
      if (!Object.keys(outs).length) return { stdout: '', stderr: box('Warning: No outputs found\n\nThe state file either has no outputs defined, or all the defined outputs are\nempty. Please define an output in your configuration with the `output` keyword\nand run `terraform refresh` for it to become available. If you are using\ninterpolation, please verify the interpolated value is not empty. You can use\nthe `terraform console` command to assist.') + '\n', exitCode: 0 };
      if (o._[0]) { var ov = outs[o._[0]]; if (!ov) return U.fail(box('Error: Output "' + o._[0] + '" not found\n\nThe output variable requested could not be found in the state file. If you\nrecently added this to your configuration, be sure to run `terraform apply`,\nsince the state won\'t be updated with new output variables until that command\nis run.'), 1); if (o.raw) { if (typeof ov.value === 'object') return U.fail(box('Error: Unsupported value for raw output\n\nThe -raw option only supports strings, numbers, and boolean values, but output\nvalue "' + o._[0] + '" is ' + (Array.isArray(ov.value) ? 'tuple' : 'object') + '.\n\nUse the -json option for machine-readable representations of output values\nthat have complex types.'), 1); return U.ok(String(ov.value)); } if (o.json) return U.ok(JSON.stringify(ov.value) + '\n'); return U.ok(renderOut(ov.value, '') + '\n'); }
      if (o.json) { var j = {}; Object.keys(outs).forEach(function (n) { j[n] = { sensitive: !!outs[n].sensitive, type: outs[n].type, value: outs[n].value }; }); return U.ok(JSON.stringify(j, null, 2) + '\n'); }
      return U.ok(Object.keys(outs).sort().map(function (n) { return n + ' = ' + (outs[n].sensitive ? '<sensitive>' : renderOut(outs[n].value, '')); }).join('\n') + '\n');
    }
    if (sub === 'state') {
      var ss = o._[0], a1 = o._[1], a2 = o._[2];
      if (ss === 'list') { var ks = Object.keys(flat).sort(); if (a1) ks = ks.filter(function (k) { return k === a1 || k.indexOf(a1 + '[') === 0 || k.indexOf(a1 + '.') === 0; }); return U.ok(ks.length ? ks.join('\n') + '\n' : ''); }
      if (ss === 'show') { if (!flat[a1]) return U.fail(box('Error: No instance found for the given address!\n\nThis command requires that the address references one specific instance.\nTo view the available instances, use "terraform state list". Please modify\nthe address to reference a specific instance.'), 1); var t = tq(a1); return U.ok('# ' + a1 + ':\nresource "' + t.type + '" "' + t.name + '" {\n' + stateBody(flat[a1]).join('\n') + '\n}\n'); }
      if (ss === 'pull') return U.ok(state ? JSON.stringify(state, null, 2) + '\n' : '');
      if (ss === 'mv' || ss === 'rm') {
        var lk = await checkLock(ctx); if (lk) return lk;
        if (!state) return U.fail(box('Error: No state file was found!\n\nState management commands require a state file. Run this command\nin a directory where Terraform has been run or use the -state flag\nto point the command to a specific state location.'), 1);
        if (ss === 'mv') {
          var src = Object.keys(flat).filter(function (k) { return k === a1 || k.indexOf(a1 + '[') === 0 || k.indexOf(a1 + '.') === 0; });
          if (!src.length) return U.fail(box('Error: Invalid source address\n\nCannot move ' + a1 + ': does not match anything in the current state.'), 1);
          if (flat[a2]) return U.fail(box('Error: Invalid target address\n\nCannot move to ' + a2 + ': there is already a resource instance at that address in the current state.'), 1);
          var nf = {}; Object.keys(flat).forEach(function (k) { if (src.indexOf(k) >= 0) nf[a2 + k.slice(a1.length)] = flat[k]; else nf[k] = flat[k]; });
          if (!o['dry-run']) { var nsv = buildState(nf, null, state); nsv.outputs = state.outputs; nsv.serial = state.serial; await save(nsv); }
          return U.ok(src.map(function (k) { return (o['dry-run'] ? 'Would move "' : 'Move "') + k + '" to "' + a2 + k.slice(a1.length) + '"'; }).join('\n') + '\n' + (o['dry-run'] ? '' : 'Successfully moved ' + src.length + ' object(s).\n'));
        }
        var targets = o._.slice(1), gone = [];
        targets.forEach(function (tg) { Object.keys(flat).forEach(function (k) { if (k === tg || k.indexOf(tg + '[') === 0 || k.indexOf(tg + '.') === 0) { gone.push(k); delete flat[k]; } }); });
        if (!gone.length) return U.fail(box('Error: Invalid target address\n\nNo matching objects found. To view the available instances, use "terraform\nstate list". Please modify the address to reference a specific instance.'), 1);
        var nsr = buildState(flat, null, state); nsr.outputs = state.outputs; nsr.serial = state.serial; await save(nsr);
        return U.ok(gone.map(function (k) { return 'Removed ' + k; }).join('\n') + '\nSuccessfully removed ' + gone.length + ' resource instance(s).\n');
      }
      return U.fail('Usage: terraform [global options] state <subcommand> [options] [args]\n\nSubcommands: list, mv, pull, rm, show', 1);
    }
    if (sub === 'import') {
      var addr = o._[0], id = o._[1];
      if (!addr || !id) return U.fail('The import command expects two arguments.\nUsage: terraform import [options] ADDR ID', 1);
      var lk2 = await checkLock(ctx); if (lk2) return lk2;
      if (flat[addr]) return U.fail(box('Error: Resource already managed by Terraform\n\nTerraform is already managing a remote object for ' + addr + '. To import to this address you must first remove the existing object from the state.'), 1);
      var pc = await prepare(ctx, o, 'plan'), vars = await collectVars(ctx, pc.files, o), P = new Planner(pc.files, { prior: flat, workspace: ws }); P.run(vars.vals);
      var p = splitAddr(addr), ra = (p.module ? p.module + '.' : '') + p.type + '.' + p.name, R = P.instances[ra];
      if (!R || !R.insts[addr]) return U.fail(box('Error: resource address "' + addr + '" does not exist in the configuration.\n\nBefore importing this resource, please create its configuration in the root module. For example:\n\nresource "' + p.type + '" "' + p.name + '" {\n  # (resource arguments)\n}'), 1);
      var cfg = R.insts[addr].cfg, attrs = Object.assign({}, computed(p.type, cfg, addr, ws), cfg, { id: id }); if (p.type === 'aws_s3_bucket') { attrs.bucket = id; attrs.arn = 'arn:aws:s3:::' + id; }
      flat[addr] = attrs; var nsi = buildState(flat, null, pc.state); nsi.outputs = (pc.state && pc.state.outputs) || {}; await U.writeText(ctx, pc.sp, JSON.stringify(nsi, null, 2) + '\n');
      return U.ok(addr + ': Importing from ID "' + id + '"...\n' + addr + ': Import prepared!\n  Prepared ' + p.type + ' for import\n' + addr + ': Refreshing state... [id=' + id + ']\n\nImport successful!\n\nThe resources that were imported are shown above. These resources are now in\nyour Terraform state and will henceforth be managed by Terraform.\n');
    }
    if (sub === 'workspace') {
      var wc = o._[0], wn = o._[1], lr = await ctx.exec('ls ' + (be ? '.terraform/remote/env:' : 'terraform.tfstate.d') + ' 2>/dev/null', { cwd: ctx.cwd }), list = ['default'].concat((lr.stdout || '').split('\n').filter(Boolean)).filter(function (x, i, a) { return a.indexOf(x) === i; });
      if (wc === 'show') return U.ok(ws + '\n');
      if (wc === 'list') return U.ok(list.sort(function (a, b) { return a === 'default' ? -1 : b === 'default' ? 1 : a < b ? -1 : 1; }).map(function (x) { return (x === ws ? '* ' : '  ') + x; }).join('\n') + '\n');
      if (wc === 'new') { if (list.indexOf(wn) >= 0) return U.fail('Workspace "' + wn + '" already exists', 1); await ctx.exec('mkdir -p ' + U.shq(be ? '.terraform/remote/env:/' + wn : 'terraform.tfstate.d/' + wn) + ' .terraform', { cwd: ctx.cwd }); await U.writeText(ctx, '.terraform/environment', wn); return U.ok('Created and switched to workspace "' + wn + '"!\n\nYou\'re now on a new, empty workspace. Workspaces isolate their state,\nso if you run "terraform plan" Terraform will not see any existing state\nfor this configuration.\n'); }
      if (wc === 'select') { if (list.indexOf(wn) < 0) return U.fail('\nWorkspace "' + wn + '" doesn\'t exist.\n\nYou can create this workspace with the "new" subcommand\nor include the "-or-create" flag with the "select" subcommand.', 1); await ctx.exec('mkdir -p .terraform', { cwd: ctx.cwd }); await U.writeText(ctx, '.terraform/environment', wn); return U.ok('Switched to workspace "' + wn + '".\n'); }
      if (wc === 'delete') { if (wn === 'default') return U.fail('Workspace "default" cannot be deleted.', 1); if (wn === ws) return U.fail(box('Error: Workspace "' + wn + '" is your active workspace.\n\nYou cannot delete the currently active workspace. Please switch\nto another workspace and try again.'), 1); var wsf = await readJSON(ctx, statePath(wn, be)); if (wsf && Object.keys(flatState(wsf)).length && !o.force) return U.fail(box('Error: Workspace is not empty\n\nWorkspace "' + wn + '" is currently tracking the following resource instances:\n' + Object.keys(flatState(wsf)).map(function (k) { return '  - ' + k; }).join('\n') + '\n\nDeleting this workspace would cause Terraform to lose track of any associated\nremote objects, which would then require you to delete them manually outside\nof Terraform. You should destroy these objects with Terraform before deleting\nthe workspace.\n\nIf you want to delete this workspace anyway, and have Terraform forget about\nthese managed objects, use the -force option to disable this safety check.'), 1); await ctx.exec('rm -rf ' + U.shq(be ? '.terraform/remote/env:/' + wn : 'terraform.tfstate.d/' + wn), { cwd: ctx.cwd }); return U.ok('Deleted workspace "' + wn + '"!\n'); }
      return U.fail('Usage: terraform [global options] workspace\n\n  new, list, show, select and delete Terraform workspaces.', 1);
    }
    if (sub === 'force-unlock') {
      var li = await readJSON(ctx, '.terraform.tfstate.lock.info');
      if (!li) return U.fail(box('Error: Failed to unlock state: No lock to release.'), 1);
      if (o._[0] !== li.ID) return U.fail(box('Error: Failed to unlock state: lock ID "' + o._[0] + '" does not match existing lock ID "' + li.ID + '"'), 1);
      if (!o.force) { var ans = (U.stdinText(ctx) || '').trim(); if (ans !== 'yes') return U.fail('Do you really want to force-unlock?\n  Terraform will remove the lock on the remote state.\n  This will allow local Terraform commands to modify this state, even though it\n  may still be in use. Only \'yes\' will be accepted to confirm.\n\n  Enter a value: ' + ans + '\n\nforce-unlock cancelled.', 1); }
      await ctx.exec('rm -f .terraform.tfstate.lock.info', { cwd: ctx.cwd });
      return U.ok('Terraform state has been successfully unlocked!\n\nThe state has been unlocked, and Terraform commands should now be able to\nobtain a new lock on the remote state.\n');
    }
    if (sub === 'graph') {
      var pc2 = await prepare(ctx, o, 'plan'), v2 = await collectVars(ctx, pc2.files, o), P2 = new Planner(pc2.files, { prior: flat, workspace: ws, validateOnly: true }); P2.validateOnly = true; P2.run(v2.vals);
      var lines = ['digraph G {', '  rankdir = "RL";', '  node [shape = rect, fontname = "sans-serif"];'];
      Object.keys(P2.instances).sort().forEach(function (a) { lines.push('  "' + a + '" [label="' + a + '"];'); });
      Object.keys(P2.deps).sort().forEach(function (f) { if (f.indexOf('module:') === 0) return; Object.keys(P2.deps[f]).sort().forEach(function (t) { lines.push('  "' + f + '" -> "' + t.replace(/^module:/, '') + '";'); }); });
      lines.push('}'); return U.ok(lines.join('\n') + '\n');
    }
    if (sub === 'providers') {
      var provs = reqProviders(files), out2 = ['', 'Providers required by configuration:', '.'];
      Object.keys(provs).sort().forEach(function (p) { var pr = PROVIDERS[p] || ['hashicorp/' + p]; out2.push('\u251c\u2500\u2500 provider[registry.terraform.io/' + pr[0] + ']' + (provs[p] && provs[p].version ? ' ' + provs[p].version : '')); });
      if (state) { out2.push(''); out2.push('Providers required by state:'); var sp2 = {}; (state.resources || []).forEach(function (r) { sp2[r.provider.replace(/^provider\["|"\]$/g, '')] = 1; }); Object.keys(sp2).sort().forEach(function (k) { out2.push('    provider[' + k + ']'); }); }
      return U.ok(out2.join('\n') + '\n');
    }
    return U.fail('unknown', 1);
  }
})();
