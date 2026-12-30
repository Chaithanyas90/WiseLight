# WiseLight v16 Handoff (28 Dec 2026)

> **Note (28 Dec 2026, v17):** paths in this handoff predate the multi-track layout. Phase folders are now under `curricula/cloud-data-engineer/`, the SQL seed is `assets/data/sql-seed-phase02.js`, backups are under `_archive/`, and docs are under `docs/`. See `docs/README.md`.


Use this file to continue the v16 work in a fresh Genie Code chat. Start the new chat with:
"Read /Workspace/Users/chaithanya.s@aon.com/Shared/POC/WiseLight/V16_Handoff.md and memory /memories/projects/wiselight.md, then continue the pending v16 items."

## 1. Project basics

* Root: `/Workspace/Users/chaithanya.s@aon.com/Shared/POC/WiseLight`
* 235 day pages across 28 phases. Folders follow `phase-XX_TechStack` (e.g. `phase-18_Kubernetes`).
* Authoring standard: `Course_Authoring_Skills.md` (asset id 1751400173244186), version 1.2 (27 Dec 2026). Every new standard must go into its Change log.
* Backlog: `Authoring_Backlog.md` (id 1751400173243264).
* Compute: serverless, Node v22 at `/usr/local/bin/node`. `/tmp` is wiped when the session restarts.
* LLM helper (if needed): WorkspaceClient, POST `/serving-endpoints/databricks-claude-sonnet-5-5/invocations`.

## 2. Key assets and cache versions

| Asset | Id / path | Version |
| --- | --- | --- |
| main.css | assets/css/main.css | ?v=12 |
| app.js (holds SEARCH_INDEX_V) | 1751400173242768 | ?v=12 |
| curricula.js | assets/js/curricula.js | ?v=11 |
| pyrunner.js / .css | 1751400173243677 / 1751400173243678 | ?v=4 |
| sqlrunner.js / .css | 1751400173244167 | ?v=2 / ?v=1 |
| termrunner.js / .css | assets/js, assets/css | ?v=2 |
| term-git.js, term-ci.js | assets/js | ?v=1 |
| term-docker.js (new v16) | assets/js | ?v=1 |
| term-k8s.js (new v16) | assets/js | ?v=1 |
| playground.html | 1751400173243687 | Python only today |
| tools/build_search_index.py | 1751400173243689 | run with cwd = root |

* SEARCH_INDEX_V is currently `'2026-12-27m'` (235 pages, 4396 entries). Bump it (e.g. `'2026-12-28a'`) and rebuild the index after v16.
* Vendored: `assets/vendor/just-bash-3.6.5.iife.js`, `assets/vendor/js-yaml-4.min.js`. Pyodide 0.26.4 (numpy, pandas, matplotlib, fastparquet, jinja2; no polars/openpyxl/pyarrow/xlsxwriter). sql.js 1.10.3.

## 3. Runner markup and APIs

* Python: `.code-block[data-wl-run]`, optional `data-wl-stdin`.
* SQL: `.code-block[data-wl-sql=""]`, `data-wl-db="empty"`, `data-wl-setup` (setup SQL). Pages must keep pyrunner.css (base .wl-run styles).
* Terminal: `.code-block[data-wl-term="<engine>"] data-wl-seed="none|linux" data-wl-files='{json path:text}'`; script in `<pre>`.
* Plugin API: `WLTerm.register(fn)`; fn receives `api={defineCommand, state, sandbox, util}` and returns commands built with `D(name, async (args, ctx)=>...)`. `WLTerm.util = {ok, fail(err,code,out), pad, table(rows), shq, stdinText, readText(ctx,p), writeText(ctx,p,text)}`. ctx has `cwd, exec, fs.readFile/resolvePath/writeFile, stdin`. State lives on `api.sandbox` (e.g. `sb.k8s`). Set `WLTerm.ENGINE_LABEL[engine]` and `WLTerm.ENGINE_PILL[engine]`. Bash passes quote-stripped args to plugins.
* Engines so far: bash, git, gh, act (term-ci: act, wf-check), docker, kubectl.

