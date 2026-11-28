# Sourcerade CRM: Database Architecture & Operations

Source of truth: `docs/PRD.md` (Sections 2, 5, 6). Executable reference DDL: `schema.sql` (validated against PostgreSQL).
Strict scope: every table and column below traces to the PRD. Items I added for integrity are marked **[ADDED]** and listed in section 9 for your approval.

---

## 1. Database Overview

Sourcerade CRM uses **PostgreSQL 17** (`postgres:17-alpine`, from the Project-Factory boilerplate) as its relational database.

- **Engine:** PostgreSQL 17.x, UTF-8
- **Port:** 5432 internally; host port set by the boilerplate's `FORWARD_DB_PORT` (check `.env.example`)
- **Connection:** `pgsql://${DB_USERNAME}:${DB_PASSWORD}@postgres:5432/${DB_DATABASE}`. Values come from `.env` only. Use a Sourcerade-specific database name (suggested `sourcerade_crm`). Do not reuse ThinkCode names or credentials (data isolation rule).
- **Time:** all business timestamps are `timestamptz`, stored in UTC (`APP_TIMEZONE=UTC`). Working-hours logic converts at the edge.
- **Scale:** Campaign 3A is 169 prospects. Indexes are chosen for correctness and clean queries, not for scale.

### Table summary (8 application tables)

| # | Table | Purpose | Phase that uses it |
|---|---|---|---|
| 1 | `users` | Shahzad (admin), Aiman (operator): boilerplate table + 2 columns | 1 |
| 2 | `campaigns` | Multi-campaign structure (Campaign 3A first) | 1 |
| 3 | `leads` | Prospects, pipeline stage, next action, personal form token | 1 |
| 4 | `activities` | Lead timeline and audit trail (also automation events) | 1 |
| 5 | `form_submissions` | Public form answers, deposit, CV counts | 2 |
| 6 | `replies` | Reply inbox, acknowledgement, chase, escalation | 3 |
| 7 | `templates` | Copyable email templates per stage | 3 |
| 8 | `settings` | Key-value settings (4 keys) | 3 |

Plus the boilerplate framework tables (section 2.9), unchanged.

**Recommendation:** create all 8 migrations in the first build session so the schema is frozen early. Build the features phase by phase as the PRD says.

---

## 2. Relational Schema & Migrations

Migrations live in `apps/backend/database/migrations/` (confirm path in the boilerplate). Suggested names and order:

```
xxxx_add_role_and_is_active_to_users_table
xxxx_create_campaigns_table
xxxx_create_leads_table
xxxx_create_activities_table
xxxx_create_form_submissions_table
xxxx_create_replies_table
xxxx_create_templates_table
xxxx_create_settings_table
```

Primary keys are `bigserial` (`$table->id()`), consistent with the boilerplate. New tables use `timestampTz`.

### 2.1 `users` (extend the boilerplate table, do not recreate it)

Existing columns stay as they are (`id`, `name`, `email` unique, `email_verified_at`, `password`, `remember_token`, timestamps). Add:

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `role` | varchar(20) | no | `operator` | enum `admin \| operator`. Least-privilege default |
| `is_active` | boolean | no | `true` | deactivate instead of deleting users |

**Rule:** users are never hard-deleted (they are referenced by campaigns, replies, templates, activities). Deactivate instead. The boilerplate's login must reject `is_active = false` (add a check in the existing flow, do not rebuild auth).

### 2.2 `campaigns`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | bigserial PK | no | | |
| `name` | varchar(255) | no | | e.g. Campaign 3A |
| `source` | varchar(100) | yes | | e.g. ManyReach |
| `external_ref` | varchar(100) | yes | | e.g. 130095 |
| `status` | varchar(20) | no | `active` | `active \| paused \| completed` |
| `created_by` | bigint FK `users.id` | no | | RESTRICT |
| `created_at`, `updated_at` | timestamptz | yes | | |

