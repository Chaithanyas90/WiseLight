/* WiseLight terminal plugin: cloud CLI simulator (v1)
 * Load after termrunner.js. Engines: aws, az, gcloud (data-wl-term="aws" | "az" | "gcloud").
 * Commands: aws (configure, sts, s3, s3api, iam incl. simulate-principal-policy, glue, emr-serverless, ram),
 *           az (login, account, group, storage account/fs, role assignment, identity, keyvault, network, policy),
 *           gcloud (auth, config, services, iam, projects, storage, pubsub, dataproc, dataflow, composer, run,
 *           functions, kms, access-context-manager, dataplex) and bq (mk, ls, show, load, query, rm).
 * Everything lives in memory for the current sandbox. Nothing is sent to any cloud.
 */
(function () {
  'use strict';
  var WLTerm = window.WLTerm; if (!WLTerm) return;
  var U = WLTerm.util;
  WLTerm.ENGINE_LABEL.aws = 'AWS CLI sandbox (simulated account)';
  WLTerm.ENGINE_LABEL.az = 'Azure CLI sandbox (simulated subscription)';
  WLTerm.ENGINE_LABEL.gcloud = 'Google Cloud CLI sandbox (simulated project)';
  WLTerm.ENGINE_PILL.aws = 'AWS CLI'; WLTerm.ENGINE_PILL.az = 'Azure CLI'; WLTerm.ENGINE_PILL.gcloud = 'gcloud + bq';
  var ACCOUNT = '123456789012', NOW = '2026-12-28T09:00:00', NOWS = '2026-12-28 09:00:00';

  function hex(n, seed) { var h = 2166136261 >>> 0, s = String(seed), out = ''; while (out.length < n) { for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } out += ('00000000' + h.toString(16)).slice(-8); s += out; } return out.slice(0, n); }
  function uuid(seed) { var h = hex(32, seed); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32); }
  function J(v) { return JSON.stringify(v, null, 2) + '\n'; }
  function E(msg, code) { var e = new Error(msg); e.cli = true; e.code = code == null ? 1 : code; return e; }

  /* ---------- argument parsing ---------- */
  function parse(args, bools, shorts) {
    var o = { _: [], extra: [] }; bools = bools || {}; shorts = shorts || {};
    for (var i = 0; i < args.length; i++) {
      var a = args[i];
      if (a === '--') { o.extra = args.slice(i + 1); break; }
      var m = /^--([^=]+)=(.*)$/s.exec(a);
      if (m) { put(o, m[1], m[2]); continue; }
      if (/^--[^-]/.test(a)) {
        var k = a.slice(2), nx = args[i + 1];
        if (bools[k] || nx === undefined || /^--/.test(nx)) put(o, k, true); else { put(o, k, nx); i++; }
        continue;
      }
      if (/^-[A-Za-z]$/.test(a) && shorts[a]) { var nx2 = args[i + 1]; if (shorts[a].bool || nx2 === undefined) put(o, shorts[a].name, true); else { put(o, shorts[a].name, nx2); i++; } continue; }
      o._.push(a);
    }
    return o;
  }
  function put(o, k, v) { if (o[k] === undefined) o[k] = v; else { if (!Array.isArray(o[k]) || o['__multi_' + k] !== true) { o[k] = [o[k]]; o['__multi_' + k] = true; } o[k].push(v); } }
  function one(v) { return Array.isArray(v) ? v[v.length - 1] : v; }
  function need(o, k, cmd) { var v = one(o[k]); if (v === undefined || v === true) throw E(cmd + ': error: the following arguments are required: --' + k, 2); return v; }
  async function fileArg(ctx, v) { if (typeof v !== 'string') return v; if (v.indexOf('file://') === 0) return U.readText(ctx, v.slice(7)); if (v[0] === '@') return U.readText(ctx, v.slice(1)); return v; }
  function jparse(text, what) { try { return JSON.parse(text); } catch (e) { throw E('Error parsing parameter \'' + what + '\': Invalid JSON: ' + e.message, 252); } }

  /* ---------- tiny JMESPath subset: a.b, a[], a[0], [].b, length(x) ---------- */
  function query(v, q) {
    if (!q) return v; q = String(q).trim();
    var msm = /^(.*?)\.?(\[[^\[\]]*,[^\[\]]*\]|\{[^{}]*\})$/.exec(q);
    if (msm) {
      var pre = msm[1], sel = msm[2], projd = /\[\]$/.test(pre), base = pre ? query(v, pre) : v;
      var pick = function (x) {
        if (sel[0] === '[') return sel.slice(1, -1).split(',').map(function (k) { var r = query(x, k.trim()); return r === undefined ? null : r; });
        var out = {}; sel.slice(1, -1).split(',').forEach(function (kv) { var ab = kv.split(':'); out[ab[0].trim()] = (function (r) { return r === undefined ? null : r; })(query(x, (ab[1] || ab[0]).trim())); }); return out;
      };
      if (projd && Array.isArray(base)) return base.map(pick);
      return base == null ? null : pick(base);
    }
    var lm = /^length\((.*)\)$/.exec(q); if (lm) { var r = query(v, lm[1]); return r == null ? null : r.length; }
    var parts = q.match(/[^.\[\]]+|\[\d*\]/g) || [], cur = v, proj = false;
    function step(x, p) { if (x == null) return null; if (/^\[\d+\]$/.test(p)) return x[+p.slice(1, -1)]; return x[p]; }
    parts.forEach(function (p) {
      if (p === '[]') { if (proj) cur = [].concat.apply([], cur.map(function (x) { return x || []; })); else { proj = true; cur = Array.isArray(cur) ? cur : []; } return; }
      if (proj) cur = cur.map(function (x) { return step(x, p); }).filter(function (x) { return x !== undefined && x !== null; });
      else cur = step(cur, p);
    });
    return cur === undefined ? null : cur;
  }
  function titleKey(k) { return k.charAt(0).toUpperCase() + k.slice(1); }
  function asTable(v, az) {
    if (v && !Array.isArray(v) && typeof v === 'object') { var vk = Object.keys(v).filter(function (k) { return Array.isArray(v[k]); }); if (vk.length === 1 && Object.keys(v).every(function (k) { return k === vk[0] || v[k] === null || typeof v[k] !== 'object'; }) && Object.keys(v).length <= 2) v = v[vk[0]]; }
    var rows = Array.isArray(v) ? v : [v]; if (!rows.length) return '';
    if (rows.every(Array.isArray)) { var hd = rows[0].map(function (_, k) { return 'Column' + (k + 1); }); return U.table([hd].concat(rows.map(function (r) { return r.map(function (x) { return x == null ? '' : String(x); }); }))); }
    if (rows.every(function (r) { return r === null || typeof r !== 'object'; })) {
      var w0 = Math.max.apply(null, ['Result'].concat(rows.map(String)).map(function (s) { return String(s).length; }));
      return ['Result', new Array(w0 + 1).join('-')].concat(rows.map(String)).join('\n') + '\n';
    }
    var cols = Object.keys(rows[0]).filter(function (k) { var x = rows[0][k]; return x === null || typeof x !== 'object'; });
    var head = cols.map(az ? titleKey : function (k) { return k; });
    var data = rows.map(function (r) { return cols.map(function (c) { var x = r[c]; return x === null || x === undefined ? '' : String(x); }); });
    var w = head.map(function (h, i) { return Math.max(h.length, Math.max.apply(null, data.map(function (d) { return d[i].length; }))); });
    var line = function (cells) { return cells.map(function (c, i) { return U.pad(c, w[i]); }).join('  ').replace(/\s+$/, ''); };
    return [line(head), w.map(function (n) { return new Array(n + 1).join('-'); }).join('  ')].concat(data.map(line)).join('\n') + '\n';
  }
  function asText(v, tsv) {
    if (v === null || v === undefined) return tsv ? '' : 'None\n';
    if (typeof v !== 'object') return String(v) + '\n';
    var rows = Array.isArray(v) ? v : [v];
    if (!Array.isArray(v) && Object.keys(v).length <= 2) { var ak = Object.keys(v).filter(function (k) { return Array.isArray(v[k]); }); if (ak.length === 1) rows = v[ak[0]]; }
    return rows.map(function (r) { if (r === null || typeof r !== 'object') return String(r); if (Array.isArray(r)) return r.map(function (x) { return x == null ? 'None' : String(x); }).join('\t'); return Object.keys(r).filter(function (k) { return r[k] === null || typeof r[k] !== 'object'; }).map(function (k) { return String(r[k]); }).join('\t'); }).join('\n') + '\n';
  }
  function emit(v, o, defFmt, az) {
    var f = one(o.output) || one(o.o) || defFmt || 'json'; v = query(v, one(o.query));
    if (v === undefined) return '';
    if (f === 'json' || f === 'jsonc') return J(v);
    if (f === 'table') return asTable(v, az);
    if (f === 'tsv' || f === 'text') return asText(v, f === 'tsv');
    if (f === 'yaml' || f === 'yamlc') return toYaml(v, '') + '\n';
    if (f === 'none') return '';
    throw E('argument --output/-o: invalid choice: \'' + f + '\'', 2);
  }
  function toYaml(v, ind) {
    if (v === null || v === undefined) return 'null';
    if (Array.isArray(v)) { if (!v.length) return '[]'; return v.map(function (x) { var s = toYaml(x, ind + '  '); return ind + '- ' + s.replace(/^\s+/, ''); }).join('\n'); }
    if (typeof v === 'object') { var ks = Object.keys(v); if (!ks.length) return '{}'; return ks.map(function (k) { var x = v[k]; if (x && typeof x === 'object' && (Array.isArray(x) ? x.length : Object.keys(x).length)) return ind + k + ':\n' + toYaml(x, Array.isArray(x) ? ind : ind + '  '); return ind + k + ': ' + toYaml(x, ''); }).join('\n'); }
    if (typeof v === 'string') return /^[\w@.\/:-]+$/.test(v) && !/^(true|false|null|\d+)$/.test(v) ? v : "'" + v.replace(/'/g, "''") + "'";
    return String(v);
  }
  function wild(pat, s) { return new RegExp('^' + String(pat).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i').test(s); }
  async function listFiles(ctx, dir) {
    var r = await ctx.exec('find ' + U.shq(dir) + ' -type f', { cwd: ctx.cwd });
    return (r.stdout || '').split('\n').filter(Boolean).sort();
  }
  function bytesOf(s) { return new TextEncoder().encode(String(s)).length; }
  function st(sb) { if (!sb.cloud) sb.cloud = { aws: { cfg: {}, s3: {}, users: {}, roles: {}, policies: {}, glue: { jobs: {}, dbs: {} }, emr: {}, shares: [] }, az: { login: false, sub: null, groups: {}, sa: {}, roles: [], ids: {}, kv: {}, pe: {}, pol: {} }, gcp: { login: false, cfg: { project: null }, services: {}, sas: {}, iam: {}, buckets: {}, topics: {}, subs: {}, dataproc: { batches: [], clusters: {}, jobs: [] }, dataflow: [], composer: {}, run: {}, jobs: {}, fns: {}, kms: {}, acm: {}, dataplex: {}, bq: {} } }; return sb.cloud; }
  function wrap(fn) { return async function (args, ctx) { try { return await fn(args, ctx); } catch (e) { if (e.cli) return U.fail(e.message, e.code); return U.fail('internal error: ' + (e && e.message), 255); } }; }

  /* ======================================================================
   * AWS CLI
   * ==================================================================== */
  var AWS_BOOL = { recursive: 1, 'dry-run': 1, dryrun: 1, force: 1, summarize: 1, 'human-readable': 1, 'no-paginate': 1, 'no-cli-pager': 1 };
  var MANAGED = {
    'arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess': { name: 'AmazonS3ReadOnlyAccess', doc: { Statement: [{ Effect: 'Allow', Action: ['s3:Get*', 's3:List*', 's3:Describe*'], Resource: '*' }] } },
    'arn:aws:iam::aws:policy/AmazonS3FullAccess': { name: 'AmazonS3FullAccess', doc: { Statement: [{ Effect: 'Allow', Action: ['s3:*'], Resource: '*' }] } },
    'arn:aws:iam::aws:policy/AWSGlueConsoleFullAccess': { name: 'AWSGlueConsoleFullAccess', doc: { Statement: [{ Effect: 'Allow', Action: ['glue:*', 's3:GetObject', 's3:ListBucket'], Resource: '*' }] } },
    'arn:aws:iam::aws:policy/AdministratorAccess': { name: 'AdministratorAccess', doc: { Statement: [{ Effect: 'Allow', Action: '*', Resource: '*' }] } }
  };
  function s3split(u) { var m = /^s3:\/\/([^\/]+)\/?(.*)$/.exec(u); if (!m) return null; return { b: m[1], k: m[2] }; }
  function bucketOr404(A, b, op) { var B = A.s3[b]; if (!B) throw E('An error occurred (NoSuchBucket) when calling the ' + op + ' operation: The specified bucket does not exist', 254); return B; }
  function sizeStr(n) { return U.pad(String(n), 10, true); }

  async function awsS3(A, sub, o, ctx) {
    var p = o._;
    if (sub === 'mb') {
      var t = s3split(p[0] || ''); if (!t) throw E('usage: aws s3 mb s3://BUCKET', 2);
      if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(t.b)) throw E('make_bucket failed: s3://' + t.b + ' An error occurred (InvalidBucketName) when calling the CreateBucket operation: The specified bucket is not valid.', 1);
      if (A.s3[t.b]) throw E('make_bucket failed: s3://' + t.b + ' An error occurred (BucketAlreadyOwnedByYou) when calling the CreateBucket operation: Your previous request to create the named bucket succeeded and you already own it.', 1);
      A.s3[t.b] = { created: NOWS, region: one(o.region) || A.cfg.region || 'us-east-1', objects: {}, versioning: null, lifecycle: null };
      return 'make_bucket: ' + t.b + '\n';
    }
    if (sub === 'ls') {
      if (!p[0]) return Object.keys(A.s3).sort().map(function (b) { return A.s3[b].created + ' ' + b; }).join('\n') + (Object.keys(A.s3).length ? '\n' : '');
      var t2 = s3split(p[0]); var B = bucketOr404(A, t2.b, 'ListObjectsV2'); var pre = t2.k, out = [], dirs = {}, tot = 0, cnt = 0;
      Object.keys(B.objects).sort().forEach(function (k) {
        if (k.indexOf(pre) !== 0) return; var rest = k.slice(pre.length);
        if (!o.recursive && rest.indexOf('/') >= 0) { dirs[rest.slice(0, rest.indexOf('/') + 1)] = 1; return; }
        var ob = B.objects[k]; tot += ob.size; cnt++; out.push(ob.mtime + ' ' + sizeStr(ob.size) + ' ' + (o.recursive ? k : rest));
      });
      var res = Object.keys(dirs).sort().map(function (d) { return '                           PRE ' + d; }).concat(out);
      if (o.summarize) res.push('', 'Total Objects: ' + cnt, '   Total Size: ' + tot);
      return res.length ? res.join('\n') + '\n' : '';
    }
    if (sub === 'cp' || sub === 'mv' || sub === 'sync') {
      var src = p[0], dst = p[1]; if (!src || !dst) throw E('usage: aws s3 ' + sub + ' <LocalPath> <S3Uri> or <S3Uri> <LocalPath>', 2);
      var s = s3split(src), d = s3split(dst), log = [];
      if (!s && d) {
        var DB = bucketOr404(A, d.b, 'PutObject'), files;
        if (o.recursive || sub === 'sync') { var base = ctx.fs.resolvePath(ctx.cwd, src); files = (await listFiles(ctx, base)).map(function (f) { return { full: f, rel: f.slice(base.length).replace(/^\//, '') }; }); }
        else { var full = ctx.fs.resolvePath(ctx.cwd, src); files = [{ full: full, rel: full.split('/').pop() }]; }
        for (var i = 0; i < files.length; i++) {
          var body = await ctx.fs.readFile(files[i].full).catch(function () { return null; });
          if (body === null) throw E('The user-provided path ' + src + ' does not exist.', 255);
          var key = (o.recursive || sub === 'sync') ? (d.k && !/\/$/.test(d.k) ? d.k + '/' : d.k) + files[i].rel : (!d.k || /\/$/.test(d.k) ? d.k + files[i].rel : d.k);
          if (sub === 'sync' && DB.objects[key] && DB.objects[key].body === String(body)) continue;
          DB.objects[key] = { body: String(body), size: bytesOf(body), mtime: NOWS };
          log.push('upload: ' + (o.recursive || sub === 'sync' ? src.replace(/\/$/, '') + '/' + files[i].rel : src) + ' to s3://' + d.b + '/' + key);
          if (sub === 'mv') await ctx.exec('rm -f ' + U.shq(files[i].full), { cwd: ctx.cwd });
        }
        return log.length ? log.join('\n') + '\n' : '';
      }
      if (s && !d) {
        var SB = bucketOr404(A, s.b, 'GetObject'), keys = o.recursive ? Object.keys(SB.objects).filter(function (k) { return k.indexOf(s.k) === 0; }).sort() : [s.k];
        if (!o.recursive && !SB.objects[s.k]) throw E('fatal error: An error occurred (404) when calling the HeadObject operation: Key "' + s.k + '" does not exist', 1);
        for (var j = 0; j < keys.length; j++) {
          var rel = o.recursive ? keys[j].slice(s.k.length).replace(/^\//, '') : keys[j].split('/').pop();
          var target = o.recursive ? dst.replace(/\/$/, '') + '/' + rel : (/\/$/.test(dst) || dst === '.' ? dst.replace(/\/$/, '') + '/' + rel : dst);
          var dir = ctx.fs.resolvePath(ctx.cwd, target).split('/').slice(0, -1).join('/'); await ctx.exec('mkdir -p ' + U.shq(dir), { cwd: ctx.cwd });
          await U.writeText(ctx, target, SB.objects[keys[j]].body); log.push('download: s3://' + s.b + '/' + keys[j] + ' to ' + target.replace(/^\.\//, ''));
          if (sub === 'mv') delete SB.objects[keys[j]];
        }
        return log.join('\n') + '\n';
      }
      if (s && d) { var S1 = bucketOr404(A, s.b, 'CopyObject'), D1 = bucketOr404(A, d.b, 'CopyObject'); if (!S1.objects[s.k]) throw E('fatal error: An error occurred (404) when calling the HeadObject operation: Key "' + s.k + '" does not exist', 1); var k2 = !d.k || /\/$/.test(d.k) ? d.k + s.k.split('/').pop() : d.k; D1.objects[k2] = JSON.parse(JSON.stringify(S1.objects[s.k])); if (sub === 'mv') delete S1.objects[s.k]; return (sub === 'mv' ? 'move: ' : 'copy: ') + src + ' to s3://' + d.b + '/' + k2 + '\n'; }
      throw E('Error: Invalid argument type', 2);
    }
    if (sub === 'rm') {
      var r = s3split(p[0] || ''); var RB = bucketOr404(A, r.b, 'DeleteObject'), del = [];
      Object.keys(RB.objects).sort().forEach(function (k) { if (o.recursive ? k.indexOf(r.k) === 0 : k === r.k) { delete RB.objects[k]; del.push('delete: s3://' + r.b + '/' + k); } });
      return del.length ? del.join('\n') + '\n' : '';
    }
    if (sub === 'rb') {
      var rb = s3split(p[0] || ''); var RBB = bucketOr404(A, rb.b, 'DeleteBucket'), n = Object.keys(RBB.objects).length, pre2 = '';
      if (n && !o.force) throw E('remove_bucket failed: s3://' + rb.b + ' An error occurred (BucketNotEmpty) when calling the DeleteBucket operation: The bucket you tried to delete is not empty', 1);
      if (n) pre2 = Object.keys(RBB.objects).sort().map(function (k) { return 'delete: s3://' + rb.b + '/' + k; }).join('\n') + '\n';
      delete A.s3[rb.b]; return pre2 + 'remove_bucket: ' + rb.b + '\n';
    }
    throw E('aws s3: unknown command "' + sub + '". Valid: ls, mb, rb, cp, mv, rm, sync', 252);
  }
  function lcMatch(rule, key) { var f = rule.Filter || {}; var pre = f.Prefix !== undefined ? f.Prefix : (rule.Prefix || ''); return key.indexOf(pre) === 0; }

  async function aws(args, ctx, sb) {
    var C = st(sb), A = C.aws;
    if (!args.length || args[0] === 'help') return U.ok('usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]\nSimulated services: configure, sts, s3, s3api, iam, glue, emr-serverless, ram\n');
    if (args[0] === '--version') return U.ok('aws-cli/2.22.20 Python/3.12.6 Linux/6.1 exe/x86_64 (WiseLight sandbox)\n');
    var svc = args[0], sub = args[1], o = parse(args.slice(2), AWS_BOOL);
    if (svc === 'configure') {
      if (sub === 'set') { A.cfg[o._[0]] = o._[1]; await writeAwsFiles(ctx, A); return U.ok(''); }
      if (sub === 'get') { var gv = A.cfg[o._[0]]; return gv === undefined ? U.fail('', 1) : U.ok(gv + '\n'); }
      if (sub === 'list') {
        var mask = function (v) { return v ? '****************' + String(v).slice(-4) : '<not set>'; };
        return U.ok(U.table([['      Name', 'Value', 'Type', 'Location'], ['      ----', '-----', '----', '--------'], ['   profile', '<not set>', 'None', 'None'], ['access_key', mask(A.cfg.aws_access_key_id), A.cfg.aws_access_key_id ? 'shared-credentials-file' : 'None', ''], ['secret_key', mask(A.cfg.aws_secret_access_key), A.cfg.aws_secret_access_key ? 'shared-credentials-file' : 'None', ''], ['    region', A.cfg.region || '<not set>', A.cfg.region ? 'config-file' : 'None', A.cfg.region ? '~/.aws/config' : '']]));
      }
      var lines = U.stdinText(ctx).split('\n'), keys = [['aws_access_key_id', 'AWS Access Key ID'], ['aws_secret_access_key', 'AWS Secret Access Key'], ['region', 'Default region name'], ['output', 'Default output format']], out = '';
      keys.forEach(function (kv, i) { var cur = A.cfg[kv[0]]; var shown = cur ? (i < 2 ? '****************' + String(cur).slice(-4) : cur) : 'None'; out += kv[1] + ' [' + shown + ']: '; var v = (lines[i] || '').trim(); if (v) A.cfg[kv[0]] = v; out += v + '\n'; });
      await writeAwsFiles(ctx, A);
      return U.ok(out);
    }
    if (!A.cfg.aws_access_key_id && svc !== 'help') return U.fail('Unable to locate credentials. You can configure credentials by running "aws configure".', 253);
    var res;
    switch (svc) {
      case 'sts':
        if (sub === 'get-caller-identity') res = { UserId: 'AIDA' + hex(16, A.cfg.aws_access_key_id).toUpperCase(), Account: ACCOUNT, Arn: 'arn:aws:iam::' + ACCOUNT + ':user/learner' };
        break;
      case 's3': return U.ok(await awsS3(A, sub, o, ctx));
      case 's3api': res = await awsS3api(A, sub, o, ctx); break;
      case 'iam': res = await awsIam(A, sub, o, ctx); break;
      case 'glue': res = await awsGlue(A, sub, o, ctx); break;
      case 'emr-serverless': res = awsEmr(A, sub, o); break;
      case 'ram':
        if (sub === 'create-resource-share') { var sh = { name: need(o, 'name', 'aws ram'), resourceShareArn: 'arn:aws:ram:' + (A.cfg.region || 'us-east-1') + ':' + ACCOUNT + ':resource-share/' + uuid(one(o.name)), owningAccountId: ACCOUNT, allowExternalPrincipals: true, status: 'ACTIVE', creationTime: NOW, resources: [].concat(o['resource-arns'] || []), principals: [].concat(o.principals || []) }; A.shares.push(sh); res = { resourceShare: { name: sh.name, resourceShareArn: sh.resourceShareArn, owningAccountId: ACCOUNT, allowExternalPrincipals: true, status: 'ACTIVE', creationTime: NOW } }; }
        else if (sub === 'get-resource-shares') res = { resourceShares: A.shares.map(function (s) { return { name: s.name, resourceShareArn: s.resourceShareArn, status: s.status }; }) };
        else if (sub === 'list-resources') res = { resources: [].concat.apply([], A.shares.map(function (s) { return s.resources.map(function (r) { return { arn: r, type: r.split(':')[2] + ':' + (r.split(':')[5] || '').split('/')[0], resourceShareArn: s.resourceShareArn, status: 'AVAILABLE' }; }); })) };
        break;
      default: return U.fail('aws: error: argument command: Invalid choice: \'' + svc + '\' (this sandbox simulates configure, sts, s3, s3api, iam, glue, emr-serverless, ram)', 252);
    }
    if (res === undefined) return U.fail('aws ' + svc + ': error: argument operation: Invalid choice: \'' + sub + '\'', 252);
    if (res === '') return U.ok('');
    return U.ok(emit(res, o, A.cfg.output || 'json'));
  }
  async function writeAwsFiles(ctx, A) {
    var home = ctx.env && (typeof ctx.env.get === 'function' ? ctx.env.get('HOME') : ctx.env.HOME) || '/home/user';
    await ctx.exec('mkdir -p ' + home + '/.aws', { cwd: ctx.cwd });
    var cred = '[default]\n' + (A.cfg.aws_access_key_id ? 'aws_access_key_id = ' + A.cfg.aws_access_key_id + '\n' : '') + (A.cfg.aws_secret_access_key ? 'aws_secret_access_key = ' + A.cfg.aws_secret_access_key + '\n' : '');
    var conf = '[default]\n' + (A.cfg.region ? 'region = ' + A.cfg.region + '\n' : '') + (A.cfg.output ? 'output = ' + A.cfg.output + '\n' : '');
    await ctx.fs.writeFile(home + '/.aws/credentials', cred); await ctx.fs.writeFile(home + '/.aws/config', conf);
  }
  async function awsS3api(A, sub, o, ctx) {
    var b = one(o.bucket);
    switch (sub) {
      case 'create-bucket': A.s3[b] = A.s3[b] || { created: NOWS, region: A.cfg.region || 'us-east-1', objects: {}, versioning: null, lifecycle: null }; return { Location: '/' + b };
      case 'list-buckets': return { Buckets: Object.keys(A.s3).sort().map(function (k) { return { Name: k, CreationDate: A.s3[k].created.replace(' ', 'T') + '+00:00' }; }), Owner: { ID: hex(64, 'owner') } };
      case 'put-bucket-versioning': bucketOr404(A, b, 'PutBucketVersioning').versioning = /Enabled/.test(String(one(o['versioning-configuration']))) ? 'Enabled' : 'Suspended'; return '';
      case 'get-bucket-versioning': var vb = bucketOr404(A, b, 'GetBucketVersioning'); return vb.versioning ? { Status: vb.versioning } : '';
      case 'put-bucket-lifecycle-configuration': bucketOr404(A, b, 'PutBucketLifecycleConfiguration').lifecycle = jparse(await fileArg(ctx, need(o, 'lifecycle-configuration', 'aws s3api')), '--lifecycle-configuration'); return '';
      case 'get-bucket-lifecycle-configuration': var lb = bucketOr404(A, b, 'GetBucketLifecycleConfiguration'); if (!lb.lifecycle) throw E('An error occurred (NoSuchLifecycleConfiguration) when calling the GetBucketLifecycleConfiguration operation: The lifecycle configuration does not exist', 254); return lb.lifecycle;
      case 'list-objects-v2': var ob = bucketOr404(A, b, 'ListObjectsV2'), pre = one(o.prefix) || ''; var cs = Object.keys(ob.objects).sort().filter(function (k) { return k.indexOf(pre) === 0; }).map(function (k) { return { Key: k, LastModified: ob.objects[k].mtime.replace(' ', 'T') + '+00:00', Size: ob.objects[k].size, StorageClass: storageClass(ob, k) }; }); return cs.length ? { Contents: cs, KeyCount: cs.length } : { KeyCount: 0 };
      case 'head-object': var hb = bucketOr404(A, b, 'HeadObject'), key = one(o.key); if (!hb.objects[key]) throw E('An error occurred (404) when calling the HeadObject operation: Not Found', 254); return { ContentLength: hb.objects[key].size, LastModified: hb.objects[key].mtime, StorageClass: storageClass(hb, key) };
    }
  }
  function storageClass(B, k) { var sc = 'STANDARD'; ((B.lifecycle && B.lifecycle.Rules) || []).forEach(function (r) { if (r.Status === 'Enabled' && lcMatch(r, k) && r.Transitions && r.Transitions.length && (B.objects[k].age || 0) >= r.Transitions[0].Days) sc = r.Transitions[0].StorageClass; }); return sc; }

  async function awsIam(A, sub, o, ctx) {
    var un = one(o['user-name']);
    switch (sub) {
      case 'create-user':
        if (A.users[un]) throw E('An error occurred (EntityAlreadyExists) when calling the CreateUser operation: User with name ' + un + ' already exists.', 254);
        A.users[un] = { UserName: un, UserId: 'AIDA' + hex(17, un).toUpperCase(), Arn: 'arn:aws:iam::' + ACCOUNT + ':user/' + un, Path: '/', CreateDate: NOW + '+00:00', policies: [] };
        return { User: pick(A.users[un], ['Path', 'UserName', 'UserId', 'Arn', 'CreateDate']) };
      case 'list-users': return { Users: Object.keys(A.users).sort().map(function (k) { return pick(A.users[k], ['Path', 'UserName', 'UserId', 'Arn', 'CreateDate']); }) };
      case 'create-policy':
        var pn = need(o, 'policy-name', 'aws iam'), doc = jparse(await fileArg(ctx, need(o, 'policy-document', 'aws iam')), '--policy-document'), arn = 'arn:aws:iam::' + ACCOUNT + ':policy/' + pn;
        A.policies[arn] = { name: pn, doc: doc };
        return { Policy: { PolicyName: pn, PolicyId: 'ANPA' + hex(17, pn).toUpperCase(), Arn: arn, Path: '/', DefaultVersionId: 'v1', AttachmentCount: 0, IsAttachable: true, CreateDate: NOW + '+00:00' } };
      case 'attach-user-policy':
        var u = A.users[un]; if (!u) throw E('An error occurred (NoSuchEntity) when calling the AttachUserPolicy operation: The user with name ' + un + ' cannot be found.', 254);
        var pa = need(o, 'policy-arn', 'aws iam'); if (!MANAGED[pa] && !A.policies[pa]) throw E('An error occurred (NoSuchEntity) when calling the AttachUserPolicy operation: Policy ' + pa + ' does not exist or is not attachable.', 254);
        if (u.policies.indexOf(pa) < 0) u.policies.push(pa); return '';
      case 'detach-user-policy': var du = A.users[un]; if (du) du.policies = du.policies.filter(function (x) { return x !== one(o['policy-arn']); }); return '';
      case 'list-attached-user-policies':
        var lu = A.users[un]; if (!lu) throw E('An error occurred (NoSuchEntity) when calling the ListAttachedUserPolicies operation: The user with name ' + un + ' cannot be found.', 254);
        return { AttachedPolicies: lu.policies.map(function (a) { return { PolicyName: (MANAGED[a] || A.policies[a]).name, PolicyArn: a }; }) };
      case 'create-role':
        var rn = need(o, 'role-name', 'aws iam'); A.roles[rn] = { RoleName: rn, RoleId: 'AROA' + hex(17, rn).toUpperCase(), Arn: 'arn:aws:iam::' + ACCOUNT + ':role/' + rn, Path: '/', CreateDate: NOW + '+00:00', AssumeRolePolicyDocument: jparse(await fileArg(ctx, need(o, 'assume-role-policy-document', 'aws iam')), '--assume-role-policy-document') };
        return { Role: A.roles[rn] };
      case 'simulate-principal-policy':
        var src = need(o, 'policy-source-arn', 'aws iam'), name = src.split('/').pop(), pu = A.users[name]; if (!pu) throw E('An error occurred (NoSuchEntity) when calling the SimulatePrincipalPolicy operation: Principal ' + src + ' does not exist', 254);
        var acts = [].concat(o['action-names'] || []).concat(o._); var resArn = one(o['resource-arns']) || '*';
        return { EvaluationResults: acts.map(function (act) { return { EvalActionName: act, EvalResourceName: resArn, EvalDecision: evalIam(pu.policies.map(function (a) { return (MANAGED[a] || A.policies[a]).doc; }), act, resArn), MatchedStatements: [] }; }) };
    }
  }
  function evalIam(docs, act, res) {
    var allow = false, deny = false;
    docs.forEach(function (d) { [].concat(d.Statement || []).forEach(function (s) { var acts = [].concat(s.Action || []), rs = [].concat(s.Resource || '*'); if (acts.some(function (a) { return wild(a, act); }) && rs.some(function (r) { return wild(r, res); })) { if (s.Effect === 'Deny') deny = true; else allow = true; } }); });
    return deny ? 'explicitDeny' : allow ? 'allowed' : 'implicitDeny';
  }
  function pick(o, ks) { var r = {}; ks.forEach(function (k) { r[k] = o[k]; }); return r; }

  async function awsGlue(A, sub, o, ctx) {
    var G = A.glue, jn = one(o['job-name']) || one(o.name);
    function job() { var j = G.jobs[jn]; if (!j) throw E('An error occurred (EntityNotFoundException) when calling the ' + sub + ' operation: Job ' + jn + ' not found', 254); return j; }
    switch (sub) {
      case 'create-database': var di = String(one(o['database-input'])), nm = (/Name=([^,]+)/.exec(di) || /"Name"\s*:\s*"([^"]+)"/.exec(di) || [])[1]; G.dbs[nm] = { Name: nm, CreateTime: NOW }; return '';
      case 'get-databases': return { DatabaseList: Object.keys(G.dbs).sort().map(function (k) { return G.dbs[k]; }) };
      case 'create-job':
        var cmd = String(one(o.command) || ''), args = one(o['default-arguments']); args = args ? jparse(await fileArg(ctx, args), '--default-arguments') : {};
        G.jobs[jn] = { Name: jn, Role: one(o.role), Command: { Name: (/Name=([^,]+)/.exec(cmd) || [])[1] || 'glueetl', ScriptLocation: (/ScriptLocation=([^,]+)/.exec(cmd) || [])[1] || '' }, DefaultArguments: args, GlueVersion: one(o['glue-version']) || '4.0', runs: [], bookmark: { run: 0, processed: [] } };
        return { Name: jn };
      case 'get-job': var jj = job(); return { Job: { Name: jj.Name, Role: jj.Role, Command: jj.Command, DefaultArguments: jj.DefaultArguments, GlueVersion: jj.GlueVersion } };
      case 'start-job-run':
        var j = job(), ra = one(o.arguments); ra = ra ? jparse(await fileArg(ctx, ra), '--arguments') : {};
        var argsAll = Object.assign({}, j.DefaultArguments, ra), bm = argsAll['--job-bookmark-option'] || 'job-bookmark-disable';
        var srcPath = argsAll['--source_path'] || argsAll['--source-path'], files = [];
        if (srcPath) { var t = s3split(srcPath), B = A.s3[t.b]; if (B) files = Object.keys(B.objects).sort().filter(function (k) { return k.indexOf(t.k) === 0; }); }
        var todo = bm === 'job-bookmark-enable' ? files.filter(function (f) { return j.bookmark.processed.indexOf(f) < 0; }) : files;
        if (bm === 'job-bookmark-enable') { j.bookmark.run++; j.bookmark.processed = j.bookmark.processed.concat(todo); }
        var id = 'jr_' + hex(64, jn + j.runs.length);
        j.runs.unshift({ Id: id, Attempt: 0, JobName: jn, StartedOn: NOW, CompletedOn: NOW, JobRunState: 'SUCCEEDED', Arguments: ra, ExecutionTime: 40 + todo.length * 7, GlueVersion: j.GlueVersion, filesRead: todo.length, filesSeen: files.length, bm: bm });
        return { JobRunId: id };
      case 'get-job-run': var gj = job(), rid = one(o['run-id']), r = gj.runs.filter(function (x) { return x.Id === rid; })[0]; if (!r) throw E('An error occurred (EntityNotFoundException) when calling the GetJobRun operation: Job run ' + rid + ' not found', 254); return { JobRun: runView(r) };
      case 'get-job-runs': return { JobRuns: job().runs.map(runView) };
      case 'get-job-bookmark': var bj = job(); if (!bj.bookmark.run) throw E('An error occurred (EntityNotFoundException) when calling the GetJobBookmark operation: Continuation for job ' + jn + ' not found', 254); return { JobBookmarkEntry: { JobName: jn, Version: bj.bookmark.run, Run: bj.bookmark.run, Attempt: 0, JobBookmark: JSON.stringify({ processedFiles: bj.bookmark.processed }) } };
      case 'reset-job-bookmark': var rj = job(); rj.bookmark = { run: 0, processed: [] }; return { JobBookmarkEntry: { JobName: jn, Version: 0, Run: 0, Attempt: 0 } };
    }
  }
  function runView(r) { return { Id: r.Id, Attempt: 0, JobName: r.JobName, StartedOn: r.StartedOn, CompletedOn: r.CompletedOn, JobRunState: r.JobRunState, Arguments: r.Arguments, ExecutionTime: r.ExecutionTime, GlueVersion: r.GlueVersion, LogGroupName: '/aws-glue/jobs', DPUSeconds: r.ExecutionTime * 2, FilesRead: r.filesRead + ' of ' + r.filesSeen + ' (simulated metric)' }; }

  function awsEmr(A, sub, o) {
    var region = A.cfg.region || 'us-east-1';
    switch (sub) {
      case 'create-application':
        var nm = need(o, 'name', 'aws emr-serverless'), id = '00f' + hex(13, nm);
        A.emr[id] = { applicationId: id, name: nm, arn: 'arn:aws:emr-serverless:' + region + ':' + ACCOUNT + ':/applications/' + id, type: String(one(o.type) || 'SPARK').toUpperCase(), releaseLabel: one(o['release-label']), state: 'CREATED', runs: {} };
        return { applicationId: id, name: nm, arn: A.emr[id].arn };
      case 'list-applications': return { applications: Object.keys(A.emr).map(function (k) { var a = A.emr[k]; return { id: a.applicationId, name: a.name, type: a.type, releaseLabel: a.releaseLabel, state: a.state }; }) };
      case 'start-application': var sa = app(A, o); sa.state = 'STARTED'; return '';
      case 'start-job-run':
        var ap = app(A, o), jid = '00f' + hex(13, ap.applicationId + Object.keys(ap.runs).length), drv = one(o['job-driver']) || '{}';
        ap.state = 'STARTED'; ap.runs[jid] = { applicationId: ap.applicationId, jobRunId: jid, arn: ap.arn + '/jobruns/' + jid, executionRole: need(o, 'execution-role-arn', 'aws emr-serverless'), jobDriver: jparse(drv, '--job-driver'), polls: 0, releaseLabel: ap.releaseLabel, createdAt: NOW };
        return { applicationId: ap.applicationId, jobRunId: jid, arn: ap.runs[jid].arn };
      case 'get-job-run':
        var ga = app(A, o), r = ga.runs[need(o, 'job-run-id', 'aws emr-serverless')]; if (!r) throw E('An error occurred (ResourceNotFoundException) when calling the GetJobRun operation: Job run ' + one(o['job-run-id']) + ' does not exist', 254);
        var states = ['SCHEDULED', 'RUNNING', 'SUCCESS'], s = states[Math.min(r.polls, 2)]; r.polls++;
        return { jobRun: { applicationId: r.applicationId, jobRunId: r.jobRunId, arn: r.arn, createdBy: 'arn:aws:iam::' + ACCOUNT + ':user/learner', createdAt: r.createdAt, updatedAt: NOW, executionRole: r.executionRole, state: s, stateDetails: s === 'SUCCESS' ? '' : 'Job run is ' + s.toLowerCase(), releaseLabel: r.releaseLabel, jobDriver: r.jobDriver } };
    }
  }
  function app(A, o) { var id = need(o, 'application-id', 'aws emr-serverless'), a = A.emr[id]; if (!a) throw E('An error occurred (ResourceNotFoundException) when calling the operation: Application ' + id + ' does not exist', 254); return a; }

  /* ======================================================================
   * Azure CLI
   * ==================================================================== */
  var SUBS = [{ name: 'Data-Engineering-Dev', id: 'a1b2c3d4-0000-4000-8000-00000000d001' }, { name: 'Data-Engineering-Prod', id: 'a1b2c3d4-0000-4000-8000-00000000d002' }];
  var TENANT = '72f988bf-0000-4000-8000-0000000000aa', AZUSER = 'learner@wiselight.onmicrosoft.com';
  var AZ_SHORT = { '-n': { name: 'name' }, '-g': { name: 'resource-group' }, '-l': { name: 'location' }, '-o': { name: 'output' }, '-y': { name: 'yes', bool: true } };
  var AZ_BOOL = { yes: 1, 'auth-mode': 0, 'only-show-errors': 1, 'no-wait': 1, overwrite: 1 };
  function subView(s, cur) { return { cloudName: 'AzureCloud', homeTenantId: TENANT, id: s.id, isDefault: cur && cur.id === s.id, name: s.name, state: 'Enabled', tenantId: TENANT, user: { name: AZUSER, type: 'user' } }; }
  function azGroup(Z, g) { if (!g || g === true) throw E('(MissingParameter) --resource-group/-g is required.', 2); var G = Z.groups[g]; if (!G) throw E('(ResourceGroupNotFound) Resource group \'' + g + '\' could not be found.\nCode: ResourceGroupNotFound', 3); return G; }
  function rid(Z, g, prov, name) { return '/subscriptions/' + Z.sub.id + '/resourceGroups/' + g + '/providers/' + prov + '/' + name; }
  function saAcc(Z, n) { var a = Z.sa[n]; if (!a) throw E('(StorageAccountNotFound) The storage account \'' + n + '\' was not found.', 3); return a; }

  async function az(args, ctx, sb) {
    var Z = st(sb).az;
    if (!args.length || args[0] === '--help') return U.ok('Group\n    az\n\nSimulated subgroups: login, account, group, storage, role, identity, keyvault, network, policy\n');
    if (args[0] === 'version' || args[0] === '--version') return U.ok('azure-cli                         2.67.0 (WiseLight sandbox)\n');
    var path = [], i = 0; while (i < args.length && !/^-/.test(args[i]) && path.length < 4) { path.push(args[i]); i++; }
    var o = parse(args.slice(i), AZ_BOOL, AZ_SHORT); var cmd = path.join(' ');
    if (path[0] === 'login') { Z.login = true; Z.sub = Z.sub || SUBS[0]; return U.ok('A web browser has been opened at https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize (simulated sign-in).\n\n' + J(SUBS.map(function (s) { return subView(s, Z.sub); }))); }
    if (!Z.login) return U.fail('Please run \'az login\' to setup account.', 1);
    var res;
    function known(n) { return path.slice(0, n).join(' '); }
    if (path[0] === 'account') {
      if (path[1] === 'set') { var sv = need(o, 'subscription', 'az account set'), f = SUBS.filter(function (s) { return s.name === sv || s.id === sv; })[0]; if (!f) return U.fail('The subscription of \'' + sv + '\' doesn\'t exist in cloud \'AzureCloud\'.', 1); Z.sub = f; return U.ok(''); }
      if (path[1] === 'show') res = subView(Z.sub, Z.sub);
      else if (path[1] === 'list') res = SUBS.map(function (s) { return subView(s, Z.sub); });
    } else if (path[0] === 'group') {
      var gn = one(o.name);
      if (path[1] === 'create') { if (!o.location) return U.fail('the following arguments are required: --location/-l', 2); Z.groups[gn] = Z.groups[gn] || { id: '/subscriptions/' + Z.sub.id + '/resourceGroups/' + gn, location: one(o.location), managedBy: null, name: gn, properties: { provisioningState: 'Succeeded' }, tags: null, type: 'Microsoft.Resources/resourceGroups' }; res = Z.groups[gn]; }
      else if (path[1] === 'show') res = azGroup(Z, gn);
      else if (path[1] === 'list') res = Object.keys(Z.groups).sort().map(function (k) { var g = Z.groups[k]; return { name: g.name, location: g.location, status: 'Succeeded' }; });
      else if (path[1] === 'delete') { azGroup(Z, gn); if (!o.yes) return U.fail('Are you sure you want to perform this operation? (y/n): \nUse --yes to confirm in a script.', 1); delete Z.groups[gn]; Object.keys(Z.sa).forEach(function (k) { if (Z.sa[k].resourceGroup === gn) delete Z.sa[k]; }); return U.ok(''); }
    } else if (path[0] === 'storage' && path[1] === 'account') {
      var an = one(o.name) || one(o['account-name']);
      if (path[2] === 'create') {
        var g = azGroup(Z, one(o['resource-group']));
        if (!/^[a-z0-9]{3,24}$/.test(an)) return U.fail('(AccountNameInvalid) ' + an + ' is not a valid storage account name. Storage account name must be between 3 and 24 characters in length and use numbers and lower-case letters only.', 1);
        if (Z.sa[an]) return U.fail('(StorageAccountAlreadyTaken) The storage account named ' + an + ' is already taken.', 1);
        Z.sa[an] = { id: rid(Z, g.name, 'Microsoft.Storage/storageAccounts', an), name: an, resourceGroup: g.name, location: one(o.location) || g.location, kind: one(o.kind) || 'StorageV2', sku: { name: one(o.sku) || 'Standard_RAGRS', tier: 'Standard' }, isHnsEnabled: String(one(o.hns)) === 'true', minimumTlsVersion: one(o['min-tls-version']) || 'TLS1_0', allowBlobPublicAccess: String(one(o['allow-blob-public-access'])) === 'true', publicNetworkAccess: 'Enabled', encryption: { keySource: 'Microsoft.Storage' }, primaryEndpoints: { blob: 'https://' + an + '.blob.core.windows.net/', dfs: 'https://' + an + '.dfs.core.windows.net/' }, provisioningState: 'Succeeded', fs: {}, policy: null };
        res = saView(Z.sa[an]);
      } else if (path[2] === 'show') res = saView(saAcc(Z, an));
      else if (path[2] === 'list') res = Object.keys(Z.sa).sort().filter(function (k) { return !o['resource-group'] || Z.sa[k].resourceGroup === one(o['resource-group']); }).map(function (k) { return saView(Z.sa[k]); });
      else if (path[2] === 'update') {
        var ua = saAcc(Z, an);
        if (o['public-network-access']) ua.publicNetworkAccess = one(o['public-network-access']);
        if (o['min-tls-version']) ua.minimumTlsVersion = one(o['min-tls-version']);
        if (o['encryption-key-vault']) { var kvn = (/https:\/\/([^.]+)\./.exec(one(o['encryption-key-vault'])) || [])[1], kn = one(o['encryption-key-name']); if (!Z.kv[kvn]) return U.fail('(KeyVaultNotFound) Key vault ' + kvn + ' was not found.', 1); if (kn && !Z.kv[kvn].keys[kn]) return U.fail('(KeyNotFound) Key ' + kn + ' was not found in vault ' + kvn + '.', 1); ua.encryption = { keySource: 'Microsoft.Keyvault', keyVaultProperties: { keyVaultUri: one(o['encryption-key-vault']), keyName: kn } }; }
        res = saView(ua);
      } else if (path[2] === 'management-policy') {
        var ma = saAcc(Z, an);
        if (path[3] === 'create' || path[3] === 'update') { ma.policy = jparse(await fileArg(ctx, need(o, 'policy', 'az storage account management-policy create')), '--policy'); res = { id: ma.id + '/managementPolicies/default', name: 'DefaultManagementPolicy', policy: ma.policy, resourceGroup: ma.resourceGroup, type: 'Microsoft.Storage/storageAccounts/managementPolicies' }; }
        else if (path[3] === 'show') { if (!ma.policy) return U.fail('(ManagementPolicyNotFound) No ManagementPolicy found for account ' + an, 3); res = { name: 'DefaultManagementPolicy', policy: ma.policy }; }
      } else if (path[2] === 'keys') res = [{ keyName: 'key1', permissions: 'FULL', value: hex(40, an + 'k1') + '==' }, { keyName: 'key2', permissions: 'FULL', value: hex(40, an + 'k2') + '==' }];
    } else if (path[0] === 'storage' && path[1] === 'fs') {
      var fa = saAcc(Z, need(o, 'account-name', 'az storage fs')), fsn = one(o['file-system']) || one(o.name);
      if (!fa.isHnsEnabled && path[2] !== 'list') return U.fail('This operation is only supported on accounts with hierarchical namespace enabled (--hns true).', 1);
      var FS = function () { var x = fa.fs[fsn]; if (!x) throw E('The specified filesystem does not exist.\nErrorCode:FilesystemNotFound', 3); return x; };
      if (path[2] === 'create') { if (fa.fs[fsn]) return U.fail('The specified filesystem already exists.\nErrorCode:FilesystemAlreadyExists', 1); fa.fs[fsn] = { paths: {}, acl: {} }; res = { created: true }; }
      else if (path[2] === 'list') res = Object.keys(fa.fs).sort().map(function (k) { return { name: k, lastModified: NOW + '+00:00', publicAccess: null }; });
      else if (path[2] === 'directory' && path[3] === 'create') { var dn = need(o, 'name', 'az storage fs directory create'); FS().paths[dn.replace(/\/$/, '')] = { dir: true }; res = { content_length: 0, last_modified: NOW + '+00:00' }; }
      else if (path[2] === 'file' && path[3] === 'upload') {
        var srcF = need(o, 'source', 'az storage fs file upload'), body; try { body = await U.readText(ctx, srcF); } catch (e) { return U.fail('[Errno 2] No such file or directory: \'' + srcF + '\'', 1); }
        var pth = need(o, 'path', 'az storage fs file upload'), F2 = FS(); if (F2.paths[pth] && !o.overwrite) return U.fail('The specified path already exists.\nErrorCode:PathAlreadyExists', 1);
        F2.paths[pth] = { size: bytesOf(body), body: body, mtime: NOW }; pth.split('/').slice(0, -1).reduce(function (acc, seg) { var dpath = acc ? acc + '/' + seg : seg; if (!F2.paths[dpath]) F2.paths[dpath] = { dir: true }; return dpath; }, '');
        res = { content_length: bytesOf(body), etag: '"0x8DD' + hex(12, pth).toUpperCase() + '"', last_modified: NOW + '+00:00' };
      } else if (path[2] === 'file' && path[3] === 'list') {
        var base = (one(o.path) || '').replace(/\/$/, ''), F3 = FS(), recursive = String(one(o.recursive)) !== 'false';
        res = Object.keys(F3.paths).sort().filter(function (k) { if (base && k.indexOf(base + '/') !== 0) return false; var rest = base ? k.slice(base.length + 1) : k; return recursive || rest.indexOf('/') < 0; }).map(function (k) { var p = F3.paths[k]; return { name: k, isDirectory: !!p.dir, contentLength: p.dir ? 0 : p.size, lastModified: NOW + '+00:00' }; });
      } else if (path[2] === 'access' && path[3] === 'set') { var ap = need(o, 'path', 'az storage fs access set'); FS().acl[ap] = need(o, 'acl', 'az storage fs access set'); res = { client_request_id: uuid(ap), continuation: null }; }
      else if (path[2] === 'access' && path[3] === 'show') { var sp = need(o, 'path', 'az storage fs access show'); res = { acl: FS().acl[sp] || 'user::rwx,group::r-x,other::---', group: '$superuser', owner: '$superuser', permissions: 'rwxr-x---' }; }
    } else if (path[0] === 'role' && path[1] === 'assignment') {
      if (path[2] === 'create') { var ra = { id: '/subscriptions/' + Z.sub.id + '/providers/Microsoft.Authorization/roleAssignments/' + uuid(one(o.assignee) + one(o.role) + one(o.scope)), principalName: need(o, 'assignee', 'az role assignment create'), principalType: /@/.test(one(o.assignee)) ? 'User' : 'ServicePrincipal', roleDefinitionName: need(o, 'role', 'az role assignment create'), scope: String(need(o, 'scope', 'az role assignment create')).replace('{sub}', Z.sub.id).replace('{sub-id}', Z.sub.id), type: 'Microsoft.Authorization/roleAssignments' }; Z.roles.push(ra); res = ra; }
      else if (path[2] === 'list') res = Z.roles.filter(function (r) { return (!o.assignee || r.principalName === one(o.assignee)) && (!o.scope || r.scope.indexOf(one(o.scope)) === 0); }).map(function (r) { return { principalName: r.principalName, roleDefinitionName: r.roleDefinitionName, scope: r.scope }; });
      else if (path[2] === 'delete') { var before = Z.roles.length; Z.roles = Z.roles.filter(function (r) { return !((!o.assignee || r.principalName === one(o.assignee)) && (!o.role || r.roleDefinitionName === one(o.role))); }); return U.ok(before === Z.roles.length ? '' : ''); }
    } else if (path[0] === 'identity' && path[1] === 'create') {
      var ig = azGroup(Z, one(o['resource-group'])), inm = one(o.name); Z.ids[inm] = { clientId: uuid(inm + 'c'), id: rid(Z, ig.name, 'Microsoft.ManagedIdentity/userAssignedIdentities', inm), location: ig.location, name: inm, principalId: uuid(inm + 'p'), resourceGroup: ig.name, tenantId: TENANT, type: 'Microsoft.ManagedIdentity/userAssignedIdentities' }; res = Z.ids[inm];
    } else if (path[0] === 'keyvault') {
      var vn = one(o['vault-name']) || (path[1] === 'create' || path[1] === 'show' ? one(o.name) : undefined);
      var V = function () { var v = Z.kv[vn]; if (!v) throw E('(VaultNotFound) The Vault \'' + vn + '\' not found.', 3); return v; };
      if (path[1] === 'create') { var kg = azGroup(Z, one(o['resource-group'])); Z.kv[vn] = { id: rid(Z, kg.name, 'Microsoft.KeyVault/vaults', vn), location: one(o.location) || kg.location, name: vn, properties: { vaultUri: 'https://' + vn + '.vault.azure.net/', enableRbacAuthorization: true, enableSoftDelete: true, softDeleteRetentionInDays: 90 }, resourceGroup: kg.name, secrets: {}, keys: {} }; res = kvView(Z.kv[vn]); }
      else if (path[1] === 'show') res = kvView(V());
      else if (path[1] === 'secret') {
        var sn = one(o.name);
        if (path[2] === 'set') { var vv = V(), ver = hex(32, vn + sn + ((vv.secrets[sn] || []).length)); vv.secrets[sn] = (vv.secrets[sn] || []).concat([{ value: one(o.value), ver: ver }]); res = { attributes: { enabled: true, created: NOW + '+00:00', recoveryLevel: 'Recoverable+Purgeable' }, id: 'https://' + vn + '.vault.azure.net/secrets/' + sn + '/' + ver, name: sn, value: one(o.value) }; }
        else if (path[2] === 'show') { var sv2 = V().secrets[sn]; if (!sv2) return U.fail('(SecretNotFound) A secret with (name/id) ' + sn + ' was not found in this key vault.', 3); var last = sv2[sv2.length - 1]; res = { attributes: { enabled: true, created: NOW + '+00:00' }, id: 'https://' + vn + '.vault.azure.net/secrets/' + sn + '/' + last.ver, name: sn, value: last.value }; }
        else if (path[2] === 'list') res = Object.keys(V().secrets).sort().map(function (k) { return { name: k, id: 'https://' + vn + '.vault.azure.net/secrets/' + k, attributes: { enabled: true } }; });
      } else if (path[1] === 'key' && path[2] === 'create') { var kk = one(o.name), kv2 = V(); kv2.keys[kk] = { kid: 'https://' + vn + '.vault.azure.net/keys/' + kk + '/' + hex(32, kk), kty: one(o.kty) || 'RSA' }; res = { attributes: { enabled: true, created: NOW + '+00:00' }, key: { kid: kv2.keys[kk].kid, kty: kv2.keys[kk].kty, keyOps: ['encrypt', 'decrypt', 'sign', 'verify', 'wrapKey', 'unwrapKey'] }, name: kk }; }
    } else if (path[0] === 'network' && path[1] === 'private-endpoint' && path[2] === 'create') {
      var pg = azGroup(Z, one(o['resource-group'])), pn2 = one(o.name); Z.pe[pn2] = { name: pn2, id: rid(Z, pg.name, 'Microsoft.Network/privateEndpoints', pn2), location: pg.location, provisioningState: 'Succeeded', subnet: { id: rid(Z, pg.name, 'Microsoft.Network/virtualNetworks', one(o['vnet-name']) + '/subnets/' + one(o.subnet)) }, privateLinkServiceConnections: [{ name: one(o['connection-name']) || pn2 + '-conn', privateLinkServiceId: one(o['private-connection-resource-id']), groupIds: [].concat(o['group-id'] || []), privateLinkServiceConnectionState: { status: 'Approved', description: 'Auto-Approved' } }], customDnsConfigs: [{ fqdn: (one(o['private-connection-resource-id']) || '').split('/').pop() + '.' + ((one(o['group-id']) || 'blob')) + '.core.windows.net', ipAddresses: ['10.10.2.4'] }] }; res = Z.pe[pn2];
    } else if (path[0] === 'policy' && path[1] === 'assignment') {
      if (path[2] === 'create') { var an2 = one(o.name); Z.pol[an2] = { displayName: one(o['display-name']) || null, enforcementMode: 'Default', id: String(one(o.scope)).replace('{sub-id}', Z.sub.id).replace('{sub}', Z.sub.id) + '/providers/Microsoft.Authorization/policyAssignments/' + an2, name: an2, parameters: one(o.params) ? jparse(await fileArg(ctx, one(o.params)), '--params') : null, policyDefinitionId: one(o.policy), scope: String(one(o.scope)).replace('{sub-id}', Z.sub.id).replace('{sub}', Z.sub.id), type: 'Microsoft.Authorization/policyAssignments' }; res = Z.pol[an2]; }
      else if (path[2] === 'list') res = Object.keys(Z.pol).map(function (k) { return { name: k, scope: Z.pol[k].scope, enforcementMode: 'Default' }; });
    }
    if (res === undefined) return U.fail('\'' + cmd + '\' is misspelled or not recognized by the system (this sandbox simulates a subset of az).', 2);
    return U.ok(emit(res, o, 'json', true));
  }
  function saView(a) { var r = {}; Object.keys(a).forEach(function (k) { if (k !== 'fs' && k !== 'policy') r[k] = a[k]; }); return r; }
  function kvView(v) { return { id: v.id, location: v.location, name: v.name, properties: v.properties, resourceGroup: v.resourceGroup, type: 'Microsoft.KeyVault/vaults' }; }

  /* ======================================================================
   * Google Cloud CLI + bq
   * ==================================================================== */
  var GC_BOOL = { 'uniform-bucket-level-access': 1, 'public-access-prevention': 1, versioning: 1, 'no-versioning': 1, 'enable-exactly-once-delivery': 1, 'enable-message-ordering': 1, 'use-topic-schema': 1, 'write-metadata': 1, 'auto-ack': 1, gen2: 1, 'allow-unauthenticated': 1, 'no-allow-unauthenticated': 1, recursive: 1, quiet: 1, async: 1, 'trigger-http': 1, 'enable-autoscaling': 1 };
  var GC_SHORT = { '-r': { name: 'recursive', bool: true }, '-q': { name: 'quiet', bool: true }, '-l': { name: 'long', bool: true } };
  function gsSplit(u) { var m = /^gs:\/\/([^\/]+)\/?(.*)$/.exec(u); return m ? { b: m[1], k: m[2] } : null; }
  function proj(G, o) { var p = one(o.project) || G.cfg.project; if (!p) throw E('ERROR: (gcloud) The required property [project] is not currently set.\nYou may set it for your current workspace by running:\n\n  $ gcloud config set project VALUE', 1); return p; }
  function gReq(G, svc) { if (!G.services[svc + '.googleapis.com']) throw E('ERROR: (gcloud) ' + svc.charAt(0).toUpperCase() + svc.slice(1) + ' API has not been used in project ' + G.cfg.project + ' before or it is disabled. Enable it with:\n  gcloud services enable ' + svc + '.googleapis.com', 1); }
  function gflat(v, fl) { var m = /^(\w+)\[\](?:\.(\w+))?$/.exec(String(fl || '')); if (!m) return v; var rows = Array.isArray(v) ? v : [v], out = []; rows.forEach(function (r) { (r && r[m[1]] || []).forEach(function (el) { if (m[2] && Array.isArray(el[m[2]])) el[m[2]].forEach(function (mm) { var c = Object.assign({}, r), e2 = Object.assign({}, el); e2[m[2]] = mm; c[m[1]] = e2; out.push(c); }); else { var c2 = Object.assign({}, r); c2[m[1]] = el; out.push(c2); } }); }); return out; }
  function gfmt(v, o, def) { var f = one(o.format); if (o.flatten) v = gflat(v, one(o.flatten)); if (!f) return def !== undefined ? def : toYaml(v, '') + '\n'; if (f === 'json') return J(v); if (f === 'yaml') return toYaml(v, '') + '\n'; var vm = /^value\((.*)\)$/.exec(f); if (vm) { var rows = Array.isArray(v) ? v : [v]; return rows.map(function (r) { return vm[1].split(',').map(function (k) { return String(query(r, k.trim().replace(/^.*\(/, '').replace(/\)$/, '')) ?? ''); }).join('\t'); }).join('\n') + '\n'; } var tm = /^table\((.*)\)$/.exec(f); if (tm) { var cols = tm[1].split(',').map(function (s) { return s.trim(); }), rs = Array.isArray(v) ? v : [v]; return U.table([cols.map(function (c) { return c.split(':')[0].replace(/[^\w]/g, '_').toUpperCase(); })].concat(rs.map(function (r) { return cols.map(function (c) { var x = query(r, c.split(':')[0]); return x == null ? '' : String(x); }); }))); } return J(v); }
  function gtable(head, rows) { return U.table([head].concat(rows)); }

  async function gcloud(args, ctx, sb) {
    var G = st(sb).gcp;
    if (!args.length) return U.ok('ERROR: (gcloud) Command name argument expected.\n');
    if (args[0] === 'version' || args[0] === '--version') return U.ok('Google Cloud SDK 503.0.0 (WiseLight sandbox)\nbq 2.1.11\ncore 2026.12.13\ngcloud-crc32c 1.0.0\n');
    var path = [], i = 0; while (i < args.length && !/^-/.test(args[i]) && path.length < 5 && !/^gs:\/\//.test(args[i]) && !isLeafArg(path)) { path.push(args[i]); i++; }
    var o = parse(args.slice(i), GC_BOOL, GC_SHORT), c = path.join(' '), P;
    if (c === 'auth login') { G.login = true; return U.ok('Your browser has been opened to visit:\n\n    https://accounts.google.com/o/oauth2/auth?... (simulated)\n\nYou are now logged in as [learner@acme.com].\nYour current project is [' + (G.cfg.project || 'None') + '].  You can change this setting by running:\n  $ gcloud config set PROJECT_ID\n'); }
    if (!G.login) return U.fail('ERROR: (gcloud.' + path.join('.') + ') You do not currently have an active account selected.\nPlease run:\n\n  $ gcloud auth login\n\nto obtain new credentials.', 1);
    if (c === 'auth list') return U.ok('     Credentialed Accounts\nACTIVE  ACCOUNT\n*       learner@acme.com\n');
    if (path[0] === 'config') {
      if (path[1] === 'set') { var key = o._[0], val = o._[1]; G.cfg[key] = val; var sec = key.indexOf('/') > 0 ? key.split('/')[0] : 'core'; return U.ok('', '').stdout === '' ? { stdout: '', stderr: 'Updated property [' + (key.indexOf('/') > 0 ? key : 'core/' + key) + '].\n', exitCode: 0 } : null; }
      if (path[1] === 'get-value' || path[1] === 'get') { var gv = G.cfg[o._[0]]; return gv ? U.ok(gv + '\n') : { stdout: '', stderr: '(unset)\n', exitCode: 0 }; }
      if (path[1] === 'list') { var core = '[core]\naccount = learner@acme.com\nproject = ' + (G.cfg.project || '') + '\n', comp = Object.keys(G.cfg).filter(function (k) { return /^compute\//.test(k); }); if (comp.length) core += '[compute]\n' + comp.map(function (k) { return k.split('/')[1] + ' = ' + G.cfg[k]; }).join('\n') + '\n'; return U.ok(core + '\nYour active configuration is: [default]\n'); }
    }
    if (path[0] === 'services') {
      P = proj(G, o);
      if (path[1] === 'enable') { o._.forEach(function (s) { G.services[s] = 1; }); return { stdout: '', stderr: 'Operation "operations/acf.p2-' + hex(12, o._.join()) + '" finished successfully.\n', exitCode: 0 }; }
      if (path[1] === 'list') { var en = Object.keys(G.services).sort(); return U.ok(gtable(['NAME', 'TITLE'], en.map(function (s) { return [s, s.split('.')[0].replace(/^./, function (x) { return x.toUpperCase(); }) + ' API']; }))); }
    }
    var region = one(o.region) || one(o.location) || G.cfg['compute/region'] || G.cfg['dataproc/region'];
    try {
      switch (path[0]) {
        case 'iam': return U.ok(gIam(G, path, o));
        case 'projects': return gProjects(G, path, o);
        case 'storage': return await gStorage(G, path, o, ctx);
        case 'pubsub': return gPubsub(G, path, o);
        case 'dataproc': return gDataproc(G, path, o, region);
        case 'dataflow': return gDataflow(G, path, o, region);
        case 'composer': return await gComposer(G, path, o, region, ctx);
        case 'run': return gRun(G, path, o, region);
        case 'functions': return gFunctions(G, path, o, region);
        case 'kms': return gKms(G, path, o);
        case 'access-context-manager': return gAcm(G, path, o);
        case 'dataplex': return gDataplex(G, path, o);
      }
    } catch (e) { if (e.cli) return U.fail(e.message, e.code); throw e; }
    return U.fail('ERROR: (gcloud) Invalid choice: \'' + c + '\'. This sandbox simulates auth, config, services, iam, projects, storage, pubsub, dataproc, dataflow, composer, run, functions, kms, access-context-manager and dataplex.', 2);
  }
  function isLeafArg(path) {
    var c = path.join(' ');
    return /^(storage cp|storage ls|storage cat|storage rm|config set|config get-value|config get|services enable|iam service-accounts create|iam service-accounts delete|iam service-accounts describe|projects add-iam-policy-binding|projects remove-iam-policy-binding|projects get-iam-policy|storage buckets create|storage buckets describe|storage buckets update|storage buckets delete|pubsub topics create|pubsub topics delete|pubsub topics publish|pubsub subscriptions create|pubsub subscriptions pull|pubsub subscriptions delete|pubsub subscriptions describe|dataproc batches submit [a-z]+|dataproc clusters create|dataproc clusters delete|dataproc jobs submit [a-z]+|dataflow jobs run|composer environments create|composer environments describe|composer environments delete|composer environments run|run deploy|run jobs create|run jobs execute|functions deploy|kms keyrings create|kms keys create|access-context-manager perimeters create|dataplex lakes create|dataplex zones create|dataplex assets create)$/.test(c);
  }
  function gIam(G, path, o) {
    var P = proj(G, o);
    if (path[1] === 'service-accounts') {
      var n = o._[0], email = n + '@' + P + '.iam.gserviceaccount.com';
      if (path[2] === 'create') { if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(n)) throw E('ERROR: (gcloud.iam.service-accounts.create) argument NAME: Bad value [' + n + ']: Service account name must be between 6 and 30 characters (inclusive), must begin with a lowercase letter, and consist of lowercase alphanumeric characters that can be separated by hyphens.', 2); if (G.sas[email]) throw E('ERROR: (gcloud.iam.service-accounts.create) Resource in projects [' + P + '] is the subject of a conflict: Service account ' + n + ' already exists within project projects/' + P + '.', 1); G.sas[email] = { email: email, displayName: one(o['display-name']) || '', disabled: false, uniqueId: String(100000000000000000000 + parseInt(hex(8, email), 16)).slice(0, 21) }; return 'Created service account [' + n + '].\n'; }
      if (path[2] === 'list') { var ks = Object.keys(G.sas).sort(); return U.table([['DISPLAY NAME', 'EMAIL', 'DISABLED']].concat(ks.map(function (k) { return [G.sas[k].displayName, k, 'False']; }))); }
      if (path[2] === 'describe') { var s = G.sas[o._[0]]; if (!s) throw E('ERROR: (gcloud.iam.service-accounts.describe) NOT_FOUND: Unknown service account', 1); return gfmt({ displayName: s.displayName, email: s.email, name: 'projects/' + P + '/serviceAccounts/' + s.email, projectId: P, uniqueId: s.uniqueId }, o); }
    }
    throw E('ERROR: (gcloud.iam) Invalid choice: \'' + path.slice(1).join(' ') + '\'.', 2);
  }
  function gProjects(G, path, o) {
    var P = o._[0] || G.cfg.project, pol = G.iam[P] = G.iam[P] || { bindings: [{ members: ['user:learner@acme.com'], role: 'roles/owner' }], etag: 'BwY' + hex(6, P), version: 1 };
    if (path[1] === 'add-iam-policy-binding' || path[1] === 'remove-iam-policy-binding') {
      var m = need(o, 'member', 'gcloud projects ' + path[1]), r = need(o, 'role', 'gcloud projects ' + path[1]);
      var sa = /^serviceAccount:(.*)$/.exec(m); if (sa && !G.sas[sa[1]] && !/gserviceaccount\.com$/.test(sa[1]) ) throw E('ERROR: (gcloud.projects.add-iam-policy-binding) INVALID_ARGUMENT: Service account ' + sa[1] + ' does not exist.', 1);
      if (sa && /iam\.gserviceaccount\.com$/.test(sa[1]) && !G.sas[sa[1]]) throw E('ERROR: (gcloud.projects.add-iam-policy-binding) INVALID_ARGUMENT: Service account ' + sa[1] + ' does not exist.', 1);
      var b = pol.bindings.filter(function (x) { return x.role === r; })[0];
      if (path[1] === 'add-iam-policy-binding') { if (!b) { b = { members: [], role: r }; pol.bindings.push(b); } if (b.members.indexOf(m) < 0) b.members.push(m); b.members.sort(); }
      else { if (!b || b.members.indexOf(m) < 0) throw E('ERROR: Policy binding with the specified principal, role, and condition not found!', 1); b.members = b.members.filter(function (x) { return x !== m; }); if (!b.members.length) pol.bindings = pol.bindings.filter(function (x) { return x !== b; }); }
      pol.bindings.sort(function (a, c) { return a.role < c.role ? -1 : 1; }); pol.etag = 'BwY' + hex(6, JSON.stringify(pol.bindings));
      return { stdout: gfmt(pol, o), stderr: 'Updated IAM policy for project [' + P + '].\n', exitCode: 0 };
    }
    if (path[1] === 'get-iam-policy') return U.ok(gfmt(pol, o));
    throw E('ERROR: (gcloud.projects) Invalid choice: \'' + path[1] + '\'.', 2);
  }
  async function gStorage(G, path, o, ctx) {
    proj(G, o);
    var B = function (b) { var x = G.buckets[b]; if (!x) throw E('ERROR: (gcloud.storage) gs://' + b + ' not found: 404.', 1); return x; };
    if (path[1] === 'buckets') {
      var t = gsSplit(o._[0] || '');
      if (path[2] === 'create') { if (G.buckets[t.b]) throw E('ERROR: (gcloud.storage.buckets.create) HTTPError 409: Your previous request to create the named bucket succeeded and you already own it.', 1); G.buckets[t.b] = { name: t.b, location: String(one(o.location) || 'US').toUpperCase(), uniform: !!o['uniform-bucket-level-access'], pap: o['public-access-prevention'] ? 'enforced' : 'inherited', versioning: false, lifecycle: null, objects: {}, notifications: [], storage_class: one(o['default-storage-class']) || 'STANDARD' }; return U.ok('', '').stdout === '' ? { stdout: '', stderr: 'Creating gs://' + t.b + '/...\n', exitCode: 0 } : null; }
      if (path[2] === 'list') { var ks = Object.keys(G.buckets).sort(); if (one(o.format)) return U.ok(gfmt(ks.map(function (k) { return bview(G.buckets[k]); }), o)); return U.ok(ks.map(function (k) { return toYaml(bview(G.buckets[k]), ''); }).join('\n---\n') + (ks.length ? '\n' : '')); }
      if (path[2] === 'describe') return U.ok(gfmt(bview(B(t.b)), o));
      if (path[2] === 'update') { var ub = B(t.b); if (o.versioning) ub.versioning = true; if (o['no-versioning']) ub.versioning = false; if (o['lifecycle-file']) ub.lifecycle = jparse(await U.readText(ctx, one(o['lifecycle-file'])), '--lifecycle-file'); return { stdout: '', stderr: 'Updating gs://' + t.b + '/...\n  Completed 1\n', exitCode: 0 }; }
      if (path[2] === 'delete') { var db = B(t.b); if (Object.keys(db.objects).length) throw E('ERROR: HTTPError 409: The bucket you tried to delete is not empty.', 1); delete G.buckets[t.b]; return { stdout: '', stderr: 'Removing gs://' + t.b + '/...\n', exitCode: 0 }; }
      if (path[2] === 'notifications' && path[3] === 'create') { var nb = B(gsSplit(o._[0]).b), tp = need(o, 'topic', 'gcloud storage buckets notifications create'); if (!G.topics[tp]) throw E('ERROR: (gcloud.storage.buckets.notifications.create) Topic projects/' + G.cfg.project + '/topics/' + tp + ' not found. Create it first with: gcloud pubsub topics create ' + tp, 1); nb.notifications.push(tp); return U.ok(gfmt({ etag: String(nb.notifications.length), event_types: ['OBJECT_FINALIZE', 'OBJECT_METADATA_UPDATE', 'OBJECT_DELETE', 'OBJECT_ARCHIVE'].slice(0, 1), id: String(nb.notifications.length), kind: 'storage#notification', payload_format: 'JSON_API_V1', topic: '//pubsub.googleapis.com/projects/' + G.cfg.project + '/topics/' + tp }, o)); }
    }
    if (path[1] === 'cp') {
      var src = o._[0], dst = o._[1], d = gsSplit(dst || ''), s = gsSplit(src || ''), out = [];
      if (!s && d) {
        var DB = B(d.b), files, tot = 0;
        if (o.recursive) { var base = ctx.fs.resolvePath(ctx.cwd, src); files = (await listFiles(ctx, base)).map(function (f) { return { full: f, rel: base.split('/').pop() + '/' + f.slice(base.length + 1) }; }); }
        else { var full = ctx.fs.resolvePath(ctx.cwd, src); files = [{ full: full, rel: full.split('/').pop() }]; }
        for (var i = 0; i < files.length; i++) {
          var body = await ctx.fs.readFile(files[i].full).catch(function () { return null; }); if (body === null) throw E('ERROR: (gcloud.storage.cp) The following URLs matched no objects or files:\n-' + src, 1);
          var key = !d.k || /\/$/.test(d.k) || o.recursive ? (d.k && !/\/$/.test(d.k) ? d.k + '/' : d.k) + files[i].rel : d.k; tot += bytesOf(body); DB.objects[key] = { body: String(body), size: bytesOf(body), gen: String(1735376400000000 + Object.keys(DB.objects).length) };
          out.push('Copying file://' + files[i].full.replace(ctx.cwd + '/', '') + ' to gs://' + d.b + '/' + key);
          DB.notifications.forEach(function (tp) { publish(G, tp, JSON.stringify({ kind: 'storage#object', bucket: d.b, name: key, size: String(bytesOf(body)) }), { eventType: 'OBJECT_FINALIZE', objectId: key, bucketId: d.b }); });
        }
        return { stdout: '', stderr: out.join('\n') + '\n  Completed files ' + files.length + '/' + files.length + ' | ' + tot + 'B\n', exitCode: 0 };
      }
      if (s && !d) { var SB = B(s.b); if (!SB.objects[s.k]) throw E('ERROR: (gcloud.storage.cp) The following URLs matched no objects or files:\n-' + src, 1); var tgt = /\/$/.test(dst) || dst === '.' ? dst.replace(/\/$/, '') + '/' + s.k.split('/').pop() : dst; await U.writeText(ctx, tgt, SB.objects[s.k].body); return { stdout: '', stderr: 'Copying gs://' + s.b + '/' + s.k + ' to file://' + tgt + '\n  Completed files 1/1\n', exitCode: 0 }; }
      throw E('ERROR: (gcloud.storage.cp) copy between two local paths is not supported here', 2);
    }
    if (path[1] === 'ls') {
      if (!o._[0]) return U.ok(Object.keys(G.buckets).sort().map(function (b) { return 'gs://' + b + '/'; }).join('\n') + '\n');
      var l = gsSplit(o._[0]), LB = B(l.b), pre = l.k, dirs = {}, objs = [];
      Object.keys(LB.objects).sort().forEach(function (k) { if (k.indexOf(pre) !== 0) return; var rest = k.slice(pre.length); if (!o.recursive && rest.indexOf('/') >= 0) { dirs['gs://' + l.b + '/' + pre + rest.slice(0, rest.indexOf('/') + 1)] = 1; return; } objs.push(o.long ? U.pad(String(LB.objects[k].size), 10, true) + '  2026-12-28T09:00:00Z  gs://' + l.b + '/' + k : 'gs://' + l.b + '/' + k); });
      return U.ok(objs.concat(Object.keys(dirs).sort()).join('\n') + '\n');
    }
    if (path[1] === 'cat') { var c2 = gsSplit(o._[0]), CB = B(c2.b); if (!CB.objects[c2.k]) throw E('ERROR: (gcloud.storage.cat) The following URLs matched no objects or files:\n-' + o._[0], 1); return U.ok(CB.objects[c2.k].body); }
    if (path[1] === 'rm') { var r = gsSplit(o._[0]), RB = B(r.b), n = 0; Object.keys(RB.objects).forEach(function (k) { if (o.recursive ? k.indexOf(r.k) === 0 : k === r.k) { delete RB.objects[k]; n++; } }); return { stdout: '', stderr: 'Removing objects:\n  Completed ' + n + '/' + n + '\n', exitCode: 0 }; }
    throw E('ERROR: (gcloud.storage) Invalid choice: \'' + path.slice(1).join(' ') + '\'.', 2);
  }
  function bview(b) { var v = { default_storage_class: b.storage_class, location: b.location, location_type: /-/.test(b.location) ? 'region' : 'multi-region', name: b.name, public_access_prevention: b.pap, storage_url: 'gs://' + b.name + '/', uniform_bucket_level_access: b.uniform, versioning_enabled: b.versioning }; if (b.lifecycle) v.lifecycle_config = b.lifecycle; return v; }
  function publish(G, tp, data, attrs, okey) {
    var T = G.topics[tp], id = String(13000000000000000 + (G.msgSeq = (G.msgSeq || 0) + 1));
    Object.keys(G.subs).forEach(function (s) { var S = G.subs[s]; if (S.topic === tp) S.queue.push({ id: id, data: data, attrs: attrs || {}, key: okey || '', deliveries: 0 }); });
    T.count = (T.count || 0) + 1; return id;
  }
  function gPubsub(G, path, o) {
    var P = proj(G, o);
    if (path[1] === 'topics') {
      var t = o._[0];
      if (path[2] === 'create') { if (G.topics[t]) throw E('ERROR: Failed to create topic [projects/' + P + '/topics/' + t + ']: Resource already exists in the project (resource=' + t + ').\nERROR: (gcloud.pubsub.topics.create) Failed to create the following: [' + t + '].', 1); G.topics[t] = { name: 'projects/' + P + '/topics/' + t }; return { stdout: '', stderr: 'Created topic [projects/' + P + '/topics/' + t + '].\n', exitCode: 0 }; }
      if (path[2] === 'list') return U.ok(Object.keys(G.topics).sort().map(function (k) { return '---\nname: ' + G.topics[k].name; }).join('\n') + '\n');
      if (path[2] === 'delete') { delete G.topics[t]; return { stdout: '', stderr: 'Deleted topic [projects/' + P + '/topics/' + t + '].\n', exitCode: 0 }; }
      if (path[2] === 'publish') { if (!G.topics[t]) throw E('ERROR: (gcloud.pubsub.topics.publish) NOT_FOUND: Resource not found (resource=' + t + ').', 1); var attrs = {}; String(one(o.attribute) || '').split(',').filter(Boolean).forEach(function (kv) { var p = kv.split('='); attrs[p[0]] = p[1]; }); var id = publish(G, t, String(one(o.message) || ''), attrs, one(o['ordering-key'])); return U.ok('messageIds:\n- \'' + id + '\'\n'); }
    }
    if (path[1] === 'subscriptions') {
      var s = o._[0];
      if (path[2] === 'create') {
        var tp = need(o, 'topic', 'gcloud pubsub subscriptions create'); if (!G.topics[tp]) throw E('ERROR: Failed to create subscription [projects/' + P + '/subscriptions/' + s + ']: Requested entity was not found.', 1);
        var dlq = one(o['dead-letter-topic']); if (dlq && !G.topics[dlq]) throw E('ERROR: Failed to create subscription [projects/' + P + '/subscriptions/' + s + ']: Dead letter topic ' + dlq + ' not found.', 1);
        var bqt = one(o['bigquery-table']);
        if (bqt) { var tr = bqRef(G, bqt), D = G.bq[tr.ds]; if (!D || !D.tables[tr.t]) throw E('ERROR: Failed to create subscription [projects/' + P + '/subscriptions/' + s + ']: The BigQuery table ' + bqt + ' does not exist.', 1); }
        G.subs[s] = { topic: tp, ack: +(one(o['ack-deadline']) || 10), dlq: dlq || null, maxAttempts: +(one(o['max-delivery-attempts']) || 5), exactlyOnce: !!o['enable-exactly-once-delivery'], ordering: !!o['enable-message-ordering'], bq: bqt || null, queue: [] };
        return { stdout: '', stderr: 'Created subscription [projects/' + P + '/subscriptions/' + s + '].\n', exitCode: 0 };
      }
      if (path[2] === 'list') return U.ok(Object.keys(G.subs).sort().map(function (k) { var S = G.subs[k]; return '---\nackDeadlineSeconds: ' + S.ack + (S.dlq ? '\ndeadLetterPolicy:\n  deadLetterTopic: projects/' + P + '/topics/' + S.dlq + '\n  maxDeliveryAttempts: ' + S.maxAttempts : '') + (S.exactlyOnce ? '\nenableExactlyOnceDelivery: true' : '') + '\nname: projects/' + P + '/subscriptions/' + k + '\ntopic: projects/' + P + '/topics/' + S.topic; }).join('\n') + '\n');
      if (path[2] === 'describe') { var Sd = G.subs[s]; if (!Sd) throw E('ERROR: (gcloud.pubsub.subscriptions.describe) NOT_FOUND: Resource not found (resource=' + s + ').', 1); return U.ok(gfmt({ ackDeadlineSeconds: Sd.ack, deadLetterPolicy: Sd.dlq ? { deadLetterTopic: 'projects/' + P + '/topics/' + Sd.dlq, maxDeliveryAttempts: Sd.maxAttempts } : undefined, enableExactlyOnceDelivery: Sd.exactlyOnce || undefined, name: 'projects/' + P + '/subscriptions/' + s, topic: 'projects/' + P + '/topics/' + Sd.topic }, o)); }
      if (path[2] === 'pull') {
        var S = G.subs[s]; if (!S) throw E('ERROR: (gcloud.pubsub.subscriptions.pull) NOT_FOUND: Resource not found (resource=' + s + ').', 1);
        if (S.bq) return U.ok('Listed 0 items.\n');
        var lim = +(one(o.limit) || 1), got = S.queue.slice(0, lim);
        if (!got.length) return U.ok('Listed 0 items.\n');
        var rows = got.map(function (m) { m.deliveries++; return [m.data, m.id, m.key, Object.keys(m.attrs).map(function (k) { return k + '=' + m.attrs[k]; }).join(';'), String(m.deliveries), o['auto-ack'] ? '' : 'RQ' + hex(10, m.id + m.deliveries).toUpperCase()]; });
        if (o['auto-ack']) S.queue = S.queue.slice(got.length);
        else S.queue.forEach(function (m) { if (m.deliveries >= S.maxAttempts && S.dlq) { publish(G, S.dlq, m.data, m.attrs); m.dead = true; } }), S.queue = S.queue.filter(function (m) { return !m.dead; });
        return U.ok(gtable(['DATA', 'MESSAGE_ID', 'ORDERING_KEY', 'ATTRIBUTES', 'DELIVERY_ATTEMPT', 'ACK_ID'], rows));
      }
      if (path[2] === 'delete') { delete G.subs[s]; return { stdout: '', stderr: 'Deleted subscription [projects/' + P + '/subscriptions/' + s + '].\n', exitCode: 0 }; }
    }
    throw E('ERROR: (gcloud.pubsub) Invalid choice: \'' + path.slice(1).join(' ') + '\'.', 2);
  }
  function needRegion(region, cmd) { if (!region) throw E('ERROR: (gcloud.' + cmd + ') The required property [region] is not currently set.\nYou may set it with --region or: gcloud config set compute/region europe-west2', 1); return region; }
  function gDataproc(G, path, o, region) {
    proj(G, o); gReq(G, 'dataproc'); var D = G.dataproc;
    if (path[1] === 'batches' && path[2] === 'submit') { needRegion(region, 'dataproc.batches.submit'); var id = hex(32, 'batch' + D.batches.length), main = o._[0]; D.batches.push({ id: id, type: path[3], main: main, state: 'SUCCEEDED', args: o.extra, version: one(o.version) || '2.2' }); return { stdout: '', stderr: 'Batch [' + id + '] submitted.\nUsing the default container image\nWaiting for container log creation\nPySpark driver started for ' + main + (o.extra.length ? ' with args ' + o.extra.join(' ') : '') + '\nBatch [' + id + '] finished.\n', exitCode: 0 }; }
    if (path[1] === 'batches' && path[2] === 'list') return U.ok(gtable(['BATCH_ID', 'JOB_TYPE', 'STATUS'], D.batches.map(function (b) { return [b.id, b.type, b.state]; })));
    if (path[1] === 'clusters' && path[2] === 'create') { needRegion(region, 'dataproc.clusters.create'); var cn = o._[0]; D.clusters[cn] = { name: cn, region: region, workers: +(one(o['num-workers']) || 2), secondary: one(o['secondary-worker-type']) || null, maxIdle: one(o['max-idle']) || null, image: one(o['image-version']) || '2.2-debian12' }; return { stdout: '', stderr: 'Waiting on operation [projects/' + G.cfg.project + '/regions/' + region + '/operations/' + uuid(cn) + '].\nCreated [https://dataproc.googleapis.com/v1/projects/' + G.cfg.project + '/regions/' + region + '/clusters/' + cn + '] Cluster placed in zone [' + region + '-a].\n', exitCode: 0 }; }
    if (path[1] === 'clusters' && path[2] === 'list') return U.ok(gtable(['NAME', 'PLATFORM', 'PRIMARY_WORKER_COUNT', 'SECONDARY_WORKER_COUNT', 'STATUS', 'ZONE', 'SCHEDULED_DELETE'], Object.keys(D.clusters).sort().map(function (k) { var c = D.clusters[k]; return [k, 'GCE', String(c.workers), c.secondary ? '0' : '', 'RUNNING', c.region + '-a', c.maxIdle ? 'enabled' : '']; })));
    if (path[1] === 'clusters' && path[2] === 'delete') { if (!D.clusters[o._[0]]) throw E('ERROR: (gcloud.dataproc.clusters.delete) NOT_FOUND: Not found: Cluster projects/' + G.cfg.project + '/regions/' + region + '/clusters/' + o._[0], 1); delete D.clusters[o._[0]]; return { stdout: '', stderr: 'Deleted [https://dataproc.googleapis.com/v1/projects/' + G.cfg.project + '/regions/' + region + '/clusters/' + o._[0] + '].\n', exitCode: 0 }; }
    if (path[1] === 'jobs' && path[2] === 'submit') { var cl = need(o, 'cluster', 'gcloud dataproc jobs submit'); if (!D.clusters[cl]) throw E('ERROR: (gcloud.dataproc.jobs.submit.' + path[3] + ') NOT_FOUND: Not found: Cluster projects/' + G.cfg.project + '/regions/' + region + '/clusters/' + cl, 1); var jid = hex(32, 'job' + D.jobs.length); D.jobs.push({ id: jid, cluster: cl, type: path[3], state: 'DONE' }); return { stdout: 'done: true\nplacement:\n  clusterName: ' + cl + '\nreference:\n  jobId: ' + jid + '\nstatus:\n  state: DONE\n', stderr: 'Job [' + jid + '] submitted.\nWaiting for job output...\nJob [' + jid + '] finished successfully.\n', exitCode: 0 }; }
    throw E('ERROR: (gcloud.dataproc) Invalid choice: \'' + path.slice(1).join(' ') + '\'.', 2);
  }
  function gDataflow(G, path, o, region) {
    proj(G, o); gReq(G, 'dataflow');
    if (path[2] === 'run') { needRegion(region, 'dataflow.jobs.run'); var sa = one(o['service-account-email']); if (sa && !G.sas[sa]) throw E('ERROR: (gcloud.dataflow.jobs.run) INVALID_ARGUMENT: Service account ' + sa + ' not found.', 1); var j = { id: '2026-12-28_01_00_00-' + parseInt(hex(8, o._[0]), 16), name: o._[0], type: 'Batch', state: 'Running', region: region, sa: sa || G.cfg.project + '-compute@developer.gserviceaccount.com' }; G.dataflow.push(j); return U.ok(gfmt({ createTime: NOW + 'Z', currentStateTime: '1970-01-01T00:00:00Z', id: j.id, location: region, name: j.name, projectId: G.cfg.project, startTime: NOW + 'Z', type: 'JOB_TYPE_BATCH' }, o)); }
    if (path[2] === 'list') return U.ok(gtable(['JOB_ID', 'NAME', 'TYPE', 'CREATION_TIME', 'STATE', 'REGION'], G.dataflow.map(function (j) { return [j.id, j.name, j.type, NOWS, j.state, j.region]; })));
    throw E('ERROR: (gcloud.dataflow) Invalid choice.', 2);
  }
  async function gComposer(G, path, o, region, ctx) {
    proj(G, o); gReq(G, 'composer');
    var env = function (n) { var e = G.composer[n]; if (!e) throw E('ERROR: (gcloud.composer.environments) NOT_FOUND: Environment projects/' + G.cfg.project + '/locations/' + region + '/environments/' + n + ' not found.', 1); return e; };
    if (path[2] === 'create') { needRegion(region, 'composer.environments.create'); var n = o._[0]; G.composer[n] = { name: n, location: region, image: one(o['image-version']) || 'composer-2.9.7-airflow-2.9.3', size: one(o['environment-size']) || 'small', dags: {} }; return { stdout: '', stderr: 'Waiting for [projects/' + G.cfg.project + '/locations/' + region + '/environments/' + n + '] to be created with [projects/' + G.cfg.project + '/locations/' + region + '/operations/' + uuid(n) + ']...done.\n', exitCode: 0 }; }
    if (path[2] === 'list') return U.ok(gtable(['NAME', 'LOCATION', 'STATE', 'CREATE_TIME'], Object.keys(G.composer).sort().map(function (k) { return [k, G.composer[k].location, 'RUNNING', NOW + 'Z']; })));
    if (path[2] === 'describe') { var e = env(o._[0]); return U.ok(gfmt({ config: { dagGcsPrefix: 'gs://' + region + '-' + e.name + '-' + hex(8, e.name) + '-bucket/dags', environmentSize: 'ENVIRONMENT_SIZE_' + e.size.toUpperCase(), softwareConfig: { imageVersion: e.image } }, name: 'projects/' + G.cfg.project + '/locations/' + region + '/environments/' + e.name, state: 'RUNNING' }, o)); }
    if (path[2] === 'storage' && path[3] === 'dags' && path[4] === 'import') {
      var e2 = env(need(o, 'environment', 'gcloud composer environments storage dags import')), src = need(o, 'source', 'gcloud composer environments storage dags import'), full = ctx.fs.resolvePath(ctx.cwd, src), files = await listFiles(ctx, full);
      if (!files.length) { try { await ctx.fs.readFile(full); files = [full]; } catch (x) { throw E('ERROR: (gcloud.composer.environments.storage.dags.import) Source [' + src + '] not found.', 1); } }
      for (var i = 0; i < files.length; i++) e2.dags[files[i].split('/').pop()] = String(await ctx.fs.readFile(files[i]));
      return { stdout: '', stderr: files.map(function (f) { return 'Copying file://' + f.replace(ctx.cwd + '/', '') + ' to gs://' + region + '-' + e2.name + '-' + hex(8, e2.name) + '-bucket/dags/' + f.split('/').pop(); }).join('\n') + '\n  Completed files ' + files.length + '/' + files.length + '\n', exitCode: 0 };
    }
    if (path[2] === 'run') {
      var e3 = env(o._[0]), sub = o._.slice(1).concat(o.extra);
      var dagIds = []; Object.keys(e3.dags).sort().forEach(function (f) { var src = e3.dags[f], re = /(?:dag_id\s*=\s*|DAG\(\s*|@dag\(\s*(?:dag_id\s*=\s*)?)["']([\w.-]+)["']/g, m; while ((m = re.exec(src))) dagIds.push([m[1], f]); });
      if (sub[0] === 'dags' && sub[1] === 'list') return { stdout: U.table([['dag_id', 'fileloc', 'owners', 'is_paused']].concat(dagIds.map(function (d) { return [d[0], '/home/airflow/gcs/dags/' + d[1], 'airflow', 'False']; }))), stderr: 'Executing within the following Kubernetes cluster namespace: composer-2-9-7-airflow-2-9-3-' + hex(8, e3.name) + '\n', exitCode: 0 };
      if (sub[0] === 'dags' && sub[1] === 'trigger') { var dd = sub[2]; if (!dagIds.some(function (x) { return x[0] === dd; })) throw E('ERROR: (gcloud.composer.environments.run) airflow: Dag id ' + dd + ' not found in DagModel', 1); return U.ok('Created <DagRun ' + dd + ' @ 2026-12-28T09:00:00+00:00: manual__2026-12-28T09:00:00+00:00, state:queued, queued_at: 2026-12-28 09:00:00+00:00. externally triggered: True>\n'); }
      throw E('ERROR: (gcloud.composer.environments.run) This sandbox supports "dags list" and "dags trigger <dag_id>".', 2);
    }
    throw E('ERROR: (gcloud.composer) Invalid choice.', 2);
  }
  function gRun(G, path, o, region) {
    proj(G, o); needRegion(region, 'run');
    if (path[1] === 'deploy') { var n = o._[0], url = 'https://' + n + '-' + hex(10, n) + '-' + 'nw.a.run.app'; G.run[n] = { url: url, sa: one(o['service-account']) }; return { stdout: '', stderr: 'Deploying container to Cloud Run service [' + n + '] in project [' + G.cfg.project + '] region [' + region + ']\nOK Deploying new service... Done.\n  OK Creating Revision...\n  OK Routing traffic...\nDone.\nService [' + n + '] revision [' + n + '-00001-' + hex(3, n) + '] has been deployed and is serving 100 percent of traffic.\nService URL: ' + url + '\n', exitCode: 0 }; }
    if (path[1] === 'jobs' && path[2] === 'create') { var j = o._[0]; G.jobs[j] = { image: one(o.image), tasks: +(one(o.tasks) || 1), retries: +(one(o['max-retries']) || 3), execs: 0 }; return { stdout: '', stderr: 'Creating Cloud Run job [' + j + '] in project [' + G.cfg.project + '] region [' + region + ']\nOK Creating job... Done.\nJob [' + j + '] has successfully been created.\n\nTo execute this job, use:\ngcloud run jobs execute ' + j + '\n', exitCode: 0 }; }
    if (path[1] === 'jobs' && path[2] === 'execute') { var J2 = G.jobs[o._[0]]; if (!J2) throw E('ERROR: (gcloud.run.jobs.execute) Job [' + o._[0] + '] could not be found.', 1); J2.execs++; var ex = o._[0] + '-' + hex(5, o._[0] + J2.execs); return { stdout: '', stderr: 'OK Creating execution... Done.\n  OK Provisioning resources...\nDone.\nExecution [' + ex + '] has successfully started running.\n' + J2.tasks + ' of ' + J2.tasks + ' tasks completed successfully (max retries per task: ' + J2.retries + ').\n', exitCode: 0 }; }
    throw E('ERROR: (gcloud.run) Invalid choice.', 2);
  }
  function gFunctions(G, path, o, region) {
    proj(G, o); needRegion(region, 'functions.deploy');
    if (path[1] === 'deploy') { var n = o._[0], sa = one(o['service-account']); if (sa && !G.sas[sa]) throw E('ERROR: (gcloud.functions.deploy) ResponseError: status=[400], message=[Service account ' + sa + ' does not exist.]', 1); G.fns[n] = { runtime: one(o.runtime), entry: one(o['entry-point']), trigger: one(o['trigger-bucket']) || one(o['trigger-topic']) || (o['trigger-http'] ? 'http' : null), gen2: !!o.gen2 }; return U.ok(gfmt({ buildConfig: { entryPoint: one(o['entry-point']), runtime: one(o.runtime) }, environment: o.gen2 ? 'GEN_2' : 'GEN_1', name: 'projects/' + G.cfg.project + '/locations/' + region + '/functions/' + n, serviceConfig: { serviceAccountEmail: sa || G.cfg.project + '@appspot.gserviceaccount.com', uri: 'https://' + n + '-' + hex(10, n) + '-nw.a.run.app' }, state: 'ACTIVE' }, o)); }
    throw E('ERROR: (gcloud.functions) Invalid choice.', 2);
  }
  function gKms(G, path, o) {
    proj(G, o); var loc = need(o, 'location', 'gcloud kms ' + path[1] + ' ' + path[2]);
    if (path[1] === 'keyrings' && path[2] === 'create') { var r = o._[0]; G.kms[loc + '/' + r] = { keys: {} }; return U.ok(''); }
    if (path[1] === 'keys' && path[2] === 'create') { var ring = need(o, 'keyring', 'gcloud kms keys create'), R = G.kms[loc + '/' + ring]; if (!R) throw E('ERROR: (gcloud.kms.keys.create) NOT_FOUND: KeyRing projects/' + G.cfg.project + '/locations/' + loc + '/keyRings/' + ring + ' not found.', 1); R.keys[o._[0]] = { purpose: one(o.purpose), rotation: one(o['rotation-period']), next: one(o['next-rotation-time']) }; return U.ok(''); }
    if (path[1] === 'keys' && path[2] === 'list') { var R2 = G.kms[loc + '/' + need(o, 'keyring', 'gcloud kms keys list')] || { keys: {} }; return U.ok(gtable(['NAME', 'PURPOSE', 'ALGORITHM', 'PROTECTION_LEVEL', 'LABELS', 'PRIMARY_ID', 'PRIMARY_STATE'], Object.keys(R2.keys).map(function (k) { return ['projects/' + G.cfg.project + '/locations/' + loc + '/keyRings/' + one(o.keyring) + '/cryptoKeys/' + k, 'ENCRYPT_DECRYPT', 'GOOGLE_SYMMETRIC_ENCRYPTION', 'SOFTWARE', '', '1', 'ENABLED']; }))); }
    throw E('ERROR: (gcloud.kms) Invalid choice.', 2);
  }
  function gAcm(G, path, o) {
    if (path[1] === 'perimeters' && path[2] === 'create') { var n = o._[0]; G.acm[n] = { title: one(o.title), resources: String(one(o.resources) || '').split(','), restricted: String(one(o['restricted-services']) || '').split(',') }; return { stdout: '', stderr: 'Create request issued for: [' + n + ']\nWaiting for operation [accessPolicies/' + parseInt(hex(6, 'pol'), 16) + '/create/' + hex(10, n) + '] to complete...done.\nCreated perimeter [' + n + '].\n', exitCode: 0 }; }
    if (path[1] === 'perimeters' && path[2] === 'list') return U.ok(gtable(['NAME', 'TITLE', 'PERIMETER_TYPE'], Object.keys(G.acm).map(function (k) { return [k, G.acm[k].title, 'PERIMETER_TYPE_REGULAR']; })));
    throw E('ERROR: (gcloud.access-context-manager) Invalid choice.', 2);
  }
  function gDataplex(G, path, o) {
    proj(G, o); var loc = need(o, 'location', 'gcloud dataplex ' + path[1] + ' ' + path[2]), D = G.dataplex, n = o._[0], kind = path[1];
    if (path[2] === 'create') {
      if (kind === 'zones') { var lake = need(o, 'lake', 'gcloud dataplex zones create'); if (!D['lakes/' + lake]) throw E('ERROR: (gcloud.dataplex.zones.create) NOT_FOUND: Lake ' + lake + ' not found.', 1); D['zones/' + lake + '/' + n] = { type: one(o.type) }; }
      else if (kind === 'assets') { var lk = need(o, 'lake', 'gcloud dataplex assets create'), z = need(o, 'zone', 'gcloud dataplex assets create'); if (!D['zones/' + lk + '/' + z]) throw E('ERROR: (gcloud.dataplex.assets.create) NOT_FOUND: Zone ' + z + ' not found in lake ' + lk + '.', 1); D['assets/' + lk + '/' + z + '/' + n] = { type: one(o['resource-type']), name: one(o['resource-name']) }; }
      else D['lakes/' + n] = {};
      return { stdout: '', stderr: 'Waiting for [projects/' + G.cfg.project + '/locations/' + loc + '/operations/operation-' + hex(12, kind + n) + '] to finish...done.\nCreated [' + n + '] ' + kind.slice(0, -1) + '.\n', exitCode: 0 };
    }
    if (path[2] === 'list') return U.ok(gtable(['NAME'], Object.keys(D).filter(function (k) { return k.indexOf(kind + '/') === 0; }).map(function (k) { return [k.split('/').pop()]; })));
    throw E('ERROR: (gcloud.dataplex) Invalid choice.', 2);
  }

  /* ---------- bq ---------- */
  function bqRef(G, s) { s = String(s).replace(/`/g, ''); var p = G.cfg.project, m; if ((m = /^([\w-]+):([\w]+)(?:\.([\w$]+))?$/.exec(s))) return { p: m[1], ds: m[2], t: m[3] }; var parts = s.split('.'); if (parts.length === 3) return { p: parts[0], ds: parts[1], t: parts[2] }; if (parts.length === 2) return { p: p, ds: parts[0], t: parts[1] }; return { p: p, ds: parts[0] }; }
  function parseCsv(text) { var rows = [], row = [], f = '', q = false; for (var i = 0; i < text.length; i++) { var ch = text[i]; if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += ch; } if (f !== '' || row.length) { row.push(f); rows.push(row); } return rows.filter(function (r) { return r.length > 1 || r[0] !== ''; }); }
  function inferType(vals) { if (vals.every(function (v) { return v === '' || v === null || /^-?\d+$/.test(v); })) return 'INTEGER'; if (vals.every(function (v) { return v === '' || v === null || /^-?\d*\.?\d+(e-?\d+)?$/i.test(v); })) return 'FLOAT'; if (vals.every(function (v) { return v === '' || v === null || /^(true|false)$/i.test(v); })) return 'BOOLEAN'; if (vals.every(function (v) { return v === '' || v === null || /^\d{4}-\d{2}-\d{2}$/.test(v); })) return 'DATE'; return 'STRING'; }
  function cast(v, t) { if (v === '' || v === null || v === undefined) return null; if (t === 'INTEGER') return parseInt(v, 10); if (t === 'FLOAT' || t === 'NUMERIC') return parseFloat(v); if (t === 'BOOLEAN') return /^true$/i.test(String(v)); return String(v); }
  function colBytes(t, v) { if (v === null) return 0; if (t === 'INTEGER' || t === 'FLOAT' || t === 'DATE' || t === 'TIMESTAMP') return 8; if (t === 'BOOLEAN') return 1; return 2 + bytesOf(v); }
  function tableBytes(T, cols) { var tot = 0; T.rows.forEach(function (r) { (cols || T.schema.map(function (s) { return s.name; })).forEach(function (c) { var s = T.schema.filter(function (x) { return x.name === c; })[0]; if (s) tot += colBytes(s.type, r[c]); }); }); return tot; }

  /* minimal SQL: SELECT list FROM t [WHERE a op v [AND ...]] [GROUP BY cols] [ORDER BY col [DESC]] [LIMIT n] */
  function bqSql(G, sql, dry) {
    var s = sql.trim().replace(/;$/, '').replace(/\s+/g, ' ');
    var m = /^SELECT (.+?) FROM ([`\w.:$-]+)(?: (?:AS )?\w+)?(?: WHERE (.+?))?(?: GROUP BY (.+?))?(?: ORDER BY (.+?))?(?: LIMIT (\d+))?$/i.exec(s);
    if (!m) throw E('Error in query string: Error processing job: this sandbox supports SELECT <columns|COUNT/SUM/AVG/MIN/MAX> FROM <table> [WHERE ...] [GROUP BY ...] [ORDER BY ...] [LIMIT n]', 1);
    var ref = bqRef(G, m[2]), D = G.bq[ref.ds]; if (!D) throw E('BigQuery error in query operation: Error processing job \'' + G.cfg.project + ':bqjob_r' + hex(8, sql) + '\': Not found: Dataset ' + ref.p + ':' + ref.ds + ' was not found in location ' + (G.bqLoc || 'US'), 2);
    var T = D.tables[ref.t]; if (!T) throw E('BigQuery error in query operation: Error processing job \'' + G.cfg.project + ':bqjob_r' + hex(8, sql) + '\': Not found: Table ' + ref.p + ':' + ref.ds + '.' + ref.t + ' was not found in location ' + D.location, 2);
    var names = T.schema.map(function (x) { return x.name; });
    var items = splitTop(m[1]).map(function (it, i) { var am = /^(.*?) AS (\w+)$/i.exec(it.trim()); var ex = (am ? am[1] : it).trim(); return { ex: ex, alias: am ? am[2] : null, i: i }; });
    var used = {};
    function refCols(txt) { (txt || '').replace(/'[^']*'/g, '').replace(/\b([A-Za-z_]\w*)\b/g, function (w) { if (names.indexOf(w) >= 0) used[w] = 1; return w; }); }
    items.forEach(function (it) { if (it.ex === '*') names.forEach(function (n) { used[n] = 1; }); else refCols(it.ex); }); refCols(m[3]); refCols(m[4]); refCols(m[5]);
    var scanned = tableBytes(T, Object.keys(used)); if (!Object.keys(used).length) scanned = 0;
    if (dry) return { dry: true, bytes: scanned };
    var rows = T.rows.filter(function (r) { return !m[3] || where(m[3], r); });
    var aggRe = /^(COUNT|SUM|AVG|MIN|MAX)\((\*|DISTINCT \w+|\w+)\)$/i, hasAgg = items.some(function (it) { return aggRe.test(it.ex); });
    var outCols = [], outRows = [];
    if (items.length === 1 && items[0].ex === '*') { outCols = names; outRows = rows.map(function (r) { return names.map(function (n) { return r[n]; }); }); }
    else if (hasAgg || m[4]) {
      var gcols = m[4] ? m[4].split(',').map(function (x) { return x.trim(); }) : [], groups = {}, order = [];
      rows.forEach(function (r) { var k = JSON.stringify(gcols.map(function (g) { return r[g]; })); if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(r); });
      if (!gcols.length && !order.length) { groups['[]'] = []; order.push('[]'); }
      var f = 0; outCols = items.map(function (it) { return it.alias || (aggRe.test(it.ex) ? 'f' + (f++) + '_' : it.ex); });
      outRows = order.map(function (k) { var g = groups[k]; return items.map(function (it) { var am2 = aggRe.exec(it.ex); if (!am2) return g[0] ? g[0][it.ex] : null; var fn = am2[1].toUpperCase(), arg = am2[2]; if (fn === 'COUNT') { if (arg === '*') return g.length; var dm = /^DISTINCT (\w+)$/i.exec(arg); if (dm) { var seen = {}; g.forEach(function (r) { if (r[dm[1]] !== null) seen[JSON.stringify(r[dm[1]])] = 1; }); return Object.keys(seen).length; } return g.filter(function (r) { return r[arg] !== null; }).length; } var vals = g.map(function (r) { return r[arg]; }).filter(function (v) { return v !== null; }); if (!vals.length) return null; if (fn === 'SUM') return round(vals.reduce(function (a, b) { return a + b; }, 0)); if (fn === 'AVG') return round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length); if (fn === 'MIN') return vals.reduce(function (a, b) { return a < b ? a : b; }); return vals.reduce(function (a, b) { return a > b ? a : b; }); }); });
    } else { outCols = items.map(function (it) { return it.alias || it.ex; }); outRows = rows.map(function (r) { return items.map(function (it) { return r[it.ex] === undefined ? null : r[it.ex]; }); }); }
    if (m[5]) { var om = /^(\w+)(?: (ASC|DESC))?$/i.exec(m[5].trim()); var ci = om ? outCols.indexOf(om[1]) : -1; if (ci >= 0) { var desc = om[2] && om[2].toUpperCase() === 'DESC'; outRows.sort(function (a, b) { var x = a[ci], y = b[ci]; if (x === y) return 0; return (x > y ? 1 : -1) * (desc ? -1 : 1); }); } }
    if (m[6]) outRows = outRows.slice(0, +m[6]);
    return { cols: outCols, rows: outRows, bytes: scanned };
  }
  function round(x) { return Math.round(x * 1e6) / 1e6; }
  function splitTop(s) { var out = [], d = 0, cur = ''; for (var i = 0; i < s.length; i++) { var ch = s[i]; if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }
  function where(w, r) { return w.split(/ AND /i).every(function (c) { var m = /^(\w+) ?(=|!=|<>|>=|<=|>|<) ?(.+)$/.exec(c.trim()); if (!m) { var nm = /^(\w+) IS (NOT )?NULL$/i.exec(c.trim()); if (nm) return nm[2] ? r[nm[1]] !== null : r[nm[1]] === null; throw E('Error in query string: unsupported WHERE condition: ' + c, 1); } var v = m[3].trim(), lit = /^'(.*)'$/.exec(v) ? /^'(.*)'$/.exec(v)[1] : (/^-?\d+(\.\d+)?$/.test(v) ? parseFloat(v) : r[v]); var a = r[m[1]]; switch (m[2]) { case '=': return a == lit; case '!=': case '<>': return a != lit; case '>': return a > lit; case '<': return a < lit; case '>=': return a >= lit; case '<=': return a <= lit; } }); }
  function bqPretty(cols, rows) {
    var cells = rows.map(function (r) { return r.map(function (v) { return v === null ? 'NULL' : String(v); }); });
    var w = cols.map(function (c, i) { return Math.max(c.length, Math.max.apply(null, [0].concat(cells.map(function (r) { return r[i].length; })))); });
    var sep = '+' + w.map(function (n) { return new Array(n + 3).join('-'); }).join('+') + '+';
    var line = function (cs, num) { return '|' + cs.map(function (c, i) { return ' ' + (num && num[i] ? U.pad(c, w[i], true) : U.pad(c, w[i])) + ' '; }).join('|') + '|'; };
    var numeric = cols.map(function (c, i) { return rows.length && rows.every(function (r) { return r[i] === null || typeof r[i] === 'number'; }); });
    return [sep, line(cols), sep].concat(cells.map(function (r) { return line(r, numeric); })).concat([sep]).join('\n') + '\n';
  }
  var BQ_BOOL = { dataset: 1, table: 1, dry_run: 1, autodetect: 1, replace: 1, force: 1, f: 1, r: 1, use_legacy_sql: 0, nouse_legacy_sql: 1 };
  async function bq(args, ctx, sb) {
    var G = st(sb).gcp;
    if (!G.login) return U.fail('You do not have an active account selected. Run: gcloud auth login', 1);
    var gi = 0, glob = {}; while (gi < args.length && /^--/.test(args[gi])) { var gm = /^--([^=]+)=(.*)$/.exec(args[gi]); if (gm) glob[gm[1]] = gm[2]; else glob[args[gi].slice(2)] = true; gi++; }
    var cmd = args[gi], ra = args.slice(gi + 1).map(function (x) { return x === '-n' ? '--max_rows' : x; }), o = parse(ra, cmd === 'show' ? Object.assign({ schema: 1 }, BQ_BOOL) : BQ_BOOL); Object.keys(glob).forEach(function (k) { if (o[k] === undefined) o[k] = glob[k]; });
    if (!G.cfg.project) return U.fail('BigQuery error: no project set. Run: gcloud config set project PROJECT_ID', 1);
    try {
      if (cmd === 'mk') {
        var ref = bqRef(G, o._[0]);
        if (o.dataset || !ref.t) { if (G.bq[ref.ds]) throw E('BigQuery error in mk operation: Dataset \'' + ref.p + ':' + ref.ds + '\' already exists.', 2); G.bq[ref.ds] = { location: one(o.location) || 'US', tables: {}, kms: one(o.default_kms_key) || null, desc: one(o.description) || '' }; if (G.bq[ref.ds].kms) { var km = /keyRings\/([^\/]+)\/cryptoKeys\/([^\/]+)/.exec(G.bq[ref.ds].kms), loc = /locations\/([^\/]+)/.exec(G.bq[ref.ds].kms); if (km && !(G.kms[(loc ? loc[1] : '') + '/' + km[1]] && G.kms[loc[1] + '/' + km[1]].keys[km[2]])) { delete G.bq[ref.ds]; throw E('BigQuery error in mk operation: Cloud KMS key ' + one(o.default_kms_key) + ' not found or not accessible.', 2); } } return U.ok('Dataset \'' + ref.p + ':' + ref.ds + '\' successfully created.\n'); }
        var D0 = G.bq[ref.ds]; if (!D0) throw E('BigQuery error in mk operation: Not found: Dataset ' + ref.p + ':' + ref.ds, 2);
        var schema = String(o._[1] || one(o.schema) || '').split(',').filter(Boolean).map(function (p) { var kv = p.split(':'); return { name: kv[0], type: (kv[1] || 'STRING').toUpperCase() }; });
        D0.tables[ref.t] = { schema: schema, rows: [], partition: one(o.time_partitioning_field) || null, cluster: one(o.clustering_fields) || null }; return U.ok('Table \'' + ref.p + ':' + ref.ds + '.' + ref.t + '\' successfully created.\n');
      }
      if (cmd === 'ls') { if (!o._[0]) return U.ok(Object.keys(G.bq).length ? U.table([['  datasetId']].concat(Object.keys(G.bq).sort().map(function (k) { return ['  ' + k]; }))) : ''); var lr = bqRef(G, o._[0]), LD = G.bq[lr.ds]; if (!LD) throw E('BigQuery error in ls operation: Not found: Dataset ' + lr.p + ':' + lr.ds, 2); return U.ok(U.table([['  tableId', 'Type', 'Labels', 'Time Partitioning', 'Clustered Fields']].concat(Object.keys(LD.tables).sort().map(function (k) { var T = LD.tables[k]; return ['  ' + k, 'TABLE', '', T.partition ? 'DAY (field: ' + T.partition + ')' : '', T.cluster || '']; })))); }
      if (cmd === 'show') { var sr = bqRef(G, o._[0]), SD = G.bq[sr.ds]; if (!SD) throw E('BigQuery error in show operation: Not found: Dataset ' + sr.p + ':' + sr.ds, 2); if (!sr.t) return U.ok(U.table([['Last modified', 'ACLs', 'Labels', 'Type', 'Max time travel (Hours)', 'Default CMEK'], [NOWS.slice(0, 16), 'Owners: learner@acme.com', '', 'DEFAULT', '168', SD.kms || '']])); var ST = SD.tables[sr.t]; if (!ST) throw E('BigQuery error in show operation: Not found: Table ' + sr.p + ':' + sr.ds + '.' + sr.t, 2); if (o.schema) return U.ok(JSON.stringify(ST.schema.map(function (s) { return { name: s.name, type: s.type, mode: 'NULLABLE' }; })) + '\n'); return U.ok(U.table([['Last modified', 'Schema', 'Total Rows', 'Total Bytes'], [NOWS.slice(0, 16), ST.schema.map(function (s) { return '|- ' + s.name + ': ' + s.type.toLowerCase(); }).join(' '), String(ST.rows.length), String(tableBytes(ST))]])); }
      if (cmd === 'load') {
        var tr = bqRef(G, o._[0]), TD = G.bq[tr.ds]; if (!TD) throw E('BigQuery error in load operation: Not found: Dataset ' + tr.p + ':' + tr.ds, 2);
        var uri = o._[1], fmt = String(one(o.source_format) || 'CSV').toUpperCase(), gs = gsSplit(uri || ''); if (!gs) throw E('BigQuery error in load operation: Source URI must be a Google Cloud Storage location: ' + uri, 2);
        var GB = G.buckets[gs.b]; if (!GB) throw E('BigQuery error in load operation: Not found: URI ' + uri, 2);
        var rx = new RegExp('^' + gs.k.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '$'), keys = Object.keys(GB.objects).sort().filter(function (k) { return rx.test(k); });
        if (!keys.length) throw E('BigQuery error in load operation: Error processing job: Not found: URI ' + uri, 2);
        if (fmt === 'PARQUET' || fmt === 'AVRO' || fmt === 'ORC') throw E('BigQuery error in load operation: this sandbox can read CSV and NEWLINE_DELIMITED_JSON objects only; ' + fmt + ' files are binary. Use --source_format=CSV with a CSV object.', 2);
        var recs = [];
        keys.forEach(function (k) { var body = GB.objects[k].body; if (fmt === 'CSV') { var rows = parseCsv(body), skip = +(one(o.skip_leading_rows) || (o.autodetect ? 1 : 0)), hdr = o.autodetect ? rows[0] : null; rows.slice(skip).forEach(function (r) { recs.push({ hdr: hdr, vals: r }); }); } else body.split('\n').filter(Boolean).forEach(function (l) { recs.push({ json: JSON.parse(l) }); }); });
        var TT = TD.tables[tr.t], sch;
        if (o._[2]) sch = String(o._[2]).split(',').map(function (p) { var kv = p.split(':'); return { name: kv[0], type: (kv[1] || 'STRING').toUpperCase() }; });
        else if (TT && TT.schema.length && !o.replace) sch = TT.schema;
        else if (o.autodetect) { if (fmt === 'CSV') { var h = recs[0] ? recs[0].hdr : []; sch = h.map(function (n, i) { return { name: n, type: inferType(recs.map(function (r) { return r.vals[i]; })) }; }); } else { var ks2 = []; recs.forEach(function (r) { Object.keys(r.json).forEach(function (k) { if (ks2.indexOf(k) < 0) ks2.push(k); }); }); sch = ks2.map(function (k) { return { name: k, type: inferType(recs.map(function (r) { return r.json[k] === undefined ? null : String(r.json[k]); })) }; }); } }
        else throw E('BigQuery error in load operation: No schema specified on job or table.', 2);
        var newRows = recs.map(function (r) { var row = {}; sch.forEach(function (s, i) { row[s.name] = cast(r.json ? (r.json[s.name] === undefined ? null : String(r.json[s.name])) : r.vals[i], s.type); }); return row; });
        if (!TT || o.replace) TD.tables[tr.t] = TT = { schema: sch, rows: [], partition: TT ? TT.partition : null, cluster: TT ? TT.cluster : null };
        TT.rows = TT.rows.concat(newRows);
        return U.ok('Waiting on bqjob_r' + hex(16, uri + TT.rows.length) + '_00000194 ... (1s) Current status: DONE   \n');
      }
      if (cmd === 'query') {
        if (String(one(o.use_legacy_sql)) !== 'false' && !o.nouse_legacy_sql) throw E('Error in query string: Legacy SQL is the default for bq query. Add --use_legacy_sql=false to run GoogleSQL (standard SQL).', 1);
        var sql = o._.join(' ') || U.stdinText(ctx); var r = bqSql(G, sql, !!o.dry_run);
        if (r.dry) return U.ok('Query successfully validated. Assuming the tables are not modified, running this query will process ' + r.bytes + ' bytes of data.\n');
        if (one(o.format) === 'csv') return U.ok([r.cols.join(',')].concat(r.rows.map(function (x) { return x.map(function (v) { return v === null ? '' : String(v); }).join(','); })).join('\n') + '\n');
        if (one(o.format) === 'json') return U.ok(JSON.stringify(r.rows.map(function (x) { var ob = {}; r.cols.forEach(function (c, i) { ob[c] = x[i] === null ? null : String(x[i]); }); return ob; })) + '\n');
        return U.ok(bqPretty(r.cols, r.rows));
      }
      if (cmd === 'rm') { var rr = bqRef(G, o._[0]); if (o.dataset || !rr.t) { if (!G.bq[rr.ds]) throw E('BigQuery error in rm operation: Not found: Dataset ' + rr.p + ':' + rr.ds, 2); if (Object.keys(G.bq[rr.ds].tables).length && !o.r) throw E('BigQuery error in rm operation: Dataset ' + rr.p + ':' + rr.ds + ' is still in use. Use -r to delete its tables too.', 2); delete G.bq[rr.ds]; } else delete G.bq[rr.ds].tables[rr.t]; return U.ok(''); }
      if (cmd === 'head') { var hr = bqRef(G, o._[0]), HT = (G.bq[hr.ds] || { tables: {} }).tables[hr.t]; if (!HT) throw E('BigQuery error in head operation: Not found: Table ' + o._[0], 2); var n = +(one(o.n) || one(o.max_rows) || 100); return U.ok(bqPretty(HT.schema.map(function (s) { return s.name; }), HT.rows.slice(0, n).map(function (r) { return HT.schema.map(function (s) { return r[s.name]; }); }))); }
    } catch (e) { if (e.cli) return U.fail(e.message, e.code); throw e; }
    return U.fail('FATAL Flags parsing error: Unknown command \'' + cmd + '\'. This sandbox supports mk, ls, show, load, query, head, rm.', 1);
  }

  WLTerm.register(function (api) {
    var D = api.defineCommand, sb = api.sandbox;
    return [
      D('aws', wrap(function (a, c) { return aws(a, c, sb); })),
      D('az', wrap(function (a, c) { return az(a, c, sb); })),
      D('gcloud', wrap(function (a, c) { return gcloud(a, c, sb); })),
      D('bq', wrap(function (a, c) { return bq(a, c, sb); }))
    ];
  });
})();