## 4. Standard pattern for adding a sandbox to a page (used on Ph17, Ph18)

1. Keep the existing Python try-it (simulation).
2. After that try-it's `ul.wl-try-next`, insert:
   `<h3 class="mt-16">Practice in the X sandbox — topic</h3><p>intro</p>` + `<div class="code-block" data-wl-term="ENGINE" data-wl-seed="none" data-wl-files='...'><div class="code-header"><span class="code-label">ENGINE · try it</span><button class="code-copy">📋 Copy</button></div><pre>script</pre></div>` + `<p class="mt-8"><strong>Try next:</strong></p><ul class="wl-try-next">` with 3 `<li>`, each claim tested in the harness.
3. After the pyrunner.css link add `<link href="../assets/css/termrunner.css?v=2" rel="stylesheet"/>`.
4. After the pyrunner.js script add `termrunner.js?v=2`, `../assets/vendor/js-yaml-4.min.js`, and the plugin script.
5. Round-trip check: re-read the saved HTML, extract files + script, run in the harness, expect exit 0 and no stderr.

## 5. Node test harness (rebuild if /tmp was wiped)

* `/tmp/wlt/h.js`: loads just-bash IIFE, js-yaml, then plugins from env `PLUGINS` (comma list) via `vm.runInThisContext` (NOT a separate vm context; that broke with `e.charCodeAt is not a function`). Stub `document`, `document.body.classList`, `window`. Reads `/tmp/wlt/in.json` jobs `[{id, seed, files, script}]`, runs each with `new WLTerm.Sandbox(files).start()` then `.run(script, {trackCwd:true})`, writes `/tmp/wlt/out.json` `[{id, code, stdout, stderr}]`.
* Python helper: `term(tests, plugins='termrunner.js,term-k8s.js', timeout=120)` writes in.json, runs node, returns out.json.
* Python session vars: `root`, `A=root+'/assets/js'`; imports os, re, glob, json, collections, subprocess, html as H_, bs4.BeautifulSoup, ast, yaml.
* When editing JS via Python strings, write `\\n` for JS newline escapes (raw `\n` inside a Python string broke term-k8s.js twice).

## 6. History before v16 (all done)

* v10–v13: site restyle, Phase 1/2 standards, SQL runner, Phases 3–28 brought to standard.
* v14: terminal runners (termrunner, term-git, term-ci), Ph3–13 engine conversions and standards fix.
* v15: Theory tab of 234/235 pages rewritten in conversational voice (Ph1 d14 unchanged); skills doc v1.2; LLM fact-check + repairs. Review export in `review/`: `v15_added_explanations_review.xlsx` (1751400173245910), `.csv` (1751400173245909), `v15_factcheck_raw.json` (1751400173245908); 629 rows, verdict cells empty, nothing applied. If the user returns verdicts: Correct = keep, Fix = apply comment, Remove = delete claim.
* Backups in `_backup_2026-12-26/`: v10_before_style, v10_gen_json, v11_before_sql, v12_before_phase1, v13_before_p03_28, v14_before_engines, v14_before_p06_13, v14_before_standards_fix, v15_before_voice, **v16_before_p14_28_sandbox** (124 Ph14–28 pages + assets/js + assets/css + playground.html).

## 7. v16 request (user)

"Validate Phase 14 to Phase 28 and make necessary corrections in the code examples (Learn tab) or wherever needed to keep consistency across the application, mainly the sandbox/playground; add the respective sandbox or playground accordingly."

Follow-up user request (to be done next): Terraform sandbox for Ph19 and matching changes for Ph15, Ph21, Ph22, Ph28; plus a stand-in Airflow module for Ph14; move sqlite3-wrapper Python try-its to the SQL console and add a Unity Catalog mode for Ph25; SQL and Bash tabs in playground.html; skills doc update, search index rebuild with new version, memory update, and a final check of all Ph14–28 pages.

## 8. Ph14–28 inventory (124 pages)

