import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { AuthLayout } from './AuthLayout'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { forgotPasswordSchema, type ForgotPasswordForm } from '@/lib/validators'

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth()
  const { showToast } = useToast()
  const [sent, setSent] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting }, getValues } = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (data: ForgotPasswordForm) => {
    try {
      await resetPassword(data.email)
      setSent(true)
    } catch (err) {
      const code = (err as { code?: string })?.code
      const msg = code === 'auth/user-not-found' ? 'No account found with this email.' : (err as Error)?.message || 'Could not send reset email.'
      showToast(msg, 'error')
    }
  }

  return (
    <AuthLayout title="Reset your password" subtitle="We'll send you a link to create a new password.">
      {sent ? (
        <div className="glass-card p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">Check your inbox</h3>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            If an account exists for <span className="text-slate-200">{getValues('email')}</span>, a password reset link has been sent.
          </p>
          <Link to="/login" className="inline-flex items-center gap-2 text-violet-300 hover:text-violet-200 text-sm font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Email address" type="email" placeholder="you@example.com" icon={<Mail className="w-4 h-4" />} error={errors.email?.message} {...register('email')} />
          <Button type="submit" loading={isSubmitting} className="w-full" size="lg">Send reset link</Button>
          <p className="text-center">
            <Link to="/login" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200">
              <ArrowLeft className="w-4 h-4" /> Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  )
}
