# Design judgement — three AI-generated variants
All three variants were generated for the same student journey, with the same content, sample records and interactive actions. The comparison is based on usability, not color preference. Open `prototype/index.html?variant=a`, `?variant=b`, or `?variant=c` (or use the footer links). A is the default.

- A — task-first: prominent report button, compact status metrics, scannable request list.
- B — card-first: larger issue cards and blue palette, more spacing; two-column cards on desktop, one on mobile.
- C — minimal list: warm palette, no status summary, understated report button and editorial list.

## Heuristic scoring (AI inspection, not a peer/user test)
1 = weak, 3 = adequate, 5 = strong. Equal weighting; evidence: screenshots and interactive browser checks. Scores are qualitative judgments, not measured user success.

| Nielsen heuristic | A | B | C | Evidence / rationale |
|---|---:|---:|---:|---|
| Visibility of system status | 5 | 4 | 3 | A shows aggregate counts and per-request status; B cards require more scrolling; C omits totals. |
| Match with real world | 5 | 5 | 5 | All use familiar maintenance language. |
| User control and freedom | 4 | 4 | 4 | All provide back/cancel and search/filter; form drafts are not persisted. |
| Consistency and standards | 5 | 4 | 4 | A keeps controls and list alignment consistent; B rearranges cards; C weakens primary action hierarchy. |
| Error prevention | 4 | 4 | 4 | Required fields, character limits and clear emergency note. |
| Recognition rather than recall | 5 | 4 | 3 | A displays status overview and each category; C requires scanning the list. |
| Flexibility and efficiency | 5 | 4 | 4 | A compact list supports quick scanning and filtering. |
| Aesthetic and minimalist design | 4 | 3 | 5 | C is least dense; B uses more card space. |
| Recover from errors | 4 | 4 | 4 | Specific field error and focus; empty-search recovery improved below. |
| Help and documentation | 3 | 3 | 3 | Short form guidance, but no full help center. |
| **Total / 50** | **44** | **39** | **39** | A chosen for status visibility and efficient scanning, not aesthetics. |

![A](screenshots/variant-a.png) ![B](screenshots/variant-b.png) ![C](screenshots/variant-c.png)

## AI critique, ranked by impact (not peer critique)
1. High: empty search results tell users to clear filters but originally provided no reset control. This forces manual recovery and can hide a newly resolved request. Fixed: added a visible “Clear search and filters” button that resets both controls and focuses the search field. Browser regression check passes.
2. Medium: changing view mid-form can discard unsubmitted text. Deferred; handle with a confirmation or draft in Ticket 4.
3. Low: status history lacks actual timestamps for simulated updates. Deferred to API integration in Ticket 3.

## Actual peer critique — must complete before submitting
Ask a classmate to open the prototype on a phone, submit a maintenance issue without assistance, find it, and explain the current status. Ask what was hardest and what they would change. Record their actual comments below; do not use AI feedback as a peer substitute.

- Reviewer / date: [pending]
- Device and task: [pending]
- Actual feedback: [pending]
- Ranked defects (severity and reason): [pending]
- Highest-ranked defect fixed, file/commit and before/after evidence: [pending]
- Retest with reviewer: [pending]

If the reviewer identifies the already-fixed empty state, show the original issue and fix, ask them to validate; otherwise implement their actual top defect and document it.

## Phone verification
Automated Chromium viewport checks at 320, 390, 768 and 1280 pixels passed for A; all three variants checked at 390 pixels. Core form, confirmation, tracking, staff transitions, empty states and filter reset passed. Browser harness inlines the original assets because local navigation is blocked in this environment. Physical phone verification and peer feedback remain pending.