| Phase | Days | Current try-its |
| --- | --- | --- |
| 14 Airflow | 7 | Python sims; 5 use sqlite3 |
| 15 Kafka | 6 | Python sims; 1 sqlite3 |
| 16 Data Quality | 8 | Python sims; 4 sqlite3 |
| 17 Docker | 5 | Python sims (2 sqlite3) + Docker sandbox DONE |
| 18 Kubernetes | 8 | Python sims + kubectl/helm sandbox DONE |
| 19 Terraform | 6 | Python sims |
| 20 CI/CD | 6 | Python sims; 1 sqlite3 |
| 21 AWS | 10 | Python sims; 4 sqlite3 |
| 22 Azure | 10 | Python sims; 4 sqlite3 |
| 23 System Design | 8 | Python sims; 3 sqlite3 |
| 24 Projects | 18 | Python sims; 7 sqlite3 |
| 25 Governance | 8 | 7 sqlite3 sims |
| 26 Snowflake | 7 | all SQL consoles already |
| 27 Flink | 6 | 4 Python, 2 SQL |
| 28 GCP | 11 | 9 Python (5 sqlite3), 2 SQL |

All Ph14–25 try-its are `# SIMULATION` Python programs (`data-wl-run`).

## 9. Done in v16

1. Audit of 735 code blocks. 145 legacy-header blocks (Ph17–24) converted to `code-label` + `code-copy` (0 left). Syntax fixes: Ph23 d1 (3 f-strings) and d8 (1), Ph27 d2 chains, Ph28 d6 Beam, Ph14 d7 PostgresOperator, Ph16 d3 add_checkpoint, Ph14 d5 ini label, Ph23 d3 label, Ph20 d2 caching indent. All Python-labelled blocks parse. Left as is: 6 JSON templates with `//` comments; 4 mixed multi-file blocks (Ph17 d4 idx3, Ph20 d2 idx7, Ph20 d4 idx6, Ph24 d6 idx5).
2. Node harness built (section 5).
3. `assets/js/term-docker.js`: engine `docker` (label 'Docker sandbox (simulated engine)', pill 'Docker'). docker run/ps/stop/start/restart/kill/pause/rm/logs/exec/inspect/pull/images/rmi/tag/push/build/history/network/volume/system df/compose up|down|ps|logs|config|build, plus `docker-compose`. Real layer caching from file contents; registry includes alpine, nginx, postgres:16, python:3.11-slim, adminer. First container name brave_turing; compose project = cwd dir name.
4. Ph17 d1–d5: Docker sandbox added (pattern in section 4), round-trip exit 0.
5. `assets/js/term-k8s.js`: engine `kubectl` (label 'Kubernetes sandbox (kubectl + helm)', pill 'Kubernetes'). kubectl cluster-info, config set-context, get (nodes, ns, pods, deploy, rs, svc, endpoints, hpa, cm, secret, pvc, pv, sc, ds, statefulset, cronjob, servicemonitor, prometheusrule, all), describe, create ns/cm/secret, apply -f, delete, logs, exec, run, port-forward, scale, autoscale, rollout history/status/undo/pause/resume, expose, set image, **patch pvc** (with storage class max check: standard 50Gi, fast-ssd 200Gi, local-path 20Gi). helm repo add/update/list, search, install, upgrade, list -A, history, rollback, uninstall, template. v16 fixes: patch pvc, ConfigMap mounted file rendering, StatefulSet volumeClaimTemplate PVCs get kind/apiVersion.
6. Ph18 d1–d8: kubectl sandbox added (label `kubernetes · try it`), 3 tested Try-next items each, round-trip from saved pages all exit 0. Not browser-tested.

### Known small fidelity gaps in term-k8s.js (optional polish)

* `kubectl apply` prints "configured" on first apply; real kubectl prints "created", then "configured" or "unchanged".
* Pod AGE is static (1s/5m); CLUSTER-IP assigned by index; HPA TARGETS `<unknown>/70%`.
* `rollout undo` creates a new revision number (matches real k8s semantics well enough); rollout history shows IMAGE column instead of CHANGE-CAUSE.
* helm APP VERSION always 1.0.0 (search shows 0.76.0 for kube-prometheus-stack); helm install ignores `-f` values content.

## 10. Pending (in order)

