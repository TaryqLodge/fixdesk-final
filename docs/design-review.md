# Fixdesk: three-variant heuristic evaluation

## Method and limits

This is an **AI-authored heuristic inspection**, not a peer critique or a user study. Scores reflect the implemented layouts and shared behavior, not measured task-completion times. Actual peer feedback remains pending in `peer-review.md`.

Scale: **1** major usability problems; **2** substantial friction; **3** adequate with limitations; **4** strong with small limitations; **5** excellent support for this prototype's tasks. Maximum 50.

All layouts use the exact same records, role scope, forms, persistence, status rules, search and filters. Top-level links `?variant=a`, `?variant=b`, `?variant=c` select layouts; navigation preserves the variant in the hash route.

- **A — Task-first:** four interactive status counts and a compact request table; stacked rows on phones.
- **B — Card-first:** welcoming report action and individual issue cards, including description and stage progress.
- **C — Minimal list-first:** narrow, divided list with essential issue metadata and a report action.

The seeded student has one request; staff have 50 residence-scoped requests. This makes high-volume scanning important even though the initial student screen is sparse. No fixture records were invented just to make screenshots fuller.

## Nielsen's ten heuristics

| Heuristic | A | B | C |
|---|---|---|---|
| 1. Visibility of system status | **5** — Interactive counts show workload and each row labels its status; history and confirmation provide feedback. | **4** — Each card shows status and progress, but there is no aggregate status breakdown. | **3** — Each row names its status, but users must inspect the list to judge workload. |
| 2. Match with the real world | **5** — “Report an issue,” familiar categories and plain-language stages match accommodation tasks. | **5** — The same language plus individual descriptions makes issues easy to recognize. | **4** — Familiar wording remains, but missing description previews reduce context. |
| 3. User control and freedom | **4** — Cancel, back navigation, filters and role switching are explicit; intentionally irreversible stages cannot be undone. | **4** — Shares the same escape paths and filter controls; likewise lacks status undo by design. | **4** — Simple back/report paths and filters; the same deliberate restriction on status reversal. |
| 4. Consistency and standards | **5** — Repeated table columns, labels, badges and controls support predictable scanning. | **4** — Cards are consistent, but vertical placement makes cross-request comparison less direct. | **5** — Repeated divided rows and standard controls are highly predictable. |
| 5. Error prevention | **4** — Required-field checks, residence scoping and next-stage-only changes prevent common mistakes; staff advances have no confirmation step. | **4** — Shares the same validation and rules; its advance action also takes effect immediately. | **4** — Shares the same rules and limitations; fewer elements do not add new safeguards. |
| 6. Recognition rather than recall | **5** — Status counts, persistent labels and aligned request metadata are visible together. | **5** — Description excerpts and a progress indicator provide strong per-request context without opening details. | **3** — Essential metadata is visible, but descriptions and the complete ID require opening details. |
| 7. Flexibility and efficiency | **5** — Counts act as shortcuts, with search, category and status filters plus compact staff actions for 50 requests. | **3** — Identical filters work, but a 50-card staff queue requires more scrolling and comparison effort. | **4** — Dense rows scan quickly and filters remain, but there are no summary shortcuts. |
| 8. Aesthetic and minimalist design | **4** — Restrained colors and compact rows, though summary tiles add space for a student with one issue. | **4** — Friendly hierarchy and useful previews, but repeated cards/progress bars consume more space. | **5** — Few distractions and clear hierarchy best serve quick single-list reading. |
| 9. Recognize, diagnose and recover from errors | **4** — Inline form errors and explicit storage recovery avoid false success; corrupt-data reset is destructive and needs care. | **4** — Uses the same inline and storage error handling, with the same recovery limitation. | **4** — Uses the same shared error handling; minimalist presentation does not improve recovery. |
| 10. Help and documentation | **3** — Demo disclosure, room context and local-only footer explain limits; no dedicated in-app help is provided. | **3** — Friendly introduction helps orientation, but does not replace task-specific help. | **3** — Demo/local-only explanations remain; sparse content gives little extra guidance. |
| **Total / 50** | **44** | **40** | **39** |

## Selection

**Select Variant A as the default (44/50).** It combines aggregate status visibility, recognizable metadata and efficient filtering. This is particularly useful for staff managing 50 issues per residence. The choice is based on task support rather than preferred appearance.

B is useful when understanding an individual issue matters more than comparing a queue. C is efficient for a small, familiar request list, but hides context and gives less support for workload assessment. A's strengths remain useful as a student's request list grows.

## Actual visual checks

The running app was captured at **1440px desktop (A), 768px (A), 390px (B) and 320px (C)**. Those captured initial dashboards loaded without visible overflow or application errors. This is a representative viewport check, not proof of every screen/variant/width combination or an interactive accessibility audit.

## Remaining usability evidence

Obtain a real review using `peer-review.md`, rank observed defects, implement the highest-priority fix and record its retest. Do not treat these inspection scores as user-study results.
