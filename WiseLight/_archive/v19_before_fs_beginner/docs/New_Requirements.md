# Requirements: Multi-Curriculum Technical Learning Platform

**Status:** Current design baseline / requirements draft  
**Owner:** Chaithanya S  
**Purpose:** A free-for-life, beginner-friendly technical education website that helps aspiring software engineers build practical, career-relevant skills.

## 1. Product Vision and Scope

Build **one reusable learning platform** with multiple independent career-oriented curricula, rather than separate websites for each subject. Learners should be able to explore a curriculum, follow its phases and daily lessons, practice, assess themselves, and track progress without a cluttered interface.

### 1.1 Confirmed curricula

1. **Cloud Data Engineer**: detailed phase sequence defined below.
2. **Full Stack Developer**: separate curriculum; phases, duration, and syllabus **to be designed**.
3. **Cybersecurity**: separate curriculum; phases, duration, and syllabus **to be designed**.

The platform must support adding curricula in the future (e.g., AI/ML, DevOps, Cloud Architecture) without redesigning the website.

### 1.2 Audience and principles

- Beginners and aspiring software engineers, including learners without access to structured guidance.
- **Free lifetime access** to learning content.
- Clear, progressive explanations; examples, practice, and review should reinforce concepts.
- Lightweight, responsive, accessible interface with minimal navigation overhead.
- Preserve educational depth when consolidating sections; **do not delete existing lessons, explanations, examples, or exercises just to reduce tabs**.

## 2. Information Architecture and Navigation

**Home → Explore Curricula → Curriculum Overview/Roadmap → Phase → Daily Lesson**

- Home: platform mission, available curricula, and entry points to continue learning.
- Explore Curricula: cards for each curriculum, with brief descriptions and an indication of which syllabi are available.
- Curriculum Overview: ordered categories, phases, durations, overall progress, and phase navigation.
- Phase Overview: day list, learning outcomes, and progress.
- Daily Lesson: one consistent five-tab layout across all curricula and days.
- Navigation: breadcrumbs, previous/next day, easy return to roadmap, and a visible completion control.
- Track progress **independently per curriculum**, and within each curriculum by phase and day.

## 3. Standard Daily Lesson Experience

Replace the original **14 separate sections/tabs** (Objectives, Theory, Visual, Code, Practice, Assignments, Quiz, Answers, Interview, Mistakes, Summary, Cheat Sheet, Flashcards, Resources) with **five top-level tabs**:

| Tab | Consolidates | Required behavior |
|---|---|---|
| **1. Learn** | Objectives, Theory, Visual, Code | Objectives followed by beginner-friendly concepts, diagrams/visuals, and worked code examples; optional expandable deeper explanations. |
| **2. Practice** | Practice, Assignments, Mistakes | Hands-on exercises and assignments; hints, common pitfalls, and expandable solutions. |
| **3. Test Yourself** | Quiz, Answers, Interview | Interactive questions with selectable options, submission, feedback, explanations, score, retry, and interview-style questions. **No separate Answers tab.** |
| **4. Quick Revision** | Summary, Cheat Sheet, Flashcards | Concise takeaways, searchable cheat sheet, and interactive flip cards. |
| **5. Resources** | Resources | Curated official documentation, relevant videos, and optional further reading. |

### 3.1 Interaction rules

- Reveal correct answers and explanations **after question submission**, not in a separate page/tab.
- Provide an overall quiz score and a retry path; distinguish unanswered, correct, and incorrect questions.
- Use **progressive disclosure**: essential material first, optional advanced detail in expand/collapse sections.
- Keep a visible day/section progress indicator and a **Mark as Complete** action.
- Support keyboard interaction, clear focus indicators, readable contrast, and mobile-friendly controls.
- Preserve context when switching tabs; do not unexpectedly erase quiz answers or exercise state.
- Daily lesson header should identify curriculum, phase, day, title, estimated duration, level, and learning objectives where available.
- Apply the same structure across all curricula while allowing content types to vary by subject (e.g., terminal exercises, coding challenges, security labs).

### 3.2 Content quality acceptance criteria

