# Sourcerade CRM: AI Agent & Developer Guidelines

## 1. Scope and Responsibilities

When operating on this repository:
- Act with the standards of a Principal Software Engineer, Laravel Architect, and React Architect.
- This is a **standalone, internal CRM for Sourcerade** (UK recruitment outsourcing). It is not a template and not a SaaS product. Build exactly what `docs/PRD.md` Section 2.1 to 2.4 lists, nothing more.
- Source documents, in order of authority: `docs/PRD.md`, `docs/DECISIONS.md` (answers to open questions), `docs/DATABASE.md` + `schema.sql` (data model), `docs/TASKS.md` (current work).
- Preserve the boilerplate's existing configuration, folder structure, and lint rules. Do not add libraries or refactor unrelated code without asking first.
- Sourcerade data only. Never use ThinkCode clients, templates, contacts, or credentials.

### Hard rules
1. **No scope creep.** If a feature is not in PRD Section 2.1 to 2.4, do not build it. If something seems missing, say so and stop.
2. **Do not rebuild auth.** Use the boilerplate Sanctum SPA session auth (`/api/v1/auth/*`) as provided. The only unauthenticated endpoints are `POST /api/v1/auth/login` and `GET`/`POST /api/v1/public/form/{token}`.
3. **Never invent TBD values.** SMTP address, SMTP host/credentials, Wise link, subdomain, hosting, and sourcerade.com tech details are unknown. Use `.env` or empty settings fields. Never hard-code a Wise link, bank details, or a no-reply address.
4. **No secrets in the repo.** SMTP and database values live in `.env` only. `.env.example` holds empty or dummy values. No real prospect or candidate data in the repo.
5. **Out of scope:** ManyReach API sync, Stripe or any payment processing, candidate profiles or CV file storage, mobile app, public sign-up or prospect login, WhatsApp/SMS/LinkedIn sending, AI features, auto-replies to prospects, automated outreach sequences.

---

## 2. Directory Layout & Rules

Layout follows the Project-Factory boilerplate. Verify against the actual repo before assuming.

```
project/
├── apps/
│   ├── backend/          # Laravel API under /api/v1 (PHP-FPM)
│   └── frontend/         # React SPA (Vite + TypeScript)
├── docs/                 # PRD.md, DATABASE.md, TASKS.md, DECISIONS.md
├── infra/                # Docker Compose & Coolify deployment
├── schema.sql            # Reference DDL (migrations must match it)
├── Makefile              # Canonical developer commands
└── README.md             # Setup, env vars, seeding, queue/scheduler, test mode
```

### Backend Guidelines (`apps/backend/`)
1. **Framework:** Laravel. Use native features: Form Requests, API Resources, Gates/policies, Mailables, jobs.
2. **Authentication:** Sanctum cookie SPA sessions, as already built. Reject inactive users (`is_active = false`) inside the existing flow.
3. **Database:** PostgreSQL. Changes go through migrations only. The schema is defined in `docs/DATABASE.md` and `schema.sql`; table and column names match PRD Section 5. Leads are soft-deleted, never hard-deleted. Enums are varchar + CHECK, mirrored as PHP backed enums.
4. **Queues:** Redis queue + Laravel scheduler. All email is sent from queued jobs, never synchronously in a controller.
5. **Authorization:** admin-only endpoints are campaign create/update and settings read/update. Everything else needs a logged-in user.
6. **Exception handling:** consistent JSON for `/api/*`, correct status codes, no stack traces or credentials leaked in production.
7. **Thin controllers:** business rules live in services or actions, not controllers.

### Frontend Guidelines (`apps/frontend/`)
1. **Framework:** React with strict TypeScript. No `any`.
2. **Server state:** TanStack Query for all API data. No custom global stores for cached API resources.
3. **Forms:** React Hook Form + Zod, mirroring backend validation. Show field-level errors clearly.
4. **Styling/UI:** Tailwind with `cn()`, shadcn/ui components. Plain internal-tool UI. No marketing or landing pages.
5. **States:** every screen handles loading, empty, and error states. No console errors.
6. **Public form:** Sourcerade branding only, no admin navigation.
7. **No embedded secrets:** never put secrets in `VITE_` variables.

---

## 3. Domain Rules (the ones agents get wrong)

- **Pipeline, in order:** New, Contacted, Replied, Form sent, Form filled, Deposit paid, Sourcing, CVs delivered, Pilot, Won, Lost, Nurture. A lead has exactly one campaign and one stage.
- **Next action:** every active lead needs `next_action` and `next_action_due_at`. Won, Lost, and Nurture may close it with a reason note (saved as an activity). Overdue = due date passed on an active lead.
- **Email** is unique per campaign. Every lead has a unique `personal_form_token`.
- **Public form:** one role and one location per submission, max 5 must-haves, invalid token rejected. On submit: create the submission, move the lead to Form filled, log an activity, queue the prospect confirmation and the team notification.
- **Replies:** classification is `interested | question | not_interested | out_of_office | bounce`. Out-of-office and bounce do not count for acknowledgement timing.
- **Acknowledgement workflow:** reply logged → email Shahzad and Aiman; 2 working hours unacknowledged → chase Aiman (`chase_sent_at`); 4 working hours → escalate to Shahzad (`escalated_at`). Re-check at fire time that the reply is still unacknowledged and still a real reply.
- **Working hours are an open decision.** Keep the logic in one helper class driven by config, not scattered. Provide a test mode that shortens the timers.
- **Other automations (only these):** overdue next-action reminder to the lead owner, and one daily digest.
- **Do-not-contact and Lost leads** get no outreach and are excluded from template sending lists. Do-not-contact is clearly flagged in the UI.
- **Offer terms** are shown only as confirmed in the PRD (10 pre-screened CVs for one role, 14-working-day time-box, extend or refund, £20 pilot deposit via Wise). The Wise link comes from Settings.
- **Activities:** every stage change, reply, form event, template use, and chase is written to the timeline.

---

## 4. Working Method

1. Read the relevant task in `docs/TASKS.md` and the PRD sections it cites.
2. State a short plan: files to change and tests to write. Wait for approval on larger tasks.
3. Implement only that task, on a branch named `feat/<task-name>`.
4. Write tests, run them, fix failures.
5. Report what changed, how to verify it manually, and anything blocked on a TBD. Tick the task in `docs/TASKS.md`.

If a requirement is ambiguous or blocked by a TBD, ask or use an empty placeholder. Do not guess.

---

## 5. Mandatory Verification Checklist

Before committing any feature or submitting work:
1. `make test-backend` passes (PHPUnit feature and unit tests).
2. `make test-frontend` passes (Vitest unit and interaction tests).
3. `cd apps/frontend && npm run lint` passes with 0 errors.
4. `cd apps/frontend && npm run build` completes cleanly.
5. `docker compose --env-file .env -f infra/docker-compose.yml config` validates syntax.
6. Migrations and seeders run cleanly from an empty database.
7. UI changes were checked in the browser: no console errors, empty states handled.
8. `git diff` contains no secrets, hard-coded links, invented values, or out-of-scope features.
9. Never claim a command passes without executing it and verifying its exit code.