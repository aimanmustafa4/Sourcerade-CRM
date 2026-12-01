import { apiClient } from './client'
import type { User } from '../../types/auth'
import type {
  Activity,
  Campaign,
  DashboardResponse,
  FormSubmission,
  Lead,
  PaginatedResponse,
  Reply,
  SettingsMap,
  Template,
} from '../../types/crm'

function toQueryString(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') {
      search.set(k, String(v))
    }
  })
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export const crmApi = {
  getDashboard: () => apiClient.get<DashboardResponse>('/api/v1/dashboard'),
  getUsers: () => apiClient.get<{ data: User[] }>('/api/v1/users'),

  // Campaigns
  getCampaigns: (params: Record<string, string | number | undefined> = {}) =>
    apiClient.get<PaginatedResponse<Campaign>>(`/api/v1/campaigns${toQueryString(params)}`),
  createCampaign: (data: Record<string, unknown>) =>
    apiClient.post<{ data: Campaign }>('/api/v1/campaigns', data),
  updateCampaign: (id: number, data: Record<string, unknown>) =>
    apiClient.patch<{ data: Campaign }>(`/api/v1/campaigns/${id}`, data),
  deleteCampaign: (id: number) => apiClient.delete<{ message: string }>(`/api/v1/campaigns/${id}`),

  // Leads
  getLeads: (params: Record<string, string | number | boolean | undefined> = {}) =>
    apiClient.get<PaginatedResponse<Lead>>(`/api/v1/leads${toQueryString(params)}`),
  getLead: (id: number) => apiClient.get<{ data: Lead }>(`/api/v1/leads/${id}`),
  createLead: (data: Record<string, unknown>) =>
    apiClient.post<{ data: Lead }>('/api/v1/leads', data),
  updateLead: (id: number, data: Record<string, unknown>) =>
    apiClient.patch<{ data: Lead }>(`/api/v1/leads/${id}`, data),
  deleteLead: (id: number) => apiClient.delete<{ message: string }>(`/api/v1/leads/${id}`),
  restoreLead: (id: number) => apiClient.post<{ data: Lead }>(`/api/v1/leads/${id}/restore`),

  // Activities
  getActivities: (params: Record<string, string | number | undefined> = {}) =>
    apiClient.get<PaginatedResponse<Activity>>(`/api/v1/activities${toQueryString(params)}`),
  createActivity: (data: Record<string, unknown>) =>
    apiClient.post<{ data: Activity }>('/api/v1/activities', data),

  // Replies
  getReplies: (params: Record<string, string | number | undefined> = {}) =>
    apiClient.get<PaginatedResponse<Reply>>(`/api/v1/replies${toQueryString(params)}`),
  createReply: (data: Record<string, unknown>) =>
    apiClient.post<{ data: Reply }>('/api/v1/replies', data),
  updateReply: (id: number, data: Record<string, unknown>) =>
    apiClient.patch<{ data: Reply }>(`/api/v1/replies/${id}`, data),
  acknowledgeReply: (id: number) =>
    apiClient.post<{ data: Reply }>(`/api/v1/replies/${id}/acknowledge`),
  actionReply: (id: number) => apiClient.post<{ data: Reply }>(`/api/v1/replies/${id}/action`),

  // Form Submissions
  getFormSubmissions: (params: Record<string, string | number | undefined> = {}) =>
    apiClient.get<PaginatedResponse<FormSubmission>>(
      `/api/v1/form-submissions${toQueryString(params)}`
    ),
  updateFormSubmission: (id: number, data: Record<string, unknown>) =>
    apiClient.patch<{ data: FormSubmission }>(`/api/v1/form-submissions/${id}`, data),

  // Templates
  getTemplates: (params: Record<string, string | number | boolean | undefined> = {}) =>
    apiClient.get<PaginatedResponse<Template>>(`/api/v1/templates${toQueryString(params)}`),
  createTemplate: (data: Record<string, unknown>) =>
    apiClient.post<{ data: Template }>('/api/v1/templates', data),
  updateTemplate: (id: number, data: Record<string, unknown>) =>
    apiClient.patch<{ data: Template }>(`/api/v1/templates/${id}`, data),
  deleteTemplate: (id: number) => apiClient.delete<{ message: string }>(`/api/v1/templates/${id}`),
  renderTemplate: (templateId: number, leadId: number) =>
    apiClient.get<{ subject: string; body: string }>(
      `/api/v1/templates/${templateId}/render/${leadId}`
    ),

  // Settings & Profile
  getSettings: () => apiClient.get<{ settings: SettingsMap }>('/api/v1/settings'),
  updateSettings: (data: Partial<SettingsMap>) =>
    apiClient.patch<{ settings: SettingsMap }>('/api/v1/settings', data),
  updateProfile: (data: { name: string }) =>
    apiClient.patch<{ user: User; message: string }>('/api/v1/profile', data),
  updatePassword: (data: {
    current_password: string
    password: string
    password_confirmation: string
  }) => apiClient.patch<{ message: string }>('/api/v1/profile/password', data),
}