- All content from the original 14-section lesson structure is mapped into the five-tab model, with nothing silently dropped.
- A learner can attempt and review a quiz without visiting another tab to see answers.
- Practice exercises have discoverable hints and solutions without immediately spoiling the task.
- A lesson remains usable at mobile width and is navigable with keyboard alone.
- Progress updates accurately reflect completion and remain separate for each curriculum.

## 4. Curriculum 1: Cloud Data Engineer

**Course display name:** Cloud Data Engineering: Zero to Hero (proposed); curriculum label **Cloud Data Engineer**.  
**Order:** The sequence below is the user's preferred order. Preserve it unless explicitly revised.  
**Scope:** 8 categories, 28 phases, **258 planned learning days**.

| Phase | Category | Subject | Days |
|---:|---|---|---:|
| 1 | Foundations | Python Programming | 15 |
| 2 | Foundations | SQL | 13 |
| 3 | Foundations | Linux | 10 |
| 4 | Foundations | Git & GitHub | 7 |
| 5 | Foundations | Shell Scripting | 4 |
| 6 | Foundations | Docker | 6 |
| 7 | Foundations | Kubernetes | 7 |
| 8 | Core Data Skills | Python Libraries for Data | 14 |
| 9 | Core Data Skills | Data Modeling | 7 |
| 10 | Core Data Skills | Data Warehousing | 8 |
| 11 | Core Data Skills | Snowflake | 7 |
| 12 | Core Data Skills | Data Quality & Observability | 10 |
| 13 | Core Data Skills | Data Governance & Cataloging | 10 |
| 14 | Modern Data Stack | Lakehouse & Modern Data Storage | 10 |
| 15 | Modern Data Stack | dbt | 7 |
| 16 | Big Data Processing | Apache Spark | 10 |
| 17 | Big Data Processing | PySpark | 11 |
| 18 | Big Data Processing | Databricks | 10 |
| 19 | Pipelines and Streaming | Apache Airflow | 8 |
| 20 | Pipelines and Streaming | Apache Kafka | 7 |
| 21 | Pipelines and Streaming | Stream Processing: Apache Flink | 6 |
| 22 | DataOps and Infrastructure | Terraform | 4 |
| 23 | DataOps and Infrastructure | CI/CD for Data Pipelines | 5 |
| 24 | Cloud Platforms | AWS for Data Engineers | 11 |
| 25 | Cloud Platforms | Azure for Data Engineers | 11 |
| 26 | Cloud Platforms | GCP for Data Engineers | 11 |
| 27 | Advanced | System Design | 10 |
| 28 | Advanced | End-to-End Projects | 19 |

**Sequence note:** Docker and Kubernetes were intentionally listed under Foundations in the preferred sequence. A suggestion to move Kubernetes to DataOps was made, but **no change was approved**; retain the listed order.

**Existing implementation context:** An earlier version of the site used 25 phases / 210 days and had day pages with 14 lesson tabs. This document supersedes that curriculum count and specifies a five-tab presentation; it does **not** imply that all new course content is already authored.

## 5. Curricula 2 and 3

### Full Stack Developer
- Independent roadmap, phases, daily lessons, quizzes, assignments, projects, and progress.
- Exact technology stack, sequence, and duration: **TBD**.

### Cybersecurity
- Independent roadmap, phases, daily lessons, quizzes, practical exercises/labs, and progress.
- Exact specializations, lab environment, sequence, and duration: **TBD**.
- Practical labs should be framed around authorized, safe learning environments.

Both curricula must reuse the same platform components and five-tab daily lesson UX, without forcing identical subject matter.

