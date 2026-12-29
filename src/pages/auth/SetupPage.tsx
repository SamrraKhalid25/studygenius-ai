import { AlertTriangle, Copy, ExternalLink } from 'lucide-react'
import { Brand } from '@/components/layout/Brand'
import { isFirebaseConfigured } from '@/lib/firebase'
import { useToast } from '@/contexts/ToastContext'

const envBlock = `VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_API_BASE_URL=http://localhost:5001`

export function SetupPage() {
  const { showToast } = useToast()
  const copy = async () => {
    await navigator.clipboard.writeText(envBlock)
    showToast('Env template copied', 'success')
  }
  return (
    <div className="min-h-screen bg-[#0a0f1e] text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <div className="mb-8 flex justify-center"><Brand /></div>
        <div className="glass-card p-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-[Space_Grotesk] text-2xl font-bold text-white mb-2">Firebase setup required</h1>
              <p className="text-slate-400 leading-relaxed">
                StudyGenius is installed, but it needs your Firebase project keys before authentication and data features can work.
                {isFirebaseConfigured ? ' Firebase appears configured — try going to the login page.' : ' Firebase is not configured yet.'}
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-black/30 border border-white/10 overflow-hidden mb-5">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/3">
              <span className="text-sm text-slate-300 font-medium">.env (project root)</span>
              <button onClick={copy} className="inline-flex items-center gap-2 text-xs text-violet-300 hover:text-violet-200">
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>
            <pre className="p-4 text-sm text-slate-300 overflow-x-auto"><code>{envBlock}</code></pre>
          </div>
          <ol className="space-y-3 text-sm text-slate-300 mb-6 list-decimal list-inside">
            <li>Create a Firebase project and enable <span className="text-white">Authentication</span> (Email/Password + Google).</li>
            <li>Create a <span className="text-white">Firestore Database</span>. Storage is optional in Option B mode.</li>
            <li>Copy your web app config into <span className="text-white">.env</span> in the project root.</li>
            <li>Restart the dev server (<span className="text-white">npm run dev</span>).</li>
          </ol>
          <div className="flex flex-wrap gap-3">
            <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-primary text-sm">
              Open Firebase Console <ExternalLink className="w-4 h-4" />
            </a>
            <a href="/login" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 text-sm text-slate-100">
              Go to login
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
