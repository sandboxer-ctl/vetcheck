# fetchvet veterinary EMR research and architecture direction

Research date: 2026-12-24

## Product direction

fetchvet should be designed first for urgent-care, emergency, and specialty workflows. The client-facing intake remains quick and phone-first. The staff-facing admin workspace becomes the clinical command center: a patient-centred record that connects triage, orders, scheduled care, administrations, monitoring, diagnostics, procedures, handoffs, and discharge.

The core rule is **enter clinical work once, then let it flow to every view that needs it**. A medication or procedure order should not be retyped separately into a chart, treatment sheet, task list, and invoice.

## What the market research shows

### Instinct EMR / Treatment Plan

Instinct describes digital treatment sheets as real-time workflows for treatments, medications, vitals, tasks, and patient status. Its published feature set also includes reusable treatment groups, real-time patient boards, charge capture, medication guardrails, and linked anesthesia sheets. Its EMR feature comparison describes 24-hour treatment views, vitals tracking, anesthesia mode, task lists, rapid patient registration, and hospital-wide communications.

Sources:
- https://instinct.vet/products/instinct-treatment-plan/
- https://instinct.vet/products/compare/emr-vs-treatment-plan/
- https://instinct.vet/products/instinct-emr/

### ezyVet / Vet Radar

ezyVet's emergency and specialty workflow materials emphasize continuity from triage and stabilization through ICU, surgery, consults, transfer, and discharge. Its Vet Radar documentation describes patient sheets, whiteboards, treatment templates, emergency drug calculations, anesthesia charts, and synchronization of clinical care with invoices.

Sources:
- https://www.ezyvet.com/solutions/specialty
- https://www.ezyvet.com/integrations/vet-radar
- https://docs.ezyvet.com/en/browse-documentation/vet-radar/getting-started/about-vet-radar

### Digitail

Digitail's help centre describes interactive in-practice workflow demos for urgent care, hospitalization, routine procedures, SOAP records, treatment plans, and discharge. This is useful for checking the complete patient journey rather than evaluating isolated screens.

Sources:
- https://help.digitail.io/en/articles/12812966-watch-interactive-demos-of-in-practice-workflows
- https://www.youtube.com/watch?v=_fdzhFoShQo

### Shepherd

Shepherd's overview materials focus on the patient journey from check-in through charting, charges, and checkout, with real-time team coordination and secure cloud records.

Sources:
- https://www.shepherd.vet/schedule-a-demo
- https://vimeo.com/1151014009

### Video review note

