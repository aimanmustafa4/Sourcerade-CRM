import { ServerCrash } from 'lucide-react'
import { Alert } from '../ui/Alert'

interface BackendPendingBannerProps {
  endpoint: string
  description?: string
}

export function BackendPendingBanner({ endpoint, description }: BackendPendingBannerProps) {
  return (
    <Alert variant="info" title={`Backend endpoint pending: ${endpoint}`}>
      <div className="flex items-start gap-2">
        <ServerCrash className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6] hidden sm:block" />
        <span>
          {description ||
            `This module is wired to the Sourcerade CRM schema, but ${endpoint} is not yet registered in apps/backend/routes/api.php. No placeholder or fabricated data is shown.`}
        </span>
      </div>
    </Alert>
  )
}
