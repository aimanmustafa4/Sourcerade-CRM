-- =====================================================================
-- Sourcerade CRM: PostgreSQL 17 reference schema
-- Source of truth: docs/PRD.md (Section 5). Laravel migrations must
-- reproduce this schema exactly. Run with: psql -f schema.sql
--
-- Conventions
--   * Enums are varchar + CHECK (Laravel-friendly; mirrored by PHP backed enums)
--   * New tables use timestamptz; the app stores UTC (APP_TIMEZONE=UTC)
--   * Leads are soft-deleted (deleted_at); nothing business-critical is hard-deleted
--   * No secrets, SMTP values or invented links live in this file
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- users  (boilerplate table + role + is_active)
-- In Laravel this is an ALTER migration on the existing users table.
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id                  bigserial PRIMARY KEY,
    name                varchar(255) NOT NULL,
    email               varchar(255) NOT NULL,
    email_verified_at   timestamp(0) NULL,
    password            varchar(255) NOT NULL,
    remember_token      varchar(100) NULL,
    role                varchar(20)  NOT NULL DEFAULT 'operator',
    is_active           boolean      NOT NULL DEFAULT true,
    created_at          timestamptz  NULL,
    updated_at          timestamptz  NULL,
    CONSTRAINT users_email_unique UNIQUE (email),
    CONSTRAINT users_role_check CHECK (role IN ('admin', 'operator'))
);

-- ---------------------------------------------------------------------
-- campaigns
-- ---------------------------------------------------------------------
CREATE TABLE campaigns (
    id            bigserial PRIMARY KEY,
    name          varchar(255) NOT NULL,
    source        varchar(100) NULL,
    external_ref  varchar(100) NULL,
    status        varchar(20)  NOT NULL DEFAULT 'active',
    created_by    bigint       NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    created_at    timestamptz  NULL,
    updated_at    timestamptz  NULL,
    CONSTRAINT campaigns_status_check CHECK (status IN ('active', 'paused', 'completed'))
);

CREATE INDEX campaigns_status_idx ON campaigns (status);
-- the same external campaign cannot be registered twice
CREATE UNIQUE INDEX campaigns_source_external_ref_unique
    ON campaigns (source, external_ref) WHERE external_ref IS NOT NULL;

-- ---------------------------------------------------------------------
-- leads
-- ---------------------------------------------------------------------
CREATE TABLE leads (
    id                    bigserial PRIMARY KEY,
    campaign_id           bigint        NOT NULL REFERENCES campaigns (id) ON DELETE RESTRICT,
    first_name            varchar(255)  NULL,
    last_name             varchar(255)  NULL,
    name                  varchar(255)  NOT NULL,
    company               varchar(255)  NOT NULL,
    email                 varchar(255)  NOT NULL,
    phone                 varchar(50)   NULL,
    website               varchar(255)  NULL,
    industry              varchar(100)  NULL,
    source                varchar(100)  NULL,
    owner_id              bigint        NULL REFERENCES users (id) ON DELETE SET NULL,
    stage                 varchar(30)   NOT NULL DEFAULT 'new',
    value                 numeric(12,2) NULL,
    tags                  jsonb         NOT NULL DEFAULT '[]'::jsonb,
    do_not_contact        boolean       NOT NULL DEFAULT false,
    next_action           varchar(500)  NULL,
    next_action_due_at    timestamptz   NULL,
    personal_form_token   varchar(64)   NOT NULL,
    last_contacted_at     timestamptz   NULL,
    deleted_at            timestamptz   NULL,
    created_at            timestamptz   NULL,
    updated_at            timestamptz   NULL,

    CONSTRAINT leads_personal_form_token_unique UNIQUE (personal_form_token),
    -- lets replies / form_submissions prove their campaign matches the lead's
    CONSTRAINT leads_id_campaign_unique UNIQUE (id, campaign_id),
    CONSTRAINT leads_stage_check CHECK (stage IN (
        'new', 'contacted', 'replied', 'form_sent', 'form_filled', 'deposit_paid',
        'sourcing', 'cvs_delivered', 'pilot', 'won', 'lost', 'nurture')),
    CONSTRAINT leads_tags_is_array CHECK (jsonb_typeof(tags) = 'array'),
    CONSTRAINT leads_value_non_negative CHECK (value IS NULL OR value >= 0),
    -- PRD 2.1: next action + due date required on every active lead.
    -- Won / Lost / Nurture may close it; archived leads are exempt.
    CONSTRAINT leads_active_requires_next_action CHECK (
        stage IN ('won', 'lost', 'nurture')
        OR deleted_at IS NOT NULL
        OR (next_action IS NOT NULL AND next_action_due_at IS NOT NULL))
);