Indexes: `status`; partial UNIQUE `(source, external_ref) WHERE external_ref IS NOT NULL`.

### 2.3 `leads`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | bigserial PK | no | | |
| `campaign_id` | bigint FK `campaigns.id` | no | | RESTRICT; a lead belongs to exactly one campaign, and it does not change |
| `first_name`, `last_name` | varchar(255) | yes | | |
| `name` | varchar(255) | no | | full / contact name |
| `company` | varchar(255) | no | | used in templates |
| `email` | varchar(255) | no | | app lower-cases on save |
| `phone` | varchar(50) | yes | | |
| `website` | varchar(255) | yes | | |
| `industry` | varchar(100) | yes | | |
| `source` | varchar(100) | yes | | how the lead was found |
| `owner_id` | bigint FK `users.id` | yes | | SET NULL |
| `stage` | varchar(30) | no | `new` | 12-value enum (section 4) |
| `value` | numeric(12,2) | yes | | CHECK `>= 0` |
| `tags` | jsonb | no | `[]` | CHECK is a JSON array |
| `do_not_contact` | boolean | no | `false` | blocks all outreach and template sending lists |
| `next_action` | varchar(500) | yes | | required on active leads |
| `next_action_due_at` | timestamptz | yes | | required on active leads |
| `personal_form_token` | varchar(64) | no | | UNIQUE; generate with `Str::random(40)` or longer. Never sequential |
| `last_contacted_at` | timestamptz | yes | | |
| `deleted_at` | timestamptz | yes | | soft delete = archive |
| `created_at`, `updated_at` | timestamptz | yes | | |

**Constraints**
- `UNIQUE (personal_form_token)`
- `UNIQUE (id, campaign_id)` (supports the composite FKs on `replies` and `form_submissions`)
- `CHECK stage IN (...12 values...)`
- **Active-lead rule (DB safety net for PRD 2.1):**
  `stage IN ('won','lost','nurture') OR deleted_at IS NOT NULL OR (next_action IS NOT NULL AND next_action_due_at IS NOT NULL)`
  The reason note for closing a Won/Lost/Nurture lead is saved as an activity, not a column.

**Indexes**
- Partial UNIQUE `(campaign_id, lower(email)) WHERE deleted_at IS NULL`. This is "unique per campaign", case-insensitive. Archiving a lead frees its email for re-import.
- `(lower(email))`, `(campaign_id, stage)`, `(owner_id)`
- GIN on `tags`
- Partial `(do_not_contact) WHERE do_not_contact`
- Partial `(next_action_due_at) WHERE deleted_at IS NULL AND stage NOT IN ('won','lost','nurture')`: serves the dashboard, overdue reminders and the enforcement report

### 2.4 `activities`

Append-only timeline. The PRD gives it `created_at` and `updated_at`, so both are kept, but rows are never edited.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | bigserial PK | no | | |
| `lead_id` | bigint FK `leads.id` | no | | RESTRICT |
| `user_id` | bigint FK `users.id` | yes | | NULL = system event. SET NULL |
| `type` | varchar(20) | no | | `note \| stage_change \| email \| call \| task \| system` |
| `body` | text | no | | what happened (includes the close-out reason for Won/Lost/Nurture) |
| `next_action` | varchar(500) | yes | | snapshot at that moment |
| `next_action_due_at` | timestamptz | yes | | snapshot |
| `is_overdue_snapshot` | boolean | no | `false` | overdue when recorded |
| `meta` | jsonb | yes | | **[ADDED]** structured detail, see below |
| `created_at`, `updated_at` | timestamptz | yes | | |

**`meta` conventions [ADDED]:** keeps automation events machine-readable without extra tables.

