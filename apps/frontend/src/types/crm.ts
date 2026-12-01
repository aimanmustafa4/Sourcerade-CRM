export type UserRole = 'admin' | 'operator'

export type CampaignStatus = 'active' | 'paused' | 'completed'

export type LeadStage =
  | 'new'
  | 'contacted'
  | 'replied'
  | 'form_sent'
  | 'form_filled'
  | 'deposit_paid'
  | 'sourcing'
  | 'cvs_delivered'
  | 'pilot'
  | 'won'
  | 'lost'
  | 'nurture'

export type ActivityType = 'note' | 'stage_change' | 'email' | 'call' | 'task' | 'system'

export type ReplyChannel = 'email'

export type ReplyClassification =
  | 'interested'
  | 'question'
  | 'not_interested'
  | 'out_of_office'
  | 'bounce'

export type DepositStatus = 'not_requested' | 'requested' | 'paid'

export interface LeadStageMeta {
  value: LeadStage
  label: string
  position: number
  isActive: boolean
}

export const LEAD_STAGES: LeadStageMeta[] = [
  { value: 'new', label: 'New', position: 1, isActive: true },
  { value: 'contacted', label: 'Contacted', position: 2, isActive: true },
  { value: 'replied', label: 'Replied', position: 3, isActive: true },
  { value: 'form_sent', label: 'Form sent', position: 4, isActive: true },
  { value: 'form_filled', label: 'Form filled', position: 5, isActive: true },
  { value: 'deposit_paid', label: 'Deposit paid', position: 6, isActive: true },
  { value: 'sourcing', label: 'Sourcing', position: 7, isActive: true },
  { value: 'cvs_delivered', label: 'CVs delivered', position: 8, isActive: true },
  { value: 'pilot', label: 'Pilot', position: 9, isActive: true },
  { value: 'won', label: 'Won', position: 10, isActive: false },
  { value: 'lost', label: 'Lost', position: 11, isActive: false },
  { value: 'nurture', label: 'Nurture', position: 12, isActive: false },
]

export interface Campaign {
  id: number
  name: string
  source: string | null
  external_ref: string | null
  status: CampaignStatus
  created_by: number
  leads_count?: number
  created_at: string
  updated_at: string
}

export interface Lead {
  id: number
  campaign_id: number
  first_name: string | null
  last_name: string | null
  name: string
  company: string
  email: string
  phone: string | null
  website: string | null
  industry: string | null
  source: string | null
  owner_id: number | null
  stage: LeadStage
  value: string | null
  tags: string[]
  do_not_contact: boolean
  next_action: string | null
  next_action_due_at: string | null
  personal_form_token: string
  last_contacted_at: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
  campaign?: Campaign
  owner?: { id: number; name: string; email: string } | null
}

export interface Activity {
  id: number
  lead_id: number
  user_id: number | null
  type: ActivityType
  body: string
  next_action: string | null
  next_action_due_at: string | null
  is_overdue_snapshot: boolean
  meta: Record<string, unknown> | null
  created_at: string
  updated_at: string
  lead?: Pick<Lead, 'id' | 'name' | 'company'>
  user?: { id: number; name: string } | null
}

export interface Reply {
  id: number
  lead_id: number
  campaign_id: number
  channel: ReplyChannel
  subject: string | null
  body: string | null
  classification: ReplyClassification
  received_at: string
  acknowledged_by: number | null
  acknowledged_at: string | null
  first_action_at: string | null
  chase_sent_at: string | null
  escalated_at: string | null
  created_at: string
  updated_at: string
  lead?: Pick<Lead, 'id' | 'name' | 'company' | 'email'>
  campaign?: Pick<Campaign, 'id' | 'name'>
}

export interface FormSubmission {
  id: number
  lead_id: number
  campaign_id: number
  email: string
  role: string
  headcount: number
  location: string
  start_date: string | null
  shift: string | null
  pay_band: string | null
  must_haves: string[]
  whatsapp: string | null
  whatsapp_consent: boolean
  deposit_status: DepositStatus
  deposit_amount: string | null
  cvs_required: number
  cvs_sourced: number
  cvs_delivered: number
  submitted_at: string
  created_at: string
  updated_at: string
  lead?: Pick<Lead, 'id' | 'name' | 'company'>
  campaign?: Pick<Campaign, 'id' | 'name'>
}

export interface Template {
  id: number
  name: string
  stage: LeadStage
  subject: string
  body: string
  is_active: boolean
  created_by: number
  created_at: string
  updated_at: string
}

export interface SettingItem {
  key: 'notification_email' | 'form_url' | 'wise_link' | 'smtp_from_address'
  value: string | null
  updated_at: string | null
}

export interface SettingsMap {
  notification_email: string | null
  form_url: string | null
  wise_link: string | null
  smtp_from_address: string | null
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: PaginationMeta
}

export interface DashboardStageCount {
  stage: LeadStage
  label: string
  position: number
  is_active: boolean
  count: number
}

export interface DashboardResponse {
  kpis: {
    total_leads: number
    active_leads: number
    active_campaigns: number
    pending_follow_ups: number
    replies_received: number
    unacknowledged_replies: number
    converted_leads: number
  }
  stage_distribution: DashboardStageCount[]
  recent_activities: Activity[]
  recent_leads: Lead[]
  recent_replies: Reply[]
  upcoming_follow_ups: Lead[]
}
