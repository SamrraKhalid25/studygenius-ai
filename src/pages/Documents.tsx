import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { UploadCloud, FileText, Search, Trash2, ExternalLink, Loader2, AlertCircle, BookOpen, Pencil, Folder } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { listDocuments, uploadDocument, deleteDocument, updateDocumentMeta } from '@/services/documentService'
import type { DocumentItem } from '@/types'
import { formatBytes, formatDate } from '@/lib/utils'

export function DocumentsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [docs, setDocs] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState('')
  const [queryText, setQueryText] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    if (!user) return
    setLoading(true)
    try {
      setDocs(await listDocuments(user.uid))
    } catch (e) {
      showToast((e as Error).message || 'Failed to load documents.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [user?.uid])

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase()
    if (!q) return docs
    return docs.filter((d) => d.title.toLowerCase().includes(q) || d.fileName.toLowerCase().includes(q))
  }, [docs, queryText])

  const handleFiles = async (files: FileList | File[]) => {
    const file = Array.from(files).find((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))
    if (!file) { showToast('Please select a PDF file.', 'error'); return }
    if (!user) return
    setUploading(true)
    setUploadMsg('Preparing upload...')
    try {
      const doc = await uploadDocument(user.uid, file, setUploadMsg)
      setDocs((prev) => [doc, ...prev])
      showToast('Document uploaded successfully.', 'success')
    } catch (e) {
      showToast((e as Error).message || 'Upload failed.', 'error')
    } finally {
      setUploading(false)
      setUploadMsg('')
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const onOrganize = async (item: DocumentItem) => {
    const nextTitle = prompt('Document title', item.title)
    if (nextTitle === null) return
    const nextSubject = prompt('Subject / category (optional)', item.subject || '')
    if (nextSubject === null) return
    try {
      await updateDocumentMeta(item.id, {
        title: nextTitle.trim() || item.title,
        subject: nextSubject.trim(),
        tags: nextSubject.trim() ? [nextSubject.trim().toLowerCase()] : [],
      })
      setDocs((prev) => prev.map((d) => d.id === item.id ? { ...d, title: nextTitle.trim() || item.title, subject: nextSubject.trim(), tags: nextSubject.trim() ? [nextSubject.trim().toLowerCase()] : [] } : d))
      showToast('Document organized.', 'success')
    } catch (e) {
      showToast((e as Error).message || 'Could not organize document.', 'error')
    }
  }

  const onDelete = async (item: DocumentItem) => {
    if (!confirm(`Delete "${item.title}"? This will remove it from your workspace.`)) return
    setBusyId(item.id)
    try {
      await deleteDocument(item)
      setDocs((prev) => prev.filter((d) => d.id !== item.id))
      showToast('Document deleted.', 'success')
    } catch (e) {
      showToast((e as Error).message || 'Could not delete document.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="page-container space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-violet-300 text-sm font-medium mb-1">Study workspace</p>
          <h1 className="font-[Space_Grotesk] text-3xl font-bold text-white">Documents</h1>
          <p className="text-slate-400 mt-2">Upload PDFs and turn them into summaries, quizzes, and flashcards.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={queryText} onChange={(e) => setQueryText(e.target.value)} placeholder="Search documents..." className="input-field pl-9 py-2.5 w-full sm:w-64" />
          </div>
        </div>
      </div>

      <Card
        className={`p-8 border-dashed transition-all ${dragOver ? 'border-violet-400/70 bg-violet-500/10' : 'border-violet-500/25 bg-violet-500/[0.03]'}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files) }}
      >
        <div className="max-w-xl mx-auto text-center">
          <div className="w-16 h-16 rounded-2xl bg-violet-500/15 text-violet-300 flex items-center justify-center mx-auto mb-4">
            {uploading ? <Loader2 className="w-8 h-8 animate-spin" /> : <UploadCloud className="w-8 h-8" />}
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">{uploading ? 'Uploading document...' : 'Upload a PDF'}</h2>
          <p className="text-slate-400 mb-5">
            {uploading ? uploadMsg : 'Drag and drop your study material here, or choose a file. We’ll extract the text so AI tools can work with it.'}
          </p>
          <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => e.target.files && handleFiles(e.target.files)} />
          <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
            <UploadCloud className="w-4 h-4" /> {uploading ? 'Processing...' : 'Choose PDF'}
          </Button>
          <p className="text-xs text-slate-500 mt-4">PDF only · max 15MB · stored locally in this browser (Option B, no Firebase Storage)</p>
        </div>
      </Card>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white">Your library</h2>
          <span className="text-sm text-slate-400">{filtered.length} document{filtered.length === 1 ? '' : 's'}</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1,2,3].map((i) => <div key={i} className="glass-card p-5 h-40 skeleton" />)}
          </div>
        ) : filtered.length === 0 ? (
          <Card className="p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/5 text-slate-400 flex items-center justify-center mx-auto mb-4"><BookOpen className="w-7 h-7" /></div>
            <p className="text-white font-medium mb-1">{queryText ? 'No matching documents' : 'No documents yet'}</p>
            <p className="text-sm text-slate-400">{queryText ? 'Try a different search.' : 'Upload your first PDF to get started.'}</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <AnimatePresence>
              {filtered.map((doc) => (
                <motion.div key={doc.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}>
                  <Card className="p-5 h-full flex flex-col glass-hover">
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 border border-violet-500/20 flex items-center justify-center text-violet-300 flex-shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-white font-semibold truncate" title={doc.title}>{doc.title}</h3>
                        <p className="text-xs text-slate-500 mt-1 truncate">{doc.fileName}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span>{formatDate(doc.uploadedAt)}</span>
                      <span>•</span>
                      <span>{formatBytes(doc.fileSize)}</span>
                      {doc.pageCount ? <><span>•</span><span>{doc.pageCount} pages</span></> : null}
                    </div>

                    <div className="mt-3">
                      {doc.extractionStatus === 'ready' && <span className="inline-flex items-center text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-full">Text ready for AI</span>}
                      {doc.extractionStatus === 'processing' && <span className="inline-flex items-center text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-full">Processing text...</span>}
                      {doc.extractionStatus === 'error' && <span className="inline-flex items-center gap-1 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 px-2 py-1 rounded-full"><AlertCircle className="w-3 h-3" /> Extraction issue</span>}
                      {doc.extractionStatus === 'pending' && <span className="inline-flex items-center text-xs text-slate-300 bg-white/5 border border-white/10 px-2 py-1 rounded-full">Pending</span>}
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/8 flex items-center justify-between gap-3">
                      <Link to={`/documents/${doc.id}`} className="inline-flex items-center gap-2 text-sm text-violet-300 hover:text-violet-200 font-medium">
                        Open workspace <ExternalLink className="w-4 h-4" />
                      </Link>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onOrganize(doc)}
                          className="p-2 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-violet-500/10 transition-colors"
                          title="Rename / organize"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(doc)}
                          disabled={busyId === doc.id}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                          title="Delete document"
                        >
                          {busyId === doc.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  )
}