| Event | `type` | `meta` example |
|---|---|---|
| Stage moved | `stage_change` | `{"from":"contacted","to":"replied"}` |
| Reply logged | `system` | `{"event":"reply_logged","reply_id":12}` |
| Chase sent | `system` | `{"event":"ack_chase","reply_id":12}` |
| Escalation sent | `system` | `{"event":"ack_escalation","reply_id":12}` |
| Overdue reminder sent | `system` | `{"event":"overdue_reminder","due_at":"2026-12-01T09:00:00Z"}` (dedupe: one per due date) |
| Form submitted | `system` | `{"event":"form_submitted","submission_id":4}` |
| Template copied | `email` | `{"template_id":3}` |

Indexes: `(lead_id, created_at DESC)`, `(type)`, partial `(lead_id, (meta->>'event')) WHERE type = 'system'`.

### 2.5 `replies`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | bigserial PK | no | | |
| `lead_id` | bigint | no | | part of composite FK |
| `campaign_id` | bigint | no | | part of composite FK |
| `channel` | varchar(20) | no | `email` | CHECK `= 'email'` (Phase 1 manual log) |
| `subject` | varchar(255) | yes | | |
| `body` | text | yes | | |
| `classification` | varchar(20) | no | | `interested \| question \| not_interested \| out_of_office \| bounce` |
| `received_at` | timestamptz | no | | when the prospect replied (starts the timers) |
| `acknowledged_by` | bigint FK `users.id` | yes | | RESTRICT |
| `acknowledged_at` | timestamptz | yes | | NULL until acknowledged |
| `first_action_at` | timestamptz | yes | | first follow-up action |
| `chase_sent_at` | timestamptz | yes | | 2-working-hour chase fired |
| `escalated_at` | timestamptz | yes | | 4-working-hour escalation fired |
| `created_at`, `updated_at` | timestamptz | yes | | |

**Constraints**
- Composite FK `(lead_id, campaign_id) → leads(id, campaign_id)` guarantees the reply's campaign always equals its lead's campaign **[ADDED]**
- `CHECK ((acknowledged_by IS NULL) = (acknowledged_at IS NULL))`: acknowledgement is recorded as a pair **[ADDED]**

**Indexes:** `(lead_id)`, `(campaign_id, received_at DESC)`, `(classification)`, and the key scheduler index:
`(received_at) WHERE acknowledged_at IS NULL AND classification NOT IN ('out_of_office','bounce')`.
This is exactly the set of "real replies awaiting acknowledgement".

**Derived (not stored):**
- *Counts for timing* = `classification NOT IN ('out_of_office','bounce')`
- *Missed acknowledgement* = `chase_sent_at IS NOT NULL AND acknowledged_at IS NULL` (or acknowledged after the chase)
- *Reply → acknowledgement time* = `acknowledged_at - received_at`
- *Reply → first action* = `first_action_at - received_at`

Idempotency: the chase and escalation jobs run only when `chase_sent_at` / `escalated_at` is NULL and the reply is still unacknowledged and still a real reply (re-check at fire time, because a reply can be re-classified).

### 2.6 `form_submissions`

A lead may have more than one submission (PRD: leads have many form submissions). One role and one location **per submission**.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | bigserial PK | no | | |
| `lead_id`, `campaign_id` | bigint | no | | composite FK to `leads(id, campaign_id)` **[ADDED]** |
| `email` | varchar(255) | no | | work email as confirmed on the form |
| `role` | varchar(255) | no | | one role only |
| `headcount` | integer | no | | CHECK `> 0` |
| `location` | varchar(255) | no | | one location / postcode |
| `start_date` | date | yes | | |
| `shift` | varchar(255) | yes | | shift pattern |
| `pay_band` | varchar(100) | yes | | free text (options not defined in PRD) |
| `must_haves` | jsonb | no | `[]` | CHECK JSON array with `<= 5` items |
| `whatsapp` | varchar(50) | yes | | |
| `whatsapp_consent` | boolean | no | `false` | CHECK: consent only if a number exists **[ADDED]** |
| `deposit_status` | varchar(20) | no | `not_requested` | `not_requested \| requested \| paid` |
| `deposit_amount` | numeric(8,2) | yes | | £20 when requested; CHECK required once status is not `not_requested` **[ADDED]** |
| `cvs_required` | integer | no | `10` | |
| `cvs_sourced` | integer | no | `0` | |
| `cvs_delivered` | integer | no | `0` | all three CHECK `>= 0` |
| `submitted_at` | timestamptz | no | `now()` | |
| `created_at`, `updated_at` | timestamptz | yes | | |