-- PRD: email unique per campaign (case-insensitive, archived leads excluded)
CREATE UNIQUE INDEX leads_campaign_email_unique
    ON leads (campaign_id, lower(email)) WHERE deleted_at IS NULL;
CREATE INDEX leads_email_idx          ON leads (lower(email));
CREATE INDEX leads_campaign_stage_idx ON leads (campaign_id, stage);
CREATE INDEX leads_owner_idx          ON leads (owner_id);
CREATE INDEX leads_tags_gin_idx       ON leads USING gin (tags);
CREATE INDEX leads_do_not_contact_idx ON leads (do_not_contact) WHERE do_not_contact;
-- overdue next-action scan (dashboard, reminders, enforcement report)
CREATE INDEX leads_overdue_scan_idx   ON leads (next_action_due_at)
    WHERE deleted_at IS NULL AND stage NOT IN ('won', 'lost', 'nurture');

-- ---------------------------------------------------------------------
-- activities  (append-only timeline; also the audit trail for automations)
-- ---------------------------------------------------------------------
CREATE TABLE activities (
    id                    bigserial PRIMARY KEY,
    lead_id               bigint       NOT NULL REFERENCES leads (id) ON DELETE RESTRICT,
    user_id               bigint       NULL REFERENCES users (id) ON DELETE SET NULL,
    type                  varchar(20)  NOT NULL,
    body                  text         NOT NULL,
    next_action           varchar(500) NULL,
    next_action_due_at    timestamptz  NULL,
    is_overdue_snapshot   boolean      NOT NULL DEFAULT false,
    meta                  jsonb        NULL,
    created_at            timestamptz  NULL,
    updated_at            timestamptz  NULL,
    CONSTRAINT activities_type_check
        CHECK (type IN ('note', 'stage_change', 'email', 'call', 'task', 'system'))
);

CREATE INDEX activities_lead_timeline_idx ON activities (lead_id, created_at DESC);
CREATE INDEX activities_type_idx          ON activities (type);
-- dedupe for automation events (e.g. one overdue reminder per due date)
CREATE INDEX activities_system_event_idx  ON activities (lead_id, (meta ->> 'event'))
    WHERE type = 'system';

-- ---------------------------------------------------------------------
-- replies  (manual log in Phase 1)
-- ---------------------------------------------------------------------
CREATE TABLE replies (
    id               bigserial PRIMARY KEY,
    lead_id          bigint       NOT NULL,
    campaign_id      bigint       NOT NULL,
    channel          varchar(20)  NOT NULL DEFAULT 'email',
    subject          varchar(255) NULL,
    body             text         NULL,
    classification   varchar(20)  NOT NULL,
    received_at      timestamptz  NOT NULL,
    acknowledged_by  bigint       NULL REFERENCES users (id) ON DELETE RESTRICT,
    acknowledged_at  timestamptz  NULL,
    first_action_at  timestamptz  NULL,
    chase_sent_at    timestamptz  NULL,
    escalated_at     timestamptz  NULL,
    created_at       timestamptz  NULL,
    updated_at       timestamptz  NULL,

    -- guarantees replies.campaign_id always equals the lead's campaign
    CONSTRAINT replies_lead_campaign_fk FOREIGN KEY (lead_id, campaign_id)
        REFERENCES leads (id, campaign_id) ON DELETE RESTRICT,
    CONSTRAINT replies_channel_check CHECK (channel IN ('email')),
    CONSTRAINT replies_classification_check CHECK (classification IN (
        'interested', 'question', 'not_interested', 'out_of_office', 'bounce')),
    -- acknowledgement is recorded as a pair
    CONSTRAINT replies_ack_pair_check CHECK ((acknowledged_by IS NULL) = (acknowledged_at IS NULL))
);

CREATE INDEX replies_lead_idx            ON replies (lead_id);
CREATE INDEX replies_campaign_received_idx ON replies (campaign_id, received_at DESC);
CREATE INDEX replies_classification_idx  ON replies (classification);
-- chase / escalation / "unacknowledged first" scan: real replies awaiting acknowledgement
CREATE INDEX replies_pending_ack_idx     ON replies (received_at)
    WHERE acknowledged_at IS NULL AND classification NOT IN ('out_of_office', 'bounce');

