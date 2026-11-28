import { createBrowserRouter, Navigate } from 'react-router-dom'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { ProtectedRoute } from '../components/shared/ProtectedRoute'
import { PublicRoute } from '../components/shared/PublicRoute'
import { ActivitiesPage } from '../pages/ActivitiesPage'
import { CampaignsPage } from '../pages/CampaignsPage'
import { DashboardPage } from '../pages/DashboardPage'
import { FormsPage } from '../pages/FormsPage'
import { LeadsPage } from '../pages/LeadsPage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ProfilePage } from '../pages/ProfilePage'
import { RegisterPage } from '../pages/RegisterPage'
import { RepliesPage } from '../pages/RepliesPage'
import { SettingsPage } from '../pages/SettingsPage'
import { TemplatesPage } from '../pages/TemplatesPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'leads', element: <LeadsPage /> },
      { path: 'campaigns', element: <CampaignsPage /> },
      { path: 'activities', element: <ActivitiesPage /> },
      { path: 'replies', element: <RepliesPage /> },
      { path: 'forms', element: <FormsPage /> },
      { path: 'templates', element: <TemplatesPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },
  {
    path: '/dashboard',
    element: <Navigate to="/" replace />,
  },
  {
    path: '/login',
    element: (
      <PublicRoute>
        <LoginPage />
      </PublicRoute>
    ),
  },
  {
    path: '/register',
    element: (
      <PublicRoute>
        <RegisterPage />
      </PublicRoute>
    ),
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
