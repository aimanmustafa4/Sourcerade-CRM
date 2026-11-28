**UPDATE — 26 Nov 2026:** Deadline CONFIRMED by Shahzad Farooq: Sunday, 6 December 2026. Email confirmed: aimenmustafa1828630@gmail.com is Aiman Mustafa. This replaces the TBD deadline in this PRD.

# PRD — Sourcerade CRM (Standalone)

ThinkCode Intern Project • Strict Scope • Full Scope CRM

| Field | Detail |
|---|---|
| Project | Standalone Sourcerade CRM — admin panel, public form, and automations |
| Business | Sourcerade — UK recruitment outsourcing and candidate sourcing (https://sourcerade.com). Focus: HGV drivers, warehouse staff, and recruitment agency clients. |
| Builder (solo) | Aiman Mustafa — also known as Donna, and as “Eman” in Shahzad's speech. She already handles Sourcerade leads by email and has domain knowledge of this workflow. |
| Builder email | aimenmustafa1828630@gmail.com — email as provided by Shahzad, please confirm |
| Owner / approver | Shahzad Farooq — shahzadfarooqdev@gmail.com |
| Deadline | TBD — do NOT assume Friday 4 December 2026. That date is for the other four intern projects only. This project uses phased delivery (Section 8) until Shahzad confirms a deadline. |
| Tracker Sheet | https://docs.google.com/spreadsheets/d/1Hk13CL0RfWGzkl1HVeCNPge316XdO247v25WcZb-1uo/edit — update daily by 6:00 pm PKT |
| Proposed hosting | Subdomain of sourcerade.com — proposed: crm.sourcerade.com (TBD / to confirm, not decided) |
| Status | PRD only. No feature is approved beyond this document. |

**READ FIRST:** This is a strict-scope PRD. Build exactly what is listed as In Scope. Anything listed as Out of Scope or TBD must not be built until Shahzad confirms it in writing.

## 1. Overview, goal and users

Sourcerade helps UK recruitment agencies and employers source candidates, including HGV drivers and warehouse staff. Campaign 3A (ManyReach campaign 130095, 169 prospects) is live. Today, replies, follow-ups, form fills and sourcing delivery are handled across email and separate tools, which makes it easy to miss a reply or lose track of a lead's next action.

This project builds a standalone CRM for Sourcerade that replaces that scattered handling with one internal system: leads and pipeline, a reply inbox with an acknowledgement workflow, a public application form, email automations, and reporting. The CRM is hosted on a subdomain of sourcerade.com if it satisfies all basic needs — the subdomain name is TBD (see Section 3).

### Goal

No prospect reply is missed, no lead is left without a next action and due date, and every form fill, deposit and sourcing delivery is recorded against the correct lead and campaign.

### Users

- Shahzad Farooq — owner and admin. Full access, settings, reporting, and escalation point after 4 working hours without acknowledgement.
- Aiman Mustafa (Donna) — operator. Handles Sourcerade leads day to day: acknowledges replies, sends form links and templates, updates pipeline stages, and records sourcing and CV delivery.
- Prospects (public, no login) — recruitment agency contacts who open their personal form link and submit the public form only. They never see the admin panel.

### Use and data isolation

- Internal use only, plus the single public form. This is not a public SaaS product and has no self-service sign-up.
- Sourcerade data only. Do not mix ThinkCode clients, prospects, projects or communications into this CRM.
- Each lead belongs to exactly one campaign and exactly one pipeline stage at a time.
- Personal data must be handled carefully: collect only what the form and lead record require, respect do-not-contact flags, and never re-contact a lead flagged do-not-contact or marked Lost / not interested.

### Known facts about sourcerade.com — do not assume more

- The sourcerade.com site is on Hostinger.
- sourcerade.com returned HTTP 500 on 26 November 2026.
- The /apply page was being built by Abdullah and is still not live.
- No other tech detail about sourcerade.com is confirmed in this PRD. Do not invent it.

## 2. Scope

### 2.1 In scope — admin panel

- Leads: create, view, edit, search, filter by campaign / stage / owner / tag, and archive. Fields are defined in Section 5.
- Pipeline: 12 stages (see below), drag or select to move a lead, with next action and next-action due date required on every active lead.
- Reply inbox: log and classify prospect replies, with acknowledgement status and timers (Section 2.3).
- Form submissions: list and detail view, linked to the lead, showing deposit, sourcing and CV counts.
- Templates: copyable email templates per pipeline stage, pre-filled with lead details and the lead's personal form link.
- Reporting: per-campaign counts and response / acknowledgement times (Section 2.4).
- Settings: notification email, form URL, Wise link, SMTP settings (values TBD — Section 3), users.
- Campaigns: multi-campaign structure from day one, even if only Campaign 3A is active at launch.
- CSV import of leads (Phase 1) and CSV export of leads and reports.

**Pipeline:** The 12 pipeline stages, in order. A lead is in exactly one stage at any time:

1. New
2. Contacted
3. Replied
4. Form sent
5. Form filled
6. Deposit paid
7. Sourcing
8. CVs delivered
9. Pilot
10. Won
11. Lost
12. Nurture

### 2.2 In scope — public form

One public form, linked per lead with the lead's work email pre-filled. Target completion time is about 2 minutes. Six questions:

1. Work email (pre-filled from the lead's personal link; read-only or confirmable).
2. Role and headcount needed.
3. Location / postcode.
4. Start date and shift pattern.
5. Pay band.
6. Must-haves — maximum 5 items.

Plus: WhatsApp number and consent to be contacted on WhatsApp.

- Guardrails: 1 role and 1 location per submission only.
- On submit, the submission is linked to the lead, the lead moves to Form filled, and the automations in Section 2.3 run.
- Fillability check before any deposit is requested: the team confirms the role can be filled before asking for payment.
- Offer terms to display only as confirmed: 10 pre-screened CVs for one role, Sourcerade keeps working until 10 qualified CVs are provided, 14-working-day time-box, extend or refund if the time-box is not met.
- Pilot deposit: £20 via Wise after the form, credited if the prospect continues. Wise link is TBD — do not hardcode a link, a price flow, or bank details.

### 2.3 In scope — automations and email automations (SMTP)

All email is sent via SMTP from a professional no-reply address. The address and credentials are TBD (Section 3) and must be stored as environment / settings values, never hard-coded or committed to the repo. Background sending uses the Redis queue and the scheduler.

- Reply notification: when a prospect reply is logged, email Shahzad and Aiman that a reply needs acknowledgement.
- Acknowledgement chase: if no acknowledgement is recorded after 2 working hours, chase Aiman by email.
- Acknowledgement escalation: if still no acknowledgement after 4 working hours, escalate to Shahzad by email.
- Form-fill confirmation: on public form submission, email the prospect a confirmation via SMTP, and email Shahzad and Aiman a notification.
- Overdue next-action reminders: email the lead owner when a lead's next-action due date has passed.
- Daily digest: one daily summary email covering new replies, unacknowledged replies, overdue next actions, and new form submissions.
- Reply classification values: interested, question, not interested, out of office, bounce. Out-of-office and bounce are not treated as real replies for acknowledgement timing.
- No other automation is in scope. Do not add automated outreach sequences, LinkedIn, SMS or WhatsApp sending.

### 2.4 In scope — reporting

- Per campaign: leads by stage, replies by classification, form submissions, deposits paid, CVs delivered.
- Response and acknowledgement times: time from reply to acknowledgement, and time from reply to first action.
- Enforcement view: days overdue, missed acknowledgements, escalations, and overdue next actions per owner.
- CSV export for leads and for each report.

### 2.5 Out of scope

- ManyReach API auto-sync — TBD / open decision. Phase 1 uses CSV import and manual reply logging only. Do not build the integration.
- Payment processing beyond showing the Wise link — no Stripe, no card payments, no in-app checkout. Shahzad has Wise only for the pilot deposit.
- Candidate CV database beyond sourcing counts — no candidate profiles, CV file storage, CV parsing, or candidate portal. Record counts only: required, sourced, delivered.
- Mobile app — no iOS or Android app.
- No public sign-up, no prospect login, no client portal.
- No WhatsApp, SMS, LinkedIn or social messaging automation.
- No AI features, chatbots, or auto-replies to prospects.
- Anything not listed in Section 2.1–2.4 requires Shahzad's written approval first.

## 3. Open decisions and TBDs — required from Shahzad

Do not guess these values and do not block Phase 1 core work on them where a settings field or placeholder is enough. Flag each one in your first Tracker update.

| Decision / item | Status | What is needed |
|---|---|---|
| Subdomain name | TBD — proposed crm.sourcerade.com, to confirm | Shahzad to confirm the exact subdomain before deployment. |
| SMTP no-reply address | TBD | Professional no-reply address to send from. Do not invent an address. |
| SMTP credentials / host | TBD — required from Shahzad | Host, port, username and password via a secure channel only. Never in email, the Tracker, or the repo. |
| Wise payment link | TBD — currently empty | Wise link/request for the £20 pilot deposit, added in Settings when provided. |
| Deadline | TBD | Shahzad to confirm. Phased delivery in Section 8 applies until then. |
| ManyReach integration | TBD — open decision | Whether auto-sync is wanted at all, and if so in which phase. Not in Phase 1. |
| Hosting | TBD — open decision | Coolify (boilerplate default) vs Hostinger. Confirm where the subdomain will be hosted and who provides access. |
| Notification email | To verify — currently shahzad.ai.assistant@gmail.com | Confirm this is the correct notification inbox before automations go live. |
| Form URL | Placeholder — https://sourcerade.com/apply | Confirm the final public form URL once hosting and subdomain are decided. In the standalone CRM, the public form is part of this CRM's scope. |
| User accounts | TBD | Confirm who besides Shahzad and Aiman needs a login, if anyone. |

## 4. Proposed tech stack — to confirm

**PROPOSED, NOT DECIDED:** The stack below is the Project-Factory boilerplate used for the other four intern projects. If Shahzad wants a different stack for this CRM, that is an open decision to record in Section 3 — do not silently switch stacks.

| Layer | Proposed technology |
|---|---|
| Backend | Laravel 13 / PHP 8.4 — API under /api/v1 |
| Frontend | React 19 + TypeScript Strict, Vite 8, React Router 7 |
| Data fetching | TanStack Query 5 |
| UI | Tailwind CSS + shadcn/ui, React Hook Form + Zod for forms and validation |
| Database | PostgreSQL 17 |
| Cache / queue | Redis 7 — queues for email, scheduler for chases, reminders and digest |
| Infra | Docker Compose; Coolify deployment (hosting decision TBD — Section 3) |
| Auth | Boilerplate Sanctum SPA session auth under /api/v1/auth/* — already built. Use it. Do NOT rebuild auth. |

Boilerplate Project-Factory: https://github.com/crindalwalt/Project-Factory

- Use the boilerplate's existing auth, migrations setup and Docker stack. Do not create a second auth system.
- Public form endpoints are the only unauthenticated endpoints besides login.
- All secrets (SMTP, database) go in environment variables. Never commit secrets.

## 5. Data model

PostgreSQL. All tables have id (bigint / uuid primary key consistent with the boilerplate), created_at and updated_at unless noted. Soft-delete leads instead of hard-deleting them.

### users

| Column | Type | Notes |
|---|---|---|
| id | bigint, PK | |
| name | varchar | |
| email | varchar, unique | Login email |
| password | varchar | Hashed by boilerplate auth |
| role | varchar | admin \| operator |
| is_active | boolean | Default true |

### campaigns

| Column | Type | Notes |
|---|---|---|
| id | bigint, PK | |
| name | varchar | e.g. Campaign 3A |
| source | varchar, nullable | e.g. ManyReach |
| external_ref | varchar, nullable | e.g. ManyReach campaign 130095 |
| status | varchar | active \| paused \| completed |
| created_by | bigint, FK users | |

### leads

| Column | Type | Notes |
|---|---|---|
| id | bigint, PK | |
| campaign_id | bigint, FK campaigns | Required |
| first_name | varchar, nullable | |
| last_name | varchar, nullable | |
| name | varchar | Full / contact name |
| company | varchar | |
| email | varchar | Indexed; unique per campaign |
| phone | varchar, nullable | |
| website | varchar, nullable | |
| industry | varchar, nullable | |
| source | varchar, nullable | How the lead was found |
| owner_id | bigint, FK users, nullable | Assigned user |
| stage | varchar | One of the 12 stages; default New |
| value | numeric, nullable | Estimated value if known |
| tags | jsonb / varchar | Simple tag list |
| do_not_contact | boolean | Default false; if true, no outreach |
| next_action | varchar, nullable | Required on active leads |
| next_action_due_at | timestamp, nullable | Required on active leads |
| personal_form_token | varchar, unique | Token for the lead's personal form link |
| last_contacted_at | timestamp, nullable | |
| deleted_at | timestamp, nullable | Soft delete |

### activities

| Column | Type | Notes |
|---|---|---|
| id | bigint, PK | |
| lead_id | bigint, FK leads | |
| user_id | bigint, FK users, nullable | Null for system events |
| type | varchar | note \| stage_change \| email \| call \| task \| system |
| body | text | What happened |
| next_action | varchar, nullable | |
| next_action_due_at | timestamp, nullable | |
| is_overdue_snapshot | boolean | Whether it was overdue when recorded |

The activity timeline is the lead's full history. Every stage change, reply, form event, template send and chase is recorded here. Enforcement reporting is derived from activities, replies and next-action due dates: days overdue, missed acknowledgements, escalations, and time from reply to first action.

### replies

| Column | Type | Notes |
|---|---|---|
| id | bigint, PK | |
| lead_id | bigint, FK leads | |
| campaign_id | bigint, FK campaigns | |
| channel | varchar | email (manual log in Phase 1) |
| subject | varchar, nullable | |
| body | text, nullable | |
| classification | varchar | interested \| question \| not_interested \| out_of_office \| bounce |
| received_at | timestamp | When the prospect replied |
| acknowledged_by | bigint, FK users, nullable | |
| acknowledged_at | timestamp, nullable | Null until acknowledged |
| first_action_at | timestamp, nullable | First follow-up action taken |
| chase_sent_at | timestamp, nullable | 2-working-hour chase |
| escalated_at | timestamp, nullable | 4-working-hour escalation |

### form_submissions

| Column | Type | Notes |
|---|---|---|
| id | bigint, PK | |
| lead_id | bigint, FK leads | |
| campaign_id | bigint, FK campaigns | |
| email | varchar | Pre-filled work email |
| role | varchar | One role only |
| headcount | integer | |
| location | varchar | One location / postcode |
| start_date | date, nullable | |
| shift | varchar, nullable | |
| pay_band | varchar, nullable | |
| must_haves | jsonb | Maximum 5 items |
| whatsapp | varchar, nullable | |
| whatsapp_consent | boolean | Default false |
| deposit_status | varchar | not_requested \| requested \| paid |
| deposit_amount | numeric, nullable | £20 pilot deposit when requested |
| cvs_required | integer | Default 10 |
| cvs_sourced | integer | Default 0 |
| cvs_delivered | integer | Default 0 |
| submitted_at | timestamp | |

### templates

| Column | Type | Notes |
|---|---|---|
| id | bigint, PK | |
| name | varchar | |
| stage | varchar | Pipeline stage this template belongs to |
| subject | varchar | |
| body | text | Supports lead placeholders and personal form link |
| is_active | boolean | Default true |
| created_by | bigint, FK users | |

### settings (key–value)

| Key | Value at launch | Notes |
|---|---|---|
| notification_email | shahzad.ai.assistant@gmail.com | To verify (Section 3) |
| form_url | https://sourcerade.com/apply | Placeholder |
| wise_link | (empty) | TBD |
| smtp_from_address | (empty) | TBD — no-reply address |
| smtp_* | (empty) | TBD — via environment, not the database UI if credentials |

Relations: campaigns have many leads, replies and form submissions. Leads have many activities, replies and form submissions. Users own leads and acknowledge replies. Templates are grouped by stage, not tied to a single lead — placeholders are filled at copy time.

## 6. API endpoints

Base path /api/v1. All endpoints require Sanctum session auth except POST /api/v1/auth/login and the public form endpoints. Return consistent JSON and proper HTTP status codes. Validate every request with Form Requests / Zod schemas on the frontend.

| Method & path | Auth | Purpose |
|---|---|---|
| POST /api/v1/auth/login | Public | Log in (boilerplate — reuse) |
| POST /api/v1/auth/logout | Auth | Log out (boilerplate — reuse) |
| GET /api/v1/auth/me | Auth | Current user (boilerplate — reuse) |
| GET /api/v1/dashboard | Auth | Counts by stage, overdue, unacknowledged replies |
| GET /api/v1/campaigns | Auth | List campaigns |
| POST /api/v1/campaigns | Auth, admin | Create campaign |
| GET /api/v1/campaigns/{id} | Auth | Campaign detail |
| PATCH /api/v1/campaigns/{id} | Auth, admin | Update campaign |
| GET /api/v1/leads | Auth | List / search / filter leads |
| POST /api/v1/leads | Auth | Create lead |
| GET /api/v1/leads/{id} | Auth | Lead detail with timeline |
| PATCH /api/v1/leads/{id} | Auth | Update lead / stage / next action |
| DELETE /api/v1/leads/{id} | Auth | Soft-delete lead |
| POST /api/v1/leads/import | Auth | CSV import of leads |
| GET /api/v1/leads/export | Auth | CSV export of leads |
| POST /api/v1/leads/{id}/activities | Auth | Add activity / note |
| GET /api/v1/leads/{id}/activities | Auth | Lead timeline |
| GET /api/v1/replies | Auth | Reply inbox list / filter |
| POST /api/v1/replies | Auth | Log a prospect reply manually |
| GET /api/v1/replies/{id} | Auth | Reply detail |
| PATCH /api/v1/replies/{id} | Auth | Classify reply |
| POST /api/v1/replies/{id}/acknowledge | Auth | Acknowledge a reply |
| POST /api/v1/replies/{id}/action | Auth | Record first action taken |
| GET /api/v1/form-submissions | Auth | List form submissions |
| GET /api/v1/form-submissions/{id} | Auth | Submission detail |
| PATCH /api/v1/form-submissions/{id} | Auth | Update deposit / CV counts |
| GET /api/v1/templates | Auth | List templates by stage |
| POST /api/v1/templates | Auth | Create template |
| GET /api/v1/templates/{id} | Auth | Template detail |
| PATCH /api/v1/templates/{id} | Auth | Update template |
| DELETE /api/v1/templates/{id} | Auth | Delete template |
| GET /api/v1/templates/{id}/render/{leadId} | Auth | Template pre-filled for a lead (copyable) |
| GET /api/v1/reports/campaigns | Auth | Per-campaign report |
| GET /api/v1/reports/acknowledgements | Auth | Response / acknowledgement times |
| GET /api/v1/reports/export | Auth | CSV export of reports |
| GET /api/v1/settings | Auth, admin | Read settings |
| PATCH /api/v1/settings | Auth, admin | Update settings |
| GET /api/v1/public/form/{token} | Public | Load public form for a lead (email prefilled) |
| POST /api/v1/public/form/{token} | Public | Submit public form; triggers confirmation + notification |

## 7. UI screens

Build with shadcn/ui components and Tailwind. Keep the UI plain, fast and internal-tool simple. No marketing pages, no landing page.

| Screen | What it must show / do |
|---|---|
| Login | Boilerplate login form. No sign-up link. |
| Dashboard | Leads by stage, replies awaiting acknowledgement (with elapsed time), overdue next actions, new form submissions today, deposits and CVs delivered this week. |
| Pipeline / Leads | Kanban or table by the 12 stages, plus filters for campaign, owner, tag and search. Every active lead shows next action and due date; overdue items are highlighted. |
| Lead detail + timeline | All lead fields, stage changer with next action + due date, personal form link (copy button), activity timeline, replies, form submissions, deposit and CV counts. |
| Reply Inbox | List of replies with classification, acknowledgement status and timer. Acknowledge button, classify control, link to the lead. Unacknowledged replies sort first. |
| Form Submissions | Table of submissions linked to leads, with deposit status and CV required / sourced / delivered counts, editable in the detail view. |
| Templates | Templates grouped by stage. Copy button returns the template pre-filled with the selected lead's details and personal form link. |
| Reports | Per-campaign table, acknowledgement / response times, enforcement view (overdue, missed acknowledgements, escalations). CSV export button. |
| Settings | Admin only: notification email, form URL, Wise link, SMTP from address, user list. Show TBD values as empty, never pre-filled with invented values. |
| Public Form | No login. Lead email pre-filled, the 6 questions in Section 2.2 plus WhatsApp and consent, 1 role / 1 location enforced, clear success message after submit. Sourcerade branding only — no admin navigation. |

## 8. Phased milestones — no fixed deadline

**DEADLINE TBD:** No calendar date is committed in this PRD. Work phase by phase, in order. Do not start a later phase until the current phase meets its acceptance criteria, unless Shahzad says otherwise in writing.

### Phase 1 — Core admin: auth, campaigns, leads and pipeline

- Project runs with Docker Compose (make up), migrations and seeders run cleanly.
- Boilerplate login works; no new auth system.
- Campaign CRUD and multi-campaign structure.
- Lead CRUD, search and filters, 12-stage pipeline, next action + due date on every active lead.
- Activity timeline on the lead detail screen.
- CSV import and CSV export of leads.
- Dashboard with stage counts and overdue next actions.

**Phase 1 acceptance:** Shahzad and Aiman can log in, import Campaign 3A leads by CSV, move leads through all 12 stages, and see overdue next actions on the dashboard.

### Phase 2 — Public form and submissions

- Personal form link per lead (token-based), email pre-filled.
- Public form with the 6 questions, WhatsApp + consent, and the 1 role / 1 location guardrail.
- Submission linked to the lead; lead moves to Form filled automatically.
- Form Submissions list and detail, with deposit status and CV counts editable.
- Form-fill confirmation email to the prospect via SMTP and notification email to Shahzad and Aiman — once SMTP values are provided (TBD). Until then, build and test with a local mail catcher and record this as blocked on TBD, not done.

**Phase 2 acceptance:** a test lead's personal link opens the form, a test submission appears in the admin panel linked to that lead, and the confirmation and notification emails are sent (or proven in a local mail catcher if SMTP is still TBD).

### Phase 3 — Reply inbox, automations, templates and reporting

- Reply inbox with manual reply logging, classification, and acknowledgement with timestamps.
- Acknowledgement workflow: notification on reply, chase after 2 working hours, escalation after 4 working hours — via Redis queue and scheduler.
- Overdue next-action reminders and the daily digest email.
- Templates per stage, copyable and pre-filled for a lead, including the personal form link.
- Reports per campaign, acknowledgement / response times, enforcement view, and CSV export.
- Settings screen complete; deployment to the confirmed subdomain.

**Phase 3 acceptance:** a logged test reply triggers the notification, chase and escalation on the correct timing in a test run; templates copy correctly for a real lead; reports match the underlying lead, reply and submission data.

## 9. Acceptance criteria and Definition of Done

### Acceptance criteria — all must be testable and true

- make up (Docker Compose) starts the full stack without manual fixes.
- Database migrations and seeders run cleanly from an empty database.
- Login and logout work with the boilerplate Sanctum auth; protected screens redirect when logged out.
- Lead, campaign, activity, reply, submission and template create / read / update work end to end, with validation errors shown clearly.
- A lead can be moved through all 12 stages, and an active lead cannot be saved without a next action (Lost, Won and Nurture may close the next action with a reason note).
- CSV import creates leads in the chosen campaign and reports any failed rows; CSV export downloads the filtered leads.
- The public form opens from a personal link with the email pre-filled, enforces 1 role, 1 location and a maximum of 5 must-haves, and rejects an invalid token.
- A form submission creates a linked submission record, moves the lead to Form filled, and sends the prospect confirmation and the team notification.
- A logged reply appears in the Reply Inbox, can be classified and acknowledged, and the chase (2 working hours) and escalation (4 working hours) fire when acknowledgement is missing.
- Templates copy with the correct lead name, company and personal form link filled in.
- Reports show correct per-campaign totals and acknowledgement times against test data.
- Do-not-contact leads are clearly flagged and excluded from template sending lists.
- No browser console errors on any main screen; no unhandled API errors on empty states.
- The app is deployed as a working demo on the confirmed subdomain (TBD) and Shahzad can log in there.
- A README explains setup, environment variables, seeding, queue / scheduler commands, and how to run the acknowledgement workflow in test mode.

### Definition of Done

A phase is done only when every acceptance criterion for that phase above is met, the work is deployed or demoable as stated, the Tracker Sheet is updated, and Shahzad has been emailed the demo URL, login instructions (no passwords in the Tracker), and a short list of what was tested. “Works on my machine” is not done.

## 10. Strict PM rules

- No extra features without Shahzad's written approval. If it is not in Section 2, do not build it. If you think something is missing, email Shahzad and wait.
- No scope change by assumption. Every TBD in Section 3 stays TBD until Shahzad confirms it. Never invent an SMTP address, a Wise link, a subdomain, a deadline, or a sourcerade.com tech detail.
- Do not rebuild authentication. Use the boilerplate Sanctum auth exactly as provided.
- Update the Tracker Sheet daily by 6:00 pm PKT — progress %, work done, blocker, next step, repo link and demo link. A missed update is recorded as a missed update.
- Email blockers immediately — do not wait for the daily update. State the blocker, what you tried, and what you need from Shahzad.
- Reply to assignment and question emails the same working day. Acknowledge this PRD by replying to the assignment email.
- Keep Sourcerade data separate from ThinkCode. Never use ThinkCode data, templates or contacts in this CRM.
- Never commit secrets, passwords, SMTP credentials or candidate personal data to the repo or the Tracker.
- Progress is measured against Section 9, not by hours worked or screens started. Partial work is reported as partial.

Questions: email Shahzad Farooq at shahzadfarooqdev@gmail.com and keep the project name “Sourcerade CRM” in the subject line. Do not start Phase 2 or Phase 3 work early without approval.

— End of PRD —