1. **Ph19 Terraform sandbox**: new `assets/js/term-terraform.js` (engine `terraform`): init, fmt, validate, plan (+/-/~ diff, -out), apply (-auto-approve), show, state list/show/mv/rm, output, destroy, import, workspace new/select/list, variables/tfvars, modules, simple HCL parser for resources (aws_s3_bucket, aws_instance, random_*, local_file, null_resource), remote backend + state lock message. Add to Ph19 d1–d6 using the section 4 pattern.
2. **Ph15 Kafka sandbox**: `term-kafka.js` (kafka-topics --create/--list/--describe, kafka-console-producer/consumer with --from-beginning and --group, kafka-consumer-groups --describe lag, partitions/keys hashing, offsets reset).
3. **Ph21 AWS / Ph22 Azure / Ph28 GCP CLI sandboxes**: `term-aws.js` (aws s3 mb/cp/ls/rm/sync, s3api, iam, sts get-caller-identity, glue, athena, lambda invoke, kinesis, cloudformation basics), `term-az.js` (az login mock, group, storage account/container/blob, keyvault secret, datafactory, synapse, eventhubs), `term-gcloud.js` (gcloud config, gsutil/gcloud storage, bq mk/load/query/ls/show, pubsub topics/subscriptions publish/pull, dataflow jobs list). Add a sandbox per day where it fits.
4. **Ph14 Airflow stand-in module** for Pyodide: mock `airflow` package (DAG, operators PythonOperator/BashOperator/EmptyOperator/PostgresOperator, `>>`/`<<`, TaskGroup, sensors, XCom, `dag.test()` printing run order, cycle detection, schedule/catchup info) injected by pyrunner (e.g. `data-wl-shim="airflow"`), so real DAG code in Ph14 runs.
5. **sqlite3 wrappers to SQL consoles**: Ph14 (5), Ph15 (1), Ph16 (4), Ph17 (2), Ph20 (1), Ph21 (4), Ph22 (4), Ph23 (3), Ph24 (7), Ph25 (7), Ph28 (5). Use `data-wl-sql="" data-wl-db="empty" data-wl-setup`; keep pyrunner.css; add sqlrunner css/js if missing; re-test Try-next claims.
6. **Ph25 Unity Catalog mode** in sqlrunner (`data-wl-mode="uc"`): GRANT/REVOKE/SHOW GRANTS, USE CATALOG/SCHEMA, three-level names, row filter / column mask simulation, privilege inheritance (catalog > schema > table; no DENY in UC).
7. **Ph20**: wire act terminal using existing term-ci.js (`act`, `wf-check`).
8. Optional: Ph24 MERGE/Delta consoles; Ph10 Jinja compile mode.
9. **playground.html**: add SQL tab (sqlrunner) and Bash tab (termrunner + all plugins, engine selector bash/git/docker/kubectl/terraform/...). MS SQL still "coming soon".
10. **Skills doc** v1.3: Section 5.x engine docs (docker, kubectl, terraform, cloud CLIs, kafka, Airflow shim, UC mode), change-log row for v16.
11. **Search index**: bump SEARCH_INDEX_V in app.js, run `python tools/build_search_index.py` (cwd root); bump app.js cache version if changed.
12. **Memory**: update `/memories/projects/wiselight.md` with v16 outcome.
13. **Final verification**: every Ph14–28 page — all runners boot (jsdom or harness), each try-it runs with no error, outputs match Try-next claims, text outside the edited blocks byte-identical vs backup v16_before_p14_28_sandbox.

## 11. Todo list state at handoff

| # | Item | Status |
| --- | --- | --- |
| 1 | Audit code examples Ph14–28 | done |
| 2 | Node test harness | done |
| 3 | CLI sandboxes (docker, k8s done; terraform, kafka, aws, az, gcloud pending) | in progress |
| 4 | Airflow stand-in module | not started |
| 5 | Convert try-its to sandboxes (Ph17, Ph18 done) | in progress |
| 6 | Fix code-example defects | core done |
| 7 | Playground SQL + Bash tabs | not started |
| 8 | Skills doc, index, memory | not started |
| 9 | Final Ph14–28 verification | not started |