## 6. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Display all available curricula and let learners choose one. | Must |
| FR-02 | Show a curriculum roadmap grouped by category and ordered phase. | Must |
| FR-03 | Show daily lessons within each phase, including day number and title. | Must |
| FR-04 | Use the standard five-tab daily lesson UI. | Must |
| FR-05 | Render rich educational content including formatted text, code, diagrams, and examples. | Must |
| FR-06 | Provide exercises, hints, assignments, and expandable solutions. | Must |
| FR-07 | Support interactive quizzes with answer submission, feedback, explanation, score, and retry. | Must |
| FR-08 | Provide interview questions, summaries, cheat sheets, and flashcards. | Must |
| FR-09 | Offer resource links and optional external learning material. | Must |
| FR-10 | Let learners mark days complete and view day/phase/curriculum progress separately. | Must |
| FR-11 | Support previous/next lesson and roadmap navigation. | Must |
| FR-12 | Support new curricula without duplicating UI code. | Must |
| FR-13 | Save learner progress between visits; storage/sync implementation to be decided. | Must |
| FR-14 | Search within a lesson cheat sheet. | Should |
| FR-15 | Allow optional advanced material to expand/collapse. | Must |
| FR-16 | Offer a light/dark theme if retained from the existing site. | Should |

## 7. Suggested Content Model (Implementation Proposal)

Keep **curriculum content separate from presentation** so the same components can render every subject.

- `Curriculum`: id, slug, title, description, status, sortOrder.
- `Category`: id, curriculumId, title, sortOrder.
- `Phase`: id, categoryId, title, durationDays, sortOrder.
- `Lesson`: id, phaseId, dayNumber, title, summary, estimatedMinutes, difficulty, objectives.
- `LessonSection`: lessonId, sectionType (`learn`, `practice`, `test`, `revision`, `resources`), ordered content blocks.
- `Question`: id, lessonId, type, prompt, choices, correctAnswer, explanation.
- `Exercise`: id, lessonId, instructions, hint, solution, difficulty.
- `Resource`: id, lessonId, title, url, type.
- `LearnerProgress`: learnerId, curriculumId, lessonId, completionStatus, completedAt.
- `QuizAttempt`: learnerId, lessonId, responses, score, attemptedAt.

These are **proposed logical entities**, not a finalized database schema. An MVP may store authored lessons as Markdown/JSON and progress locally; authenticated cross-device sync and a backend can be added when requirements are decided.

## 8. Nonfunctional Requirements

- **Performance:** lightweight pages, lazy-load large visuals or nonactive lesson sections, avoid unnecessary libraries.
- **Responsive UX:** usable on desktop, tablet, and phone; avoid horizontal overflow.
- **Accessibility:** semantic headings, labeled controls, keyboard support, visible focus, accessible quiz feedback.
- **Maintainability:** reusable components, data-driven roadmap and lesson templates, consistent content schema.
- **Reliability:** prevent accidental loss of active exercise/quiz state and avoid corrupt progress updates.
- **Security/privacy:** if accounts are introduced, protect learner records and avoid exposing answer keys or personal data unnecessarily.
- **Cost/access:** learning content remains free for life; hosting and infrastructure choices must support that goal.

## 9. Implementation Priorities

1. **Normalize the Cloud Data Engineer roadmap** to the specified 28 phases and ordered durations.
2. **Refactor the existing daily lesson template** from 14 tabs into the reusable five-tab design.
3. Migrate current lesson content with a section-by-section mapping and verify no material is lost.
4. Implement interactive quiz, hints/solutions, flashcards, and progress behavior.
5. Introduce curriculum selection and independent progress namespaces.
6. Define and author the Full Stack Developer and Cybersecurity roadmaps separately.
7. Validate the complete experience on mobile, desktop, and keyboard navigation.

## 10. Open Decisions (Not Yet Confirmed)

- Final platform/brand name and domain.
- Whether the platform is website-only initially or also ships as a mobile app.
- Authentication vs anonymous/local progress, and cross-device synchronization.
- Hosting, backend, database, authoring/CMS, and deployment architecture.
- Detailed phase/day syllabi for Full Stack Developer and Cybersecurity.
- Whether lessons require an embedded code runner or link to external sandboxes.
- Rules for quiz pass thresholds, certificates, badges, or assessment retakes.
- Content authoring, editorial review, updates, and licensing for external resources.

## 11. Definition of Done for the Current Design

The design is ready for implementation when a learner can select any defined curriculum, browse its roadmap, open a daily lesson with exactly five primary tabs, learn/practice/test/revise/access resources, and see independent completion progress. The Cloud Data Engineer roadmap must match the 28 phases and their durations above. Undefined curricula may be clearly labeled as planned until their content is authored.
