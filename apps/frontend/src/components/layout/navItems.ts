import {
  Activity,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Mail,
  Megaphone,
  Settings,
  Users,
} from 'lucide-react'

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, group: 'core' },
  { to: '/leads', label: 'Leads', icon: Users, group: 'core' },
  { to: '/campaigns', label: 'Campaigns', icon: Megaphone, group: 'core' },
  { to: '/activities', label: 'Activities', icon: Activity, group: 'core' },
  { to: '/replies', label: 'Replies', icon: Mail, group: 'engagement' },
  { to: '/forms', label: 'Form Submissions', icon: FileSpreadsheet, group: 'engagement' },
  { to: '/templates', label: 'Templates', icon: FileText, group: 'engagement' },
  { to: '/settings', label: 'Settings', icon: Settings, group: 'system' },
] as const
