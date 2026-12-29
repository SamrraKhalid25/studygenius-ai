import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, FileWarning } from 'lucide-react'
import { Button } from '@/components/ui/Button'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

export function PdfViewer({ blob }: { blob: Blob | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pdf, setPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null)
  const [page, setPage] = useState(1)
  const [scale, setScale] = useState(1.15)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setPdf(null)
    if (!blob) { setError('PDF file is not available in this browser.'); setLoading(false); return }
    const url = URL.createObjectURL(blob)
    pdfjsLib.getDocument({ url }).promise
      .then((p) => { if (!cancelled) { setPdf(p); setPage(1) } })
      .catch(() => { if (!cancelled) setError('Could not open this PDF.') })
      .finally(() => { URL.revokeObjectURL(url); if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [blob])

  useEffect(() => {
    if (!pdf || !canvasRef.current) return
    let cancelled = false
    pdf.getPage(page).then((p) => {
      if (cancelled || !canvasRef.current) return
      const viewport = p.getViewport({ scale })
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const ratio = window.devicePixelRatio || 1
      canvas.width = viewport.width * ratio
      canvas.height = viewport.height * ratio
      canvas.style.width = `${viewport.width}px`
      canvas.style.height = `${viewport.height}px`
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      p.render({ canvas, canvasContext: ctx, viewport }).promise.catch(() => {})
    })
    return () => { cancelled = true }
  }, [pdf, page, scale])

  if (error) {
    return (
      <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center gap-3 text-slate-400">
        <FileWarning className="w-10 h-10 text-amber-300" />
        <p>{error}</p>
        <p className="text-xs max-w-sm">PDF preview works on the device/browser where the file was uploaded. Text-based AI features still work from saved text.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-3 p-3 border-b border-white/8 bg-white/[0.02] rounded-t-xl">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={!pdf || page <= 1}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-sm text-slate-300 min-w-[70px] text-center">Page {pdf ? page : '—'} / {pdf?.numPages || '—'}</span>
          <Button size="sm" variant="ghost" onClick={() => setPage((p) => Math.min(pdf?.numPages || 1, p + 1))} disabled={!pdf || page >= (pdf?.numPages || 1)}><ChevronRight className="w-4 h-4" /></Button>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setScale((s) => Math.max(0.6, s - 0.2))}><ZoomOut className="w-4 h-4" /></Button>
          <span className="text-xs text-slate-400 w-12 text-center">{Math.round(scale * 100)}%</span>
          <Button size="sm" variant="ghost" onClick={() => setScale((s) => Math.min(2, s + 0.2))}><ZoomIn className="w-4 h-4" /></Button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-4 flex justify-center bg-[#0b1020]/60 rounded-b-xl min-h-[500px]">
        {loading && <div className="self-center text-slate-400 text-sm">Loading PDF...</div>}
        <canvas ref={canvasRef} className="shadow-2xl bg-white" style={{ display: pdf ? 'block' : 'none' }} />
      </div>
    </div>
  )
}
