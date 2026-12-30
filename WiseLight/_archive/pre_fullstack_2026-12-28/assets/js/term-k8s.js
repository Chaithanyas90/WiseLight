/* WiseLight terminal plugin: Kubernetes + Helm simulator (Phase 18) */
(function () {
  'use strict';
  var WLTerm = window.WLTerm; if (!WLTerm) return;
  var U = WLTerm.util;
  WLTerm.ENGINE_LABEL.kubectl = 'Kubernetes sandbox (kubectl + helm)';
  WLTerm.ENGINE_PILL.kubectl = 'Kubernetes';
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function table(rows) { return U.table(rows); }
  function opts(args, withVal) {
    var o = { _: [] }, i = 0;
    for (; i < args.length; i++) {
      var a = args[i], m = /^(--?[\w-]+)=(.*)$/.exec(a);
      if (a === '--') { o._ = o._.concat(args.slice(i + 1)); break; }
      if (m) { (o[m[1]] = o[m[1]] || []).push(m[2]); continue; }
      if (/^-[a-zA-Z]{2,}$/.test(a) && withVal.indexOf(a) < 0) { a.slice(1).split('').forEach(function (ch) { (o['-' + ch] = o['-' + ch] || []).push(true); }); continue; }
      if (/^--?[\w-]+$/.test(a)) { if (withVal.indexOf(a) >= 0) { (o[a] = o[a] || []).push(args[++i]); } else (o[a] = o[a] || []).push(true); continue; }
      o._.push(a);
    }
    return o;
  }
  function one(o, a, b) { var v = (o[a] || o[b] || []); return v.length ? v[v.length - 1] : undefined; }
  function many(o, a, b) { return (o[a] || []).concat(b ? (o[b] || []) : []); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function age(ts) { var s = Math.max(1, Math.round((Date.now() - ts) / 1000)); return s < 60 ? s + 's' : s < 3600 ? Math.round(s / 60) + 'm' : s < 86400 ? Math.round(s / 3600) + 'h' : Math.round(s / 86400) + 'd'; }
  function parseGi(s) { var m = /(\d+(?:\.\d+)?)/.exec(String(s || '0')); return m ? Number(m[1]) : 0; }
  function yamlLoadAll(text) { var docs = []; window.jsyaml.loadAll(text, function (d) { if (d) docs.push(d); }); return docs; }

  WLTerm.register(function (api) {
    var D = api.defineCommand, sb = api.sandbox;
    var st = sb.k8s = {
      currentNs: 'default',
      seq: 0,
      pvSeq: 0,
      nodes: [
        { name: 'control-plane', status: 'Ready', roles: 'control-plane', version: 'v1.30.2', age: '12d', podCIDR: '10.244.0.0/24' },
        { name: 'worker-1', status: 'Ready', roles: '<none>', version: 'v1.30.2', age: '12d', podCIDR: '10.244.1.0/24' }
      ],
      namespaces: { 'default': { created: Date.now() - 12 * 86400000 }, 'kube-system': { created: Date.now() - 12 * 86400000 }, 'monitoring': { created: Date.now() - 4 * 86400000 } },
      resources: {},
      storageClasses: {
        'standard': { provisioner: 'k8s.io/mock-standard', isDefault: true, allowExpansion: true, maxGi: 50, reclaimPolicy: 'Delete', volumeBindingMode: 'Immediate' },
        'fast-ssd': { provisioner: 'k8s.io/mock-ssd', isDefault: false, allowExpansion: true, maxGi: 200, reclaimPolicy: 'Delete', volumeBindingMode: 'Immediate' },
        'local-path': { provisioner: 'rancher.io/local-path', isDefault: false, allowExpansion: true, maxGi: 20, reclaimPolicy: 'Delete', volumeBindingMode: 'WaitForFirstConsumer' }
      },
      helm: { repos: {}, releases: {} }
    };
    function nsName(o) { var n = one(o, '-n', '--namespace'); return n || st.currentNs || 'default'; }
    function isCluster(kind) { return /^(Namespace|PersistentVolume|StorageClass|Node)$/.test(kind); }
    function key(kind, ns, name) { return kind + '|' + (isCluster(kind) ? '_' : (ns || 'default')) + '|' + name; }
    function put(res) {
      var kind = res.kind, meta = res.metadata || {}, ns = isCluster(kind) ? '_' : (meta.namespace || 'default');
      if (!meta.name) throw new Error(kind + ' is missing metadata.name');
      if (!isCluster(kind) && !st.namespaces[ns]) st.namespaces[ns] = { created: Date.now() };
      st.resources[key(kind, ns, meta.name)] = clone(res);
      return st.resources[key(kind, ns, meta.name)];
    }
    function get(kind, ns, name) { return st.resources[key(kind, ns, name)] || null; }
    function del(kind, ns, name) { delete st.resources[key(kind, ns, name)]; }
    function list(kind, ns) {
      var out = [], prefix = kind + '|';
      for (var k in st.resources) if (k.indexOf(prefix) === 0) {
        var r = st.resources[k], rns = isCluster(kind) ? '_' : (((r.metadata || {}).namespace) || 'default');
        if (ns == null || isCluster(kind) || rns === ns) out.push(r);
      }
      return out;
    }
    function labels(obj) { return (((obj || {}).metadata || {}).labels) || {}; }
    function selectorMatches(sel, labs) {
      for (var k in (sel || {})) if ((labs || {})[k] !== sel[k]) return false;
      return true;
    }
    function depState(dep) {
      var ann = (((dep.metadata || {}).annotations) || {});
      if (!ann.__wl_state) ann.__wl_state = JSON.stringify({ revisions: [], currentRevision: 0, paused: false, created: Date.now() });
      return JSON.parse(ann.__wl_state);
    }
    function saveDepState(dep, s) { (((dep.metadata || {}).annotations) || (dep.metadata.annotations = {})).__wl_state = JSON.stringify(s); }
    function ensureDeploymentState(dep) {
      var s = depState(dep), image = (((((dep.spec || {}).template || {}).spec || {}).containers || [])[0] || {}).image || 'nginx:1.27';
      if (!s.revisions.length) { s.revisions = [{ revision: 1, image: image, created: Date.now() }]; s.currentRevision = 1; }
      saveDepState(dep, s); return s;
    }
    function createPVForPVC(pvc) {
      var name = 'pvc-' + (++st.pvSeq), req = (((((pvc.spec || {}).resources || {}).requests || {}).storage) || '1Gi');
      var pv = { apiVersion: 'v1', kind: 'PersistentVolume', metadata: { name: name, creationTimestamp: new Date().toISOString() }, spec: { capacity: { storage: req }, accessModes: (pvc.spec && pvc.spec.accessModes) || ['ReadWriteOnce'], storageClassName: pvc.spec.storageClassName || 'standard', claimRef: { namespace: pvc.metadata.namespace || 'default', name: pvc.metadata.name } }, status: { phase: 'Bound' } };
      put(pv); return pv;
    }
    function bindPVC(pvc) {
      pvc.metadata = pvc.metadata || {}; pvc.spec = pvc.spec || {}; pvc.status = pvc.status || {};
      var sc = pvc.spec.storageClassName || 'standard'; pvc.spec.storageClassName = sc;
      var req = parseGi((((pvc.spec.resources || {}).requests || {}).storage) || '1Gi'), cls = st.storageClasses[sc] || st.storageClasses.standard;
      pvc.status.events = pvc.status.events || [];
      if (req > cls.maxGi) {
        pvc.status.phase = 'Pending'; pvc.status.capacity = null; pvc.status.volumeName = null;
        pvc.status.events.push('ProvisioningFailed: requested ' + req + 'Gi exceeds ' + sc + ' max of ' + cls.maxGi + 'Gi');
      } else {
        pvc.status.phase = 'Bound'; pvc.status.capacity = { storage: req + 'Gi' };
        var old = pvc.status.volumeName ? get('PersistentVolume', '_', pvc.status.volumeName) : null;
        if (!old) old = createPVForPVC(pvc);
        pvc.status.volumeName = old.metadata.name; pvc.status.events.push('ProvisioningSucceeded: bound to ' + old.metadata.name);
      }
      put(pvc);
      return pvc;
    }
    function applyStatefulPVCs(ss) {
      var ns = (ss.metadata || {}).namespace || 'default', reps = Number((ss.spec || {}).replicas || 1), vcts = (ss.spec || {}).volumeClaimTemplates || [];
      for (var i = 0; i < reps; i++) for (var j = 0; j < vcts.length; j++) {
        var t = clone(vcts[j]); t.apiVersion = 'v1'; t.kind = 'PersistentVolumeClaim'; t.metadata = t.metadata || {}; t.metadata.name = t.metadata.name + '-' + (ss.metadata || {}).name + '-' + i; t.metadata.namespace = ns; bindPVC(t);
      }
    }
    function applyResource(doc, nsOverride) {
      var res = clone(doc); res.metadata = res.metadata || {}; if (nsOverride && !isCluster(res.kind)) res.metadata.namespace = nsOverride;
      if (res.kind === 'Namespace') { st.namespaces[res.metadata.name] = st.namespaces[res.metadata.name] || { created: Date.now() }; put(res); return res; }
      if (!isCluster(res.kind) && !st.namespaces[(res.metadata.namespace || 'default')]) st.namespaces[res.metadata.namespace || 'default'] = { created: Date.now() };
      if (res.kind === 'Deployment') { put(res); ensureDeploymentState(res); return get('Deployment', res.metadata.namespace || 'default', res.metadata.name); }
      if (res.kind === 'PersistentVolumeClaim') return bindPVC(res);
      if (res.kind === 'StatefulSet') { put(res); applyStatefulPVCs(res); return res; }
      if (res.kind === 'StorageClass') { st.storageClasses[res.metadata.name] = { provisioner: ((res.provisioner || '') || 'mock.sc'), isDefault: ((((res.metadata || {}).annotations || {})['storageclass.kubernetes.io/is-default-class']) === 'true'), allowExpansion: (res.allowVolumeExpansion !== false), maxGi: 50, reclaimPolicy: res.reclaimPolicy || 'Delete', volumeBindingMode: res.volumeBindingMode || 'Immediate' }; put(res); return res; }
      if (res.kind === 'Pod') { res.status = { phase: 'Running' }; put(res); return res; }
      put(res); return res;
    }
    function readManifests(text, nsOverride) { return yamlLoadAll(text).map(function (d) { return applyResource(d, nsOverride); }); }
    function podEnvFromSpec(spec, ns) {
      var env = { HOSTNAME: 'pod', KUBERNETES_SERVICE_HOST: '10.96.0.1' }, cs = (spec.containers || []);
      cs.forEach(function (c) {
        (c.env || []).forEach(function (e) { if (e.value != null) env[e.name] = String(e.value); if (e.valueFrom && e.valueFrom.configMapKeyRef) { var cm = get('ConfigMap', ns, e.valueFrom.configMapKeyRef.name); if (cm && cm.data) env[e.name] = cm.data[e.valueFrom.configMapKeyRef.key] || ''; } if (e.valueFrom && e.valueFrom.secretKeyRef) { var sec = get('Secret', ns, e.valueFrom.secretKeyRef.name); if (sec && sec.data) env[e.name] = sec.data[e.valueFrom.secretKeyRef.key] || ''; } });
        (c.envFrom || []).forEach(function (src) { if (src.configMapRef) { var cm = get('ConfigMap', ns, src.configMapRef.name); if (cm && cm.data) for (var k in cm.data) env[k] = cm.data[k]; } if (src.secretRef) { var s = get('Secret', ns, src.secretRef.name); if (s && s.data) for (var kk in s.data) env[kk] = s.data[kk]; } });
      });
      return env;
    }
    function mountedConfigFile(spec, ns, p) {
      var vols = spec.volumes || [], cont = (spec.containers || [])[0] || {}, mounts = cont.volumeMounts || [];
      for (var i = 0; i < mounts.length; i++) {
        var m = mounts[i], v = vols.filter(function (x) { return x.name === m.name; })[0];
        if (!v || !v.configMap) continue;
        if (p.indexOf(m.mountPath + '/') === 0 || p === m.mountPath || p === (m.mountPath + '/' + ((v.configMap.items || [])[0] || {}).path)) {
          var cm = get('ConfigMap', ns, v.configMap.name); if (!cm || !cm.data) return null;
          var rel = p.slice(m.mountPath.length).replace(/^\//, '');
          if (!rel) { var keys = Object.keys(cm.data); if (!keys.length) return ''; rel = (v.configMap.items || [])[0] ? (v.configMap.items || [])[0].path : keys[0]; }
          if (v.configMap.items && v.configMap.items.length) {
            for (var j = 0; j < v.configMap.items.length; j++) if (v.configMap.items[j].path === rel) {
              var key = v.configMap.items[j].key;
              if (cm.data[key] != null) return cm.data[key] || '';
              var lines = Object.keys(cm.data).filter(function (k) { return cm.data[k] != null && String(cm.data[k]).indexOf('\n') < 0; }).map(function (k) { return k + '=' + cm.data[k]; });
              return lines.join('\n');
            }
          }
          if (cm.data[rel] != null) return cm.data[rel];
          var lines2 = Object.keys(cm.data).filter(function (k) { return cm.data[k] != null && String(cm.data[k]).indexOf('\n') < 0; }).map(function (k) { return k + '=' + cm.data[k]; });
          return lines2.length ? lines2.join('\n') : null;
        }
      }
      return null;
    }
    function logsFor(kind, image, name) {
      if (/postgres/.test(image || '')) return 'database system is ready to accept connections\n';
      if (/nginx/.test(image || '')) return 'nginx started for ' + name + '\nlistening on :80\n';
      if (/busybox/.test(image || '')) return 'busybox started\n';
      if (/prometheus/.test(name || '')) return 'prometheus rule manager loaded\n';
      return 'container ' + name + ' started\n';
    }
    function podsIn(ns) {
      var out = [];
      list('Pod', ns).forEach(function (p) {
        var img = (((p.spec || {}).containers || [])[0] || {}).image || 'busybox', name = (p.metadata || {}).name;
        out.push({ name: name, ns: ns, owner: 'Pod', image: img, ready: '1/1', status: (p.status || {}).phase || 'Running', restarts: 0, age: age((p.metadata || {}).creationTimestamp ? new Date(p.metadata.creationTimestamp).getTime() : Date.now()), spec: p.spec || {}, labels: labels(p), logs: logsFor('Pod', img, name) });
      });
      list('Deployment', ns).forEach(function (d) {
        var ds = ensureDeploymentState(d), reps = Number((d.spec || {}).replicas || 1), selector = ((((d.spec || {}).selector || {}).matchLabels) || {}), spec = (((d.spec || {}).template || {}).spec || {}), labs = ((((d.spec || {}).template || {}).metadata || {}).labels) || selector, img = ((spec.containers || [])[0] || {}).image || ds.revisions[ds.currentRevision - 1].image || 'nginx:1.27', name = (d.metadata || {}).name;
        for (var i = 0; i < reps; i++) out.push({ name: name + '-rs' + ds.currentRevision + '-' + i, ns: ns, owner: 'Deployment', ownerName: name, image: img, ready: '1/1', status: 'Running', restarts: 0, age: age(ds.revisions[ds.currentRevision - 1].created), spec: spec, labels: labs, logs: logsFor('Deployment', img, name) });
      });
      list('StatefulSet', ns).forEach(function (ss) {
        var reps = Number((ss.spec || {}).replicas || 1), spec = (((ss.spec || {}).template || {}).spec || {}), labs = ((((ss.spec || {}).template || {}).metadata || {}).labels) || {}, img = ((spec.containers || [])[0] || {}).image || 'postgres:16', name = (ss.metadata || {}).name;
        for (var i = 0; i < reps; i++) out.push({ name: name + '-' + i, ns: ns, owner: 'StatefulSet', ownerName: name, image: img, ready: '1/1', status: 'Running', restarts: 0, age: age(Date.now()), spec: spec, labels: labs, logs: logsFor('StatefulSet', img, name) });
      });
      list('DaemonSet', ns).forEach(function (ds) {
        var spec = (((ds.spec || {}).template || {}).spec || {}), img = ((spec.containers || [])[0] || {}).image || 'quay.io/prometheus/node-exporter:v1.8.0', name = (ds.metadata || {}).name;
        st.nodes.forEach(function (n) { out.push({ name: name + '-' + n.name, ns: ns, owner: 'DaemonSet', ownerName: name, image: img, ready: '1/1', status: 'Running', restarts: 0, age: '5m', spec: spec, labels: ((((ds.spec || {}).template || {}).metadata || {}).labels) || {}, logs: 'node exporter scraping on ' + n.name + '\n' }); });
      });
      return out;
    }
    function findPod(ns, q) { return podsIn(ns).filter(function (p) { return p.name === q; })[0] || null; }
    function serviceEndpoints(svc) {
      var ns = (svc.metadata || {}).namespace || 'default', sel = (((svc.spec || {}).selector) || {}), tport = ((((svc.spec || {}).ports || [])[0] || {}).targetPort) || ((((svc.spec || {}).ports || [])[0] || {}).port) || 80;
      return podsIn(ns).filter(function (p) { return selectorMatches(sel, p.labels); }).map(function (p, i) { return '10.244.' + (i + 1) + '.' + (10 + i) + ':' + tport; });
    }
    function showGet(kind, ns, name) {
      var rows, i;
      if (kind === 'nodes') { rows = [['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION']]; st.nodes.forEach(function (n) { rows.push([n.name, n.status, n.roles, n.age, n.version]); }); return table(rows); }
      if (kind === 'namespaces') { rows = [['NAME', 'STATUS', 'AGE']]; Object.keys(st.namespaces).forEach(function (n) { rows.push([n, 'Active', age(st.namespaces[n].created)]); }); return table(rows); }
      if (kind === 'pods' || kind === 'pod') { var pods = podsIn(ns); if (name) pods = pods.filter(function (p) { return p.name === name; }); rows = [['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE']]; pods.forEach(function (p) { rows.push([p.name, p.ready, p.status, String(p.restarts), p.age]); }); return table(rows); }
      if (kind === 'deployments' || kind === 'deployment') { var ds = list('Deployment', ns); if (name) ds = ds.filter(function (d) { return (d.metadata || {}).name === name; }); rows = [['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE']]; ds.forEach(function (d) { var r = Number((d.spec || {}).replicas || 1); rows.push([(d.metadata || {}).name, r + '/' + r, String(r), String(r), '5m']); }); return table(rows); }
      if (kind === 'rs' || kind === 'replicasets') { var out = []; list('Deployment', ns).forEach(function (d) { var s = ensureDeploymentState(d), reps = Number((d.spec || {}).replicas || 1); s.revisions.forEach(function (rev) { out.push({ name: (d.metadata || {}).name + '-rs' + rev.revision, desired: rev.revision === s.currentRevision ? reps : 0, current: rev.revision === s.currentRevision ? reps : 0, ready: rev.revision === s.currentRevision ? reps : 0, age: age(rev.created) }); }); }); rows = [['NAME', 'DESIRED', 'CURRENT', 'READY', 'AGE']]; out.forEach(function (r) { rows.push([r.name, String(r.desired), String(r.current), String(r.ready), r.age]); }); return table(rows); }
      if (kind === 'svc' || kind === 'services' || kind === 'service') { var sv = list('Service', ns); if (name) sv = sv.filter(function (s) { return (s.metadata || {}).name === name; }); rows = [['NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)', 'AGE']]; sv.forEach(function (s, idx) { var p = ((s.spec || {}).ports || [])[0] || { port: 80, targetPort: 80 }; rows.push([(s.metadata || {}).name, (s.spec || {}).type || 'ClusterIP', '10.96.0.' + (20 + idx), '<none>', p.port + '/TCP', '5m']); }); return table(rows); }
      if (kind === 'endpoints') { var ep = list('Service', ns).filter(function (s) { return !name || (s.metadata || {}).name === name; }); rows = [['NAME', 'ENDPOINTS', 'AGE']]; ep.forEach(function (s) { rows.push([(s.metadata || {}).name, serviceEndpoints(s).join(','), '5m']); }); return table(rows); }
      if (kind === 'hpa') { rows = [['NAME', 'REFERENCE', 'TARGETS', 'MINPODS', 'MAXPODS', 'REPLICAS', 'AGE']]; list('HorizontalPodAutoscaler', ns).forEach(function (h) { rows.push([(h.metadata || {}).name, (h.spec.scaleTargetRef.kind + '/' + h.spec.scaleTargetRef.name), '<unknown>/70%', String(h.spec.minReplicas || 1), String(h.spec.maxReplicas || 5), String(h.status && h.status.currentReplicas || (get('Deployment', ns, h.spec.scaleTargetRef.name).spec.replicas || 1)), '2m']); }); return table(rows); }
      if (kind === 'configmap' || kind === 'configmaps') { rows = [['NAME', 'DATA', 'AGE']]; list('ConfigMap', ns).forEach(function (c) { rows.push([(c.metadata || {}).name, String(Object.keys(c.data || {}).length), '5m']); }); return table(rows); }
      if (kind === 'secret' || kind === 'secrets') { rows = [['NAME', 'TYPE', 'DATA', 'AGE']]; list('Secret', ns).forEach(function (c) { rows.push([(c.metadata || {}).name, c.type || 'Opaque', String(Object.keys(c.data || {}).length), '5m']); }); return table(rows); }
      if (kind === 'pvc' || kind === 'persistentvolumeclaims') { rows = [['NAME', 'STATUS', 'VOLUME', 'CAPACITY', 'ACCESS MODES', 'STORAGECLASS', 'AGE']]; list('PersistentVolumeClaim', ns).forEach(function (p) { rows.push([(p.metadata || {}).name, (p.status || {}).phase || 'Pending', (p.status || {}).volumeName || '', ((p.status || {}).capacity || {}).storage || '', ((p.spec || {}).accessModes || ['RWO']).join(','), (p.spec || {}).storageClassName || 'standard', '5m']); }); return table(rows); }
      if (kind === 'pv' || kind === 'persistentvolumes') { rows = [['NAME', 'CAPACITY', 'ACCESS MODES', 'RECLAIM POLICY', 'STATUS', 'CLAIM', 'STORAGECLASS']]; list('PersistentVolume', '_').forEach(function (p) { rows.push([(p.metadata || {}).name, (((p.spec || {}).capacity) || {}).storage || '1Gi', ((p.spec || {}).accessModes || ['RWO']).join(','), (p.spec || {}).persistentVolumeReclaimPolicy || 'Delete', ((p.status || {}).phase || 'Bound'), (((p.spec || {}).claimRef || {}).namespace || '') + '/' + (((p.spec || {}).claimRef || {}).name || ''), (p.spec || {}).storageClassName || 'standard']); }); return table(rows); }
      if (kind === 'storageclass' || kind === 'storageclasses') { rows = [['NAME', 'PROVISIONER', 'RECLAIMPOLICY', 'VOLUMEBINDINGMODE', 'ALLOWVOLUMEEXPANSION', 'AGE']]; Object.keys(st.storageClasses).forEach(function (n) { var sc = st.storageClasses[n]; rows.push([n + (sc.isDefault ? ' (default)' : ''), sc.provisioner, sc.reclaimPolicy, sc.volumeBindingMode, String(!!sc.allowExpansion), '12d']); }); return table(rows); }
      if (kind === 'daemonset' || kind === 'daemonsets') { rows = [['NAME', 'DESIRED', 'CURRENT', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE']]; list('DaemonSet', ns).forEach(function (d) { var c = st.nodes.length; rows.push([(d.metadata || {}).name, String(c), String(c), String(c), String(c), String(c), '5m']); }); return table(rows); }
      if (kind === 'servicemonitor' || kind === 'servicemonitors') { rows = [['NAME', 'ENDPOINTS', 'AGE']]; list('ServiceMonitor', ns).forEach(function (d) { rows.push([(d.metadata || {}).name, String((((d.spec || {}).endpoints) || []).length || 1), '5m']); }); return table(rows); }
      if (kind === 'prometheusrule' || kind === 'prometheusrules') { rows = [['NAME', 'AGE']]; list('PrometheusRule', ns).forEach(function (d) { rows.push([(d.metadata || {}).name, '5m']); }); return table(rows); }
      if (kind === 'cronjob' || kind === 'cronjobs') { rows = [['NAME', 'SCHEDULE', 'SUSPEND', 'ACTIVE', 'LAST SCHEDULE', 'AGE']]; list('CronJob', ns).forEach(function (d) { rows.push([(d.metadata || {}).name, ((d.spec || {}).schedule || '0 * * * *'), String(!!((d.spec || {}).suspend)), '0', '<none>', '5m']); }); return table(rows); }
      if (kind === 'all') {
        return showGet('pods', ns) + '\n' + showGet('deployments', ns) + '\n' + showGet('svc', ns);
      }
      return 'error: the server does not have a resource type "' + kind + '"\n';
    }
    function describe(kind, ns, name) {
      if (kind === 'node') { var n = st.nodes.filter(function (x) { return x.name === name; })[0]; if (!n) return 'Error from server (NotFound): nodes "' + name + '" not found\n'; return 'Name:               ' + n.name + '\nRoles:              ' + n.roles + '\nVersion:            ' + n.version + '\nPodCIDR:            ' + n.podCIDR + '\nConditions:\n  Ready=True\n'; }
      if (kind === 'pod') { var p = findPod(ns, name); if (!p) return 'Error from server (NotFound): pods "' + name + '" not found\n'; var env = podEnvFromSpec(p.spec, ns); return 'Name:         ' + p.name + '\nNamespace:    ' + ns + '\nStatus:       ' + p.status + '\nImage:        ' + p.image + '\nLabels:       ' + Object.keys(p.labels).map(function (k) { return k + '=' + p.labels[k]; }).join(',') + '\nEnvironment:\n' + Object.keys(env).map(function (k) { return '  ' + k + '=' + env[k]; }).join('\n') + '\n'; }
      if (kind === 'svc' || kind === 'service') { var s = get('Service', ns, name); if (!s) return 'Error from server (NotFound): services "' + name + '" not found\n'; var p0 = ((s.spec || {}).ports || [])[0] || {}; return 'Name:              ' + name + '\nNamespace:         ' + ns + '\nType:              ' + ((s.spec || {}).type || 'ClusterIP') + '\nPort:              ' + (p0.port || 80) + '/TCP\nTargetPort:        ' + (p0.targetPort || p0.port || 80) + '/TCP\nEndpoints:         ' + serviceEndpoints(s).join(',') + '\nSelector:          ' + Object.keys((s.spec || {}).selector || {}).map(function (k) { return k + '=' + s.spec.selector[k]; }).join(',') + '\n'; }
      if (kind === 'pvc') { var c = get('PersistentVolumeClaim', ns, name); if (!c) return 'Error from server (NotFound): persistentvolumeclaims "' + name + '" not found\n'; return 'Name:          ' + name + '\nNamespace:     ' + ns + '\nStorageClass:  ' + ((c.spec || {}).storageClassName || 'standard') + '\nStatus:        ' + ((c.status || {}).phase || 'Pending') + '\nVolume:        ' + ((c.status || {}).volumeName || '') + '\nCapacity:      ' + ((((c.status || {}).capacity) || {}).storage || '<pending>') + '\nAccess Modes:  ' + (((c.spec || {}).accessModes || ['ReadWriteOnce']).join(',')) + '\nEvents:\n  ' + (((c.status || {}).events || []).slice(-3).join('\n  ')) + '\n'; }
      return 'describe for ' + kind + ' is not implemented in this simulator\n';
    }
    function applyText(text, ns) { var docs = yamlLoadAll(text), count = 0, out = []; docs.forEach(function (d) { var r = applyResource(d, ns); count++; out.push(r.kind.toLowerCase() + '/' + r.metadata.name + ' configured'); }); return out.join('\n') + (count ? '\n' : ''); }
    function kubectlCreate(args) {
      var o = opts(args, ['-n', '--namespace']), ns = nsName(o), t = o._[0];
      if (t === 'namespace') { var n = o._[1]; if (st.namespaces[n]) return U.fail('Error from server (AlreadyExists): namespaces "' + n + '" already exists'); st.namespaces[n] = { created: Date.now() }; return U.ok('namespace/' + n + ' created\n'); }
      if (t === 'configmap') { var n2 = o._[1], data = {}; many(o, '--from-literal').forEach(function (kv) { var i = kv.indexOf('='); data[kv.slice(0, i)] = kv.slice(i + 1); }); if (get('ConfigMap', ns, n2)) return U.fail('Error from server (AlreadyExists): configmaps "' + n2 + '" already exists'); put({ apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: n2, namespace: ns }, data: data }); return U.ok('configmap/' + n2 + ' created\n'); }
      if (t === 'secret' && o._[1] === 'generic') { var n3 = o._[2], data2 = {}; many(o, '--from-literal').forEach(function (kv) { var i = kv.indexOf('='); data2[kv.slice(0, i)] = kv.slice(i + 1); }); if (get('Secret', ns, n3)) return U.fail('Error from server (AlreadyExists): secrets "' + n3 + '" already exists'); put({ apiVersion: 'v1', kind: 'Secret', metadata: { name: n3, namespace: ns }, type: 'Opaque', data: data2 }); return U.ok('secret/' + n3 + ' created\n'); }
      return U.fail('create ' + t + ' is not implemented in this simulator');
    }
    async function kubectlApply(args, ctx) {
      var o = opts(args, ['-f', '-n', '--namespace']), file = one(o, '-f'), ns = nsName(o); if (!file) return U.fail('error: must specify -f');
      var txt = await U.readText(ctx, file); return U.ok(applyText(txt, ns));
    }
    function kubectlLogs(args) { var o = opts(args, ['-n', '--namespace']), ns = nsName(o), name = o._[0]; var p = findPod(ns, name); if (!p) return U.fail('Error from server (NotFound): pods "' + name + '" not found'); return U.ok(p.logs); }
    function kubectlExec(args) {
      var split = args.indexOf('--'), left = split >= 0 ? args.slice(0, split) : args, cmd = split >= 0 ? args.slice(split + 1) : [];
      var o = opts(left, ['-n', '--namespace']), ns = nsName(o), name = o._[0], p = findPod(ns, name); if (!p) return U.fail('Error from server (NotFound): pods "' + name + '" not found');
      var s = cmd.join(' '), env = podEnvFromSpec(p.spec, ns), m;
      if (/^(env|printenv)$/.test(s)) return U.ok(Object.keys(env).sort().map(function (k) { return k + '=' + env[k]; }).join('\n') + '\n');
      if ((m = /^cat\s+(\S+)$/.exec(s))) { var txt = mountedConfigFile(p.spec, ns, m[1]); if (txt == null) return U.fail('cat: ' + m[1] + ': No such file or directory'); return U.ok(String(txt).replace(/\n?$/, '\n')); }
      return U.ok('(simulated exec in ' + name + '): ' + s + '\n');
    }
    function kubectlDelete(args) {
      var o = opts(args, ['-n', '--namespace']), ns = nsName(o), kind = o._[0], name = o._[1];
      if (kind === 'namespace') { if (!st.namespaces[name]) return U.fail('Error from server (NotFound): namespaces "' + name + '" not found'); delete st.namespaces[name]; Object.keys(st.resources).forEach(function (k) { if (k.indexOf('|' + name + '|') >= 0) delete st.resources[k]; }); return U.ok('namespace "' + name + '" deleted\n'); }
      if (kind === 'pod') { var p = get('Pod', ns, name); if (!p) return U.fail('Error from server (NotFound): pods "' + name + '" not found'); del('Pod', ns, name); return U.ok('pod "' + name + '" deleted\n'); }
      if (kind === 'pvc') { var c = get('PersistentVolumeClaim', ns, name); if (!c) return U.fail('Error from server (NotFound): persistentvolumeclaims "' + name + '" not found'); var pv = c.status && c.status.volumeName; del('PersistentVolumeClaim', ns, name); if (pv) del('PersistentVolume', '_', pv); return U.ok('persistentvolumeclaim "' + name + '" deleted\n'); }
      return U.fail('delete ' + kind + ' is not implemented in this simulator');
    }
    function kubectlGet(args) {
      var o = opts(args, ['-n', '--namespace']), ns = nsName(o), kind = o._[0] || 'pods', name = o._[1] || null;
      if (kind.indexOf(',') >= 0) { return U.ok(kind.split(',').map(function (k) { return showGet(k, ns); }).join('\n')); }
      return U.ok(showGet(kind, ns, name));
    }
    function kubectlDescribe(args) { var o = opts(args, ['-n', '--namespace']), ns = nsName(o), kind = o._[0], name = o._[1]; return U.ok(describe(kind, ns, name)); }
    function kubectlScale(args) { var o = opts(args, ['-n', '--namespace', '--replicas']), ns = nsName(o), target = o._[0], reps = Number(one(o, '--replicas') || 1), name = target.split('/')[1] || o._[1]; var d = get('Deployment', ns, name); if (!d) return U.fail('Error from server (NotFound): deployments.apps "' + name + '" not found'); d.spec.replicas = reps; put(d); return U.ok('deployment.apps/' + name + ' scaled\n'); }
    function kubectlSetImage(args) { var o = opts(args, ['-n', '--namespace']), ns = nsName(o), target = o._[0], pair = o._[1], name = target.split('/')[1]; var d = get('Deployment', ns, name); if (!d) return U.fail('Error from server (NotFound): deployments.apps "' + name + '" not found'); var img = pair.split('=')[1], s = ensureDeploymentState(d); (((((d.spec || {}).template || {}).spec || {}).containers || [])[0] || {}).image = img; s.revisions.push({ revision: s.revisions.length + 1, image: img, created: Date.now() }); s.currentRevision = s.revisions.length; saveDepState(d, s); put(d); return U.ok('deployment.apps/' + name + ' image updated\n'); }
    function kubectlRollout(args) { var sub = args[0], o = opts(args.slice(1), ['-n', '--namespace', '--to-revision']), ns = nsName(o), target = o._[0], name = target.split('/')[1] || o._[1], d = get('Deployment', ns, name); if (!d) return U.fail('Error from server (NotFound): deployments.apps "' + name + '" not found'); var s = ensureDeploymentState(d); if (sub === 'status') return U.ok('deployment "' + name + '" successfully rolled out\n'); if (sub === 'history') { var rows = [['REVISION', 'IMAGE']]; s.revisions.forEach(function (r) { rows.push([String(r.revision), r.image]); }); return U.ok(table(rows)); } if (sub === 'undo') { var rev = Number(one(o, '--to-revision') || Math.max(1, s.currentRevision - 1)); var r = s.revisions.filter(function (x) { return x.revision === rev; })[0]; if (!r) return U.fail('error: revision ' + rev + ' not found'); (((((d.spec || {}).template || {}).spec || {}).containers || [])[0] || {}).image = r.image; s.revisions.push({ revision: s.revisions.length + 1, image: r.image, created: Date.now() }); s.currentRevision = s.revisions.length; saveDepState(d, s); put(d); return U.ok('deployment.apps/' + name + ' rolled back\n'); } if (sub === 'pause') { s.paused = true; saveDepState(d, s); put(d); return U.ok('deployment.apps/' + name + ' paused\n'); } if (sub === 'resume') { s.paused = false; saveDepState(d, s); put(d); return U.ok('deployment.apps/' + name + ' resumed\n'); } return U.fail('unsupported rollout command'); }
    function kubectlAutoscale(args) { var o = opts(args, ['-n', '--namespace', '--min', '--max', '--cpu-percent']), ns = nsName(o), target = o._[0], name = target.split('/')[1] || o._[1], d = get('Deployment', ns, name); if (!d) return U.fail('Error from server (NotFound): deployments.apps "' + name + '" not found'); put({ apiVersion: 'autoscaling/v2', kind: 'HorizontalPodAutoscaler', metadata: { name: name, namespace: ns }, spec: { scaleTargetRef: { apiVersion: 'apps/v1', kind: 'Deployment', name: name }, minReplicas: Number(one(o, '--min') || 1), maxReplicas: Number(one(o, '--max') || 5), metrics: [{ type: 'Resource', resource: { name: 'cpu', target: { type: 'Utilization', averageUtilization: Number(one(o, '--cpu-percent') || 80) } } }] }, status: { currentReplicas: Number((d.spec || {}).replicas || 1) } }); return U.ok('horizontalpodautoscaler.autoscaling/' + name + ' autoscaled\n'); }
    function kubectlPatch(args) { var o = opts(args, ['-n', '--namespace', '-p']), ns = nsName(o), kind = o._[0], name = o._[1], patch = one(o, '-p');
      if (kind !== 'pvc') return U.fail('patch ' + kind + ' is not implemented in this simulator');
      var c = get('PersistentVolumeClaim', ns, name); if (!c) return U.fail('Error from server (NotFound): persistentvolumeclaims "' + name + '" not found');
      var body; try { body = JSON.parse(patch); } catch (e) { return U.fail('error: invalid patch JSON'); }
      var storage = (((((body || {}).spec || {}).resources || {}).requests || {}).storage);
      if (storage) { c.spec.resources = c.spec.resources || {}; c.spec.resources.requests = c.spec.resources.requests || {}; c.spec.resources.requests.storage = storage; bindPVC(c); }
      put(c); return U.ok('persistentvolumeclaim/' + name + ' patched\n'); }
    function kubectlExpose(args) { var o = opts(args, ['-n', '--namespace', '--port', '--target-port', '--name', '--type']), ns = nsName(o), target = o._[0], depName = target.split('/')[1] || o._[1], d = get('Deployment', ns, depName); if (!d) return U.fail('Error from server (NotFound): deployments.apps "' + depName + '" not found'); var name = one(o, '--name') || depName, sel = ((((d.spec || {}).selector || {}).matchLabels) || { app: depName }); put({ apiVersion: 'v1', kind: 'Service', metadata: { name: name, namespace: ns }, spec: { selector: sel, type: one(o, '--type') || 'ClusterIP', ports: [{ port: Number(one(o, '--port') || 80), targetPort: Number(one(o, '--target-port') || one(o, '--port') || 80) }] } }); return U.ok('service/' + name + ' exposed\n'); }
    function kubectlRun(args) { var split = args.indexOf('--'), left = split >= 0 ? args.slice(0, split) : args, cmd = split >= 0 ? args.slice(split + 1) : []; var o = opts(left, ['-n', '--namespace', '--image']), ns = nsName(o), name = o._[0], image = one(o, '--image') || 'busybox'; if (cmd[0] === 'nslookup') { var svc = get('Service', ns, cmd[1]); if (!svc) return U.fail('** server can\'t find ' + cmd[1] + ': NXDOMAIN'); return U.ok('Server:\t10.96.0.10\nAddress:\t10.96.0.10:53\n\nName:\t' + cmd[1] + '\nAddress:\t10.96.0.21\n'); } put({ apiVersion: 'v1', kind: 'Pod', metadata: { name: name, namespace: ns }, spec: { containers: [{ name: name, image: image }], restartPolicy: 'Never' }, status: { phase: 'Running' } }); return U.ok('pod/' + name + ' created\n'); }
    function kubectlPortForward(args) { var o = opts(args, ['-n', '--namespace']), ns = nsName(o), target = o._[0], ports = o._[1] || '8080:80'; return U.ok('Forwarding from 127.0.0.1:' + ports.split(':')[0] + ' -> ' + ports.split(':')[1] + '\nHandling connections for ' + target + '\n'); }
    async function helmTemplateFromFile(file, ctx) { try { return await U.readText(ctx, file); } catch (e) { return ''; } }
    function relKey(ns, name) { return ns + '|' + name; }
    function chartObjects(release, chart, ns, values) {
      var objs = [];
      if (/kube-prometheus-stack/.test(chart)) {
        objs.push({ apiVersion: 'apps/v1', kind: 'DaemonSet', metadata: { name: release + '-prometheus-node-exporter', namespace: ns }, spec: { template: { metadata: { labels: { app: 'node-exporter', release: release } }, spec: { containers: [{ name: 'node-exporter', image: 'quay.io/prometheus/node-exporter:v1.8.0' }] } } } });
        objs.push({ apiVersion: 'monitoring.coreos.com/v1', kind: 'ServiceMonitor', metadata: { name: release + '-kube-state-metrics', namespace: ns }, spec: { endpoints: [{ port: 'http' }] } });
        objs.push({ apiVersion: 'monitoring.coreos.com/v1', kind: 'PrometheusRule', metadata: { name: release + '-general-rules', namespace: ns }, spec: { groups: [{ name: 'general.rules', rules: [{ alert: 'KubePodCrashLooping' }] }] } });
      } else {
        objs.push({ apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: release, namespace: ns }, spec: { replicas: 1, selector: { matchLabels: { app: release } }, template: { metadata: { labels: { app: release } }, spec: { containers: [{ name: release, image: 'nginx:1.27' }] } } } });
      }
      return objs;
    }
    function helmInstallLike(cmd, args, ctx) {
      var o = opts(args, ['-n', '--namespace', '-f', '--set']), name = o._[0], chart = o._[1], ns = one(o, '-n', '--namespace') || 'default'; if (o['--create-namespace']) st.namespaces[ns] = st.namespaces[ns] || { created: Date.now() };
      var keyR = relKey(ns, name), rel = st.helm.releases[keyR] || { name: name, ns: ns, chart: chart, revisions: [], status: 'deployed' };
      if (cmd === 'install' && st.helm.releases[keyR]) return U.fail('Error: cannot re-use a name that is still in use');
      var values = {}; many(o, '--set').forEach(function (kv) { var i = kv.indexOf('='); values[kv.slice(0, i)] = kv.slice(i + 1); });
      var rev = { revision: rel.revisions.length + 1, updated: new Date().toISOString().slice(0, 19).replace('T', ' '), status: 'deployed', chart: chart, appVersion: '1.0.0', description: cmd === 'install' ? 'Install complete' : 'Upgrade complete', values: values };
      rel.revisions.push(rev); rel.status = 'deployed'; st.helm.releases[keyR] = rel;
      chartObjects(name, chart, ns, values).forEach(function (r) { applyResource(r, ns); });
      return U.ok('NAME: ' + name + '\nLAST DEPLOYED: ' + rev.updated + '\nNAMESPACE: ' + ns + '\nSTATUS: deployed\nREVISION: ' + rev.revision + '\n');
    }
    async function helmCmd(args, ctx) {
      var sub = args[0], rest = args.slice(1), o, ns, name, rel;
      if (sub === 'repo') {
        if (rest[0] === 'add') { st.helm.repos[rest[1]] = rest[2]; return U.ok('"' + rest[1] + '" has been added to your repositories\n'); }
        if (rest[0] === 'update') { return U.ok(Object.keys(st.helm.repos).map(function (k) { return '...Successfully got an update from the "' + k + '" chart repository'; }).join('\n') + '\nUpdate Complete. Happy Helming!\n'); }
        if (rest[0] === 'list') { var rows = [['NAME','URL']]; Object.keys(st.helm.repos).forEach(function (k) { rows.push([k, st.helm.repos[k]]); }); return U.ok(table(rows)); }
      }
      if (sub === 'search' && rest[0] === 'repo') { var q = rest[1] || ''; var rows2 = [['NAME','CHART VERSION','APP VERSION','DESCRIPTION']]; [['prometheus-community/kube-prometheus-stack','61.9.0','0.76.0','Kubernetes monitoring stack'],['bitnami/nginx','18.1.4','1.27.0','NGINX Open Source web server']].forEach(function (r) { if (r[0].indexOf(q) >= 0 || q === '') rows2.push(r); }); return U.ok(table(rows2)); }
      if (sub === 'install') return helmInstallLike('install', rest, ctx);
      if (sub === 'upgrade') return helmInstallLike('upgrade', rest, ctx);
      if (sub === 'list') { o = opts(rest, ['-n', '--namespace']); ns = one(o, '-n', '--namespace'); var rows3 = [['NAME','NAMESPACE','REVISION','UPDATED','STATUS','CHART','APP VERSION']]; Object.keys(st.helm.releases).forEach(function (k) { rel = st.helm.releases[k]; var last = rel.revisions[rel.revisions.length - 1]; if (!ns || rel.ns === ns || o['-A'] || o['--all-namespaces']) rows3.push([rel.name, rel.ns, String(last.revision), last.updated, rel.status, rel.chart, last.appVersion]); }); return U.ok(table(rows3)); }
      if (sub === 'history') { o = opts(rest, ['-n', '--namespace']); name = o._[0]; ns = one(o, '-n', '--namespace') || 'default'; rel = st.helm.releases[relKey(ns, name)]; if (!rel) return U.fail('Error: release: not found'); var rows4 = [['REVISION','UPDATED','STATUS','CHART','APP VERSION','DESCRIPTION']]; rel.revisions.forEach(function (r) { rows4.push([String(r.revision), r.updated, r.status, r.chart, r.appVersion, r.description]); }); return U.ok(table(rows4)); }
      if (sub === 'rollback') { o = opts(rest, ['-n', '--namespace']); name = o._[0]; ns = one(o, '-n', '--namespace') || 'default'; var revN = Number(o._[1] || 1); rel = st.helm.releases[relKey(ns, name)]; if (!rel) return U.fail('Error: release: not found'); var prev = rel.revisions.filter(function (r) { return r.revision === revN; })[0]; if (!prev) return U.fail('Error: release has no revision ' + revN); rel.revisions.push({ revision: rel.revisions.length + 1, updated: new Date().toISOString().slice(0, 19).replace('T', ' '), status: 'deployed', chart: rel.chart, appVersion: prev.appVersion, description: 'Rollback to ' + revN, values: prev.values }); chartObjects(name, rel.chart, ns, prev.values).forEach(function (r) { applyResource(r, ns); }); return U.ok('Rollback was a success! Happy Helming!\n'); }
      if (sub === 'uninstall') { o = opts(rest, ['-n', '--namespace']); name = o._[0]; ns = one(o, '-n', '--namespace') || 'default'; rel = st.helm.releases[relKey(ns, name)]; if (!rel) return U.fail('Error: uninstall: Release not loaded: ' + name); delete st.helm.releases[relKey(ns, name)]; ['DaemonSet','ServiceMonitor','PrometheusRule','Deployment'].forEach(function (k) { list(k, ns).forEach(function (r) { if (((r.metadata || {}).name || '').indexOf(name + '-') === 0 || ((r.metadata || {}).name === name)) del(k, ns, (r.metadata || {}).name); }); }); return U.ok('release "' + name + '" uninstalled\n'); }
      if (sub === 'template') { o = opts(rest, ['-f']); name = o._[0]; var chart = o._[1]; var vals = one(o, '-f') ? await helmTemplateFromFile(one(o, '-f'), ctx) : ''; return U.ok('# Source: ' + chart + '/templates/release.yaml\nkind: Deployment\nmetadata:\n  name: ' + name + '\n' + (vals ? '# Values\n' + vals : '')); }
      return U.fail('helm ' + sub + ' is not implemented in this simulator');
    }

    return [
      D('kubectl', async function (args, ctx) {
        var sub = args[0], rest = args.slice(1);
        if (!sub || sub === 'help' || sub === '--help') return U.ok('kubectl commands in this simulator: cluster-info, get, describe, apply, create, delete, logs, exec, run, port-forward, scale, set image, rollout, autoscale, expose, config set-context\n');
        if (sub === 'cluster-info') return U.ok('Kubernetes control plane is running at https://127.0.0.1:6443\nCoreDNS is running at https://10.96.0.10:53\n');
        if (sub === 'config' && rest[0] === 'set-context') { var nsArg = rest.filter(function (x) { return /^--namespace=/.test(x); })[0] || ''; var ns = nsArg.split('=')[1] || 'default'; st.currentNs = ns; if (!st.namespaces[ns]) st.namespaces[ns] = { created: Date.now() }; return U.ok('Context "wiselight" modified.\n'); }
        if (sub === 'get') return kubectlGet(rest);
        if (sub === 'describe') return kubectlDescribe(rest);
        if (sub === 'create') return kubectlCreate(rest);
        if (sub === 'delete') return kubectlDelete(rest);
        if (sub === 'apply') return kubectlApply(rest, ctx);
        if (sub === 'logs') return kubectlLogs(rest);
        if (sub === 'exec') return kubectlExec(rest);
        if (sub === 'run') return kubectlRun(rest);
        if (sub === 'port-forward') return kubectlPortForward(rest);
        if (sub === 'patch') return kubectlPatch(rest);
        if (sub === 'scale') return kubectlScale(rest);
        if (sub === 'autoscale') return kubectlAutoscale(rest);
        if (sub === 'rollout') return kubectlRollout(rest);
        if (sub === 'expose') return kubectlExpose(rest);
        if (sub === 'set' && rest[0] === 'image') return kubectlSetImage(rest.slice(1));
        return U.fail('kubectl ' + sub + ' is not implemented in this simulator');
      }),
      D('helm', async function (args, ctx) { return helmCmd(args, ctx); })
    ];
  });
})();