-- ---------------------------------------------------------------------
-- form_submissions
-- ---------------------------------------------------------------------
CREATE TABLE form_submissions (
    id                bigserial PRIMARY KEY,
    lead_id           bigint        NOT NULL,
    campaign_id       bigint        NOT NULL,
    email             varchar(255)  NOT NULL,
    role              varchar(255)  NOT NULL,
    headcount         integer       NOT NULL,
    location          varchar(255)  NOT NULL,
    start_date        date          NULL,
    shift             varchar(255)  NULL,
    pay_band          varchar(100)  NULL,
    must_haves        jsonb         NOT NULL DEFAULT '[]'::jsonb,
    whatsapp          varchar(50)   NULL,
    whatsapp_consent  boolean       NOT NULL DEFAULT false,
    deposit_status    varchar(20)   NOT NULL DEFAULT 'not_requested',
    deposit_amount    numeric(8,2)  NULL,
    cvs_required      integer       NOT NULL DEFAULT 10,
    cvs_sourced       integer       NOT NULL DEFAULT 0,
    cvs_delivered     integer       NOT NULL DEFAULT 0,
    submitted_at      timestamptz   NOT NULL DEFAULT now(),
    created_at        timestamptz   NULL,
    updated_at        timestamptz   NULL,

    CONSTRAINT form_submissions_lead_campaign_fk FOREIGN KEY (lead_id, campaign_id)
        REFERENCES leads (id, campaign_id) ON DELETE RESTRICT,
    CONSTRAINT form_submissions_headcount_check CHECK (headcount > 0),
    -- guardrail: maximum 5 must-haves
    CONSTRAINT form_submissions_must_haves_check
        CHECK (jsonb_typeof(must_haves) = 'array' AND jsonb_array_length(must_haves) <= 5),
    CONSTRAINT form_submissions_deposit_status_check
        CHECK (deposit_status IN ('not_requested', 'requested', 'paid')),
    CONSTRAINT form_submissions_deposit_amount_check CHECK (
        deposit_amount IS NULL OR deposit_amount >= 0),
    CONSTRAINT form_submissions_deposit_amount_required CHECK (
        deposit_status = 'not_requested' OR deposit_amount IS NOT NULL),
    -- consent to WhatsApp is meaningless without a number
    CONSTRAINT form_submissions_whatsapp_consent_check CHECK (
        whatsapp_consent = false OR whatsapp IS NOT NULL),
    CONSTRAINT form_submissions_cv_counts_check CHECK (
        cvs_required >= 0 AND cvs_sourced >= 0 AND cvs_delivered >= 0)
);

CREATE INDEX form_submissions_lead_idx      ON form_submissions (lead_id);
CREATE INDEX form_submissions_campaign_idx  ON form_submissions (campaign_id, submitted_at DESC);
CREATE INDEX form_submissions_deposit_idx   ON form_submissions (deposit_status);

-- ---------------------------------------------------------------------
-- templates  (grouped by stage; placeholders filled at copy time)
-- ---------------------------------------------------------------------
CREATE TABLE templates (
    id          bigserial PRIMARY KEY,
    name        varchar(255) NOT NULL,
    stage       varchar(30)  NOT NULL,
    subject     varchar(255) NOT NULL,
    body        text         NOT NULL,
    is_active   boolean      NOT NULL DEFAULT true,
    created_by  bigint       NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    created_at  timestamptz  NULL,
    updated_at  timestamptz  NULL,
    CONSTRAINT templates_stage_check CHECK (stage IN (
        'new', 'contacted', 'replied', 'form_sent', 'form_filled', 'deposit_paid',
        'sourcing', 'cvs_delivered', 'pilot', 'won', 'lost', 'nurture'))
);

CREATE INDEX templates_stage_active_idx ON templates (stage, is_active);

-- ---------------------------------------------------------------------
-- settings  (key-value; ONLY the four keys below. SMTP lives in .env)
-- ---------------------------------------------------------------------
CREATE TABLE settings (
    key         varchar(100) PRIMARY KEY,
    value       text         NULL,
    created_at  timestamptz  NULL,
    updated_at  timestamptz  NULL
);

-- Launch values. wise_link and smtp_from_address stay NULL (TBD, never invented).
INSERT INTO settings (key, value, created_at, updated_at) VALUES
    ('notification_email', 'shahzad.ai.assistant@gmail.com', now(), now()),  -- TO VERIFY with Shahzad
    ('form_url',           'https://sourcerade.com/apply',   now(), now()),  -- PLACEHOLDER
    ('wise_link',          NULL,                             now(), now()),  -- TBD
    ('smtp_from_address',  NULL,                             now(), now())   -- TBD
ON CONFLICT (key) DO NOTHING;

COMMIT;
