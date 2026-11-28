import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Sparkles, UserPlus } from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { ApiError } from '../lib/api/client'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import { ThemeToggle } from '../components/shared/ThemeToggle'

const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().min(1, 'Email is required').email('Must be a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    password_confirmation: z.string().min(1, 'Password confirmation is required'),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'Passwords do not match',
    path: ['password_confirmation'],
  })

type RegisterFormValues = z.infer<typeof registerSchema>

export function RegisterPage() {
  const { register: registerUser } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [registrationDisabled, setRegistrationDisabled] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      password_confirmation: '',
    },
  })

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null)
    try {
      await registerUser(values)
      navigate('/')
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setRegistrationDisabled(true)
          setServerError(err.message || 'Registration is disabled by the administrator.')
        } else if (err.errors) {
          Object.entries(err.errors).forEach(([field, messages]) => {
            setError(field as keyof RegisterFormValues, {
              type: 'server',
              message: messages[0],
            })
          })
        } else {
          setServerError(err.message)
        }
      } else {
        setServerError('An unexpected error occurred during registration.')
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg-page)] text-[var(--text-main)] p-6 sm:p-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5CF6] text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-bold">Sourcerade CRM</span>
        </div>
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md space-y-6 py-8">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight">Create Team Account</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Register an account if self-registration is enabled
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xs space-y-4">
          {serverError && (
            <Alert variant={registrationDisabled ? 'warning' : 'destructive'}>{serverError}</Alert>
          )}

          {!registrationDisabled && (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input
                label="Full Name"
                placeholder="Aiman Mustafa"
                autoComplete="name"
                error={errors.name?.message}
                {...register('name')}
              />

              <Input
                label="Email address"
                type="email"
                placeholder="name@sourcerade.com"
                autoComplete="email"
                error={errors.email?.message}
                {...register('email')}
              />

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  error={errors.password?.message}
                  className="pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-[30px] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <Input
                label="Confirm Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Re-enter password"
                autoComplete="new-password"
                error={errors.password_confirmation?.message}
                {...register('password_confirmation')}
              />

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                <UserPlus className="w-4 h-4" />
                Create Account
              </Button>
            </form>
          )}

          <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-muted)]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#8B5CF6] hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[var(--text-muted)]">
        Sourcerade CRM &bull; Internal Team Access
      </p>
    </div>
  )
}
