import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LoginPage } from '../pages/LoginPage'
import * as authHook from '../features/auth/useAuth'
import { ApiError } from '../lib/api/client'
import { ThemeProvider } from '../components/shared/ThemeProvider'

vi.mock('../features/auth/useAuth')

function renderLoginPage() {
  return render(
    <ThemeProvider>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </ThemeProvider>
  )
}

describe('LoginPage', () => {
  it('displays validation errors when submitted with empty fields', async () => {
    vi.spyOn(authHook, 'useAuth').mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    })

    renderLoginPage()

    const submitBtn = screen.getByRole('button', { name: /sign in/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument()
      expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    })
  })

  it('submits valid credentials via useAuth().login', async () => {
    const mockLogin = vi.fn().mockResolvedValue({
      user: {
        id: 1,
        name: 'Shahzad Farooq',
        email: 'shahzad@sourcerade.test',
        email_verified_at: null,
        created_at: '',
        updated_at: '',
      },
      message: 'Authentication successful.',
    })

    vi.spyOn(authHook, 'useAuth').mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: mockLogin,
      register: vi.fn(),
      logout: vi.fn(),
    })

    renderLoginPage()

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'shahzad@sourcerade.test' },
    })
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'password' },
    })

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'shahzad@sourcerade.test',
        password: 'password',
      })
    })
  })

  it('displays server rate limit error message when login is throttled', async () => {
    const mockLogin = vi.fn().mockRejectedValue(
      new ApiError(429, 'Too many login attempts. Please try again later.')
    )

    vi.spyOn(authHook, 'useAuth').mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: mockLogin,
      register: vi.fn(),
      logout: vi.fn(),
    })

    renderLoginPage()

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'shahzad@sourcerade.test' },
    })
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'password' },
    })

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(screen.getByText(/too many login attempts/i)).toBeInTheDocument()
    })
  })
})
