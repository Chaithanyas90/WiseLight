/* WiseLight Unity Catalog mode for the SQL console (sql-uc.js, v1)
 * Loaded by the sqlrunner worker for blocks with data-wl-mode="uc".
 * Emulates the Unity Catalog parts the course teaches on top of SQLite:
 *  - three-level names catalog.schema.table, USE CATALOG / USE SCHEMA, SHOW CATALOGS/SCHEMAS/TABLES
 *  - ownership, GRANT / REVOKE / SHOW GRANTS with inheritance (catalog > schema > table)
 *  - privilege checks: USE CATALOG + USE SCHEMA + SELECT / MODIFY / CREATE TABLE
 *  - SQL UDFs, row filters (SET ROW FILTER) and column masks (SET MASK)
 *  - tags, comments, owners, DESCRIBE, information_schema views
 *  - current_user(), is_account_group_member(), sandbox-only: SET wl.user = '<user>'
 * It is a teaching model, not Databricks: no Delta, no volumes, no lineage.
 */
(function (root) {
  'use strict';
  var USERS = ['learner@wiselight.dev', 'analyst@wiselight.dev', 'finance@wiselight.dev', 'engineer@wiselight.dev', 'auditor@wiselight.dev'];
  var GROUPS = {
    'account users': USERS.slice(),
    'admins': ['learner@wiselight.dev'],
    'data_engineers': ['learner@wiselight.dev', 'engineer@wiselight.dev'],
    'analysts': ['analyst@wiselight.dev'],
    'finance': ['finance@wiselight.dev'],
    'auditors': ['auditor@wiselight.dev']
  };
  var PRIVS = ['ALL PRIVILEGES', 'SELECT', 'MODIFY', 'USE CATALOG', 'USE SCHEMA', 'CREATE SCHEMA', 'CREATE TABLE', 'CREATE FUNCTION',
    'CREATE VOLUME', 'EXECUTE', 'BROWSE', 'APPLY TAG', 'MANAGE', 'READ VOLUME', 'WRITE VOLUME', 'REFRESH'];
  var KW = /^(where|group|order|limit|join|inner|left|right|full|cross|on|union|having|set|values|select|natural|using|window|except|intersect)$/i;

  function UCError(cls, msg) { var e = new Error('[' + cls + '] ' + msg); e.uc = true; return e; }

  function newState() {
    var st = { user: USERS[0], catalog: 'main', schema: 'default', catalogs: {}, objects: {}, grants: [], functions: {} };
    addObj(st, 'catalog', 'main', USERS[0]);
    addObj(st, 'schema', 'main.default', USERS[0]);
    addObj(st, 'catalog', 'system', 'System user');
    addObj(st, 'schema', 'system.information_schema', 'System user');
    st.grants.push({ p: 'account users', priv: 'USE CATALOG', type: 'catalog', obj: 'system' });
    st.grants.push({ p: 'account users', priv: 'USE SCHEMA', type: 'schema', obj: 'system.information_schema' });
    st.grants.push({ p: 'account users', priv: 'SELECT', type: 'schema', obj: 'system.information_schema' });
    return st;
  }
  function addObj(st, type, name, owner, extra) {
    var o = { type: type, name: name, owner: owner, comment: null, tags: {}, colTags: {}, masks: {}, filter: null, created: new Date('2026-12-28T09:00:00Z').toISOString() };
    for (var k in extra || {}) o[k] = extra[k];
    st.objects[name] = o;
    return o;
  }

  /* ---------- text helpers ---------- */
  function splitStatements(sql) {
    var out = [], cur = '', q = null, i, c;
    for (i = 0; i < sql.length; i++) {
      c = sql[i];
      if (q) {
        cur += c;
        if (q === '--' && c === '\n') q = null;
        else if (q === '/*' && c === '/' && sql[i - 1] === '*') q = null;
        else if (q.length === 1 && c === q) q = null;
        continue;
      }
      if (c === '-' && sql[i + 1] === '-') { q = '--'; cur += c; continue; }
      if (c === '/' && sql[i + 1] === '*') { q = '/*'; cur += c; continue; }
      if (c === "'" || c === '"' || c === '`') { q = c; cur += c; continue; }
      if (c === ';') { if (strip(cur)) out.push(cur.trim()); cur = ''; continue; }
      cur += c;
    }
    if (strip(cur)) out.push(cur.trim());
    return out;
  }
  function strip(s) { return s.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').trim(); }
  /* apply fn to the parts of s outside '...' strings */
  function outside(s, fn) {
    var parts = s.split(/('(?:[^']|'')*')/);
    for (var i = 0; i < parts.length; i += 2) parts[i] = fn(parts[i]);
    return parts.join('');
  }
  function unq(n) { return n.replace(/`/g, '').trim(); }
  function lit(v) { return v === null || v === undefined ? 'NULL' : "'" + String(v).replace(/'/g, "''") + "'"; }
  function sqlName(full) { return '"' + full.split('.').join('__') + '"'; }

  function resolve(st, name, kind) {
    var p = unq(name).split('.');
    if (kind === 'catalog') return p[0];
    if (kind === 'schema') return p.length === 1 ? st.catalog + '.' + p[0] : p.join('.');
    if (p.length === 1) return st.catalog + '.' + st.schema + '.' + p[0];
    if (p.length === 2) return st.catalog + '.' + p.join('.');
    return p.join('.');
  }
  function groupsOf(u) { return Object.keys(GROUPS).filter(function (g) { return GROUPS[g].indexOf(u) !== -1; }); }
  function principals(u) { return [u].concat(groupsOf(u)); }
  function ancestors(name) { var p = name.split('.'), out = []; for (var i = p.length; i > 0; i--) out.push(p.slice(0, i).join('.')); return out; }
  function isOwner(st, u, name) {
    var ps = principals(u);
    return ancestors(name).some(function (a) { var o = st.objects[a]; return o && ps.indexOf(o.owner) !== -1; });
  }
  function has(st, u, priv, name) {
    if (isOwner(st, u, name)) return true;
    var ps = principals(u), anc = ancestors(name);
    return st.grants.some(function (g) {
      return ps.indexOf(g.p) !== -1 && anc.indexOf(g.obj) !== -1 && (g.priv === priv || g.priv === 'ALL PRIVILEGES');
    });
  }
  function typeLabel(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function need(st, priv, name) {
    var o = st.objects[name];
    if (!has(st, st.user, priv, name))
      throw UCError('INSUFFICIENT_PERMISSIONS', 'Insufficient privileges:\nUser ' + st.user + ' does not have ' + priv + ' on ' + typeLabel(o ? o.type : 'table') + " '" + name + "'.");
  }
  function needUse(st, full) {
    var p = full.split('.');
    if (!st.objects[p[0]]) throw UCError('NO_SUCH_CATALOG_EXCEPTION', "Catalog '" + p[0] + "' was not found.");
    need(st, 'USE CATALOG', p[0]);
    if (p.length > 1) {
      if (!st.objects[p[0] + '.' + p[1]]) throw UCError('SCHEMA_NOT_FOUND', "The schema `" + p[0] + '`.`' + p[1] + '` cannot be found.');
      need(st, 'USE SCHEMA', p[0] + '.' + p[1]);
    }
  }
  function needTable(st, full) {
    var o = st.objects[full];
    if (!o || (o.type !== 'table' && o.type !== 'view'))
      throw UCError('TABLE_OR_VIEW_NOT_FOUND', 'The table or view `' + full.split('.').join('`.`') + '` cannot be found. Verify the spelling and correctness of the schema and catalog.');
    needUse(st, full.split('.').slice(0, 2).join('.'));
    return o;
  }

  /* ---------- expression rewriting ---------- */
  function topArgs(s) {
    var out = [], d = 0, cur = '', q = null;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { cur += c; if (c === q) q = null; continue; }
      if (c === "'") { q = c; cur += c; continue; }
      if (c === '(') d++;
      if (c === ')') d--;
      if (c === ',' && d === 0) { out.push(cur.trim()); cur = ''; continue; }
      cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function inlineFunctions(st, sql, depth) {
    depth = depth || 0;
    if (depth > 5) return sql;
    var names = Object.keys(st.functions);
    if (!names.length) return sql;
    var changed = false;
    names.forEach(function (full) {
      var fn = st.functions[full], short = full.split('.').pop();
      var re = new RegExp('(?:\\b[\\w`]+\\.)?(?:\\b[\\w`]+\\.)?`?\\b' + short + '\\b`?\\s*\\(', 'gi');
      var m, out = '', last = 0;
      sql = outside(sql, function (part) {
        var res = '', pos = 0, mm;
        re.lastIndex = 0;
        while ((mm = re.exec(part))) {
          var start = mm.index, i = re.lastIndex, d = 1;
          while (i < part.length && d) { if (part[i] === '(') d++; else if (part[i] === ')') d--; i++; }
          var args = topArgs(part.slice(re.lastIndex, i - 1));
          var body = fn.body;
          fn.params.forEach(function (p, k) { body = body.replace(new RegExp('\\b' + p + '\\b', 'gi'), '(' + (args[k] !== undefined ? args[k] : 'NULL') + ')'); });
          res += part.slice(pos, start) + '(' + body + ')';
          pos = i; re.lastIndex = i; changed = true;
        }
        return res + part.slice(pos);
      });
    });
    return changed ? inlineFunctions(st, sql, depth + 1) : sql;
  }
  function builtins(st, sql) {
    return outside(sql, function (p) {
      return p
        .replace(/\bcurrent_user\s*\(\s*\)/gi, lit(st.user))
        .replace(/\bsession_user\s*\(\s*\)/gi, lit(st.user))
        .replace(/\bcurrent_catalog\s*\(\s*\)/gi, lit(st.catalog))
        .replace(/\bcurrent_schema\s*\(\s*\)/gi, lit(st.schema))
        .replace(/\bcurrent_database\s*\(\s*\)/gi, lit(st.schema))
        .replace(/\bcurrent_timestamp\s*\(\s*\)/gi, 'CURRENT_TIMESTAMP')
        .replace(/\b(?:is_account_group_member|is_member)\s*\(\s*$/gi, function (x) { return x; })
        .replace(/\bIF\s*\(/gi, 'IIF(')
        .replace(/\bNVL\s*\(/gi, 'IFNULL(')
        .replace(/\bsha2\s*\(/gi, 'wl_hash(');
    }).replace(/\b(?:is_account_group_member|is_member)\s*\(\s*'([^']*)'\s*\)/gi, function (_, g) {
      return groupsOf(st.user).indexOf(g) !== -1 ? '1' : '0';
    });
  }

  /* ---------- table references ---------- */
  var REF = /\b(FROM|JOIN|INTO|UPDATE|TABLE)\s+((?:`[^`]+`|[A-Za-z_][\w]*)(?:\.(?:`[^`]+`|[A-Za-z_][\w]*)){0,2})/gi;
  function refs(st, sql) {
    var out = [], m;
    outside(sql, function (p) {
      REF.lastIndex = 0;
      while ((m = REF.exec(p))) {
        var raw = unq(m[2]);
        if (/^information_schema\./i.test(raw) || /\.information_schema\./i.test(raw) || /^\(/.test(raw)) continue;
        if (KW.test(raw)) continue;
        out.push({ kw: m[1].toUpperCase(), full: resolve(st, raw, 'table') });
      }
      return p;
    });
    return out;
  }
  function cteNames(sql) {
    var out = [], m, re = /(?:\bWITH\s+(?:RECURSIVE\s+)?|,\s*)([A-Za-z_]\w*)\s+AS\s*\(/gi;
    while ((m = re.exec(sql))) out.push(m[1].toLowerCase());
    return out;
  }
  function rewriteRefs(st, sql, db, protect) {
    var ctes = cteNames(sql);
    return outside(sql, function (p) {
      return p.replace(REF, function (all, kw, name, off, str) {
        var raw = unq(name);
        if (KW.test(raw)) return all;
        if (/information_schema\.(\w+)$/i.test(raw)) return kw + ' "__is_' + raw.split('.').pop().toLowerCase() + '"';
        if (raw.indexOf('.') === -1 && ctes.indexOf(raw.toLowerCase()) !== -1) return all;
        var full = resolve(st, raw, 'table'), o = st.objects[full];
        var tgt = sqlName(full);
        if (o && (o.filter || Object.keys(o.masks).length) && (kw === 'FROM' || kw === 'JOIN') && !protect) {
          var rest = str.slice(off + all.length), am = /^\s+(?:AS\s+)?([A-Za-z_]\w*)/i.exec(rest);
          var alias = am && !KW.test(am[1]) ? '' : ' AS ' + full.split('.').pop();
          return kw + ' ' + secured(st, o, db) + alias;
        }
        return kw + ' ' + tgt;
      });
    });
  }
  function secured(st, o, db) {
    var cols = db.query('PRAGMA table_info(' + sqlName(o.name) + ')').rows.map(function (r) { return r[1]; });
    var proj = cols.map(function (c) {
      var m = o.masks[c.toLowerCase()];
      if (!m) return '"' + c + '"';
      return builtins(st, inlineFunctions(st, m.fn + '(' + [c].concat(m.using).join(', ') + ')')) + ' AS "' + c + '"';
    }).join(', ');
    var where = o.filter ? ' WHERE ' + builtins(st, inlineFunctions(st, o.filter.fn + '(' + o.filter.cols.join(', ') + ')')) : '';
    return '(SELECT ' + proj + ' FROM ' + sqlName(o.name) + where + ')';
  }

  /* ---------- information_schema ---------- */
  function refreshInfoSchema(st, db) {
    var T = {
      catalogs: ['catalog_name', 'catalog_owner', 'comment'],
      schemata: ['catalog_name', 'schema_name', 'schema_owner', 'comment'],
      tables: ['table_catalog', 'table_schema', 'table_name', 'table_type', 'table_owner', 'comment'],
      columns: ['table_catalog', 'table_schema', 'table_name', 'column_name', 'ordinal_position', 'data_type'],
      table_privileges: ['grantor', 'grantee', 'table_catalog', 'table_schema', 'table_name', 'privilege_type'],
      schema_privileges: ['grantor', 'grantee', 'catalog_name', 'schema_name', 'privilege_type'],
      catalog_privileges: ['grantor', 'grantee', 'catalog_name', 'privilege_type'],
      table_tags: ['catalog_name', 'schema_name', 'table_name', 'tag_name', 'tag_value'],
      column_tags: ['catalog_name', 'schema_name', 'table_name', 'column_name', 'tag_name', 'tag_value'],
      column_masks: ['table_catalog', 'table_schema', 'table_name', 'column_name', 'mask_name', 'using_columns'],
      row_filters: ['table_catalog', 'table_schema', 'table_name', 'filter_name', 'target_columns'],
      routines: ['specific_catalog', 'specific_schema', 'routine_name', 'routine_definition', 'routine_owner']
    };
    var rows = {}; Object.keys(T).forEach(function (k) { rows[k] = []; });
    Object.keys(st.objects).sort().forEach(function (n) {
      var o = st.objects[n], p = n.split('.');
      if (o.type === 'catalog') rows.catalogs.push([n, o.owner, o.comment]);
      if (o.type === 'schema') rows.schemata.push([p[0], p[1], o.owner, o.comment]);
      if (o.type === 'table' || o.type === 'view') {
        rows.tables.push([p[0], p[1], p[2], o.type === 'view' ? 'VIEW' : 'MANAGED', o.owner, o.comment]);
        var cols = []; try { cols = db.query('PRAGMA table_info(' + sqlName(n) + ')').rows; } catch (e) {}
        cols.forEach(function (c) { rows.columns.push([p[0], p[1], p[2], c[1], c[0] + 1, (c[2] || 'STRING').toUpperCase()]); });
        Object.keys(o.tags).forEach(function (t) { rows.table_tags.push([p[0], p[1], p[2], t, o.tags[t]]); });
        Object.keys(o.colTags).forEach(function (c) { Object.keys(o.colTags[c]).forEach(function (t) { rows.column_tags.push([p[0], p[1], p[2], c, t, o.colTags[c][t]]); }); });
        Object.keys(o.masks).forEach(function (c) { rows.column_masks.push([p[0], p[1], p[2], c, o.masks[c].fn, o.masks[c].using.join(',')]); });
        if (o.filter) rows.row_filters.push([p[0], p[1], p[2], o.filter.fn, o.filter.cols.join(',')]);
      }
    });
    st.grants.forEach(function (g) {
      var p = g.obj.split('.'), grantor = (st.objects[g.obj] || {}).owner || 'System user';
      if (g.type === 'table' || g.type === 'view') rows.table_privileges.push([grantor, g.p, p[0], p[1], p[2], g.priv]);
      if (g.type === 'schema') rows.schema_privileges.push([grantor, g.p, p[0], p[1], g.priv]);
      if (g.type === 'catalog') rows.catalog_privileges.push([grantor, g.p, p[0], g.priv]);
    });
    Object.keys(st.functions).forEach(function (n) { var p = n.split('.'), f = st.functions[n]; rows.routines.push([p[0], p[1], p[2], f.body, f.owner]); });
    Object.keys(T).forEach(function (k) {
      db.query('DROP TABLE IF EXISTS "__is_' + k + '"');
      db.query('CREATE TEMP TABLE "__is_' + k + '" (' + T[k].join(', ') + ')');
      rows[k].forEach(function (r) { db.query('INSERT INTO "__is_' + k + '" VALUES (' + r.map(function (v) { return typeof v === 'number' ? v : lit(v); }).join(', ') + ')'); });
    });
  }

  /* ---------- statements ---------- */
  function table(cols, rows) { return { columns: cols, rows: rows }; }
  function ok(msg) { return { changed: 0, message: msg }; }
  function parsePrincipal(s) { var p = unq(s.trim()); if (USERS.indexOf(p) === -1 && !GROUPS[p]) throw UCError('PRINCIPAL_DOES_NOT_EXIST', 'Could not find principal with name ' + p + '.'); return p; }
  var OBJ_RE = '(CATALOG|SCHEMA|DATABASE|TABLE|VIEW|FUNCTION)?\\s*((?:`[^`]+`|[\\w]+)(?:\\.(?:`[^`]+`|[\\w]+)){0,2})';

  function objOf(st, kind, name) {
    kind = (kind || 'TABLE').toUpperCase(); if (kind === 'DATABASE') kind = 'SCHEMA';
    var type = kind.toLowerCase(), full = resolve(st, name, type === 'catalog' ? 'catalog' : type === 'schema' ? 'schema' : 'table');
    if (type === 'function') { if (!st.functions[full]) throw UCError('ROUTINE_NOT_FOUND', 'The function `' + full + '` cannot be found.'); return { type: 'function', name: full }; }
    var o = st.objects[full];
    if (!o) throw UCError(type === 'catalog' ? 'NO_SUCH_CATALOG_EXCEPTION' : type === 'schema' ? 'SCHEMA_NOT_FOUND' : 'TABLE_OR_VIEW_NOT_FOUND', typeLabel(type) + " '" + full + "' was not found.");
    return o;
  }
  function canManage(st, name) {
    if (!isOwner(st, st.user, name) && !has(st, st.user, 'MANAGE', name))
      throw UCError('INSUFFICIENT_PERMISSIONS', 'Insufficient privileges:\nUser ' + st.user + " is not an owner of '" + name + "' and does not have MANAGE.");
  }

  function exec1(st, db, sql, maxRows) {
    var s = strip(sql), m;
    // sandbox-only identity switch
    if ((m = /^SET\s+wl\.user\s*=\s*'([^']+)'$/i.exec(s))) {
      if (USERS.indexOf(m[1]) === -1) throw UCError('PRINCIPAL_DOES_NOT_EXIST', 'Unknown sandbox user ' + m[1] + '. Users: ' + USERS.join(', '));
      st.user = m[1]; return ok('Sandbox: now running as ' + m[1] + ' (groups: ' + groupsOf(m[1]).join(', ') + ')');
    }
    if (/^SHOW\s+(?:USERS|GROUPS)$/i.test(s)) {
      return table(['group', 'members'], Object.keys(GROUPS).map(function (g) { return [g, GROUPS[g].join(', ')]; }));
    }
    if ((m = /^USE\s+CATALOG\s+(\S+)$/i.exec(s))) { var c = unq(m[1]); objOf(st, 'CATALOG', c); needUse(st, c); st.catalog = c; st.schema = 'default'; return ok('Current catalog: ' + c); }
    if ((m = /^USE\s+(?:SCHEMA|DATABASE)?\s*(\S+)$/i.exec(s))) { var sc = resolve(st, m[1], 'schema'); objOf(st, 'SCHEMA', sc); needUse(st, sc); st.catalog = sc.split('.')[0]; st.schema = sc.split('.')[1]; return ok('Current schema: ' + sc); }
    if ((m = /^CREATE\s+CATALOG\s+(IF\s+NOT\s+EXISTS\s+)?(\S+)(?:\s+COMMENT\s+'([^']*)')?$/i.exec(s))) {
      var cn = unq(m[2]);
      if (st.objects[cn]) { if (m[1]) return ok('Catalog ' + cn + ' already exists'); throw UCError('CATALOG_ALREADY_EXISTS', "Catalog '" + cn + "' already exists."); }
      addObj(st, 'catalog', cn, st.user, { comment: m[3] || null }); addObj(st, 'schema', cn + '.default', st.user);
      return ok('Catalog ' + cn + ' created (owner ' + st.user + ')');
    }
    if ((m = /^CREATE\s+(?:SCHEMA|DATABASE)\s+(IF\s+NOT\s+EXISTS\s+)?(\S+)(?:\s+COMMENT\s+'([^']*)')?$/i.exec(s))) {
      var sn = resolve(st, m[2], 'schema');
      if (st.objects[sn]) { if (m[1]) return ok('Schema ' + sn + ' already exists'); throw UCError('SCHEMA_ALREADY_EXISTS', "Schema '" + sn + "' already exists."); }
      objOf(st, 'CATALOG', sn.split('.')[0]); needUse(st, sn.split('.')[0]); need(st, 'CREATE SCHEMA', sn.split('.')[0]);
      addObj(st, 'schema', sn, st.user, { comment: m[3] || null });
      return ok('Schema ' + sn + ' created (owner ' + st.user + ')');
    }
    if ((m = /^SHOW\s+CATALOGS$/i.exec(s))) {
      return table(['catalog'], Object.keys(st.objects).filter(function (n) { var o = st.objects[n]; return o.type === 'catalog' && (has(st, st.user, 'USE CATALOG', n) || has(st, st.user, 'BROWSE', n)); }).sort().map(function (n) { return [n]; }));
    }
    if ((m = /^SHOW\s+(?:SCHEMAS|DATABASES)(?:\s+(?:IN|FROM)\s+(\S+))?$/i.exec(s))) {
      var cat = m[1] ? unq(m[1]) : st.catalog; needUse(st, cat);
      return table(['databaseName'], Object.keys(st.objects).filter(function (n) { return st.objects[n].type === 'schema' && n.split('.')[0] === cat; }).sort().map(function (n) { return [n.split('.')[1]]; }));
    }
    if ((m = /^SHOW\s+TABLES(?:\s+(?:IN|FROM)\s+(\S+))?$/i.exec(s))) {
      var sch = m[1] ? resolve(st, m[1], 'schema') : st.catalog + '.' + st.schema; needUse(st, sch);
      return table(['database', 'tableName', 'isTemporary'], Object.keys(st.objects).filter(function (n) { var o = st.objects[n]; return (o.type === 'table' || o.type === 'view') && n.split('.').slice(0, 2).join('.') === sch; }).sort().map(function (n) { return [n.split('.')[1], n.split('.')[2], 'false']; }));
    }
    if ((m = new RegExp('^(GRANT|REVOKE)\\s+([\\s\\S]+?)\\s+ON\\s+' + OBJ_RE + '\\s+(TO|FROM)\\s+([\\s\\S]+)$', 'i').exec(s))) {
      var o = objOf(st, m[3], m[4]);
      var privs = m[2].split(',').map(function (x) { return x.trim().toUpperCase().replace(/\s+/g, ' ').replace(/^ALL$/, 'ALL PRIVILEGES'); });
      privs.forEach(function (pv) {
        if (PRIVS.indexOf(pv) === -1) throw UCError('INVALID_PARAMETER_VALUE', "Privilege '" + pv + "' is not valid. Valid privileges: " + PRIVS.join(', '));
        if (pv === 'USE CATALOG' && o.type !== 'catalog') throw UCError('INVALID_PARAMETER_VALUE', 'Privilege USE CATALOG is not applicable to ' + o.type + " '" + o.name + "'.");
        if (pv === 'USE SCHEMA' && o.type !== 'catalog' && o.type !== 'schema') throw UCError('INVALID_PARAMETER_VALUE', 'Privilege USE SCHEMA is not applicable to ' + o.type + " '" + o.name + "'.");
        if (/^CREATE /.test(pv) && (o.type === 'table' || o.type === 'view')) throw UCError('INVALID_PARAMETER_VALUE', 'Privilege ' + pv + ' is not applicable to ' + o.type + " '" + o.name + "'.");
      });
      canManage(st, o.name);
      var ps = m[6].split(',').map(parsePrincipal);
      ps.forEach(function (p) {
        privs.forEach(function (pv) {
          var i = st.grants.findIndex(function (g) { return g.p === p && g.priv === pv && g.obj === o.name; });
          if (m[1].toUpperCase() === 'GRANT') { if (i === -1) st.grants.push({ p: p, priv: pv, type: o.type, obj: o.name }); }
          else if (i !== -1) st.grants.splice(i, 1);
        });
      });
      return ok((m[1].toUpperCase() === 'GRANT' ? 'Granted ' : 'Revoked ') + privs.join(', ') + ' on ' + o.type + ' ' + o.name + (m[1].toUpperCase() === 'GRANT' ? ' to ' : ' from ') + ps.join(', '));
    }
    if ((m = new RegExp('^SHOW\\s+GRANTS(?:\\s+(`[^`]+`|[^\\s]+))?\\s+ON\\s+' + OBJ_RE + '$', 'i').exec(s))) {
      var ob = objOf(st, m[2], m[3]), who = m[1] ? parsePrincipal(m[1]) : null, anc = ancestors(ob.name);
      var rows = st.grants.filter(function (g) { return anc.indexOf(g.obj) !== -1 && (!who || g.p === who); })
        .map(function (g) { return [g.p, g.priv, typeLabel(g.type).toUpperCase(), g.obj]; });
      return table(['Principal', 'ActionType', 'ObjectType', 'ObjectKey'], rows);
    }
    if ((m = new RegExp('^ALTER\\s+' + OBJ_RE + '\\s+OWNER\\s+TO\\s+(.+)$', 'i').exec(s))) {
      var oo = objOf(st, m[1], m[2]); canManage(st, oo.name); oo.owner = parsePrincipal(m[3]); return ok('Owner of ' + oo.name + ' is now ' + oo.owner);
    }
    if ((m = new RegExp("^COMMENT\\s+ON\\s+" + OBJ_RE + "\\s+IS\\s+'((?:[^']|'')*)'$", 'i').exec(s))) {
      var oc = objOf(st, m[1], m[2]); canManage(st, oc.name); oc.comment = m[3].replace(/''/g, "'"); return ok('Comment set on ' + oc.name);
    }
    if ((m = /^ALTER\s+(TABLE|VIEW|SCHEMA|CATALOG)\s+(\S+)\s+(SET|UNSET)\s+TAGS\s*\(([\s\S]*)\)$/i.exec(s))) {
      var ot = objOf(st, m[1], m[2]); if (!isOwner(st, st.user, ot.name)) need(st, 'APPLY TAG', ot.name);
      tagsApply(ot.tags, m[3], m[4]); return ok('Tags on ' + ot.name + ': ' + JSON.stringify(ot.tags));
    }
    if ((m = /^ALTER\s+TABLE\s+(\S+)\s+ALTER\s+COLUMN\s+(\S+)\s+(SET|UNSET)\s+TAGS\s*\(([\s\S]*)\)$/i.exec(s))) {
      var tc = objOf(st, 'TABLE', m[1]), col = unq(m[2]).toLowerCase(); if (!isOwner(st, st.user, tc.name)) need(st, 'APPLY TAG', tc.name);
      tc.colTags[col] = tc.colTags[col] || {}; tagsApply(tc.colTags[col], m[3], m[4]); return ok('Tags on ' + tc.name + '.' + col + ': ' + JSON.stringify(tc.colTags[col]));
    }
    if ((m = /^ALTER\s+TABLE\s+(\S+)\s+SET\s+ROW\s+FILTER\s+(\S+)\s+ON\s*\(([^)]*)\)$/i.exec(s))) {
      var tf = objOf(st, 'TABLE', m[1]); canManage(st, tf.name);
      var fnn = resolve(st, m[2], 'table'); if (!st.functions[fnn]) throw UCError('ROUTINE_NOT_FOUND', 'The function `' + fnn + '` cannot be found.');
      tf.filter = { fn: fnn, cols: m[3].split(',').map(function (x) { return unq(x); }) }; return ok('Row filter ' + fnn + ' set on ' + tf.name);
    }
    if ((m = /^ALTER\s+TABLE\s+(\S+)\s+DROP\s+ROW\s+FILTER$/i.exec(s))) { var td = objOf(st, 'TABLE', m[1]); canManage(st, td.name); td.filter = null; return ok('Row filter dropped from ' + td.name); }
    if ((m = /^ALTER\s+TABLE\s+(\S+)\s+ALTER\s+COLUMN\s+(\S+)\s+SET\s+MASK\s+(\S+)(?:\s+USING\s+COLUMNS\s*\(([^)]*)\))?$/i.exec(s))) {
      var tm = objOf(st, 'TABLE', m[1]); canManage(st, tm.name);
      var mf = resolve(st, m[3], 'table'); if (!st.functions[mf]) throw UCError('ROUTINE_NOT_FOUND', 'The function `' + mf + '` cannot be found.');
      tm.masks[unq(m[2]).toLowerCase()] = { fn: mf, using: m[4] ? m[4].split(',').map(function (x) { return unq(x); }) : [] }; return ok('Mask ' + mf + ' set on ' + tm.name + '.' + unq(m[2]));
    }
    if ((m = /^ALTER\s+TABLE\s+(\S+)\s+ALTER\s+COLUMN\s+(\S+)\s+DROP\s+MASK$/i.exec(s))) { var tdm = objOf(st, 'TABLE', m[1]); canManage(st, tdm.name); delete tdm.masks[unq(m[2]).toLowerCase()]; return ok('Mask dropped from ' + tdm.name + '.' + unq(m[2])); }
    if ((m = /^CREATE\s+(OR\s+REPLACE\s+)?FUNCTION\s+(IF\s+NOT\s+EXISTS\s+)?(\S+?)\s*\(([^)]*)\)\s*(?:RETURNS\s+\w+(?:\([^)]*\))?\s*)?(?:COMMENT\s+'[^']*'\s*)?RETURN\s+([\s\S]+)$/i.exec(s))) {
      var fname = resolve(st, m[3], 'table'), sp = fname.split('.').slice(0, 2).join('.');
      objOf(st, 'SCHEMA', sp); needUse(st, sp); need(st, 'CREATE FUNCTION', sp);
      if (st.functions[fname] && !m[1]) { if (m[2]) return ok('Function exists'); throw UCError('ROUTINE_ALREADY_EXISTS', 'Function ' + fname + ' already exists.'); }
      st.functions[fname] = { params: m[4].split(',').map(function (x) { return x.trim().split(/\s+/)[0]; }).filter(Boolean), body: m[5].trim(), owner: st.user };
      return ok('Function ' + fname + ' created');
    }
    if ((m = /^DROP\s+FUNCTION\s+(IF\s+EXISTS\s+)?(\S+)$/i.exec(s))) { var df = resolve(st, m[2], 'table'); if (!st.functions[df] && !m[1]) throw UCError('ROUTINE_NOT_FOUND', df); delete st.functions[df]; return ok('Function ' + df + ' dropped'); }
    if ((m = /^(?:DESCRIBE|DESC)\s+(?:TABLE\s+)?(EXTENDED\s+)?(\S+)$/i.exec(s))) {
      var full = resolve(st, m[2], 'table'), od = needTable(st, full);
      var cols = db.query('PRAGMA table_info(' + sqlName(full) + ')').rows.map(function (r) {
        var c = String(r[1]).toLowerCase(), mk = od.masks[c];
        return [r[1], (r[2] || 'STRING').toUpperCase(), mk ? 'mask: ' + mk.fn : (od.colTags[c] ? 'tags: ' + JSON.stringify(od.colTags[c]) : null)];
      });
      if (m[1]) {
        cols.push(['', '', ''], ['# Detailed Table Information', '', ''], ['Catalog', full.split('.')[0], ''], ['Database', full.split('.')[1], ''], ['Table', full.split('.')[2], ''],
          ['Owner', od.owner, ''], ['Type', od.type === 'view' ? 'VIEW' : 'MANAGED', ''], ['Comment', od.comment, ''], ['Row Filter', od.filter ? od.filter.fn + ' ON (' + od.filter.cols.join(', ') + ')' : null, ''],
          ['Table Tags', JSON.stringify(od.tags), '']);
      }
      return table(['col_name', 'data_type', 'comment'], cols);
    }
    if ((m = /^DROP\s+(TABLE|VIEW)\s+(IF\s+EXISTS\s+)?(\S+)$/i.exec(s))) {
      var dn = resolve(st, m[3], 'table');
      if (!st.objects[dn]) { if (m[2]) return ok('Nothing to drop'); needTable(st, dn); }
      needUse(st, dn.split('.').slice(0, 2).join('.')); canManage(st, dn);
      db.query('DROP ' + m[1].toUpperCase() + ' ' + sqlName(dn)); delete st.objects[dn];
      st.grants = st.grants.filter(function (g) { return g.obj !== dn; });
      return ok(typeLabel(m[1].toLowerCase()) + ' ' + dn + ' dropped');
    }
    if ((m = /^DROP\s+(SCHEMA|DATABASE|CATALOG)\s+(IF\s+EXISTS\s+)?(\S+)(\s+CASCADE)?$/i.exec(s))) {
      var kind = /CATALOG/i.test(m[1]) ? 'catalog' : 'schema', nm = resolve(st, m[3], kind);
      if (!st.objects[nm]) { if (m[2]) return ok('Nothing to drop'); objOf(st, kind, nm); }
      canManage(st, nm);
      var kids = Object.keys(st.objects).filter(function (n) { return n.indexOf(nm + '.') === 0 && !(kind === 'catalog' && n === nm + '.default'); });
      if (kids.length && !m[4]) throw UCError(kind === 'catalog' ? 'CATALOG_NOT_EMPTY' : 'SCHEMA_NOT_EMPTY', "Cannot drop " + kind + " '" + nm + "' because it contains objects. Use CASCADE.");
      Object.keys(st.objects).filter(function (n) { return n === nm || n.indexOf(nm + '.') === 0; }).forEach(function (n) {
        var o = st.objects[n]; if (o.type === 'table' || o.type === 'view') db.query('DROP ' + (o.type === 'view' ? 'VIEW' : 'TABLE') + ' ' + sqlName(n)); delete st.objects[n];
      });
      return ok(typeLabel(kind) + ' ' + nm + ' dropped');
    }
    if ((m = /^CREATE\s+(OR\s+REPLACE\s+)?(TABLE|VIEW)\s+(IF\s+NOT\s+EXISTS\s+)?(\S+?)(\s*\(|\s+AS\b|\s+USING\b|\s+COMMENT\b|\s*$)/i.exec(s))) {
      var tn = resolve(st, m[4], 'table'), sp2 = tn.split('.').slice(0, 2).join('.');
      objOf(st, 'SCHEMA', sp2); needUse(st, sp2); need(st, 'CREATE TABLE', sp2);
      if (st.objects[tn] && !m[1]) { if (m[3]) return ok(typeLabel(m[2].toLowerCase()) + ' ' + tn + ' already exists'); throw UCError('TABLE_OR_VIEW_ALREADY_EXISTS', 'Cannot create table or view `' + tn + '` because it already exists.'); }
      var body = s.slice(m.index + m[0].length - m[5].length);
      var cm = /\bCOMMENT\s+'((?:[^']|'')*)'\s*(?=AS\b|$|TBLPROPERTIES|PARTITIONED|CLUSTER)/i.exec(body.replace(/\([\s\S]*\)/, function (x) { return x.replace(/'/g, ' '); }));
      body = body.replace(/\bUSING\s+(DELTA|PARQUET|CSV|JSON)\b/gi, '').replace(/\bTBLPROPERTIES\s*\([^)]*\)/gi, '').replace(/\bPARTITIONED\s+BY\s*\([^)]*\)/gi, '').replace(/\bCLUSTER\s+BY\s*\([^)]*\)/gi, '')
        .replace(/\bCOMMENT\s+'(?:[^']|'')*'/gi, '').replace(/\bGENERATED\s+ALWAYS\s+AS\s+IDENTITY/gi, '');
      var srcs = refs(st, body);
      srcs.forEach(function (r) { needTable(st, r.full); need(st, 'SELECT', r.full); });
      if (m[1]) db.query('DROP ' + m[2].toUpperCase() + ' IF EXISTS ' + sqlName(tn));
      var stmt = 'CREATE ' + m[2].toUpperCase() + ' ' + sqlName(tn) + ' ' + rewriteRefs(st, builtins(st, inlineFunctions(st, body)), db, m[2].toUpperCase() === 'VIEW');
      db.query(stmt);
      var prev = st.objects[tn];
      var no = addObj(st, m[2].toLowerCase(), tn, prev && m[1] ? prev.owner : st.user, { comment: cm ? cm[1] : null });
      if (prev && m[1]) { no.tags = prev.tags; no.colTags = prev.colTags; }
      return ok(typeLabel(m[2].toLowerCase()) + ' ' + tn + ' created (owner ' + no.owner + ')');
    }
    // generic SQL: SELECT / WITH / INSERT / UPDATE / DELETE / VALUES
    if (/^(SET|PRAGMA|ATTACH|DETACH|VACUUM)\b/i.test(s)) throw UCError('UNSUPPORTED', 'This statement is not available in the Unity Catalog sandbox.');
    var first = (/^\s*(\w+)/.exec(s) || [])[1].toUpperCase();
    var ctes = cteNames(s);
    var rs = refs(st, s).filter(function (r) { return !(r.full.split('.').length === 3 && ctes.indexOf(r.full.split('.')[2].toLowerCase()) !== -1 && !st.objects[r.full]); });
    rs.forEach(function (r) {
      needTable(st, r.full);
      if ((first === 'INSERT' && r.kw === 'INTO') || (first === 'UPDATE' && r.kw === 'UPDATE') || (first === 'DELETE' && r.kw === 'FROM' && rs[0] === r)) {
        if (st.objects[r.full].type === 'view') throw UCError('EXPECT_TABLE_NOT_VIEW', "'" + r.full + "' is a view; you can only write to tables.");
        need(st, 'MODIFY', r.full);
        if (first !== 'INSERT') need(st, 'SELECT', r.full);
      } else need(st, 'SELECT', r.full);
    });
    if (/information_schema\./i.test(s)) refreshInfoSchema(st, db);
    var protect = first === 'INSERT' || first === 'UPDATE' || first === 'DELETE';
    var out = rewriteRefs(st, builtins(st, inlineFunctions(st, s)), db, false);
    if (protect) out = out.replace(/^(\s*(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+)\(SELECT[\s\S]*?\) AS \w+/i, '$1' + (rs[0] ? sqlName(rs[0].full) : ''));
    return db.query(out, maxRows);
  }
  function niceErr(m) { return String(m).replace(/\bmain\./g, function (x) { return x; }).replace(/"?\b([A-Za-z_]\w*?)__([A-Za-z_]\w*?)__([A-Za-z_]\w*)\b"?/g, '$1.$2.$3').replace(/\bmain\.(\w+\.\w+\.\w+)/g, '$1'); }
  function tagsApply(target, op, body) {
    if (/^UNSET$/i.test(op)) { body.split(',').forEach(function (k) { delete target[k.trim().replace(/^'|'$/g, '')]; }); return; }
    var re = /'([^']+)'\s*(?:=\s*'([^']*)')?/g, m;
    while ((m = re.exec(body))) target[m[1]] = m[2] === undefined ? '' : m[2];
  }

  function run(db, setup, sql, opts) {
    opts = opts || {};
    var st = newState(), results = [], error = null;
    db.query("CREATE TEMP TABLE IF NOT EXISTS __wl_dummy (x)");
    try { splitStatements(setup || '').forEach(function (s) { exec1(st, db, s, opts.maxRows || 200); }); }
    catch (e) { return { results: [], error: 'Setup failed: ' + (e.message || e), state: st }; }
    st.user = opts.user || st.user;
    var list = splitStatements(sql || '');
    for (var i = 0; i < list.length; i++) {
      try { var r = exec1(st, db, list[i], opts.maxRows || 200); r.sql = list[i]; results.push(r); }
      catch (e) { error = niceErr(e.message || String(e)); break; }
    }
    return { results: results, error: error, state: st };
  }
  function tables(st, db) {
    return Object.keys(st.objects).filter(function (n) { var o = st.objects[n]; return o.type === 'table' || o.type === 'view'; }).sort().map(function (n) {
      var cols = [], cnt = '-';
      try { cols = db.query('PRAGMA table_info(' + sqlName(n) + ')').rows.map(function (r) { return r[1] + (r[2] ? ' ' + r[2] : ''); }); } catch (e) { cols = ['(broken: ' + niceErr(e.message) + ')']; }
      try { if (st.objects[n].type === 'table') cnt = db.query('SELECT COUNT(*) FROM ' + sqlName(n)).rows[0][0]; } catch (e) {}
      return { name: n, columns: cols, rows: cnt };
    });
  }
  root.WLUC = { run: run, tables: tables, split: splitStatements, USERS: USERS, GROUPS: GROUPS };
  if (typeof module !== 'undefined') module.exports = root.WLUC;
})(typeof self !== 'undefined' ? self : this);
