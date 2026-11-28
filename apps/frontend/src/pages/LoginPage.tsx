import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, KeyRound, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { ApiError } from '../lib/api/client'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import { ThemeToggle } from '../components/shared/ThemeToggle'

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Must be a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null)
    try {
      await login(values)
      navigate('/')
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message)
      } else {
        setServerError('An unexpected error occurred during login.')
      }
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[var(--bg-page)] text-[var(--text-main)]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#0F172A] p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6] text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight">Sourcerade CRM</p>
            <p className="text-xs text-slate-400">UK Recruitment Outsourcing</p>
          </div>
        </div>

        <div className="max-w-md space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Internal Operations Workspace
          </span>
          <h1 className="text-3xl font-bold tracking-tight leading-tight">
            Every prospect reply, next action, and delivery tracked in one place.
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Manage 12-stage recruitment pipelines, reply acknowledgements, client role submissions,
            and stage templates without losing track of a single lead.
          </p>
        </div>

        <p className="text-xs text-slate-500">
          Sourcerade Internal CRM &bull; Secured with Sanctum SPA Session Auth
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5CF6] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-bold text-[var(--text-main)]">Sourcerade CRM</span>
          </div>
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-md space-y-6 py-8">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-main)]">
              Sign in to Sourcerade
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Enter your workspace credentials to continue
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xs space-y-4">
            {serverError && <Alert variant="destructive">{serverError}</Alert>}

            <form id="login-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                  placeholder="••••••••"
                  autoComplete="current-password"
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

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                <KeyRound className="w-4 h-4" />
                Sign In
              </Button>
            </form>

            <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-muted)]">
              Need an operator account?{' '}
              <Link to="/register" className="font-semibold text-[#8B5CF6] hover:underline">
                Register here
              </Link>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-[var(--text-muted)]">
          Sourcerade CRM &bull; Internal Team Access Only
        </p>
      </div>
    </div>
  )
}