Currency is always GBP, so there is no currency column. Indexes: `(lead_id)`, `(campaign_id, submitted_at DESC)`, `(deposit_status)`.
The Wise link is never stored here, only in `settings.wise_link`.

### 2.7 `templates`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | bigserial PK | no | | |
| `name` | varchar(255) | no | | |
| `stage` | varchar(30) | no | | same 12-value enum |
| `subject` | varchar(255) | no | | |
| `body` | text | no | | supports placeholders |
| `is_active` | boolean | no | `true` | |
| `created_by` | bigint FK `users.id` | no | | RESTRICT |
| `created_at`, `updated_at` | timestamptz | yes | | |

Index: `(stage, is_active)`. Templates are hard-deletable (PRD has `DELETE /templates/{id}`). They are not linked to a lead, so no history is lost.

**Allowed placeholders (PRD: lead name, company, personal form link):** `{{lead_name}}`, `{{first_name}}`, `{{company}}`, `{{form_link}}`. `form_link` = `settings.form_url` + the lead's `personal_form_token`. The URL shape depends on the final public-form route (TBD).

### 2.8 `settings`

Key-value table, key as primary key (the PRD marks this table as the exception to the `id` rule).

| Column | Type | Null | Notes |
|---|---|---|---|
| `key` | varchar(100) PK | no | app-level allowlist of keys |
| `value` | text | yes | |
| `created_at`, `updated_at` | timestamptz | yes | |

Launch rows (exactly four):

| key | Launch value | Status |
|---|---|---|
| `notification_email` | `shahzad.ai.assistant@gmail.com` | **To verify** with Shahzad before automations go live |
| `form_url` | `https://sourcerade.com/apply` | Placeholder, final URL TBD |
| `wise_link` | NULL | TBD, never invented |
| `smtp_from_address` | NULL | TBD, never invented |

**SMTP host, port, username and password are NOT in this table.** They live in `.env` only (PRD 2.3). The settings screen shows TBD values as empty, never pre-filled.
Working-hours values (open decision, section 9) also live in config/`.env`, not here, so no extra Settings fields are added without approval.

### 2.9 Boilerplate framework tables (unchanged)

