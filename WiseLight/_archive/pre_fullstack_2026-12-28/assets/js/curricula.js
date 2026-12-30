/* ============================================================
   WiseLight — Curriculum Data  |  curricula.js
   Content model kept separate from presentation (Req §7).
   Every page renders roadmaps, navigation, and progress from
   this file. To add a curriculum, append an entry to
   WL_CURRICULA; no UI code has to be duplicated (FR-12).

   Phase fields
     key      Stable progress key. Existing phases keep their legacy
              keys ('phase-04'...) so saved progress keeps working.
     num      Display order inside the curriculum (Req §4 order).
     days     Planned learning days (authoritative duration).
     folder   Phase folder name inside the curriculum's path (null = not authored yet).
   Curriculum field
     path     Track folder relative to the site root, e.g. 'curricula/cloud-data-engineer'.
     authored Number of lesson pages that exist in the folder today.
   ============================================================ */
'use strict';

window.WL_PLATFORM = {
  name: 'WiseLight',
  tagline: 'Free-for-life, beginner-friendly technical education.',
  mission: 'Build practical, career-relevant engineering skills step by step, with clear lessons, hands-on practice, self-tests, and quick revision. Free for life.'
};

window.WL_CURRICULA = [
  {
    id: 'cde',
    slug: 'cloud-data-engineer',
    path: 'curricula/cloud-data-engineer',
    title: 'Cloud Data Engineer',
    courseName: 'Cloud Data Engineering: Zero to Hero',
    icon: '☁️',
    status: 'available',
    sortOrder: 1,
    description: 'From your first Python script to production-grade data platforms on AWS, Azure, and GCP: SQL, modeling, Spark, Databricks, streaming, DataOps, and system design.',
    categories: [
      { id: 'foundations', title: 'Foundations', phases: [
        { key:'phase-01', num:1,  name:'Python Programming',  icon:'🐍', days: 14, folder:'phase-01_Python',          authored:14, topics:['Variables','Functions','OOP','File I/O','Exceptions','pytest'] },
        { key:'phase-02', num:2,  name:'SQL',                 icon:'🗃️', days: 12, folder:'phase-02_SQL',             authored:12, topics:['SELECT','JOINs','Aggregations','Subqueries','Window Functions'] },
        { key:'phase-03', num:3,  name:'Linux',               icon:'🖥️', days: 8, folder:'phase-03_Linux',           authored:8,  topics:['CLI','File System','Permissions','Cron','SSH','Bash basics'] },
        { key:'phase-04', num:4,  name:'Git & GitHub',        icon:'🔀', days: 6,  folder:'phase-04_Git',             authored:6,  topics:['Branching','Merge','Pull Requests','CI/CD basics','Git Flow'] },
        { key:'phase-05', num:5,  name:'Shell Scripting',     icon:'📜', days: 6,  folder:'phase-05_Shell_Scripting', authored:6,  topics:['Variables','Loops','Functions','cron jobs','Automation'] },
        { key:'phase-17', num:6,  name:'Docker',              icon:'🐳', days: 5,  folder:'phase-17_Docker',          authored:5,  topics:['Images','Containers','Dockerfile','Compose','Registry'] },
        { key:'phase-18', num:7,  name:'Kubernetes',          icon:'⎈',  days: 8,  folder:'phase-18_Kubernetes',      authored:8,  topics:['Pods','Deployments','Services','Helm','Operators','Spark on K8s'] }
      ]},
      { id: 'core', title: 'Core Data Skills', phases: [
        { key:'phase-06', num:8,  name:'Python Libraries for Data',    icon:'📊', days: 10, folder:'phase-06_Python_Libraries', authored:10, topics:['NumPy','Pandas','Matplotlib','requests','SQLAlchemy'] },
        { key:'phase-07', num:9,  name:'Data Modeling',                icon:'🏛️', days: 6,  folder:'phase-07_Data_Modeling',    authored:6,  topics:['ER Diagrams','Normalization','Star Schema','Snowflake Schema','Fact/Dim'] },
        { key:'phase-08', num:10, name:'Data Warehousing',             icon:'🏭', days: 7,  folder:'phase-08_Data_Warehousing', authored:7,  topics:['OLAP vs OLTP','ETL vs ELT','Redshift','BigQuery','Snowflake'] },
        { key:'cde-snowflake', num:11, name:'Snowflake',               icon:'❄️', days:7,  folder:'phase-26_Snowflake', authored:7, topics:['Virtual Warehouses','Micro-partitions','Time Travel','Snowpipe','Streams & Tasks'] },
        { key:'phase-16', num:12, name:'Data Quality & Observability', icon:'✅', days: 8, folder:'phase-16_Data_Quality',     authored:8,  topics:['Great Expectations','Soda Core','Data Contracts','Anomaly Detection','Alerting'] },
        { key:'phase-25', num:13, name:'Data Governance & Cataloging', icon:'🛡️', days: 8, folder:'phase-25_Governance',       authored:8,  topics:['Unity Catalog','Data Lineage','PII Masking','GDPR','Access Control'] }
      ]},
      { id: 'mds', title: 'Modern Data Stack', phases: [
        { key:'phase-09', num:14, name:'Lakehouse & Modern Data Storage', icon:'🏞️', days: 8, folder:'phase-09_Lakehouse', authored:8, topics:['Delta Lake','Iceberg','Hudi','Parquet','Medallion','ACID'] },
        { key:'phase-10', num:15, name:'dbt',                             icon:'🧱', days: 6,  folder:'phase-10_dbt',       authored:6, topics:['Models','Tests','Sources','Macros','Docs','Lineage'] }
      ]},
      { id: 'bigdata', title: 'Big Data Processing', phases: [
        { key:'phase-11', num:16, name:'Apache Spark', icon:'⚡', days: 9, folder:'phase-11_Spark',      authored:9,  topics:['RDDs','DataFrames','Spark SQL','Catalyst','Optimization'] },
        { key:'phase-12', num:17, name:'PySpark',      icon:'🔬', days: 10, folder:'phase-12_PySpark',    authored:10, topics:['Column Functions','UDFs','Pandas UDFs','Windows','Structured Streaming','Testing'] },
        { key:'phase-13', num:18, name:'Databricks',   icon:'🔷', days: 9, folder:'phase-13_Databricks', authored:9,  topics:['Unity Catalog','Jobs','SQL Warehouse','Bundles','Declarative Pipelines','MLflow'] }
      ]},
      { id: 'pipelines', title: 'Pipelines and Streaming', phases: [
        { key:'phase-14', num:19, name:'Apache Airflow',                 icon:'🌪️', days: 7, folder:'phase-14_Airflow', authored:7, topics:['DAGs','Operators','Sensors','XComs','Scheduling'] },
        { key:'phase-15', num:20, name:'Apache Kafka',                   icon:'📡', days: 6, folder:'phase-15_Kafka',   authored:6, topics:['Topics','Partitions','Producers','Consumers','Kafka Connect'] },
        { key:'cde-flink', num:21, name:'Stream Processing: Apache Flink', icon:'🌊', days:6, folder:'phase-27_Flink', authored:6, topics:['DataStream API','Event Time','Watermarks','State','Flink SQL'] }
      ]},
      { id: 'dataops', title: 'DataOps and Infrastructure', phases: [
        { key:'phase-19', num:22, name:'Terraform',                icon:'🔧', days: 6, folder:'phase-19_Terraform', authored:6, topics:['HCL','Providers','State','Modules','Plan/Apply'] },
        { key:'phase-20', num:23, name:'CI/CD for Data Pipelines', icon:'🔄', days: 6, folder:'phase-20_CICD',      authored:6, topics:['GitHub Actions','Azure DevOps','Testing','Deployment','Monitoring'] }
      ]},
      { id: 'cloud', title: 'Cloud Platforms', phases: [
        { key:'phase-21', num:24, name:'AWS for Data Engineers',   icon:'🟧', days: 10, folder:'phase-21_AWS',   authored:10, topics:['S3','Glue','Redshift','Lambda','Athena','IAM','EMR'] },
        { key:'phase-22', num:25, name:'Azure for Data Engineers', icon:'🟦', days: 10, folder:'phase-22_Azure', authored:10, topics:['ADF','ADLS','Synapse','Event Hubs','Functions','Databricks'] },
        { key:'cde-gcp',  num:26, name:'GCP for Data Engineers',   icon:'🟩', days:11, folder:'phase-28_GCP', authored:11, topics:['GCS','BigQuery','Dataflow','Pub/Sub','Dataproc','Composer'] }
      ]},
      { id: 'advanced', title: 'Advanced', phases: [
        { key:'phase-23', num:27, name:'System Design',       icon:'📐', days: 8, folder:'phase-23_System_Design', authored:8,  topics:['Scalability','Reliability','Batch vs Stream','CAP','Patterns'] },
        { key:'phase-24', num:28, name:'End-to-End Projects', icon:'🚀', days: 18, folder:'phase-24_Projects',      authored:18, topics:['Batch Pipeline','Streaming Pipeline','Data Lake','Dashboard','Portfolio'] }
      ]}
    ]
  },
  {
    id: 'fullstack',
    slug: 'full-stack-developer',
    path: 'curricula/full-stack-developer',
    title: 'Full Stack Developer',
    courseName: 'Full Stack Developer',
    icon: '🧩',
    status: 'planned',
    sortOrder: 2,
    description: 'Front end, back end, APIs, databases, and deployment, with projects. Roadmap, phases, and duration are being designed.',
    categories: []
  },
  {
    id: 'cyber',
    slug: 'cybersecurity',
    path: 'curricula/cybersecurity',
    title: 'Cybersecurity',
    courseName: 'Cybersecurity',
    icon: '🔐',
    status: 'planned',
    sortOrder: 3,
    description: 'Security fundamentals and hands-on labs in authorized, safe learning environments. Specializations and syllabus are being designed.',
    categories: []
  }
];

