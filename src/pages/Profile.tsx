import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { User, Mail, Save, Lock, LogOut, Camera } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/contexts/ThemeContext'
import { useToast } from '@/contexts/ToastContext'
import { profileSchema, passwordChangeSchema, type ProfileForm, type PasswordChangeForm } from '@/lib/validators'
import { doc, updateDoc } from 'firebase/firestore'
import { ensureTodayGoal } from '@/services/studyService'
import { db, auth, storage } from '@/lib/firebase'
import { updateProfile as fbUpdateProfile } from 'firebase/auth'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'

export function ProfilePage() {
  const { profile, user, refreshProfile, logout, changePassword } = useAuth()
  const { showToast } = useToast()
  const { theme, setTheme } = useTheme()
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [notifications, setNotifications] = useState(profile?.notifications || { studyReminders: true, quizResults: true, weeklyProgress: true })

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema) as never,
    defaultValues: {
      name: profile?.name || user?.displayName || '',
      bio: profile?.bio || '',
      dailyGoalMinutes: profile?.dailyGoalMinutes || 60,
    },
  })

  const pwForm = useForm<PasswordChangeForm>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmNewPassword: '' },
  })

  const onSaveProfile = async (data: ProfileForm) => {
    if (!user || !db) return
    try {
      await updateDoc(doc(db, 'users', user.uid), { name: data.name, bio: data.bio || '', dailyGoalMinutes: data.dailyGoalMinutes, updatedAt: Date.now() })
      await ensureTodayGoal(user.uid, data.dailyGoalMinutes)
      if (auth?.currentUser) await fbUpdateProfile(auth.currentUser, { displayName: data.name })
      await refreshProfile()
      showToast('Profile updated.', 'success')
    } catch (e) {
      showToast((e as Error).message || 'Could not update profile.', 'error')
    }
  }

  const onToggleNotification = async (key: keyof typeof notifications) => {
    if (!user || !db) return
    const next = { ...notifications, [key]: !notifications[key] }
    setNotifications(next)
    try {
      await updateDoc(doc(db, 'users', user.uid), { notifications: next, updatedAt: Date.now() })
      await refreshProfile()
    } catch (e) {
      setNotifications(notifications)
      showToast((e as Error).message || 'Could not update notification setting.', 'error')
    }
  }

  const onChangePassword = async (data: PasswordChangeForm) => {
    try {
      await changePassword(data.currentPassword, data.newPassword)
      pwForm.reset()
      showToast('Password updated.', 'success')
    } catch (e) {
      const code = (e as { code?: string }).code
      showToast(code === 'auth/invalid-credential' ? 'Current password is incorrect.' : (e as Error).message || 'Could not update password.', 'error')
    }
  }

  const onAvatarChange = async (file?: File) => {
    if (!file || !user || !db || !storage) return
    if (!file.type.startsWith('image/')) { showToast('Please choose an image file.', 'error'); return }
    if (file.size > 3 * 1024 * 1024) { showToast('Image must be under 3MB.', 'error'); return }
    setAvatarLoading(true)
    try {
      const storageRef = ref(storage, `users/${user.uid}/avatar/${file.name}`)
      await uploadBytes(storageRef, file)
      const url = await getDownloadURL(storageRef)
      await updateDoc(doc(db, 'users', user.uid), { photoURL: url, updatedAt: Date.now() })
      if (auth?.currentUser) await fbUpdateProfile(auth.currentUser, { photoURL: url })
      await refreshProfile()
      showToast('Profile photo updated.', 'success')
    } catch (e) {
      showToast((e as Error).message || 'Could not upload photo.', 'error')
    } finally {
      setAvatarLoading(false)
    }
  }

  const name = profile?.name || user?.displayName || 'Student'
  const email = profile?.email || user?.email || ''
  const photo = profile?.photoURL || user?.photoURL || ''

  return (
    <div className="page-container space-y-6 max-w-5xl">
      <div>
        <p className="text-violet-300 text-sm font-medium mb-1">Account</p>
        <h1 className="font-[Space_Grotesk] text-3xl font-bold text-white">Profile & Settings</h1>
        <p className="text-slate-400 mt-2">Manage your account, goals, and preferences.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-4">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white text-2xl font-bold overflow-hidden border border-white/10">
                {photo ? <img src={photo} alt={name} className="w-full h-full object-cover" /> : name.slice(0,1).toUpperCase()}
              </div>
              <label className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-[#1a1330] border border-white/10 text-violet-200 flex items-center justify-center cursor-pointer hover:bg-violet-500/20 transition-colors">
                <Camera className="w-4 h-4" />
                <input type="file" accept="image/*" className="hidden" onChange={(e) => onAvatarChange(e.target.files?.[0])} disabled={avatarLoading} />
              </label>
            </div>
            <h2 className="text-lg font-semibold text-white">{name}</h2>
            <p className="text-sm text-slate-400 mb-4">{email}</p>
            {avatarLoading && <p className="text-xs text-violet-300 mb-3">Uploading photo...</p>}
            <div className="w-full space-y-2 text-left mt-2">
              <div className="p-3 rounded-xl bg-white/4 border border-white/8">
                <p className="text-xs text-slate-500">Daily goal</p>
                <p className="text-sm text-white font-medium">{profile?.dailyGoalMinutes || 60} minutes</p>
              </div>
              <div className="p-3 rounded-xl bg-white/4 border border-white/8">
                <p className="text-xs text-slate-500">Theme</p>
                <p className="text-sm text-white font-medium capitalize">{theme === 'light' ? 'Light' : 'Dark (premium)'}</p>
              </div>
            </div>
            <button onClick={() => logout()} className="mt-6 inline-flex items-center gap-2 text-sm text-rose-300 hover:text-rose-200">
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h3 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Profile information</h3>
            <p className="text-sm text-slate-400 mb-5">Update how your account appears.</p>
            <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Full name" icon={<User className="w-4 h-4" />} error={errors.name?.message} {...register('name')} />
                <Input label="Email" icon={<Mail className="w-4 h-4" />} value={email} disabled className="opacity-70" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-1.5">Bio</label>
                <textarea className="input-field min-h-[100px] resize-y" placeholder="A little about your study goals..." {...register('bio')} />
                {errors.bio && <p className="mt-1.5 text-xs text-rose-400">{errors.bio.message}</p>}
              </div>
              <Input label="Daily study goal (minutes)" type="number" min={5} max={720} error={errors.dailyGoalMinutes?.message} {...register('dailyGoalMinutes')} />
              <div className="flex justify-end">
                <Button type="submit" loading={isSubmitting}><Save className="w-4 h-4" /> Save changes</Button>
              </div>
            </form>
          </Card>

          <Card className="p-6">
            <h3 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Preferences</h3>
            <p className="text-sm text-slate-400 mb-5">Theme and notifications.</p>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-white/[0.03] border border-white/8">
                <div><p className="text-sm font-medium text-slate-100">Appearance</p><p className="text-xs text-slate-400 mt-1">Dark theme recommended for study sessions</p></div>
                <div className="flex gap-2">
                  {(['dark', 'light'] as const).map((t) => (
                    <button key={t} onClick={async () => { try { await setTheme(t); await refreshProfile(); } catch (e) { showToast((e as Error).message || 'Could not change theme.', 'error') } }} className={`px-3 py-2 rounded-lg text-sm capitalize border transition-colors ${theme === t ? 'text-white bg-violet-500/15 border-violet-500/30' : 'text-slate-400 border-white/8 hover:bg-white/5'}`}>{t}</button>
                  ))}
                </div>
              </div>
              {([
                ['studyReminders', 'Study reminders', 'Get nudges about your daily goal'],
                ['quizResults', 'Quiz results', 'Show a notification after a quiz'],
                ['weeklyProgress', 'Weekly progress', 'Weekly summary of your activity'],
              ] as const).map(([key, title, desc]) => (
                <div key={key} className="flex items-center justify-between gap-4 p-4 rounded-xl bg-white/[0.03] border border-white/8">
                  <div><p className="text-sm font-medium text-slate-100">{title}</p><p className="text-xs text-slate-400 mt-1">{desc}</p></div>
                  <button onClick={() => onToggleNotification(key)} className={`w-11 h-6 rounded-full p-0.5 transition-colors ${notifications[key] ? 'bg-violet-500' : 'bg-white/15'}`} aria-label={`Toggle ${title}`}>
                    <span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${notifications[key] ? 'translate-x-5' : ''}`} />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Password</h3>
            <p className="text-sm text-slate-400 mb-5">Change your password (email/password accounts).</p>
            <form onSubmit={pwForm.handleSubmit(onChangePassword)} className="space-y-4">
              <Input label="Current password" type="password" icon={<Lock className="w-4 h-4" />} error={pwForm.formState.errors.currentPassword?.message} {...pwForm.register('currentPassword')} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="New password" type="password" icon={<Lock className="w-4 h-4" />} error={pwForm.formState.errors.newPassword?.message} {...pwForm.register('newPassword')} />
                <Input label="Confirm new password" type="password" icon={<Lock className="w-4 h-4" />} error={pwForm.formState.errors.confirmNewPassword?.message} {...pwForm.register('confirmNewPassword')} />
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="secondary" loading={pwForm.formState.isSubmitting}>Update password</Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  )
}