`password_reset_tokens`, `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `personal_access_tokens` (Sanctum). Do not modify them. Redis is the queue and cache broker (section 7); `failed_jobs` remains the dead-letter record, so check it when an email job fails.

---

## 3. Relationships

```mermaid
erDiagram
    users ||--o{ campaigns : "created_by"
    users ||--o{ leads : "owner_id"
    users ||--o{ activities : "user_id"
    users ||--o{ replies : "acknowledged_by"
    users ||--o{ templates : "created_by"
    campaigns ||--o{ leads : "campaign_id"
    campaigns ||--o{ replies : "campaign_id"
    campaigns ||--o{ form_submissions : "campaign_id"
    leads ||--o{ activities : "lead_id"
    leads ||--o{ replies : "lead_id"
    leads ||--o{ form_submissions : "lead_id"
```

| Parent | Child | Cardinality | On delete | Notes |
|---|---|---|---|---|
| campaigns | leads | 1 to many | RESTRICT | a lead has exactly one campaign |
| leads | activities | 1 to many | RESTRICT | leads are soft-deleted, so history is never orphaned |
| leads | replies | 1 to many | RESTRICT | composite FK with `campaign_id` |
| leads | form_submissions | 1 to many | RESTRICT | composite FK with `campaign_id` |
| users | campaigns / templates | 1 to many | RESTRICT | `created_by` |
| users | leads (owner) | 1 to many | SET NULL | optional owner |
| users | replies (acknowledged_by) | 1 to many | RESTRICT | |
| users | activities | 1 to many | SET NULL | NULL = system event |

`templates` and `settings` have no foreign keys to leads: templates are grouped by stage and filled at copy time.

---

## 4. Enums (varchar + CHECK, mirrored as PHP backed enums)

| Enum | Values | Where |
|---|---|---|
| `UserRole` | `admin`, `operator` | `users.role` |
| `CampaignStatus` | `active`, `paused`, `completed` | `campaigns.status` |
| `LeadStage` | `new`, `contacted`, `replied`, `form_sent`, `form_filled`, `deposit_paid`, `sourcing`, `cvs_delivered`, `pilot`, `won`, `lost`, `nurture` | `leads.stage`, `templates.stage` |
| `ActivityType` | `note`, `stage_change`, `email`, `call`, `task`, `system` | `activities.type` |
| `ReplyChannel` | `email` | `replies.channel` |
| `ReplyClassification` | `interested`, `question`, `not_interested`, `out_of_office`, `bounce` | `replies.classification` |
| `DepositStatus` | `not_requested`, `requested`, `paid` | `form_submissions.deposit_status` |

`LeadStage` helper methods the app needs: `label()` (e.g. `form_sent` → "Form sent"), `position()` (1 to 12, PRD order), `isActive()` (false for `won`, `lost`, `nurture`).
Stored values are snake_case; display labels are mapped in the frontend.

Not enums (PRD defines no options): `pay_band`, `shift`, `tags`, `industry`, `source`.

---

## 5. Business Rules and Where They Are Enforced

| Rule (PRD) | Database | Application |
|---|---|---|
| Lead in exactly one stage and one campaign | `stage` NOT NULL + CHECK, `campaign_id` NOT NULL | stage-change service |
| Active lead needs next action + due date | CHECK `leads_active_requires_next_action` | Form Request, Zod, import service assigns a default |
| Won / Lost / Nurture may close next action with reason | CHECK allows NULL | reason saved as an activity |
| Email unique per campaign | partial unique index | import reports duplicates as failed rows |
| Soft delete leads | `deleted_at` | `SoftDeletes`, archive endpoint |
| Invalid form token rejected | unique token | public endpoint returns 404 |
| 1 role / 1 location per submission | single columns | Form Request |
| Max 5 must-haves | CHECK on `must_haves` | Form Request + Zod |
| OOO / bounce excluded from ack timing | partial index predicate | scheduler queries and re-check at fire time |
| Chase at 2 working hours, escalation at 4 | `chase_sent_at`, `escalated_at` (idempotency) | working-hours helper + queued jobs |
| No outreach to do-not-contact or Lost leads | `do_not_contact` | template/send lists and automations filter them out |
| Secrets never in repo | none stored in DB | `.env` only |

---

## 6. Database Operations & Commands

### Running migrations
From host:
```bash
make migrate
```
Or inside the backend container:
```bash
php artisan migrate --force
```
Check from scratch: `php artisan migrate:fresh --seed` must pass on an empty database (acceptance criterion).

### Seeding
- **All environments (reference data):** Campaign 3A (`source = ManyReach`, `external_ref = 130095`, `status = active`) and the four `settings` rows from 2.8.
- **Local and testing only:** admin (Shahzad) and operator (Aiman) accounts with dummy passwords, about 15 fake leads across all 12 stages (some overdue, one do-not-contact), sample replies and one submission.
```bash
make seed
```
> [!SECURITY]
> Following the boilerplate, `DatabaseSeeder` skips demo credentials when `APP_ENV=production`. In production, create the real admin and operator through an interactive Artisan command, and send passwords through a secure channel (never email, the Tracker, or the repo). Never commit real prospect or candidate data.

### Test data
Use only fake data. For import testing keep a CSV with deliberately bad rows (missing email, duplicate email, invalid stage) to prove failed-row reporting.

---

## 7. Redis Persistence Policy

Redis 7 runs with AOF (`--appendonly yes`) on a persistent volume (boilerplate default).

- **Queue broker:** reply notification, chase, escalation, form-fill and digest emails are queued jobs. AOF prevents job loss on restart or deploy.
- **Scheduler:** Laravel scheduler (single `schedule:run` per minute) triggers the 2h/4h scans, overdue reminders and the daily digest. Use a cache lock on the digest to prevent double sends.
- **Session data:** survives restarts via AOF.
- **Cache:** disposable.

Production needs a running queue worker and scheduler (documented in the README, task T26).

---

## 8. Backup and Restore Strategy

Replace `${DB_USERNAME}` and `${DB_DATABASE}` with your `.env` values.

### Backup
```bash
docker compose --env-file .env -f infra/docker-compose.yml exec -T postgres \
  pg_dump -U ${DB_USERNAME} -F c -b -v -f /tmp/sourcerade_backup.dump ${DB_DATABASE}

docker compose --env-file .env -f infra/docker-compose.yml cp \
  postgres:/tmp/sourcerade_backup.dump ./backups/$(date +%Y%m%d_%H%M%S)_sourcerade.dump
```

### Restore
```bash
docker compose --env-file .env -f infra/docker-compose.yml cp \
  ./backups/your_backup.dump postgres:/tmp/restore.dump

docker compose --env-file .env -f infra/docker-compose.yml exec -T postgres \
  pg_restore -U ${DB_USERNAME} -d ${DB_DATABASE} --clean --if-exists -v /tmp/restore.dump
```
Keep `backups/` out of git (add to `.gitignore`): dumps contain prospect personal data.

---

## 9. Items for Approval and Open Questions

### Additions beyond the literal PRD tables (all integrity-only, no new features)

| # | Addition | Why |
|---|---|---|
| A1 | `activities.meta` jsonb | records stage from/to and automation events (chase, escalation, reminder dedupe) without extra tables |
| A2 | Composite FK `(lead_id, campaign_id)` on `replies` and `form_submissions` | the denormalised `campaign_id` can never disagree with the lead |
| A3 | CHECKs: ack pair, WhatsApp consent needs a number, deposit amount required once requested, CV counts non-negative | stops impossible data |
| A4 | Partial/expression indexes | scheduler and dashboard queries, case-insensitive email uniqueness |
| A5 | `users.role` default `operator` | least privilege |

If Shahzad wants the schema to match the PRD table list with nothing extra, drop A1 and A2. Nothing else depends on them except the overdue-reminder dedupe, which would then need another approach.

### Open questions (PRD is silent: do not assume, ask in the TBD email)

1. **Working hours** for the 2h/4h timers (days, hours, timezone: UK or PKT). Not stored in the database; config only.
2. **Does logging a reply auto-move the lead to Replied?** PRD only auto-moves on form submit. Default: no, the operator moves it.
3. **What happens when a reply is classified `not_interested`?** PRD says never re-contact Lost / not interested leads. Default: the app warns and suggests Lost; the operator confirms.
4. **Next action default on CSV import** (the DB rule requires one on active leads). Proposed default: "Send first outreach", due on import date. Confirm.
5. **Pay band and shift options**: free text now. Confirm whether fixed options are wanted.
6. **Token lifetime**: tokens never expire and can be regenerated by an admin? PRD does not say. Default: no expiry.

### Not in the database (by PRD design)

Candidate profiles or CV files (counts only), payments beyond the Wise link, ManyReach sync data, WhatsApp/SMS/LinkedIn messaging, AI features, SMTP credentials, report tables (all reports are queries over existing tables).