/* ── Query helpers (read-only views over the data) ───────── */
window.WL = {
  curricula() { return [...window.WL_CURRICULA].sort((a, b) => a.sortOrder - b.sortOrder); },
  curriculum(id) { return window.WL_CURRICULA.find(c => c.id === id || c.slug === id) || null; },
  phases(cid) {
    const c = this.curriculum(cid); if (!c) return [];
    const out = [];
    c.categories.forEach(cat => cat.phases.forEach(p => out.push(Object.assign({ category: cat.title, categoryId: cat.id, curriculumId: c.id }, p))));
    return out.sort((a, b) => a.num - b.num);
  },
  phase(cid, key) { return this.phases(cid).find(p => p.key === key) || null; },
  phaseByFolder(folder) {
    folder = String(folder || '').split('/').pop();
    for (const c of window.WL_CURRICULA) {
      const p = this.phases(c.id).find(x => x.folder === folder);
      if (p) return p;
    }
    return null;
  },
  // Folder of a phase relative to the site root, e.g. 'curricula/cloud-data-engineer/phase-01_Python'.
  phaseDir(p) {
    const c = p && this.curriculum(p.curriculumId);
    return (c && c.path ? c.path + '/' : '') + p.folder;
  },
  folderPath(folder) {
    const p = this.phaseByFolder(folder);
    return p ? this.phaseDir(p) : folder;
  },
  // '../' steps from a lesson page back to the site root (track path depth + phase folder).
  rootFromPhase(p) {
    const c = p && this.curriculum(p.curriculumId);
    return '../'.repeat((c && c.path ? c.path.split('/').length : 0) + 1);
  },
  totalDays(cid) { return this.phases(cid).reduce((s, p) => s + p.days, 0); },
  neighbours(cid, key) {
    const list = this.phases(cid); const i = list.findIndex(p => p.key === key);
    return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null, index: i, count: list.length };
  }
};
