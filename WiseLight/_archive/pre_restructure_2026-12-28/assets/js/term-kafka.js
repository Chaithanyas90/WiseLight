/* WiseLight terminal plugin: Apache Kafka simulator (v1)
 * Load after termrunner.js. Engine: data-wl-term="kafka".
 * Commands: kafka-topics, kafka-console-producer, kafka-console-consumer, kafka-consumer-groups,
 *           kafka-configs (each also as *.sh), kafka-sandbox (sandbox-only clock for retention/compaction),
 *           curl for Kafka Connect (localhost:8083) and Schema Registry (localhost:8081).
 * A 3-broker cluster lives in memory for the current sandbox. Partitioning uses a simple
 * deterministic hash, not Kafka's murmur2, so partition numbers differ from a real cluster.
 */
(function () {
  'use strict';
  var WLTerm = window.WLTerm; if (!WLTerm) return;
  var U = WLTerm.util;
  WLTerm.ENGINE_LABEL.kafka = 'Kafka sandbox (simulated 3-broker cluster)';
  WLTerm.ENGINE_PILL.kafka = 'Kafka';
  var BROKERS = 3, T0 = Date.UTC(2026, 11, 28, 9, 0, 0);
  function E(m, c) { var e = new Error(m); e.cli = true; e.code = c || 1; return e; }
  function st(sb) { if (!sb.kafka) sb.kafka = { topics: {}, groups: {}, connectors: {}, subjects: {}, srcfg: { compatibility: 'BACKWARD' }, clock: 0, rr: 0 }; return sb.kafka; }
  function one(v) { return Array.isArray(v) ? v[v.length - 1] : v; }
  function many(v) { return v === undefined ? [] : (Array.isArray(v) ? v : [v]); }
  var BOOL = { create: 1, list: 1, describe: 1, alter: 1, 'delete': 1, 'from-beginning': 1, 'if-not-exists': 1, 'under-replicated-partitions': 1, 'reset-offsets': 1, execute: 1, 'dry-run': 1, 'to-earliest': 1, 'to-latest': 1, 'all-groups': 1, 'all-topics': 1, members: 1, version: 1 };
  function parse(args) {
    var o = { _: [] };
    for (var i = 0; i < args.length; i++) {
      var a = args[i], m = /^--([^=]+)(?:=(.*))?$/.exec(a);
      if (!m) { o._.push(a); continue; }
      var k = m[1], v;
      if (m[2] !== undefined) v = m[2]; else if (BOOL[k]) v = true; else { v = args[i + 1]; i++; if (v === undefined) throw E('Missing argument for option --' + k, 1); }
      if (o[k] === undefined) o[k] = v; else o[k] = [].concat(o[k], v);
    }
    return o;
  }
  function needBs(o) { if (!o['bootstrap-server']) throw E('Missing required argument "[bootstrap-server]"', 1); }
  function hash(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function topic(K, n) { var t = K.topics[n]; if (!t) throw E('Error while executing topic command : Topic \'' + n + '\' does not exist as expected', 1); return t; }
  function cfgs(o) { var c = {}; many(o.config).concat(many(o['add-config']).join(',').split(',').filter(Boolean)).forEach(function (kv) { if (!kv) return; var p = String(kv).indexOf('='); c[kv.slice(0, p)] = kv.slice(p + 1); }); return c; }
  function leo(p) { return p.base + p.msgs.length; }
  function tsStr(ms) { return new Date(T0 + ms).toISOString().replace('.000Z', 'Z'); }

  /* ---------------------------------------------------------------- topics */
  function kTopics(args, K) {
    var o = parse(args); needBs(o); var name = one(o.topic);
    if (o.version) return U.ok('3.7.0 (WiseLight sandbox)\n');
    if (o.create) {
      if (!name) throw E('Missing required argument "[topic]"', 1);
      if (K.topics[name]) { if (o['if-not-exists']) return U.ok(''); throw E('Error while executing topic command : Topic \'' + name + '\' already exists.', 1); }
      var np = +(one(o.partitions) || 1), rf = +(one(o['replication-factor']) || 1), c = cfgs(o);
      if (rf > BROKERS) throw E('Error while executing topic command : Replication factor: ' + rf + ' larger than available brokers: ' + BROKERS + '.', 1);
      if (c['min.insync.replicas'] && +c['min.insync.replicas'] > rf) throw E('Error while executing topic command : min.insync.replicas (' + c['min.insync.replicas'] + ') must not exceed replication factor (' + rf + ').', 1);
      var parts = []; for (var i = 0; i < np; i++) parts.push({ base: 0, msgs: [] });
      K.topics[name] = { parts: parts, rf: rf, cfg: c };
      return U.ok('Created topic ' + name + '.\n');
    }
    if (o.list) return U.ok(Object.keys(K.topics).sort().map(function (t) { return t + '\n'; }).join(''));
    if (o.describe) {
      var names = name ? [name] : Object.keys(K.topics).sort(), out = '';
      names.forEach(function (n) {
        var t = topic(K, n), urp = o['under-replicated-partitions'];
        if (urp) { if (t.downBroker === undefined) return; }
        if (!urp) out += 'Topic: ' + n + '\tTopicId: ' + ('Xk' + hash(n).toString(36) + 'Q').slice(0, 22) + '\tPartitionCount: ' + t.parts.length + '\tReplicationFactor: ' + t.rf + '\tConfigs: ' + Object.keys(t.cfg).map(function (k) { return k + '=' + t.cfg[k]; }).join(',') + '\n';
        t.parts.forEach(function (_, i) {
          var reps = []; for (var r = 0; r < t.rf; r++) reps.push((i + r) % BROKERS + 1);
          var isr = reps.filter(function (b) { return b !== t.downBroker; });
          if (urp && isr.length === reps.length) return;
          out += '\tTopic: ' + n + '\tPartition: ' + i + '\tLeader: ' + (isr[0] || 'none') + '\tReplicas: ' + reps.join(',') + '\tIsr: ' + isr.join(',') + '\n';
        });
      });
      return U.ok(out);
    }
    if (o.alter) {
      var ta = topic(K, name), np2 = +one(o.partitions);
      if (!np2) throw E('Option "[alter]" needs "[partitions]"', 1);
      if (np2 < ta.parts.length) throw E('Error while executing topic command : The topic ' + name + ' currently has ' + ta.parts.length + ' partition(s); ' + np2 + ' would not be an increase.', 1);
      while (ta.parts.length < np2) ta.parts.push({ base: 0, msgs: [] });
      return U.ok('WARNING: If partitions are increased for a topic that has a key, the partition logic or ordering of the messages will be affected\nAdding partitions succeeded!\n');
    }
    if (o['delete']) { topic(K, name); delete K.topics[name]; Object.keys(K.groups).forEach(function (g) { delete K.groups[g][name]; }); return U.ok(''); }
    throw E('Command must include exactly one action: --list, --describe, --create, --alter or --delete', 1);
  }

  /* -------------------------------------------------------------- producer */
  function produce(K, name, key, value, headers) {
    var t = K.topics[name];
    if (!t) { K.topics[name] = t = { parts: [{ base: 0, msgs: [] }], rf: 1, cfg: {}, auto: true }; }
    var p = key === null || key === undefined ? (K.rr++ % t.parts.length) : hash(key) % t.parts.length;
    K.clock += 1;
    t.parts[p].msgs.push({ key: key === undefined ? null : key, value: value, ts: K.clock * 1000, h: headers || null });
    return { p: p, off: leo(t.parts[p]) - 1 };
  }
  async function kProducer(args, K, ctx) {
    var o = parse(args); needBs(o); var name = one(o.topic); if (!name) throw E('Missing required argument "[topic]"', 1);
    var props = {}; many(o.property).forEach(function (kv) { var p = kv.indexOf('='); props[kv.slice(0, p)] = kv.slice(p + 1); });
    var parseKey = props['parse.key'] === 'true', sep = props['key.separator'] || '\t';
    var text = await U.stdinText(ctx), lines = String(text || '').split('\n').filter(function (l) { return l.length; }), warn = '';
    if (!K.topics[name]) warn = '[2026-12-28 09:00:00,000] WARN [Producer clientId=console-producer] Error while fetching metadata with correlation id 1 : {' + name + '=UNKNOWN_TOPIC_OR_PARTITION} (auto.create.topics.enable=true, so the topic was created with 1 partition)\n';
    lines.forEach(function (l) {
      var key = null, val = l;
      if (parseKey) { var i = l.indexOf(sep); if (i < 0) throw E('org.apache.kafka.common.KafkaException: No key separator found on line number 1: \'' + l + '\'', 1); key = l.slice(0, i); val = l.slice(i + sep.length); }
      produce(K, name, key, val);
    });
    return { stdout: '', stderr: warn, exitCode: 0 };
  }

  /* -------------------------------------------------------------- consumer */
  function kConsumer(args, K) {
    var o = parse(args); needBs(o); var name = one(o.topic), t = topic(K, name), g = one(o.group);
    var props = {}; many(o.property).forEach(function (kv) { var p = kv.indexOf('='); props[kv.slice(0, p)] = kv.slice(p + 1); });
    var max = o['max-messages'] !== undefined ? +one(o['max-messages']) : Infinity, out = [], n = 0;
    var onlyP = o.partition !== undefined ? +one(o.partition) : null;
    if (g && onlyP !== null) throw E('Options group and partition cannot be specified together.', 1);
    var G = g ? (K.groups[g] = K.groups[g] || {}) : null; if (G && !G[name]) G[name] = {};
    var startOff = function (p, i) {
      if (onlyP !== null) { var ov = one(o.offset) || (o['from-beginning'] ? 'earliest' : 'latest'); return ov === 'earliest' ? p.base : ov === 'latest' ? leo(p) : Math.max(+ov, p.base); }
      if (G && G[name][i] !== undefined) return Math.max(G[name][i], p.base);
      return o['from-beginning'] ? p.base : leo(p);
    };
    t.parts.forEach(function (p, i) {
      if (onlyP !== null && i !== onlyP) return;
      var off = startOff(p, i);
      while (off < leo(p) && n < max) {
        var m = p.msgs[off - p.base]; off++;
        if (!m) continue;
        var line = '';
        if (props['print.timestamp'] === 'true') line += 'CreateTime:' + (T0 + m.ts) + '\t';
        if (props['print.partition'] === 'true') line += 'Partition:' + i + '\t';
        if (props['print.offset'] === 'true') line += 'Offset:' + (off - 1) + '\t';
        if (props['print.key'] === 'true') line += (m.key === null ? 'null' : m.key) + (props['key.separator'] || '\t');
        out.push(line + (m.value === null ? 'null' : m.value)); n++;
      }
      if (G) G[name][i] = off;
    });
    if (G) { K.groups[g]._members = 0; }
    var tail = n < max ? '' : '';
    return { stdout: out.map(function (l) { return l + '\n'; }).join(''), stderr: 'Processed a total of ' + n + ' messages\n', exitCode: 0 };
  }

  /* -------------------------------------------------------- consumer groups */
  function kGroups(args, K) {
    var o = parse(args); needBs(o);
    var gs = Object.keys(K.groups).sort();
    if (o.list) return U.ok(gs.map(function (g) { return g + '\n'; }).join(''));
    var g = one(o.group);
    if (o.describe) {
      var list = o['all-groups'] ? gs : [g], out = '';
      list.forEach(function (gg) {
        var G = K.groups[gg]; if (!G) throw E('Error: Consumer group \'' + gg + '\' does not exist.', 1);
        var rows = [['GROUP', 'TOPIC', 'PARTITION', 'CURRENT-OFFSET', 'LOG-END-OFFSET', 'LAG', 'CONSUMER-ID', 'HOST', 'CLIENT-ID']];
        Object.keys(G).filter(function (k) { return k[0] !== '_'; }).sort().forEach(function (tn) {
          var t = K.topics[tn]; if (!t) return;
          t.parts.forEach(function (p, i) { var c = G[tn][i]; rows.push([gg, tn, String(i), c === undefined ? '-' : String(c), String(leo(p)), c === undefined ? '-' : String(leo(p) - c), '-', '-', '-']); });
        });
        out += '\nConsumer group \'' + gg + '\' has no active members.\n\n' + U.table(rows, [2, 3, 4, 5]);
      });
      return U.ok(out);
    }
    if (o['reset-offsets']) {
      var G2 = K.groups[g]; if (!G2) throw E('Error: Consumer group \'' + g + '\' does not exist.', 1);
      var tns = o['all-topics'] ? Object.keys(G2).filter(function (k) { return k[0] !== '_'; }) : many(o.topic);
      var rows2 = [['GROUP', 'TOPIC', 'PARTITION', 'NEW-OFFSET']], plan = [];
      tns.forEach(function (tn) {
        var spec = String(tn).split(':'), t = topic(K, spec[0]), only = spec[1] ? spec[1].split(',').map(Number) : null;
        t.parts.forEach(function (p, i) {
          if (only && only.indexOf(i) < 0) return;
          var cur = (G2[spec[0]] || {})[i] !== undefined ? G2[spec[0]][i] : leo(p), nw;
          if (o['to-earliest']) nw = p.base; else if (o['to-latest']) nw = leo(p); else if (o['to-offset'] !== undefined) nw = Math.min(Math.max(+one(o['to-offset']), p.base), leo(p)); else if (o['shift-by'] !== undefined) nw = Math.min(Math.max(cur + +one(o['shift-by']), p.base), leo(p)); else throw E('One of the reset scopes should be defined: --to-earliest, --to-latest, --to-offset, --shift-by', 1);
          plan.push([spec[0], i, nw]); rows2.push([g, spec[0], String(i), String(nw)]);
        });
      });
      if (o.execute) plan.forEach(function (x) { G2[x[0]] = G2[x[0]] || {}; G2[x[0]][x[1]] = x[2]; });
      return U.ok((o.execute ? '' : 'WARN: No action will be performed as the --execute option is missing. In a future major release, the default behavior of this command will be to prompt the user before executing the reset rather than doing a dry run. You should add the --dry-run option explicitly if you are scripting this command and want to keep the current default behavior without prompting.\n') + '\n' + U.table(rows2, [2, 3]));
    }
    if (o['delete']) { if (!K.groups[g]) throw E('Error: Deletion of some consumer groups failed:\n* Group \'' + g + '\' could not be deleted due to: GroupIdNotFoundException', 1); delete K.groups[g]; return U.ok('Deletion of requested consumer groups (\'' + g + '\') was successful.\n'); }
    throw E('Command must include exactly one action: --list, --describe, --delete, --reset-offsets', 1);
  }

  /* ---------------------------------------------------------------- configs */
  var DEFAULTS = { 'cleanup.policy': 'delete', 'retention.ms': '604800000', 'retention.bytes': '-1', 'segment.bytes': '1073741824', 'min.insync.replicas': '1' };
  function kConfigs(args, K) {
    var o = parse(args); needBs(o);
    var name = one(o['entity-name']) || one(o.topic);
    if (!name) throw E('an entity name must be specified with --entity-name or --topic', 1);
    var t = topic(K, name);
    if (o.alter) {
      var add = cfgs({ 'add-config': o['add-config'] });
      Object.keys(add).forEach(function (k) {
        if (k === 'min.insync.replicas' && +add[k] > t.rf) throw E('Error while executing config command with args \'' + args.join(' ') + '\'\norg.apache.kafka.common.errors.InvalidConfigurationException: min.insync.replicas ' + add[k] + ' is larger than the replication factor ' + t.rf, 1);
        if (k === 'cleanup.policy' && !/^(delete|compact|compact,delete|delete,compact)$/.test(add[k])) throw E('Invalid value ' + add[k] + ' for configuration cleanup.policy', 1);
        t.cfg[k] = add[k];
      });
      many(o['delete-config']).join(',').split(',').filter(Boolean).forEach(function (k) { delete t.cfg[k]; });
      return U.ok('Completed updating config for topic ' + name + '.\n');
    }
    if (o.describe) {
      var ks = Object.keys(t.cfg).sort();
      return U.ok('Dynamic configs for topic ' + name + ' are:\n' + ks.map(function (k) { return '  ' + k + '=' + t.cfg[k] + ' sensitive=false synonyms={DYNAMIC_TOPIC_CONFIG:' + k + '=' + t.cfg[k] + (DEFAULTS[k] ? ', DEFAULT_CONFIG:' + k.replace(/^retention\.ms$/, 'log.retention.ms').replace(/^cleanup\.policy$/, 'log.cleanup.policy') + '=' + DEFAULTS[k] : '') + '}\n'; }).join(''));
    }
    throw E('Command must include exactly one action: --describe, --alter', 1);
  }

  /* -------------------------------------------- kafka-sandbox (clock + cleaner) */
  function kSandbox(args, K) {
    var o = parse(args);
    if (o._[0] === 'advance') {
      var spec = String(o._[1] || one(o.by) || ''), m = /^(\d+)([smhd])$/.exec(spec); if (!m) throw E('usage: kafka-sandbox advance <N>s|m|h|d   (moves the simulated clock and runs the log cleaner)', 1);
      var ms = +m[1] * { s: 1e3, m: 6e4, h: 3.6e6, d: 8.64e7 }[m[2]]; K.clock += ms / 1000;
      var nowMs = K.clock * 1000, rep = 'Clock advanced by ' + spec + ' (now ' + tsStr(nowMs) + ').\n';
      Object.keys(K.topics).sort().forEach(function (tn) {
        var t = K.topics[tn], pol = t.cfg['cleanup.policy'] || 'delete', ret = +(t.cfg['retention.ms'] || DEFAULTS['retention.ms']), del = 0, cmp = 0;
        t.parts.forEach(function (p) {
          if (/compact/.test(pol)) {
            var last = {}; p.msgs.forEach(function (msg, i) { if (msg && msg.key !== null) last[msg.key] = i; });
            p.msgs = p.msgs.map(function (msg, i) { if (!msg) return msg; if (msg.key !== null && last[msg.key] !== i && i < p.msgs.length - 1) { cmp++; return null; } if (msg.key !== null && msg.value === null && last[msg.key] === i && i < p.msgs.length - 1) { cmp++; return null; } return msg; });
          }
          if (/delete/.test(pol) && ret >= 0) { while (p.msgs.length && (!p.msgs[0] || nowMs - p.msgs[0].ts > ret)) { if (p.msgs[0]) del++; p.msgs.shift(); p.base++; } }
        });
        if (del || cmp) rep += '  ' + tn + ': ' + (del ? del + ' message(s) past retention.ms deleted' : '') + (del && cmp ? ', ' : '') + (cmp ? cmp + ' older value(s) removed by compaction' : '') + '\n';
      });
      return U.ok(rep);
    }
    if (o._[0] === 'stop-broker') { var b = +o._[1]; Object.keys(K.topics).forEach(function (tn) { if (K.topics[tn].rf > 1) K.topics[tn].downBroker = b; }); return U.ok('Broker ' + b + ' stopped. Partitions with a replica on it are now under-replicated.\n'); }
    if (o._[0] === 'start-broker') { Object.keys(K.topics).forEach(function (tn) { delete K.topics[tn].downBroker; }); return U.ok('Broker restarted; replicas caught up.\n'); }
    return U.ok('kafka-sandbox: sandbox-only helper (not part of Kafka)\n  kafka-sandbox advance 8d      move the clock forward and run the log cleaner\n  kafka-sandbox stop-broker 2   take a broker down\n  kafka-sandbox start-broker    bring it back\n');
  }

  /* ----------------------------------------------- Schema Registry + Connect */
  function fieldsOf(schemaStr) { var s; try { s = JSON.parse(schemaStr); } catch (e) { throw E('{"error_code":42201,"message":"Invalid schema"}', 22); } if (s.type !== 'record' || !Array.isArray(s.fields)) throw E('{"error_code":42201,"message":"Invalid schema: only Avro records are supported in this sandbox"}', 22); var f = {}; s.fields.forEach(function (x) { f[x.name] = { type: JSON.stringify(x.type), def: Object.prototype.hasOwnProperty.call(x, 'default') }; }); return f; }
  function compat(level, oldS, newS) {
    var a = fieldsOf(oldS), b = fieldsOf(newS), msgs = [];
    var back = function () { Object.keys(b).forEach(function (k) { if (!a[k] && !b[k].def) msgs.push('READER_FIELD_MISSING_DEFAULT_VALUE: field ' + k + ' is new and has no default'); if (a[k] && a[k].type !== b[k].type) msgs.push('TYPE_MISMATCH: field ' + k + ' changed from ' + a[k].type + ' to ' + b[k].type); }); };
    var fwd = function () { Object.keys(a).forEach(function (k) { if (!b[k] && !a[k].def) msgs.push('READER_FIELD_MISSING_DEFAULT_VALUE: field ' + k + ' was removed but has no default in the old schema'); }); };
    if (level === 'NONE') return [];
    if (/BACKWARD|FULL/.test(level)) back();
    if (/FORWARD|FULL/.test(level)) fwd();
    return msgs;
  }
  function subj(K, s) { var x = K.subjects[s]; if (!x) throw E('{"error_code":40401,"message":"Subject \'' + s + '\' not found."}', 22); return x; }
  function register(K, s, schema) {
    var x = K.subjects[s] = K.subjects[s] || { versions: [], cfg: null };
    var last = x.versions[x.versions.length - 1];
    if (last && last.schema === schema) return { id: last.id };
    if (last) { var bad = compat(x.cfg || K.srcfg.compatibility, last.schema, schema); if (bad.length) throw E('{"error_code":409,"message":"Schema being registered is incompatible with an earlier schema for subject \\"' + s + '\\", details: [' + bad.join('; ') + ']"}', 22); }
    K.ids = (K.ids || 0) + 1; x.versions.push({ id: K.ids, schema: schema }); return { id: K.ids };
  }
  var ORDERS = [[1001, 'C-17', 25.5, 'PLACED'], [1002, 'C-42', 40, 'PLACED'], [1003, 'C-17', 12.25, 'SHIPPED']];
  var ORDERS_SCHEMA = JSON.stringify({ type: 'record', name: 'orders', namespace: 'db', fields: [{ name: 'order_id', type: 'int' }, { name: 'customer_id', type: 'string' }, { name: 'amount', type: 'double' }, { name: 'status', type: 'string' }] });
  function runConnector(K, c) {
    var cfg = c.config, tables = String(cfg['table.whitelist'] || cfg['table.include.list'] || 'orders').split(',');
    tables.forEach(function (tb) {
      var tn = (cfg['topic.prefix'] || '') + tb.trim();
      if (!K.topics[tn]) K.topics[tn] = { parts: [{ base: 0, msgs: [] }], rf: 1, cfg: {} };
      if (/Avro/.test(cfg['value.converter'] || '')) register(K, tn + '-value', ORDERS_SCHEMA);
      ORDERS.forEach(function (r) { if (c.sent >= ORDERS.length) return; produce(K, tn, String(r[0]), JSON.stringify({ order_id: r[0], customer_id: r[1], amount: r[2], status: r[3] })); c.sent++; });
    });
  }
  function connState(c) { return { name: c.name, connector: { state: c.state, worker_id: 'connect:8083' }, tasks: [{ id: 0, state: c.state, worker_id: 'connect:8083' }], type: /Sink/.test(c.config['connector.class'] || '') ? 'sink' : 'source' }; }
  async function curl(args, ctx, K) {
    var method = null, data = null, url = null, inc = false, hdrs = [];
    for (var i = 0; i < args.length; i++) {
      var a = args[i];
      if (a === '-X' || a === '--request') method = args[++i];
      else if (a === '-d' || a === '--data' || a === '--data-raw' || a === '--data-binary') data = args[++i];
      else if (a === '-H' || a === '--header') hdrs.push(args[++i]);
      else if (a === '-s' || a === '--silent' || a === '-S' || a === '-f' || a === '-L') continue;
      else if (a === '-i') inc = true;
      else if (/^-/.test(a)) continue;
      else url = a;
    }
    if (!url) return U.fail('curl: no URL specified!', 2);
    var m = /^(?:https?:\/\/)?(localhost|127\.0\.0\.1|connect_host|connect|schema-registry|schema_registry_host):(8083|8081)(\/[^?#]*)?/.exec(url);
    if (!m) return U.fail('curl: (6) Could not resolve host: ' + url.replace(/^https?:\/\//, '').split(/[\/:]/)[0] + ' (this sandbox only serves Kafka Connect on :8083 and Schema Registry on :8081)', 6);
    if (data && data[0] === '@') data = await U.readText(ctx, data.slice(1));
    method = method || (data ? 'POST' : 'GET');
    var path = (m[3] || '/').replace(/\/$/, '') || '/', seg = path.split('/').filter(Boolean), body;
    try { body = m[2] === '8083' ? connect(K, method, seg, data) : registry(K, method, seg, data); }
    catch (e) { if (e.cli) { if (e.code === 22) return U.ok(e.message + '\n'); throw e; } throw e; }
    return U.ok((inc ? 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n' : '') + (typeof body === 'string' ? body : JSON.stringify(body)) + '\n');
  }
  function jsonBody(d) { try { return JSON.parse(d); } catch (e) { throw E('{"error_code":500,"message":"Unrecognized token in request body"}', 22); } }
  function connect(K, M, seg, data) {
    var C = K.connectors;
    if (seg[0] === 'connector-plugins') return [{ 'class': 'io.confluent.connect.jdbc.JdbcSourceConnector', type: 'source', version: '10.7.6' }, { 'class': 'io.debezium.connector.postgresql.PostgresConnector', type: 'source', version: '2.5.4.Final' }, { 'class': 'io.confluent.connect.s3.S3SinkConnector', type: 'sink', version: '10.5.13' }];
    if (seg[0] !== 'connectors') return '{"error_code":404,"message":"HTTP 404 Not Found"}';
    if (seg.length === 1 && M === 'GET') return Object.keys(C).sort();
    if (seg.length === 1 && M === 'POST') {
      var b = jsonBody(data); if (!b.name || !b.config) return '{"error_code":400,"message":"Connector config must contain name and config"}';
      if (C[b.name]) return '{"error_code":409,"message":"Connector ' + b.name + ' already exists"}';
      if (!b.config['connector.class']) return '{"error_code":400,"message":"Connector config {name=' + b.name + '} contains no connector type"}';
      var c = C[b.name] = { name: b.name, config: Object.assign({ name: b.name }, b.config), state: 'RUNNING', sent: 0 };
      runConnector(K, c);
      return { name: b.name, config: c.config, tasks: [{ connector: b.name, task: 0 }], type: 'source' };
    }
    var c2 = C[seg[1]]; if (!c2) return '{"error_code":404,"message":"Connector ' + seg[1] + ' not found"}';
    if (seg.length === 2 && M === 'GET') return { name: c2.name, config: c2.config, tasks: [{ connector: c2.name, task: 0 }], type: 'source' };
    if (seg.length === 2 && M === 'DELETE') { delete C[seg[1]]; return ''; }
    if (seg[2] === 'status') return connState(c2);
    if (seg[2] === 'config' && M === 'GET') return c2.config;
    if (seg[2] === 'config' && M === 'PUT') { c2.config = Object.assign({ name: c2.name }, jsonBody(data)); return { name: c2.name, config: c2.config, tasks: [{ connector: c2.name, task: 0 }], type: 'source' }; }
    if (seg[2] === 'pause' && M === 'PUT') { c2.state = 'PAUSED'; return ''; }
    if (seg[2] === 'resume' && M === 'PUT') { c2.state = 'RUNNING'; return ''; }
    if (seg[2] === 'restart') { c2.state = 'RUNNING'; return ''; }
    return '{"error_code":405,"message":"HTTP 405 Method Not Allowed"}';
  }
  function registry(K, M, seg, data) {
    if (seg[0] === 'subjects' && seg.length === 1) return Object.keys(K.subjects).sort();
    if (seg[0] === 'subjects') {
      var s = seg[1];
      if (seg.length === 2 && M === 'DELETE') { var x = subj(K, s); delete K.subjects[s]; return x.versions.map(function (_, i) { return i + 1; }); }
      if (seg[2] === 'versions' && M === 'POST') { var b = jsonBody(data); if (!b.schema) throw E('{"error_code":42201,"message":"Empty schema"}', 22); return register(K, s, JSON.stringify(JSON.parse(b.schema))); }
      if (seg[2] === 'versions' && seg.length === 3) return subj(K, s).versions.map(function (_, i) { return i + 1; });
      if (seg[2] === 'versions') { var X = subj(K, s), vi = seg[3] === 'latest' ? X.versions.length : +seg[3], v = X.versions[vi - 1]; if (!v) throw E('{"error_code":40402,"message":"Version ' + seg[3] + ' not found."}', 22); if (seg[4] === 'schema') return v.schema; return { subject: s, version: vi, id: v.id, schema: v.schema }; }
    }
    if (seg[0] === 'compatibility' && seg[1] === 'subjects') {
      var X2 = subj(K, seg[2]), b2 = jsonBody(data), vi2 = seg[4] === 'latest' || !seg[4] ? X2.versions.length : +seg[4], bad = compat(X2.cfg || K.srcfg.compatibility, X2.versions[vi2 - 1].schema, JSON.stringify(JSON.parse(b2.schema)));
      return bad.length ? { is_compatible: false, messages: bad } : { is_compatible: true };
    }
    if (seg[0] === 'config') {
      if (M === 'PUT') { var lv = jsonBody(data).compatibility; if (!/^(NONE|BACKWARD|BACKWARD_TRANSITIVE|FORWARD|FORWARD_TRANSITIVE|FULL|FULL_TRANSITIVE)$/.test(lv || '')) throw E('{"error_code":42203,"message":"Invalid compatibility level"}', 22); if (seg[1]) subj(K, seg[1]).cfg = lv; else K.srcfg.compatibility = lv; return { compatibility: lv }; }
      if (seg[1]) { var cf = subj(K, seg[1]).cfg; if (!cf) throw E('{"error_code":40408,"message":"Subject \'' + seg[1] + '\' does not have subject-level compatibility configured"}', 22); return { compatibilityLevel: cf }; }
      return { compatibilityLevel: K.srcfg.compatibility };
    }
    if (seg[0] === 'schemas' && seg[1] === 'ids') { var id = +seg[2], hit = null; Object.keys(K.subjects).forEach(function (k) { K.subjects[k].versions.forEach(function (v) { if (v.id === id) hit = v; }); }); if (!hit) throw E('{"error_code":40403,"message":"Schema ' + id + ' not found"}', 22); return { schema: hit.schema }; }
    return '{"error_code":404,"message":"HTTP 404 Not Found"}';
  }

  function wrap(fn) { return async function (args, ctx) { try { return await fn(args, ctx); } catch (e) { if (e.cli) return U.fail(e.message, e.code); return U.fail('internal error: ' + (e && e.message), 255); } }; }
  WLTerm.register(function (api) {
    var D = api.defineCommand, sb = api.sandbox, out = [];
    var cmds = { 'kafka-topics': kTopics, 'kafka-console-consumer': kConsumer, 'kafka-consumer-groups': kGroups, 'kafka-configs': kConfigs };
    Object.keys(cmds).forEach(function (n) { [n, n + '.sh'].forEach(function (nm) { out.push(D(nm, wrap(function (a) { return cmds[n](a, st(sb)); }))); }); });
    ['kafka-console-producer', 'kafka-console-producer.sh'].forEach(function (nm) { out.push(D(nm, wrap(function (a, c) { return kProducer(a, st(sb), c); }))); });
    out.push(D('kafka-sandbox', wrap(function (a) { return kSandbox(a, st(sb)); })));
    out.push(D('curl', wrap(function (a, c) { return curl(a, c, st(sb)); })));
    return out;
  });
})();
