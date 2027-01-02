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
     optional true = elective phase (not on the core path).
     choice   Name of a choice group in the curriculum's `choices` (e.g. 'cloud'): the learner picks one
              phase of the group for the core path; the others count as electives.
   Curriculum field
     path     Track folder relative to the site root, e.g. 'curricula/cloud-data-engineer'.
              A phase may set its own `path` (e.g. 'shared/modules/full-stack') when two or
              more tracks share it; pages then pass ?c=<track> for progress context.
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
    description: 'From your first Python script to production-grade data platforms: SQL, modeling, Spark, Databricks, streaming, DataOps, and system design. Follow the 193-day core path with one cloud of your choice (AWS, Azure or GCP); electives add the other clouds, Snowflake, Flink and Kubernetes.',
    choices: { cloud: { label: 'Your cloud', storeKey: 'wl_cde_cloud', default: 'phase-21', options: [ { key:'phase-21', label:'AWS' }, { key:'phase-22', label:'Azure' }, { key:'cde-gcp', label:'GCP' } ] } },
    categories: [
      { id: 'foundations', title: 'Foundations', phases: [
        { key:'phase-01', num:1,  name:'Python Programming',  icon:'🐍', days: 14, folder:'phase-01_Python',          authored:14, topics:['Variables','Functions','OOP','File I/O','Exceptions','pytest'] },
        { key:'phase-02', num:2,  name:'SQL',                 icon:'🗃️', days: 12, folder:'phase-02_SQL',             authored:12, topics:['SELECT','JOINs','Aggregations','Subqueries','Window Functions'] },
        { key:'phase-03', num:3,  name:'Linux',               icon:'🖥️', days: 8, folder:'phase-03_Linux',           authored:8,  topics:['CLI','File System','Permissions','Cron','SSH','Bash basics'] },
        { key:'phase-05', num:4,  name:'Shell Scripting',     icon:'📜', days: 6,  folder:'phase-05_Shell_Scripting', authored:6,  topics:['Variables','Loops','Functions','cron jobs','Automation'] },
        { key:'phase-04', num:5,  name:'Git & GitHub',        icon:'🔀', days: 6,  folder:'phase-04_Git',             authored:6,  topics:['Branching','Merge','Pull Requests','CI/CD basics','Git Flow'] }
      ]},
      { id: 'core', title: 'Core Data Skills', phases: [
        { key:'phase-06', num:6,  name:'Python Libraries for Data',    icon:'📊', days: 10, folder:'phase-06_Python_Libraries', authored:10, topics:['NumPy','Pandas','Matplotlib','requests','SQLAlchemy'] },
        { key:'phase-07', num:7,  name:'Data Modeling',                icon:'🏛️', days: 6,  folder:'phase-07_Data_Modeling',    authored:6,  topics:['ER Diagrams','Normalization','Star Schema','Snowflake Schema','Fact/Dim'] },
        { key:'phase-08', num:8, name:'Data Warehousing',             icon:'🏭', days: 7,  folder:'phase-08_Data_Warehousing', authored:7,  topics:['OLAP vs OLTP','ETL vs ELT','Redshift','BigQuery','Snowflake'] },
        { key:'phase-10', num:9, name:'dbt',                             icon:'🧱', days: 6,  folder:'phase-10_dbt',       authored:6, topics:['Models','Tests','Sources','Macros','Docs','Lineage'] },
        { key:'cde-snowflake', num:10, name:'Snowflake',               icon:'❄️', days:7,  folder:'phase-26_Snowflake', authored:7, optional:true, topics:['Virtual Warehouses','Micro-partitions','Time Travel','Snowpipe','Streams & Tasks'] }
      ]},
      { id: 'bigdata', title: 'Big Data and Lakehouse', phases: [
        { key:'phase-11', num:11, name:'Apache Spark', icon:'⚡', days: 9, folder:'phase-11_Spark',      authored:9,  topics:['RDDs','DataFrames','Spark SQL','Catalyst','Optimization'] },
        { key:'phase-12', num:12, name:'PySpark',      icon:'🔬', days: 10, folder:'phase-12_PySpark',    authored:10, topics:['Column Functions','UDFs','Pandas UDFs','Windows','Structured Streaming','Testing'] },
        { key:'phase-09', num:13, name:'Lakehouse & Modern Data Storage', icon:'🏞️', days: 8, folder:'phase-09_Lakehouse', authored:8, topics:['Delta Lake','Iceberg','Hudi','Parquet','Medallion','ACID'] },
        { key:'phase-13', num:14, name:'Databricks',   icon:'🔷', days: 9, folder:'phase-13_Databricks', authored:9,  topics:['Unity Catalog','Jobs','SQL Warehouse','Bundles','Declarative Pipelines','MLflow'] }
      ]},
      { id: 'pipelines', title: 'Pipelines and Streaming', phases: [
        { key:'phase-17', num:15,  name:'Docker',              icon:'🐳', days: 5,  folder:'phase-17_Docker',          authored:5,  topics:['Images','Containers','Dockerfile','Compose','Registry'] },
        { key:'phase-14', num:16, name:'Apache Airflow',                 icon:'🌪️', days: 7, folder:'phase-14_Airflow', authored:7, topics:['DAGs','Operators','Sensors','XComs','Scheduling'] },
        { key:'phase-15', num:17, name:'Apache Kafka',                   icon:'📡', days: 6, folder:'phase-15_Kafka',   authored:6, topics:['Topics','Partitions','Producers','Consumers','Kafka Connect'] },
        { key:'cde-flink', num:18, name:'Stream Processing: Apache Flink', icon:'🌊', days:6, folder:'phase-27_Flink', authored:6, optional:true, topics:['DataStream API','Event Time','Watermarks','State','Flink SQL'] }
      ]},
      { id: 'trust', title: 'Trustworthy Data', phases: [
        { key:'phase-16', num:19, name:'Data Quality & Observability', icon:'✅', days: 8, folder:'phase-16_Data_Quality',     authored:8,  topics:['Great Expectations','Soda Core','Data Contracts','Anomaly Detection','Alerting'] },
        { key:'phase-25', num:20, name:'Data Governance & Cataloging', icon:'🛡️', days: 8, folder:'phase-25_Governance',       authored:8,  topics:['Unity Catalog','Data Lineage','PII Masking','GDPR','Access Control'] }
      ]},
      { id: 'cloud', title: 'Cloud and DataOps', phases: [
        { key:'phase-21', num:21, name:'AWS for Data Engineers',   icon:'🟧', days: 10, folder:'phase-21_AWS',   authored:10, choice:'cloud', topics:['S3','Glue','Redshift','Lambda','Athena','IAM','EMR'] },
        { key:'phase-22', num:22, name:'Azure for Data Engineers', icon:'🟦', days: 10, folder:'phase-22_Azure', authored:10, choice:'cloud', topics:['ADF','ADLS','Synapse','Event Hubs','Functions','Databricks'] },
        { key:'cde-gcp',  num:23, name:'GCP for Data Engineers',   icon:'🟩', days:11, folder:'phase-28_GCP', authored:11, choice:'cloud', topics:['GCS','BigQuery','Dataflow','Pub/Sub','Dataproc','Composer'] },
        { key:'phase-19', num:24, name:'Terraform',                icon:'🔧', days: 6, folder:'phase-19_Terraform', authored:6, topics:['HCL','Providers','State','Modules','Plan/Apply'] },
        { key:'phase-20', num:25, name:'CI/CD for Data Pipelines', icon:'🔄', days: 6, folder:'phase-20_CICD',      authored:6, topics:['GitHub Actions','Azure DevOps','Testing','Deployment','Monitoring'] },
        { key:'phase-18', num:26,  name:'Kubernetes',          icon:'⎈',  days: 8,  folder:'phase-18_Kubernetes',      authored:8, optional:true, topics:['Pods','Deployments','Services','Helm','Operators','Spark on K8s'] }
      ]},
      { id: 'advanced', title: 'Job-Ready', phases: [
        { key:'phase-23', num:27, name:'System Design',       icon:'📐', days: 8, folder:'phase-23_System_Design', authored:8,  topics:['Scalability','Reliability','Batch vs Stream','CAP','Patterns'] },
        { key:'phase-24', num:28, name:'End-to-End Projects', icon:'🚀', days: 18, folder:'phase-24_Projects',      authored:18, topics:['Batch Pipeline','Streaming Pipeline','Data Lake','Dashboard','Portfolio'] }
      ]}
    ]
  },
  {
    id: 'fs-java',
    slug: 'java-full-stack',
    path: 'curricula/full-stack-developer/java-full-stack',
    family: 'fullstack',
    title: 'Java Full Stack',
    courseName: 'Java Full Stack Developer',
    icon: '☕',
    status: 'available',
    sortOrder: 2,
    description: 'Optional DSA, a common web foundation (HTML, CSS, JavaScript, TypeScript), then MS SQL Server, Java and Spring Boot, Angular, DevOps and a Job Portal capstone. 147 core days.',
    categories: [
      { id: 'optional', title: 'Optional: Data Structures and Algorithms', phases: [
        { key:'fs-p00-dsa', num:0, name:'Data Structures and Algorithms (optional)', icon:'🧮', days:72, folder:'phase-00_DSA', authored:72, path:'shared/modules/full-stack', optional:true, topics:['Complexity','Arrays','Hashing','Trees','Graphs','Dynamic Programming'] }
      ]},
      { id: 'foundation', title: 'Common Foundation', phases: [
        { key:'fs-p01-foundation', num:1, name:'Common Foundation', icon:'🌐', days:42, folder:'phase-01_Common_Foundation', authored:42, path:'shared/modules/full-stack', topics:['Git','HTML','CSS','Bootstrap','JavaScript','Regex','TypeScript'] }
      ]},
      { id: 'data', title: 'Data and Server Foundations', phases: [
        { key:'fs-p02-sqlserver', num:2, name:'MS SQL Server', icon:'🗄️', days:20, folder:null, authored:0, path:'shared/modules/full-stack', topics:['T-SQL','Joins','Indexes','Stored Procedures','Transactions'] }
      ]},
      { id: 'backend', title: 'Backend Development', phases: [
        { key:'fs-java-p03-backend', num:3, name:'Java, JVM Runtime and Spring Boot', icon:'☕', days:41, folder:null, authored:0, topics:['Java','Collections','JVM memory','Spring Boot','JPA','Security'] }
      ]},
      { id: 'frontend', title: 'Frontend Framework', phases: [
        { key:'fs-p04-angular', num:4, name:'Angular', icon:'🅰️', days:24, folder:null, authored:0, path:'shared/modules/full-stack', topics:['Components','Signals','RxJS','Routing','Forms','Testing'] }
      ]},
      { id: 'ship', title: 'Integration, DevOps and Capstone', phases: [
        { key:'fs-java-p05-devops', num:5, name:'Integration and DevOps', icon:'🚢', days:8, folder:null, authored:0, topics:['Docker','CI/CD','Cloud deploy','Monitoring'] },
        { key:'fs-java-p06-capstone', num:6, name:'Capstone: Job Portal', icon:'🏁', days:10, folder:null, authored:0, topics:['Requirements','Build','Test','Deploy','Demo'] }
      ]},
      { id: 'career', title: 'Career Preparation', phases: [
        { key:'fs-java-p07-career', num:7, name:'Career Preparation', icon:'🎓', days:2, folder:null, authored:0, topics:['Resume','Portfolio','Mock interviews'] }
      ]}
    ]
  },
  {
    id: 'fs-dotnet',
    slug: 'dotnet-full-stack',
    path: 'curricula/full-stack-developer/dotnet-full-stack',
    family: 'fullstack',
    title: '.NET Full Stack',
    courseName: '.NET Full Stack Developer',
    icon: '🟪',
    status: 'available',
    sortOrder: 3,
    description: 'Optional DSA, a common web foundation (HTML, CSS, JavaScript, TypeScript), then MS SQL Server, C# and ASP.NET Core, Angular, DevOps and an LMS capstone. 147 core days.',
    categories: [
      { id: 'optional', title: 'Optional: Data Structures and Algorithms', phases: [
        { key:'fs-p00-dsa', num:0, name:'Data Structures and Algorithms (optional)', icon:'🧮', days:72, folder:'phase-00_DSA', authored:72, path:'shared/modules/full-stack', optional:true, topics:['Complexity','Arrays','Hashing','Trees','Graphs','Dynamic Programming'] }
      ]},
      { id: 'foundation', title: 'Common Foundation', phases: [
        { key:'fs-p01-foundation', num:1, name:'Common Foundation', icon:'🌐', days:42, folder:'phase-01_Common_Foundation', authored:42, path:'shared/modules/full-stack', topics:['Git','HTML','CSS','Bootstrap','JavaScript','Regex','TypeScript'] }
      ]},
      { id: 'data', title: 'Data and Server Foundations', phases: [
        { key:'fs-p02-sqlserver', num:2, name:'MS SQL Server', icon:'🗄️', days:20, folder:null, authored:0, path:'shared/modules/full-stack', topics:['T-SQL','Joins','Indexes','Stored Procedures','Transactions'] }
      ]},
      { id: 'backend', title: 'Backend Development', phases: [
        { key:'fs-dotnet-p03-backend', num:3, name:'C#, .NET Runtime and ASP.NET Core', icon:'🟪', days:41, folder:null, authored:0, topics:['C#','LINQ','CLR memory','ASP.NET Core','EF Core','Identity'] }
      ]},
      { id: 'frontend', title: 'Frontend Framework', phases: [
        { key:'fs-p04-angular', num:4, name:'Angular', icon:'🅰️', days:24, folder:null, authored:0, path:'shared/modules/full-stack', topics:['Components','Signals','RxJS','Routing','Forms','Testing'] }
      ]},
      { id: 'ship', title: 'Integration, DevOps and Capstone', phases: [
        { key:'fs-dotnet-p05-devops', num:5, name:'Integration and DevOps', icon:'🚢', days:8, folder:null, authored:0, topics:['Docker','CI/CD','Cloud deploy','Monitoring'] },
        { key:'fs-dotnet-p06-capstone', num:6, name:'Capstone: Learning Management System', icon:'🏁', days:10, folder:null, authored:0, topics:['Requirements','Build','Test','Deploy','Demo'] }
      ]},
      { id: 'career', title: 'Career Preparation', phases: [
        { key:'fs-dotnet-p07-career', num:7, name:'Career Preparation', icon:'🎓', days:2, folder:null, authored:0, topics:['Resume','Portfolio','Mock interviews'] }
      ]}
    ]
  },
  {
    id: 'fs-mern',
    slug: 'mern-stack',
    path: 'curricula/full-stack-developer/mern-stack',
    family: 'fullstack',
    title: 'MERN Stack',
    courseName: 'MERN Stack Developer',
    icon: '🟩',
    status: 'available',
    sortOrder: 4,
    description: 'Optional DSA, a common web foundation (HTML, CSS, JavaScript, TypeScript), then Node.js, Express, MongoDB and SQL essentials, React (Next.js optional), DevOps and a real-time capstone. 127 core days.',
    categories: [
      { id: 'optional', title: 'Optional: Data Structures and Algorithms', phases: [
        { key:'fs-p00-dsa', num:0, name:'Data Structures and Algorithms (optional)', icon:'🧮', days:72, folder:'phase-00_DSA', authored:72, path:'shared/modules/full-stack', optional:true, topics:['Complexity','Arrays','Hashing','Trees','Graphs','Dynamic Programming'] }
      ]},
      { id: 'foundation', title: 'Common Foundation', phases: [
        { key:'fs-p01-foundation', num:1, name:'Common Foundation', icon:'🌐', days:42, folder:'phase-01_Common_Foundation', authored:42, path:'shared/modules/full-stack', topics:['Git','HTML','CSS','Bootstrap','JavaScript','Regex','TypeScript'] }
      ]},
      { id: 'data', title: 'Data and Server Foundations', phases: [
        { key:'fs-mern-p02-node', num:2, name:'Node.js, Express, MongoDB and SQL Essentials', icon:'🟩', days:23, folder:null, authored:0, topics:['Node.js','npm','Express','MongoDB','SQL essentials'] }
      ]},
      { id: 'backend', title: 'Backend Development', phases: [
        { key:'fs-mern-p03-backend', num:3, name:'Express and MongoDB Backend', icon:'🛠️', days:13, folder:null, authored:0, topics:['REST APIs','Mongoose','Auth','Validation','Testing'] }
      ]},
      { id: 'frontend', title: 'Frontend Framework', phases: [
        { key:'fs-mern-p04-react', num:4, name:'React (Next.js optional)', icon:'⚛️', days:29, folder:null, authored:0, topics:['Components','Hooks','Router','State','Next.js'] }
      ]},
      { id: 'ship', title: 'Integration, DevOps and Capstone', phases: [
        { key:'fs-mern-p05-devops', num:5, name:'Integration and DevOps', icon:'🚢', days:8, folder:null, authored:0, topics:['Docker','CI/CD','Cloud deploy','Monitoring'] },
        { key:'fs-mern-p06-capstone', num:6, name:'Capstone: Job Portal / Task Board', icon:'🏁', days:10, folder:null, authored:0, topics:['Requirements','Build','Test','Deploy','Demo'] }
      ]},
      { id: 'career', title: 'Career Preparation', phases: [
        { key:'fs-mern-p07-career', num:7, name:'Career Preparation', icon:'🎓', days:2, folder:null, authored:0, topics:['Resume','Portfolio','Mock interviews'] }
      ]}
    ]
  },
  {
    id: 'cyber',
    slug: 'cybersecurity',
    path: 'curricula/cybersecurity',
    title: 'Cybersecurity',
    courseName: 'Cybersecurity',
    icon: '🔐',
    status: 'planned',
    sortOrder: 5,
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
  phaseByFolder(folder, preferCid) {
    folder = String(folder || '').split('/').pop();
    // Shared phases (rule of two) appear in several tracks: prefer the learner's track.
    const pref = preferCid && this.curriculum(preferCid);
    if (pref) { const hit = this.phases(pref.id).find(x => x.folder === folder); if (hit) return hit; }
    for (const c of window.WL_CURRICULA) {
      const p = this.phases(c.id).find(x => x.folder === folder);
      if (p) return p;
    }
    return null;
  },
  // Folder of a phase relative to the site root, e.g. 'curricula/cloud-data-engineer/phase-01_Python'.
  phaseDir(p) {
    const c = p && this.curriculum(p.curriculumId);
    const base = (p && p.path) || (c && c.path) || '';
    return (base ? base + '/' : '') + p.folder;
  },
  folderPath(folder) {
    const p = this.phaseByFolder(folder);
    return p ? this.phaseDir(p) : folder;
  },
  // '../' steps from a lesson page back to the site root (track path depth + phase folder).
  rootFromPhase(p) {
    const c = p && this.curriculum(p.curriculumId);
    const base = (p && p.path) || (c && c.path) || '';
    return '../'.repeat((base ? base.split('/').length : 0) + 1);
  },
  totalDays(cid) { return this.phases(cid).reduce((s, p) => s + p.days, 0); },
  // Core path and electives (Course_Authoring_Skills.md Section 11.7).
  choice(cid, name) {
    const c = this.curriculum(cid); const g = c && c.choices && c.choices[name]; if (!g) return null;
    let v = null; try { v = JSON.parse(localStorage.getItem(g.storeKey)); } catch (e) { v = null; }
    return g.options.some(o => o.key === v) ? v : g.default;
  },
  setChoice(cid, name, key) {
    const c = this.curriculum(cid); const g = c && c.choices && c.choices[name];
    if (!g || !g.options.some(o => o.key === key)) return;
    try { localStorage.setItem(g.storeKey, JSON.stringify(key)); } catch (e) { /* storage unavailable */ }
  },
  isCore(p) {
    if (!p) return false;
    if (p.choice) return this.choice(p.curriculumId, p.choice) === p.key;
    return !p.optional;
  },
  hasElectives(cid) { return this.phases(cid).some(p => p.optional || p.choice); },
  corePhases(cid) { return this.phases(cid).filter(p => this.isCore(p)); },
  coreDays(cid) { return this.corePhases(cid).reduce((s, p) => s + p.days, 0); },
  neighbours(cid, key) {
    const all = this.phases(cid); const i = all.findIndex(p => p.key === key);
    // On the core path, previous/next skip electives; from an elective, follow roadmap order.
    const onCore = i >= 0 && this.isCore(all[i]);
    const list = onCore ? all.filter(p => this.isCore(p)) : all;
    const j = list.findIndex(p => p.key === key);
    return { prev: j > 0 ? list[j - 1] : null, next: j >= 0 && j < list.length - 1 ? list[j + 1] : null, index: i, count: all.length };
  }
};