Search surfaced the Instinct EMR demo (https://www.youtube.com/watch?v=rwJOMHvM07Y), Digitail overview (https://www.youtube.com/watch?v=_fdzhFoShQo), and DoorDash's native mobile design-system talk (https://www.youtube.com/watch?v=jgueTz72ZMQ). The research browser could retrieve video titles and descriptions but could not play the YouTube player itself, so this document does not claim frame-by-frame viewing. The linked videos are useful follow-up viewing references.

## DoorDash engineering lessons worth borrowing

DoorDash's engineering writing describes Prism, a shared design language with reusable buttons, navigation, dialogs, typography, and centralized theming. The practical lesson for fetchvet is to build a small, consistent component system instead of re-implementing each control and interaction separately.

A DoorDash engineering article on its complex item modal also emphasizes separating business logic from display logic and making the state transitions independently testable. That maps well to medication order entry, treatment schedules, dynamic forms, and confirmation workflows.

Sources:
- https://careersatdoordash.com/blog/design-language-system-theming/
- https://careersatdoordash.com/blog/managing-react-state-using-the-class-pattern/

## Clinical workflow blueprint

1. **Whiteboard / patient flow**
   - Arrival and triage state, acuity, presenting concern, location, assigned DVM, care team, code status, isolation/safety alerts, and next due task.
   - Quick filters for waiting, active ER, hospitalized, ICU, surgery, ready for discharge, and transferred.
   - A patient can move between locations and services without creating a duplicate encounter.

2. **Patient chart**
   - Longitudinal patient identity and history, separate from each visit/encounter.
   - Encounter-specific triage, presenting complaint, allergies/adverse reactions, problem list, SOAP notes, physical examination, diagnoses, estimates, and client communications.
   - Vitals stored as timestamped observations so trends can be graphed and reviewed.

3. **Order composer**
   - Distinct order types: medications, fluids/CRIs, diagnostics, imaging, procedures, nursing care, monitoring, diet, and rechecks.
   - Capture intended dose/units, route, frequency, start/stop conditions, ordering clinician, priority, and instructions as appropriate to the order type.
   - Orders have a lifecycle (draft, ordered, scheduled, due, completed/administered, held, cancelled, or not given) and preserve who changed what and when.

4. **Treatment sheet**
   - A rolling 24-hour view generated from active orders and schedules, not a second manually maintained copy of the plan.
   - Time columns, due/overdue/completed states, assigned staff, administration details, notes, and exception reasons.
   - Reusable, clinic-configurable treatment groups; every applied template remains editable and auditable.

5. **Anesthesia and procedures**
   - A linked anesthesia sheet for each procedure with time-stamped vitals, anesthetic events, medications, airway/monitoring details, and recovery documentation.
   - Keep the anesthesia record attached to the same patient and encounter.

6. **Diagnostics and results**
   - Orders, collection/performing status, results, imaging reports, and attachments remain in the encounter.
   - Result review and acknowledgement are explicit tasks; do not silently treat a returned result as reviewed.

7. **Tasks, handoffs, and discharge**
   - Assignable tasks with due times, completion timestamps, staff attribution, and escalation/overdue states.
   - Shift handoff summary generated from the current chart, active orders, due/overdue work, pending results, and open problems.
   - Discharge summary, medication instructions, recheck plan, and transfer documentation generated from reviewed encounter data.

8. **Billing and inventory**
   - Capture billable items from actual care events and completed procedures, with reconciliation for ordered-but-not-given or administered-but-not-charged cases.
   - Inventory and controlled-drug workflows need dedicated permissions and audit trails.

## Data and safety rules

- Keep **patient**, **encounter**, **order**, **scheduled task**, and **administration/observation event** as separate concepts.
- An order is an instruction; an administration is evidence of what was actually done. Never overwrite the order to imply an administration happened.
- Preserve an append-only audit trail for clinically meaningful changes, signatures, and corrections.
- Scope every record to a clinic and enforce staff authorization on the server, not only in the interface.
- Record weight with its measurement time and units. Medication calculations must use the current, verified patient context and a trusted, maintained drug reference. Do not invent dose recommendations or silently auto-prescribe.
- Alerts should be explainable and configurable by clinic policy. A warning must not silently change an order.
- Keep automation reviewable: suggestions and generated notes require clinician confirmation before becoming part of the signed medical record.
- Build idempotent writes, conflict handling, backups, retention, and recovery tests before production clinical use.

## Current codebase assessment

The current prototype has public client intake, D1-backed check-in persistence, a staff whiteboard, clinic setup, and password-protected staff sessions. The UI logic is concentrated in a large vanilla JavaScript file, and the current D1 schema is centred on check-ins and staff authentication. The current staff interface has location and care-team inputs, but it does not yet have persisted clinical orders, observations/vitals, SOAP notes, diagnostic results, anesthesia records, or treatment sheets.

That means the next major engineering step should not be a collection of empty tabs. It should be a persisted **encounter + clinical event model**, followed by one complete vertical slice: open a checked-in patient, create a triage/encounter record, add a clinician-entered order, schedule it on a treatment sheet, record the actual administration, and verify that the chart and whiteboard reflect the same source data.

## Implementation sequence

1. Finish the two-choice home screen and secure admin entry.
2. Normalize check-ins into patient and encounter records without losing existing intake history.
3. Build triage, patient chart, and timestamped vitals.
4. Build order entry and the 24-hour treatment sheet with administration events.
5. Add diagnostics, anesthesia, tasks, handoffs, and discharge.
6. Add clinic templates, staff permissions, billing/inventory connections, and reporting.
7. Complete clinical safety review, privacy/security review, backup/recovery testing, and production deployment hardening.

The UI and data model should be validated with ER clinicians and technicians at each stage. Competitor features are references for workflow coverage, not a substitute for fetchvet's own clinical requirements.
