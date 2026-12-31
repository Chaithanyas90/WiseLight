/* WiseLight - runnable web examples (webrunner.js v1)
   Opt in per block (keep pyrunner.css + webrunner.css on the page):
     <div class="code-block" data-wl-web="html">   live preview: HTML/CSS/JS in a sandboxed iframe
     <div class="code-block" data-wl-web="js">     JavaScript console (runs in a Web Worker)
     <div class="code-block" data-wl-web="ts">     TypeScript console (type-checked by the real compiler)
   html blocks may hold one <pre> (a whole page) or <pre data-lang="html|css|js"> panes (shown as tabs).
   js/ts blocks may hold several files in one editor, separated by lines like "// file: math.ts".
   Optional: data-wl-stdin="Asha\n25"  answers handed to prompt();
             data-wl-tsconfig='{"strict":false}'  compiler options;  data-wl-ts-run="always" runs despite type errors.
   fetch() is the browser's real fetch: examples use free public APIs that allow cross-site requests
   (for example jsonplaceholder.typicode.com and api.open-meteo.com), so running them needs an internet connection.
   Code never runs as a blob module, so imports, await and TypeScript also work on pages with a null origin. */
(function () {
  'use strict';
  if (window.WLWeb) return;
  var TS_VER = '5.4.5';
  var TS_BASE = 'https://cdn.jsdelivr.net/npm/typescript@' + TS_VER + '/lib/';
  var TIME_LIMIT = 8000;

  /* ---------- runs INSIDE the worker / iframe: console, prompt, storage, fetch ---------- */
  function wlShim(post, opts) {
    var G = typeof self !== 'undefined' ? self : window;
    var answers = (opts.stdin || []).slice();
    function q(s) { return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'"; }
    function key(k) { return /^[A-Za-z_$][\w$]*$/.test(k) ? k : q(k); }
    function fmt(v, depth, seen, inner) {
      depth = depth || 0; seen = seen || [];
      var t = typeof v;
      if (v === null) return 'null';
      if (t === 'undefined') return 'undefined';
      if (t === 'string') return inner ? q(v) : v;
      if (t === 'number') return Object.is(v, -0) ? '-0' : String(v);
      if (t === 'boolean') return String(v);
      if (t === 'bigint') return v + 'n';
      if (t === 'symbol') return v.toString();
      if (t === 'function') {
        var src = ''; try { src = Function.prototype.toString.call(v); } catch (e) {}
        return /^class[\s{]/.test(src) ? '[class ' + (v.name || '(anonymous)') + ']' : '[Function: ' + (v.name || '(anonymous)') + ']';
      }
      if (seen.indexOf(v) >= 0) return '[Circular]';
      if (v instanceof Error) return inner ? '[' + v.name + ': ' + v.message + ']' : v.name + ': ' + v.message;
      if (v instanceof Date) return isNaN(v) ? 'Invalid Date' : v.toISOString();
      if (v instanceof RegExp) return String(v);
      if (typeof Promise !== 'undefined' && v instanceof Promise) return 'Promise { <pending> }';
      if (typeof WeakMap !== 'undefined' && (v instanceof WeakMap || v instanceof WeakSet)) return (v instanceof WeakMap ? 'WeakMap' : 'WeakSet') + ' { <items unknown> }';
      if (typeof Node !== 'undefined' && v instanceof Node) {
        if (v.nodeType === 1) {
          var s = '<' + v.tagName.toLowerCase();
          if (v.id) s += ' id="' + v.id + '"';
          if (v.className && typeof v.className === 'string') s += ' class="' + v.className + '"';
          return s + '>';
        }
        if (v.nodeType === 3) return '#text ' + q(v.textContent);
        return v.nodeName;
      }
      if (typeof NodeList !== 'undefined' && (v instanceof NodeList || v instanceof HTMLCollection)) {
        return (v instanceof NodeList ? 'NodeList' : 'HTMLCollection') + '(' + v.length + ') [' + Array.prototype.map.call(v, function (n) { return fmt(n, depth + 1, seen, true); }).join(', ') + ']';
      }
      var isArr = Array.isArray(v);
      if (depth > 2) return isArr ? '[Array]' : '[Object]';
      seen = seen.concat([v]);
      var parts = [], open = '{', close = '}', prefix = '';
      try {
        if (isArr) {
          open = '['; close = ']';
          for (var i = 0; i < Math.min(v.length, 100); i++) parts.push(i in v ? fmt(v[i], depth + 1, seen, true) : '<empty>');
          if (v.length > 100) parts.push('... ' + (v.length - 100) + ' more items');
        } else if (typeof Map !== 'undefined' && v instanceof Map) {
          prefix = 'Map(' + v.size + ') ';
          v.forEach(function (val, k) { parts.push(fmt(k, depth + 1, seen, true) + ' => ' + fmt(val, depth + 1, seen, true)); });
        } else if (typeof Set !== 'undefined' && v instanceof Set) {
          prefix = 'Set(' + v.size + ') ';
          v.forEach(function (x) { parts.push(fmt(x, depth + 1, seen, true)); });
        } else if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(v) && !(v instanceof DataView)) {
          prefix = v.constructor.name + '(' + v.length + ') '; open = '['; close = ']';
          parts = Array.prototype.slice.call(v, 0, 100).map(function (x) { return fmt(x, 1, [], true); });
        } else if (typeof ArrayBuffer !== 'undefined' && v instanceof ArrayBuffer) {
          return 'ArrayBuffer { byteLength: ' + v.byteLength + ' }';
        } else {
          var proto = Object.getPrototypeOf(v);
          if (proto === null) prefix = '[Object: null prototype] ';
          else if (proto.constructor && proto.constructor.name && proto.constructor.name !== 'Object') prefix = proto.constructor.name + ' ';
          Object.keys(v).forEach(function (k) {
            var d = Object.getOwnPropertyDescriptor(v, k), val;
            if (d && (d.get || d.set)) val = d.get && d.set ? '[Getter/Setter]' : d.get ? '[Getter]' : '[Setter]';
            else val = fmt(v[k], depth + 1, seen, true);
            parts.push(key(k) + ': ' + val);
          });
          Object.getOwnPropertySymbols(v).forEach(function (sy) { parts.push('[' + sy.toString() + ']: ' + fmt(v[sy], depth + 1, seen, true)); });
        }
      } catch (e) { return '[object]'; }
      if (!parts.length) return prefix + open + close;
      var one = prefix + open + ' ' + parts.join(', ') + ' ' + close;
      if (one.length <= 76 && one.indexOf('\n') < 0) return one;
      var pad = new Array(depth + 2).join('  ');
      return prefix + open + '\n' + parts.map(function (p) { return pad + p; }).join(',\n') + '\n' + new Array(depth + 1).join('  ') + close;
    }
    function format(args) {
      args = Array.prototype.slice.call(args);
      if (typeof args[0] === 'string' && /%[sdifoOc]/.test(args[0])) {
        var first = args.shift();
        first = first.replace(/%([sdifoOc%])/g, function (m, c) {
          if (c === '%') return '%';
          if (!args.length) return m;
          var a = args.shift();
          if (c === 'c') return '';
          if (c === 's') return typeof a === 'string' ? a : fmt(a, 1, [], false);
          if (c === 'd' || c === 'i') return String(c === 'i' ? parseInt(a, 10) : Number(a));
          if (c === 'f') return String(parseFloat(a));
          return fmt(a, 0, [], true);
        });
        args.unshift(first);
      }
      return args.map(function (a) { return fmt(a, 0, [], false); }).join(' ');
    }
    var indent = '', counts = {}, timers = {};
    function out(kind, text) { post(kind, indent ? String(text).split('\n').map(function (l) { return indent + l; }).join('\n') : text); }
    function table(data, cols) {
      if (data === null || typeof data !== 'object') { out('log', format([data])); return; }
      var rows = [], keys = [], hasVal = false;
      var entries = data instanceof Map ? Array.from(data.entries()) : Object.keys(data).map(function (k) { return [k, data[k]]; });
      entries.forEach(function (e) {
        var r = { '(index)': String(e[0]) }, v = e[1];
        if (v !== null && typeof v === 'object') Object.keys(v).forEach(function (k) { if (!cols || cols.indexOf(k) >= 0) { if (keys.indexOf(k) < 0) keys.push(k); r[k] = fmt(v[k], 1, [], true); } });
        else { r.Values = fmt(v, 1, [], true); hasVal = true; }
        rows.push(r);
      });
      var heads = ['(index)'].concat(keys).concat(hasVal ? ['Values'] : []);
      var w = heads.map(function (h) { return Math.max(h.length, Math.max.apply(null, rows.map(function (r) { return (r[h] || '').length; }))) + 2; });
      function line(l, m, r) { return l + w.map(function (n) { return new Array(n + 1).join('\u2500'); }).join(m) + r; }
      function cell(t, i) { t = t || ''; return ' ' + t + new Array(w[i] - t.length).join(' '); }
      var s = [line('\u250c', '\u252c', '\u2510'), '\u2502' + heads.map(cell).join('\u2502') + '\u2502', line('\u251c', '\u253c', '\u2524')];
      rows.forEach(function (r) { s.push('\u2502' + heads.map(function (h, i) { return cell(r[h], i); }).join('\u2502') + '\u2502'); });
      s.push(line('\u2514', '\u2534', '\u2518'));
      out('log', s.join('\n'));
    }
    var orig = G.console || {};
    var con = {
      log: function () { out('log', format(arguments)); },
      info: function () { out('log', format(arguments)); },
      debug: function () { out('log', format(arguments)); },
      warn: function () { out('warn', format(arguments)); },
      error: function () { out('error', format(arguments)); },
      dir: function (o) { out('log', fmt(o, 0, [], true)); },
      table: table,
      trace: function () { out('warn', 'Trace: ' + format(arguments)); },
      assert: function (c) { if (!c) out('error', 'Assertion failed' + (arguments.length > 1 ? ': ' + format(Array.prototype.slice.call(arguments, 1)) : '')); },
      group: function () { if (arguments.length) out('log', format(arguments)); indent += '  '; },
      groupCollapsed: function () { con.group.apply(null, arguments); },
      groupEnd: function () { indent = indent.slice(2); },
      count: function (l) { l = l === undefined ? 'default' : l; counts[l] = (counts[l] || 0) + 1; out('log', l + ': ' + counts[l]); },
      countReset: function (l) { counts[l === undefined ? 'default' : l] = 0; },
      time: function (l) { timers[l === undefined ? 'default' : l] = Date.now(); },
      timeLog: function (l) { l = l === undefined ? 'default' : l; out('log', l + ': ' + (Date.now() - (timers[l] || Date.now())) + 'ms'); },
      timeEnd: function (l) { con.timeLog(l); delete timers[l === undefined ? 'default' : l]; },
      clear: function () { post('clear', ''); }
    };
    try { G.console = con; } catch (e) { Object.keys(con).forEach(function (k) { try { orig[k] = con[k]; } catch (e2) {} }); }

    // prompt / alert / confirm: answers come from the "Answers for prompt()" box
    G.alert = function (m) { out('alert', '[alert] ' + (m === undefined ? '' : String(m))); };
    G.confirm = function (m) {
      var a = answers.length ? answers.shift() : 'yes';
      var ok = !/^(n|no|false|cancel|0)$/i.test(String(a).trim());
      out('alert', '[confirm] ' + (m === undefined ? '' : String(m)) + ' \u2192 ' + (ok ? 'OK (true)' : 'Cancel (false)'));
      return ok;
    };
    G.prompt = function (m, def) {
      var a = answers.length ? answers.shift() : (def === undefined ? null : String(def));
      out('alert', '[prompt] ' + (m === undefined ? '' : String(m)) + ' \u2192 ' + (a === null ? 'null (no answer)' : q(a)));
      return a;
    };

    // storage: sandboxed pages have no real localStorage, so keep an in-memory copy
    function MemStore(seed, onChange) {
      var d = {}; Object.keys(seed || {}).forEach(function (k) { d[k] = String(seed[k]); });
      var api = {
        getItem: function (k) { k = String(k); return Object.prototype.hasOwnProperty.call(d, k) ? d[k] : null; },
        setItem: function (k, v) { d[String(k)] = String(v); if (onChange) onChange(d); },
        removeItem: function (k) { delete d[String(k)]; if (onChange) onChange(d); },
        clear: function () { d = {}; if (onChange) onChange(d); },
        key: function (i) { return Object.keys(d)[i] === undefined ? null : Object.keys(d)[i]; }
      };
      Object.defineProperty(api, 'length', { get: function () { return Object.keys(d).length; } });
      return api;
    }
    function needShim(name) { try { var s = G[name]; s.setItem('__wl', '1'); s.removeItem('__wl'); return false; } catch (e) { return true; } }
    if (needShim('localStorage')) {
      var ls = MemStore(opts.storage, function (d) { post('storage', JSON.stringify(d)); });
      try { Object.defineProperty(G, 'localStorage', { value: ls, configurable: true }); } catch (e) {}
    }
    if (needShim('sessionStorage')) { try { Object.defineProperty(G, 'sessionStorage', { value: MemStore({}), configurable: true }); } catch (e) {} }
    if (typeof document !== 'undefined') {
      var jar = {}, cookieOk = true;
      try { document.cookie = '__wl=1'; cookieOk = /__wl=1/.test(document.cookie); document.cookie = '__wl=; max-age=0'; } catch (e) { cookieOk = false; }
      if (!cookieOk) {
        try {
          Object.defineProperty(document, 'cookie', {
            configurable: true,
            get: function () { return Object.keys(jar).map(function (k) { return k + '=' + jar[k]; }).join('; '); },
            set: function (s) {
              var bits = String(s).split(';'), kv = bits[0].split('='), k = kv.shift().trim(), v = kv.join('=').trim();
              var gone = bits.slice(1).some(function (b) { b = b.trim().toLowerCase(); return b === 'max-age=0' || /^max-age=-/.test(b) || (/^expires=/.test(b) && new Date(b.slice(8)) < new Date()); });
              if (!k) return; if (gone) delete jar[k]; else jar[k] = v;
            }
          });
        } catch (e) {}
      }
    }

    // fetch: the real network. Count requests (and body reads) so the run waits for them before it says "Finished".
    var realFetch = G.fetch ? G.fetch.bind(G) : null, warned = false;
    G.__wlPending = 0;
    function busy(d) { G.__wlPending += d; if (d < 0 && G.__wlSettle) G.__wlSettle(); }
    if (realFetch) {
      G.fetch = function (input, init) {
        busy(1);
        return realFetch(input, init).then(function (res) {
          ['json', 'text', 'blob', 'arrayBuffer', 'formData'].forEach(function (m) {
            var orig = res[m]; if (typeof orig !== 'function') return;
            res[m] = function () { busy(1); return orig.apply(res, arguments).finally(function () { busy(-1); }); };
          });
          busy(-1); return res;
        }, function (err) {
          busy(-1);
          if (!warned && err && err.name === 'TypeError') {
            warned = true;
            out('warn', 'The request did not reach the server. Check that you are online. If you are, the server may not allow requests from other websites (this is called CORS), so try a public API such as jsonplaceholder.typicode.com.');
          }
          throw err;
        });
      };
    }
    return { fmt: fmt, format: format };
  }

  /* ---------- syntax highlight ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function sp(c, t) { return '<span class="wl-t-' + c + '">' + esc(t) + '</span>'; }
  var JS_KW = {};
  ('break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new return super switch this throw try typeof var void while with yield async await of static get set true false null undefined NaN Infinity ' +
   'interface type enum implements private public protected readonly abstract declare namespace module keyof infer is as satisfies never unknown any number string boolean object symbol bigint void').split(' ').forEach(function (k) { JS_KW[k] = 1; });
  var JS_TOK = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\[\s\S]|[^`\\])*`?|'(?:\\.|[^'\\\n])*'?|"(?:\\.|[^"\\\n])*"?)|(\b0x[\da-fA-F]+n?\b|\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?n?\b)|(@?[A-Za-z_$][\w$]*)/g;
  function hlJs(code) {
    var o = '', last = 0, m; JS_TOK.lastIndex = 0;
    while ((m = JS_TOK.exec(code))) {
      o += esc(code.slice(last, m.index));
      var t = m[0], c = '';
      if (m[1]) c = 'c'; else if (m[2]) c = 's'; else if (m[3]) c = 'n';
      else if (t.charAt(0) === '@') c = 'd';
      else if (JS_KW[t]) c = 'k';
      else if (/^\s*\(/.test(code.slice(JS_TOK.lastIndex, JS_TOK.lastIndex + 3))) c = 'f';
      else if (/^[A-Z]/.test(t)) c = 'b';
      o += c ? sp(c, t) : esc(t); last = JS_TOK.lastIndex;
    }
    return o + esc(code.slice(last));
  }
  var CSS_TOK = /(\/\*[\s\S]*?(?:\*\/|$))|("[^"\n]*"?|'[^'\n]*'?)|(@[\w-]+|!important)|(#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|rem|em|%|vh|vw|vmin|vmax|s|ms|fr|deg|ch)?\b)|(--[\w-]+|[a-z-]+(?=\s*:[^{};]*[;}]))/g;
  function hlCss(code) {
    var o = '', last = 0, m; CSS_TOK.lastIndex = 0;
    while ((m = CSS_TOK.exec(code))) {
      o += esc(code.slice(last, m.index));
      o += sp(m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'n' : 'f', m[0]); last = CSS_TOK.lastIndex;
    }
    return o + esc(code.slice(last));
  }
  function hlTag(t) {
    var m = /^(<\/?)([\w:-]+)([\s\S]*?)(\/?>)?$/.exec(t);
    if (!m) return esc(t);
    var attrs = m[3].replace(/([^\s=]+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s"'>]+)?/g, '\u0001$1\u0002$2\u0003$3\u0004');
    attrs = esc(attrs).replace(/\u0001([^\u0002]*)\u0002([^\u0003]*)\u0003([^\u0004]*)\u0004/g, function (x, n, eq, v) {
      return '<span class="wl-t-f">' + n + '</span>' + eq + (v ? '<span class="wl-t-s">' + v + '</span>' : '');
    });
    return esc(m[1]) + '<span class="wl-t-k">' + esc(m[2]) + '</span>' + attrs + (m[4] ? esc(m[4]) : '');
  }
  function hlHtml(s) {
    var o = '', i = 0, m, re = /<!--[\s\S]*?(?:-->|$)|<!DOCTYPE[^>]*>?|<\/?[a-zA-Z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*>?/gi;
    while ((m = re.exec(s))) {
      o += esc(s.slice(i, m.index));
      var t = m[0];
      o += /^<!--/.test(t) ? sp('c', t) : /^<!/i.test(t) ? sp('c', t) : hlTag(t);
      i = re.lastIndex;
      var tag = /^<(script|style)\b/i.exec(t);
      if (tag && !/\/>$/.test(t)) {
        var endRe = new RegExp('</' + tag[1] + '\\s*>', 'ig'); endRe.lastIndex = i;
        var e = endRe.exec(s), end = e ? e.index : s.length;
        o += tag[1].toLowerCase() === 'script' ? hlJs(s.slice(i, end)) : hlCss(s.slice(i, end));
        i = end; re.lastIndex = end;
      }
    }
    return o + esc(s.slice(i));
  }
  function highlight(lang, code) { return lang === 'css' ? hlCss(code) : lang === 'html' ? hlHtml(code) : hlJs(code); }

  /* ---------- helpers ---------- */
  function findTitle(block) {
    var el = block.previousElementSibling, hops = 0;
    while (el && hops < 3) {
      if (/^H[2-5]$/.test(el.tagName)) return el.textContent.trim();
      if (el.classList && (el.classList.contains('code-block') || el.classList.contains('wl-run'))) break;
      el = el.previousElementSibling; hops++;
    }
    return '';
  }
  function splitFiles(code, ext) {
    var re = /^\/\/\s*file:\s*([\w./-]+)\s*$/gm, marks = [], m;
    while ((m = re.exec(code))) marks.push({ name: m[1].replace(/^\.\//, ''), at: m.index, body: re.lastIndex });
    if (!marks.length) return { files: [{ name: 'main.' + ext, text: code }], multi: false };
    var files = [];
    if (code.slice(0, marks[0].at).trim()) files.push({ name: 'main.' + ext, text: code.slice(0, marks[0].at) });
    marks.forEach(function (mk, i) { files.push({ name: mk.name, text: code.slice(mk.body, i + 1 < marks.length ? marks[i + 1].at : code.length).replace(/^\n/, '') }); });
    return { files: files, multi: true };
  }
  // Build blob: URLs for a little module graph; "./math.js" (or "./math") is rewritten to its blob.
  // Turns one or more files into ONE classic script: each file becomes an async function, imports become
  // "await __req(name)". No blob: modules are used, because browsers refuse them on pages with a null origin.
  function modName(spec) { spec = String(spec).replace(/^\.\//, '').replace(/\.(ts|mjs)$/, '.js'); return /\.js$/.test(spec) ? spec : spec + '.js'; }
  function transformModule(text, fileName) {
    var exportsDefs = [], uid = 0;
    function nl(s) { return (s.match(/\n/g) || []).join(''); }
    function req(spec) {
      if (!/^\.\.?\//.test(spec)) throw new Error(fileName + ": cannot import '" + spec + "'. Only your own files can be imported here, like import { x } from './helpers.js'. Packages from npm need a project with a bundler.");
      return 'await __req(' + JSON.stringify(modName(spec.replace(/^\.\.\//, ''))) + ')';
    }
    function getter(pub, expr) { return 'Object.defineProperty(__exp,' + JSON.stringify(pub) + ',{enumerable:true,get:function(){return ' + expr + ';}});'; }
    function specList(list) { return list.split(',').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { var m = /^([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(x); if (!m) throw new Error(fileName + ': cannot read the import or export list "' + x + '".'); return [m[1], m[2] || m[1]]; }); }
    // import ... from './x'
    text = text.replace(/^([ \t]*)import\s+(?!\()([\s\S]*?)\s*from\s*(['"])([^'"]+)\3[ \t]*;?/gm, function (all, ind, clause, q, spec) {
      if (/^type\s/.test(clause)) return ind + nl(all);
      var t = '__m' + (++uid), parts = [], c = clause.trim(), m;
      if ((m = /^\*\s*as\s+([\w$]+)$/.exec(c))) return ind + 'const ' + m[1] + ' = ' + req(spec) + ';' + nl(all);
      if ((m = /^([\w$]+)\s*(?:,\s*([\s\S]*))?$/.exec(c)) && m[1] !== '{') { parts.push('const ' + m[1] + ' = ' + t + '.default;'); c = (m[2] || '').trim(); }
      if ((m = /^\*\s*as\s+([\w$]+)$/.exec(c))) { parts.push('const ' + m[1] + ' = ' + t + ';'); c = ''; }
      if ((m = /^\{([\s\S]*)\}$/.exec(c))) { specList(m[1].replace(/\btype\s+/g, '')).forEach(function (p) { parts.push('const ' + p[1] + ' = ' + t + '.' + p[0] + ';'); }); c = ''; }
      if (c) throw new Error(fileName + ': cannot read the import "' + all.trim() + '".');
      return ind + 'const ' + t + ' = ' + req(spec) + ';' + parts.join('') + nl(all);
    });
    text = text.replace(/^([ \t]*)import\s*(['"])([^'"]+)\2[ \t]*;?/gm, function (all, ind, q, spec) { return ind + req(spec) + ';'; });
    text = text.replace(/\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g, function (all, q, spec) { return '(' + req(spec).replace(/^await /, '') + ')'; });
    // exports
    text = text.replace(/^([ \t]*)export\s*\*\s*from\s*(['"])([^'"]+)\2[ \t]*;?/gm, function (all, ind, q, spec) {
      var t = '__m' + (++uid); return ind + 'const ' + t + ' = ' + req(spec) + ';Object.keys(' + t + ').forEach(function(k){if(k!=="default")Object.defineProperty(__exp,k,{enumerable:true,get:function(){return ' + t + '[k];}});});';
    });
    text = text.replace(/^([ \t]*)export\s*\{([^}]*)\}\s*from\s*(['"])([^'"]+)\3[ \t]*;?/gm, function (all, ind, list, q, spec) {
      var t = '__m' + (++uid); return ind + 'const ' + t + ' = ' + req(spec) + ';' + specList(list).map(function (p) { return getter(p[1], t + '.' + p[0]); }).join('') + nl(all);
    });
    text = text.replace(/^([ \t]*)export\s*\{([^}]*)\}[ \t]*;?/gm, function (all, ind, list) { specList(list).forEach(function (p) { exportsDefs.push(getter(p[1], p[0])); }); return ind + nl(all); });
    text = text.replace(/^([ \t]*)export\s+default\s+((?:async\s+)?function\s*\*?|class)(\s+[\w$]+)?/gm, function (all, ind, kind, name) {
      if (name) { exportsDefs.push(getter('default', name.trim())); return ind + kind + name; }
      return ind + '__exp.default = ' + kind;
    });
    text = text.replace(/^([ \t]*)export\s+default\s+/gm, function (all, ind) { return ind + '__exp.default = '; });
    text = text.replace(/^([ \t]*)export\s+((?:async\s+)?function\s*\*?|class|const|let|var|enum)\s+([\w$]+)/gm, function (all, ind, kind, name) {
      exportsDefs.push(getter(name, name)); return ind + kind + ' ' + name;
    });
    return { text: text, defs: exportsDefs.join('') };
  }
  function bundle(files, entryName, asModule) {
    // returns { code, map: [{ name, start }] }  (start = bundle line holding the file's line 1)
    var lines = [], map = [];
    if (!asModule) {
      lines.push('self.__wlMain = async function () {');
      map.push({ name: files[0].name, start: 2 });
      lines.push(files[0].text); lines.push('\n};');
      return { code: lines.join('\n'), map: map };
    }
    lines.push('self.__wlMain = async function () { "use strict"; var __mods = {}, __cache = {}; ' +
      'function __req(n) { var c = __cache[n]; if (c) return c.loading ? Promise.resolve(c.ex) : c.p; var f = __mods[n]; ' +
      'if (!f) return Promise.reject(new Error("Cannot find module \'./" + n + "\'. Add it with a line like // file: " + n)); ' +
      'c = __cache[n] = { ex: {}, loading: true }; c.p = f(c.ex, __req).then(function () { c.loading = false; return c.ex; }, function (e) { c.loading = false; throw e; }); return c.p; }');
    var line = 2;
    files.forEach(function (f) {
      var t = transformModule(f.text, f.name);
      lines.push('__mods[' + JSON.stringify(f.name) + '] = async function (__exp, __req) { "use strict"; ' + t.defs);
      map.push({ name: f.name, start: line + 1 });
      lines.push(t.text);
      lines.push('};');
      line += 2 + t.text.split('\n').length;
    });
    lines.push('await __req(' + JSON.stringify(entryName) + '); };');
    return { code: lines.join('\n'), map: map };
  }

  /* ---------- JavaScript worker ---------- */
  function workerMain() {
    var runId = 0, mainDone = false, timers = 0, lastPost = 0;
    function post(kind, text) { self.postMessage({ id: runId, kind: kind, text: String(text) }); }
    var lineMap = [];
    function lineOf(e) {
      var st = (e && e.stack) || '', m = /(?:blob:[^\s)]*?|<anonymous>|__wl_run\.js):(\d+):(\d+)/.exec(st);
      if (!m || !lineMap.length) return '';
      var L = +m[1], hit = null;
      lineMap.forEach(function (x) { if (L >= x.start) hit = x; });
      if (!hit) return '';
      return ' (' + (lineMap.length > 1 ? hit.name + ', ' : '') + 'line ' + (L - hit.start + 1) + ')';
    }
    function report(e, pre) {
      if (e && typeof e === 'object' && 'message' in e) post('error', (pre || 'Uncaught ') + (e.name || 'Error') + ': ' + e.message + lineOf(e));
      else post('error', (pre || 'Uncaught ') + api.fmt(e, 0, [], true));
    }
    var api;
    var _st = self.setTimeout.bind(self), _si = self.setInterval.bind(self), _ct = self.clearTimeout.bind(self), _ci = self.clearInterval.bind(self);
    var live = {};
    function settle() { _st(function () { if (mainDone && timers === 0 && !self.__wlPending) self.postMessage({ id: runId, kind: 'done' }); }, 30); }
    self.setTimeout = function (fn, ms) {
      var args = Array.prototype.slice.call(arguments, 2); timers++;
      var id = _st(function () { delete live[id]; timers--; try { if (typeof fn === 'function') fn.apply(null, args); } catch (e) { report(e); } settle(); }, ms);
      live[id] = 't'; return id;
    };
    self.clearTimeout = function (id) { if (live[id] === 't') { delete live[id]; timers--; settle(); } _ct(id); };
    self.setInterval = function (fn, ms) {
      var args = Array.prototype.slice.call(arguments, 2); timers++;
      var id = _si(function () { try { fn.apply(null, args); } catch (e) { report(e); } }, ms);
      live[id] = 'i'; return id;
    };
    self.clearInterval = function (id) { if (live[id] === 'i') { delete live[id]; timers--; settle(); } _ci(id); };
    self.addEventListener('error', function (e) { e.preventDefault(); report(e.error || { name: 'Error', message: e.message }); });
    self.addEventListener('unhandledrejection', function (e) { e.preventDefault(); report(e.reason, 'Uncaught (in promise) '); settle(); });
    self.onmessage = function (ev) {
      var d = ev.data; if (d.type !== 'run') return;
      runId = d.id;
      api = __WL_SHIM__(post, { stdin: d.stdin });
      var finish = function () { mainDone = true; settle(); };
      lineMap = d.map || [];
      self.__wlSettle = settle;
      // The learner's code is already part of this worker's own script (no blob: import, no eval),
      // so it also runs on pages whose security policy blocks loading scripts from blob: URLs.
      if (typeof self.__wlMain !== 'function') { finish(); return; }
      var p; try { p = self.__wlMain(); } catch (e) { report(e); finish(); return; }
      Promise.resolve(p).then(finish, function (e) { report(e); finish(); });
    };
  }
  var WORKER_SRC = '(' + workerMain.toString().replace('__WL_SHIM__', '(' + wlShim.toString() + ')') + ')();';
  var WORKER_LINES = WORKER_SRC.split('\n').length;

  /* ---------- TypeScript compiler worker (loaded once, reused) ---------- */
  function tsWorkerMain() {
    var ts, cache = {}, libSF = {};
    function get(url) {
      if (cache[url] !== undefined) return cache[url];
      var x = new XMLHttpRequest(); x.open('GET', url, false); x.send();
      cache[url] = x.status === 200 ? x.responseText : null; return cache[url];
    }
    self.onmessage = function (ev) {
      var d = ev.data;
      try {
        if (!ts) { importScripts(d.base + 'typescript.js'); ts = self.ts; }
        var json = Object.assign({ target: 'ES2022', module: 'ES2022', moduleResolution: 'bundler', moduleDetection: 'force', strict: true, lib: ['ES2022', 'DOM', 'DOM.Iterable'], skipLibCheck: true }, d.config || {});
        var conv = ts.convertCompilerOptionsFromJson(json, '/');
        var opts = conv.options; opts.noEmit = false; opts.outDir = undefined; opts.sourceMap = false;
        var files = {}; d.files.forEach(function (f) { files['/' + f.name] = f.text; });
        var LIB = '/__lib/';
        var host = {
          getSourceFile: function (fn, lang) {
            if (fn.indexOf(LIB) === 0) {
              var k = fn + '|' + (typeof lang === 'object' ? lang.languageVersion : lang);
              if (libSF[k]) return libSF[k];
              var t = get(d.base + fn.slice(LIB.length)); if (t == null) return undefined;
              return (libSF[k] = ts.createSourceFile(fn, t, lang));
            }
            return files[fn] === undefined ? undefined : ts.createSourceFile(fn, files[fn], lang);
          },
          getDefaultLibFileName: function (o) { return LIB + ts.getDefaultLibFileName(o); },
          getDefaultLibLocation: function () { return '/__lib'; },
          writeFile: function (fn, text) { out[fn.replace(/^\//, '')] = text; },
          getCurrentDirectory: function () { return '/'; },
          getDirectories: function () { return []; },
          directoryExists: function (p) { return p.indexOf('node_modules') < 0; },
          fileExists: function (fn) { return files[fn] !== undefined || (fn.indexOf(LIB) === 0 && get(d.base + fn.slice(LIB.length)) != null); },
          readFile: function (fn) { return files[fn] !== undefined ? files[fn] : fn.indexOf(LIB) === 0 ? get(d.base + fn.slice(LIB.length)) : undefined; },
          getCanonicalFileName: function (f) { return f; },
          useCaseSensitiveFileNames: function () { return true; },
          getNewLine: function () { return '\n'; }
        };
        var out = {};
        var program = ts.createProgram(Object.keys(files), opts, host);
        var diags = conv.errors.concat(ts.getPreEmitDiagnostics(program)).filter(function (g) { return !g.file || g.file.fileName.indexOf(LIB) !== 0; });
        var msgs = diags.map(function (g) {
          var where = '';
          if (g.file && g.start !== undefined) { var lc = g.file.getLineAndCharacterOfPosition(g.start); where = g.file.fileName.slice(1) + '(' + (lc.line + 1) + ',' + (lc.character + 1) + '): '; }
          return where + (g.category === 1 ? 'error' : 'warning') + ' TS' + g.code + ': ' + ts.flattenDiagnosticMessageText(g.messageText, '\n');
        });
        var errors = diags.filter(function (g) { return g.category === 1; }).length;
        program.emit();
        self.postMessage({ id: d.id, ok: true, errors: errors, messages: msgs, out: out, version: ts.version });
      } catch (e) {
        self.postMessage({ id: d.id, ok: false, message: String(e && e.message || e) });
      }
    };
  }
  var TS_WORKER_SRC = '(' + tsWorkerMain.toString() + ')();';
  var tsWorker = null, tsSeq = 0, tsWaiting = {};
  function compileTs(files, config) {
    if (!tsWorker) {
      tsWorker = new Worker(URL.createObjectURL(new Blob([TS_WORKER_SRC], { type: 'text/javascript' })));
      tsWorker.onmessage = function (e) { var cb = tsWaiting[e.data.id]; delete tsWaiting[e.data.id]; if (cb) cb(e.data); };
      tsWorker.onerror = function (e) { Object.keys(tsWaiting).forEach(function (k) { tsWaiting[k]({ ok: false, message: e.message || 'TypeScript compiler failed to load' }); }); tsWaiting = {}; tsWorker = null; };
    }
    var id = ++tsSeq;
    return new Promise(function (res) { tsWaiting[id] = res; tsWorker.postMessage({ id: id, base: TS_BASE, files: files, config: config }); });
  }

  /* ---------- iframe page for html blocks ---------- */
  var seq = 0;
  function buildPage(panes, token, opts) {
    var html = panes.html || '', css = panes.css, js = panes.js;
    var shim = '<script>(function(){var OFF=@@OFF@@,JSL=@@JSL@@,T=' + JSON.stringify(token) + ';function post(k,t){parent.postMessage({wlweb:T,kind:k,text:String(t)},"*");}' +
      'var api=(' + wlShim.toString() + ')(post,' + JSON.stringify({ stdin: opts.stdin || [], storage: opts.storage || {} }).replace(/</g, '\\u003c') + ');' +
      'window.addEventListener("error",function(e){if(e.target&&e.target!==window&&e.target.tagName){post("warn","Could not load "+e.target.tagName.toLowerCase()+": "+(e.target.src||e.target.href||""));return;}' +
      'var ln=e.lineno-OFF,where="";if(e.lineno){where=JSL>0&&ln>=JSL?" (JS tab, line "+(ln-JSL+1)+")":" (line "+ln+")";}' +
      'post("error","Uncaught "+(e.error&&e.error.name?e.error.name+": "+e.error.message:e.message)+where);},true);' +
      'window.addEventListener("unhandledrejection",function(e){var r=e.reason;post("error","Uncaught (in promise) "+(r&&r.message!==undefined?(r.name||"Error")+": "+r.message:api.fmt(r,0,[],true)));});' +
      'document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a||e.defaultPrevented)return;var h=a.getAttribute("href");if(h.charAt(0)==="#")return;e.preventDefault();post("log","[link] This preview stays on one page, so the link to "+h+" was not opened.");});' +
      'document.addEventListener("submit",function(e){if(e.defaultPrevented)return;e.preventDefault();var f=e.target,d=[];try{new FormData(f).forEach(function(v,k){d.push(k+"="+v);});}catch(x){}post("log","[form] Submitted "+(f.method||"get").toUpperCase()+" "+(f.getAttribute("action")||"(this page)")+(d.length?" with "+d.join("&"):""));});' +
      'function h(){post("height",Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0));}' +
      'window.addEventListener("load",function(){h();if(window.ResizeObserver)new ResizeObserver(h).observe(document.documentElement);});})();<\/script>';
    var hasDoc = /<html[\s>]|<body[\s>]|<head[\s>]/i.test(html);
    if (!hasDoc) html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>' + html + '</body></html>';
    if (css) html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, '<style>\n' + css + '\n</style></head>') : '<style>\n' + css + '\n</style>' + html;
    if (js) html = /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, '<script>\u0007\n' + js + '\n<\/script></body>') : html + '<script>\u0007\n' + js + '\n<\/script>';
    // shim goes first, on the same line, so error line numbers still match the learner's code
    if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, function (m) { return m + shim; });
    else if (/<html[^>]*>/i.test(html)) html = html.replace(/<html[^>]*>/i, function (m) { return m + shim; });
    else html = shim + html;
    // line numbers: OFF = lines the helper script adds; JSL = first line of the JS tab (0 when there is no JS tab)
    var off = (shim.match(/\n/g) || []).length, mark = html.indexOf('\u0007'), jsl = 0;
    if (mark >= 0) { jsl = (html.slice(0, mark).match(/\n/g) || []).length + 2 - off; html = html.replace('\u0007', ''); }
    return html.replace('@@OFF@@', String(off)).replace('@@JSL@@', String(jsl));
  }

  /* ---------- the runner UI ---------- */
  var runners = [];
  function Runner(block, index) {
    var mode = (block.getAttribute('data-wl-web') || 'html').toLowerCase();
    if (mode !== 'js' && mode !== 'ts') mode = 'html';
    this.mode = mode;
    var pres = block.querySelectorAll('pre');
    var panes = [];
    if (mode === 'html' && pres.length > 1) {
      Array.prototype.forEach.call(pres, function (p) {
        var l = (p.getAttribute('data-lang') || 'html').toLowerCase(); if (l === 'javascript') l = 'js';
        panes.push({ lang: l, label: l === 'js' ? 'JS' : l.toUpperCase(), original: p.textContent.replace(/^\n/, '').replace(/\s+$/, '') });
      });
    } else {
      panes.push({ lang: mode, label: mode.toUpperCase(), original: (pres[0] ? pres[0].textContent : '').replace(/^\n/, '').replace(/\s+$/, '') });
    }
    panes.forEach(function (p) { p.value = p.original; });
    this.panes = panes; this.cur = 0;
    var st = block.getAttribute('data-wl-stdin');
    this.stdinOriginal = st === null ? null : st.replace(/\\n/g, '\n');
    try { this.tsConfig = JSON.parse(block.getAttribute('data-wl-tsconfig') || 'null'); } catch (e) { this.tsConfig = null; }
    this.tsAlways = block.getAttribute('data-wl-ts-run') === 'always';
    this.storage = {};
    var title = findTitle(block) || (mode === 'html' ? 'Web page example' : mode === 'ts' ? 'TypeScript example' : 'JavaScript example');
    var id = 'wlweb-' + index;
    var pill = mode === 'html' ? 'Web' : mode.toUpperCase();
    var fname = mode === 'html' ? 'Live preview' : mode === 'ts' ? 'TypeScript ' + TS_VER.replace(/\.\d+$/, '') + ' \u00b7 console' : 'JavaScript \u00b7 console';
    var root = document.createElement('div');
    root.className = 'wl-run wl-web wl-web--' + mode; root.id = id;
    root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'Runnable ' + (mode === 'html' ? 'web page' : mode === 'ts' ? 'TypeScript' : 'JavaScript') + ' example: ' + title);
    var tabs = panes.length > 1 ? '<div class="wl-web-tabs" role="tablist">' + panes.map(function (p, i) {
      return '<button type="button" role="tab" class="wl-web-tab' + (i ? '' : ' is-on') + '" aria-selected="' + (i ? 'false' : 'true') + '" data-pane="' + i + '">' + p.label + '</button>';
    }).join('') + '</div>' : '';
    var runLabel = mode === 'html' ? 'Run page' : mode === 'ts' ? 'Compile and run' : 'Run JavaScript';
    root.innerHTML =
      '<div class="wl-run-head">' +
        '<span class="wl-run-pill wl-web-pill">' + pill + '</span>' +
        '<span class="wl-run-title">' + esc(title) + '</span>' +
        '<span class="wl-run-fname">' + fname + '</span>' +
        '<span class="wl-run-head-actions">' +
          '<button type="button" class="wl-run-icon" data-act="copy" aria-label="Copy code">Copy</button>' +
          '<button type="button" class="wl-run-icon" data-act="expand" aria-expanded="false">\u2922 Expand</button>' +
        '</span>' +
      '</div>' + tabs +
      '<div class="wl-run-editor">' +
        '<div class="wl-run-layer">' +
          '<div class="wl-run-gutter" aria-hidden="true"></div>' +
          '<div class="wl-run-code">' +
            '<pre class="wl-run-hl" aria-hidden="true"><code></code></pre>' +
            '<textarea class="wl-run-input" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" ' +
              'aria-label="Code editor: ' + esc(title) + '" aria-describedby="' + id + '-kbd"></textarea>' +
          '</div>' +
        '</div>' +
      '</div>' +
      (this.stdinOriginal !== null ? '<div class="wl-run-stdin"><label for="' + id + '-in">Answers for prompt() and confirm() <span>(one per line, used in order)</span></label><textarea id="' + id + '-in" rows="2"></textarea></div>' : '') +
      '<div class="wl-run-bar">' +
        '<button type="button" class="wl-run-btn" data-act="run"><span aria-hidden="true">\u25B7</span> ' + runLabel + '</button>' +
        '<button type="button" class="wl-run-stop" data-act="stop" hidden>\u25A0 Stop</button>' +
        (mode === 'html' ? '<label class="wl-web-live"><input type="checkbox" checked> Live update</label>' : '') +
        '<span class="wl-run-status" aria-live="polite"></span>' +
        '<button type="button" class="wl-run-reset" data-act="reset"><span aria-hidden="true">\u21BA</span> Reset</button>' +
      '</div>' +
      '<p class="wl-run-kbd" id="' + id + '-kbd"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> ' + (mode === 'html' ? 'refreshes the preview' : 'runs the code') + '. Reset brings back the original example, so you cannot break anything. To leave the editor with the keyboard, press <kbd>Esc</kbd> and then <kbd>Tab</kbd>.</p>' +
      (mode === 'html'
        ? '<div class="wl-web-preview"><div class="wl-web-frame-label">Preview</div><div class="wl-web-frame-wrap"></div><div class="wl-web-console-label">Console</div><pre class="wl-run-stdout wl-web-console" role="log" aria-live="polite" aria-label="Console output"></pre></div>'
        : '<div class="wl-run-out" hidden><pre class="wl-run-stdout" role="log" aria-live="polite" aria-label="Console output"></pre></div>' +
          (mode === 'ts' ? '<details class="wl-web-emit" hidden><summary>Show the JavaScript that TypeScript produced</summary><pre></pre></details>' : ''));
    block.parentNode.replaceChild(root, block);
    this.root = root;
    this.ta = root.querySelector('.wl-run-input');
    this.hl = root.querySelector('.wl-run-hl code');
    this.gutter = root.querySelector('.wl-run-gutter');
    this.outBox = root.querySelector('.wl-run-out');
    this.outEl = root.querySelector('.wl-run-stdout');
    this.statusEl = root.querySelector('.wl-run-status');
    this.runBtn = root.querySelector('[data-act="run"]');
    this.stopBtn = root.querySelector('[data-act="stop"]');
    this.expandBtn = root.querySelector('[data-act="expand"]');
    this.stdinEl = root.querySelector('.wl-run-stdin textarea');
    this.liveEl = root.querySelector('.wl-web-live input');
    this.frameWrap = root.querySelector('.wl-web-frame-wrap');
    this.emitEl = root.querySelector('.wl-web-emit');
    if (this.stdinEl) this.stdinEl.value = this.stdinOriginal;
    this.escMode = false;
    this.ta.value = panes[0].value;
    this.update();
    this.bind();
    if (mode === 'html') this.run();
  }
  Runner.prototype.update = function () {
    var v = this.ta.value;
    this.panes[this.cur].value = v;
    this.hl.innerHTML = highlight(this.panes[this.cur].lang, v) + '\n';
    var n = v.split('\n').length, g = '';
    for (var i = 1; i <= n; i++) g += i + '\n';
    this.gutter.textContent = g;
  };
  Runner.prototype.insert = function (text) {
    var ta = this.ta, ok = false;
    ta.focus();
    try { ok = document.execCommand && document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok) ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    this.update();
  };
  Runner.prototype.showPane = function (i) {
    this.panes[this.cur].value = this.ta.value;
    this.cur = i; this.ta.value = this.panes[i].value; this.update();
    Array.prototype.forEach.call(this.root.querySelectorAll('.wl-web-tab'), function (b, j) { b.classList.toggle('is-on', j === i); b.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
  };
  Runner.prototype.bind = function () {
    var self = this, ta = this.ta, timer = null;
    ta.addEventListener('input', function () {
      self.update();
      if (self.mode === 'html' && self.liveEl && self.liveEl.checked) { clearTimeout(timer); timer = setTimeout(function () { self.run(); }, 700); }
    });
    ta.addEventListener('scroll', function () { self.hl.parentNode.scrollTop = ta.scrollTop; self.hl.parentNode.scrollLeft = ta.scrollLeft; });
    ta.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); self.run(); return; }
      if (e.key === 'Escape') {
        if (self.escMode && self.root.classList.contains('wl-run--full')) self.toggleExpand(false);
        self.escMode = true; return;
      }
      if (e.key === 'Tab') {
        if (self.escMode) { self.escMode = false; return; }
        e.preventDefault(); self.insert('  '); return;
      }
      self.escMode = false;
    });
    this.root.addEventListener('click', function (e) {
      var tab = e.target.closest('.wl-web-tab');
      if (tab) { self.showPane(+tab.getAttribute('data-pane')); return; }
      var btn = e.target.closest('[data-act]');
      if (!btn || !self.root.contains(btn)) return;
      var act = btn.getAttribute('data-act');
      if (act === 'run') self.run();
      else if (act === 'stop') self.stop('Stopped.');
      else if (act === 'reset') self.reset();
      else if (act === 'copy') self.copy(btn);
      else if (act === 'expand') self.toggleExpand();
    });
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.wlweb !== self.token || !self.frame || e.source !== self.frame.contentWindow) return;
      if (d.kind === 'height') { if (!self.root.classList.contains('wl-run--full')) self.frame.style.height = Math.min(Math.max(+d.text || 0, 120), 560) + 'px'; return; }
      if (d.kind === 'storage') { try { self.storage = JSON.parse(d.text); } catch (x) {} return; }
      self.print(d.kind, d.text);
    });
  };
  Runner.prototype.print = function (kind, text) {
    if (kind === 'clear') { this.outEl.textContent = ''; return; }
    var s = document.createElement('span');
    s.className = kind === 'error' ? 'wl-run-err' : kind === 'warn' ? 'wl-web-warn' : kind === 'alert' ? 'wl-web-alert' : kind === 'note' ? 'wl-run-note' : kind === 'tserr' ? 'wl-run-err wl-web-tserr' : '';
    s.textContent = text + '\n';
    this.outEl.appendChild(s);
    if (kind === 'error' || kind === 'tserr') this.hadError = true;
  };
  Runner.prototype.setStatus = function (text, cls) {
    this.statusEl.textContent = text;
    this.statusEl.className = 'wl-run-status' + (cls ? ' is-' + cls : '');
  };
  Runner.prototype.stdin = function () {
    var v = this.stdinEl ? this.stdinEl.value : '';
    return v === '' ? [] : v.split('\n');
  };
  Runner.prototype.panesByLang = function () {
    var o = {}; this.panes.forEach(function (p) { o[p.lang] = (o[p.lang] ? o[p.lang] + '\n' : '') + p.value; }); return o;
  };
  Runner.prototype.run = function () {
    this.update();
    if (this.mode === 'html') return this.runHtml();
    return this.runCode();
  };
  Runner.prototype.runHtml = function () {
    this.token = 'wlw' + (++seq) + '-' + Math.random().toString(36).slice(2, 8);
    this.outEl.textContent = ''; this.hadError = false;
    var f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts allow-forms');
    f.setAttribute('title', 'Live preview of your page');
    f.className = 'wl-web-frame';
    f.srcdoc = buildPage(this.panesByLang(), this.token, { stdin: this.stdin(), storage: this.storage });
    if (this.frame) f.style.height = this.frame.style.height;
    this.frameWrap.innerHTML = ''; this.frameWrap.appendChild(f); this.frame = f;
    this.setStatus('Preview updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + '.', 'ok');
    return Promise.resolve();
  };
  Runner.prototype.cleanup = function () {
    if (this.worker) { this.worker.terminate(); this.worker = null; }
    (this.blobs || []).forEach(function (u) { URL.revokeObjectURL(u); }); this.blobs = [];
    clearTimeout(this.limitTimer); clearTimeout(this.graceTimer);
  };
  Runner.prototype.stop = function (msg, cls) {
    var was = !!this.worker;
    this.cleanup();
    this.root.classList.remove('is-running');
    this.runBtn.disabled = false; this.stopBtn.hidden = true;
    if (msg && was) { this.print('note', msg); this.setStatus(msg, cls || 'warn'); }
    if (this.resolveRun) { var r = this.resolveRun; this.resolveRun = null; r(); }
  };
  Runner.prototype.runCode = function () {
    var self = this;
    this.cleanup();
    this.outBox.hidden = false; this.outEl.textContent = ''; this.hadError = false;
    if (this.emitEl) { this.emitEl.hidden = true; }
    this.root.classList.add('is-running'); this.runBtn.disabled = true; this.stopBtn.hidden = false;
    var ext = this.mode === 'ts' ? 'ts' : 'js';
    var split = splitFiles(this.panes[0].value, ext);
    var done = new Promise(function (r) { self.resolveRun = r; });
    var go = function (files, forceModule) {
      var named = files.map(function (f) { return { name: modName(f.name), text: f.text }; });
      var entryName = named[0].name;
      var isModule = forceModule || split.multi || files.some(function (f) { return /^\s*(import|export)\s/m.test(f.text); });
      var built;
      try { built = bundle(named, entryName, isModule); }
      catch (e) { self.print('error', e.message); self.setStatus('Could not start.', 'error'); self.stop(); return; }
      var syntaxErr = null;
      try { new Function(built.code); } catch (e) { if (e instanceof SyntaxError) syntaxErr = e; }   // a security policy may forbid new Function: then the worker reports it
      if (syntaxErr) {
        self.print('error', 'SyntaxError: ' + syntaxErr.message);
        self.print('note', 'Nothing ran because the code has a typo JavaScript cannot read. Fix it and run again.');
        self.setStatus('Syntax error.', 'error'); self.stop(); return;
      }
      built.map.forEach(function (x) { x.start += WORKER_LINES; });
      self.blobs = [];
      var w = new Worker(URL.createObjectURL(new Blob([WORKER_SRC + '\n' + built.code], { type: 'text/javascript' })));
      self.worker = w;
      var runId = ++seq, started = Date.now();
      w.onmessage = function (e) {
        var d = e.data; if (d.id !== runId) return;
        if (d.kind === 'done') {
          var secs = ((Date.now() - started) / 1000).toFixed(2);
          if (!self.outEl.textContent) self.print('note', '(The code ran but printed nothing. Use console.log() to see values.)');
          self.setStatus(self.hadError ? 'Finished with an error after ' + secs + ' s.' : 'Finished in ' + secs + ' s.', self.hadError ? 'error' : 'ok');
          self.graceTimer = setTimeout(function () { self.stop(); }, 1500);
          self.root.classList.remove('is-running'); self.runBtn.disabled = false; self.stopBtn.hidden = true;
          if (self.resolveRun) { var r = self.resolveRun; self.resolveRun = null; r(); }
          return;
        }
        self.print(d.kind, d.text);
      };
      w.onerror = function (e) { e.preventDefault(); self.print('error', /^Uncaught/.test(e.message || '') ? e.message : 'Uncaught ' + (e.message || 'error')); if (/SyntaxError/.test(e.message || '')) { self.setStatus('Syntax error.', 'error'); self.stop(); } };
      self.limitTimer = setTimeout(function () { self.stop('Stopped after ' + (TIME_LIMIT / 1000) + ' seconds. Look for a loop that never ends or a timer that keeps repeating (setInterval without clearInterval).', 'warn'); }, TIME_LIMIT);
      self.setStatus('Running\u2026');
      w.postMessage({ type: 'run', id: runId, map: built.map, stdin: self.stdin() });
    };
    if (this.mode === 'ts') {
      this.setStatus(tsWorker ? 'Type-checking\u2026' : 'Loading the TypeScript compiler (first run only)\u2026');
      compileTs(split.files, this.tsConfig).then(function (r) {
        if (!self.resolveRun) return;
        if (!r.ok) { self.print('error', 'The TypeScript compiler could not load: ' + r.message); self.setStatus('Compiler unavailable (are you offline?).', 'error'); self.stop(); return; }
        r.messages.forEach(function (m) { self.print(/: error TS/.test(m) ? 'tserr' : 'warn', m); });
        var js = Object.keys(r.out).filter(function (k) { return /\.js$/.test(k); });
        if (self.emitEl) {
          self.emitEl.hidden = false;
          self.emitEl.querySelector('pre').textContent = Object.keys(r.out).map(function (k) { return (Object.keys(r.out).length > 1 ? '// ' + k + '\n' : '') + r.out[k]; }).join('\n');
        }
        if (r.errors) {
          self.print('note', 'Found ' + r.errors + ' type error' + (r.errors > 1 ? 's' : '') + '.' + (self.tsAlways && js.length ? ' The JavaScript still runs below, because tsc emits it unless noEmitOnError is on.' : ' Fix ' + (r.errors > 1 ? 'them' : 'it') + ', then run again.'));
          if (!self.tsAlways || !js.length) { self.setStatus('Type error' + (r.errors > 1 ? 's' : '') + ' found.', 'error'); self.stop(); return; }
        }
        if (!js.length) { self.print('note', 'TypeScript produced no JavaScript (noEmitOnError is on).'); self.setStatus('Nothing emitted.', 'warn'); self.stop(); return; }
        var ordered = split.files.map(function (f) { var n = f.name.replace(/\.ts$/, '.js'); return { name: n, text: r.out[n] || '' }; });
        go(ordered, true);
      });
    } else {
      go(split.files, false);
    }
    return done;
  };
  Runner.prototype.reset = function () {
    if (this.worker) this.stop();
    this.panes.forEach(function (p) { p.value = p.original; });
    this.ta.value = this.panes[this.cur].value; this.update();
    if (this.stdinEl) this.stdinEl.value = this.stdinOriginal;
    this.storage = {};
    if (this.mode === 'html') { this.run(); this.setStatus('Reset to the original example.'); }
    else { this.outEl.textContent = ''; this.outBox.hidden = true; if (this.emitEl) this.emitEl.hidden = true; this.setStatus('Reset to the original example.'); }
  };
  Runner.prototype.copy = function (btn) {
    var text = this.panes.length > 1 ? this.panes.map(function (p) { return '/* ' + p.label + ' */\n' + p.value; }).join('\n\n') : this.ta.value;
    var done = function () { var t = btn.textContent; btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = t; }, 1400); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
    else { this.ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} }
  };
  Runner.prototype.toggleExpand = function (force) {
    var on = force === undefined ? !this.root.classList.contains('wl-run--full') : force;
    this.root.classList.toggle('wl-run--full', on);
    document.body.classList.toggle('wl-run-noscroll', on);
    this.expandBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
    this.expandBtn.textContent = on ? '\u2715 Close' : '\u2922 Expand';
    if (this.frame) this.frame.style.height = on ? '55vh' : '';
    if (on) this.ta.focus();
  };

  function init() {
    var blocks = document.querySelectorAll('.code-block[data-wl-web]');
    Array.prototype.forEach.call(blocks, function (b, i) { runners.push(new Runner(b, i)); });
  }
  window.WLWeb = { runners: runners, buildPage: buildPage, splitFiles: splitFiles, shim: wlShim, highlight: highlight, version: 1 };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
