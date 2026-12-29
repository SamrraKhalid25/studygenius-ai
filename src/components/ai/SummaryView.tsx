import { Copy, Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { SummaryContent } from '@/types'
import { useToast } from '@/contexts/ToastContext'

export function summaryToMarkdown(s: SummaryContent): string {
  let md = `# ${s.title}\n\n`
  if (s.overview) md += `## Overview\n${s.overview}\n\n`
  s.sections?.forEach((sec) => {
    md += `## ${sec.heading}\n${Array.isArray(sec.content) ? sec.content.map((c) => `- ${c}`).join('\n') : sec.content}\n\n`
  })
  if (s.keyPoints?.length) md += `## Key Points\n${s.keyPoints.map((p) => `- ${p}`).join('\n')}\n\n`
  if (s.concepts?.length) md += `## Important Concepts\n${s.concepts.map((c) => `### ${c.term}\n${c.explanation}`).join('\n\n')}\n\n`
  if (s.definitions?.length) md += `## Important Definitions\n${s.definitions.map((d) => `- **${d.term}:** ${d.definition}`).join('\n')}\n\n`
  if (s.raw) md += `${s.raw}\n`
  return md
}

export function SummaryView({ content }: { content: SummaryContent }) {
  const { showToast } = useToast()
  const md = summaryToMarkdown(content)
  const copy = async () => {
    await navigator.clipboard.writeText(md)
    showToast('Summary copied to clipboard.', 'success')
  }
  const download = () => {
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${content.title.replace(/[^a-z0-9 -]/gi, '').slice(0, 60) || 'summary'}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="print-content">
      <div className="no-print flex items-center justify-between gap-3 mb-5">
        <p className="text-xs text-slate-500">AI-generated · verify against your source material</p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={copy}><Copy className="w-4 h-4" /> Copy</Button>
          <Button variant="secondary" size="sm" onClick={download}><Download className="w-4 h-4" /> Export .md</Button>
          <Button variant="ghost" size="sm" onClick={() => window.print()}><Download className="w-4 h-4" /> Print / PDF</Button>
        </div>
      </div>
      <article className="prose prose-invert max-w-none space-y-6">
        <h1 className="font-[Space_Grotesk] text-2xl font-bold text-white">{content.title}</h1>
        {content.overview && <p className="text-slate-300 leading-relaxed">{content.overview}</p>}
        {content.sections?.map((sec, i) => (
          <section key={i}>
            <h2 className="text-lg font-semibold text-violet-200 mb-2">{sec.heading}</h2>
            {Array.isArray(sec.content) ? (
              <ul className="list-disc pl-5 text-slate-300 space-y-1.5">{sec.content.map((c, j) => <li key={j}>{c}</li>)}</ul>
            ) : <p className="text-slate-300 leading-relaxed">{sec.content}</p>}
          </section>
        ))}
        {content.keyPoints?.length ? (
          <section>
            <h2 className="text-lg font-semibold text-violet-200 mb-2">Key Points</h2>
            <ul className="list-disc pl-5 text-slate-300 space-y-1.5">{content.keyPoints.map((p, i) => <li key={i}>{p}</li>)}</ul>
          </section>
        ) : null}
        {content.concepts?.length ? (
          <section>
            <h2 className="text-lg font-semibold text-violet-200 mb-2">Important Concepts</h2>
            <div className="space-y-3">{content.concepts.map((c, i) => (
              <div key={i} className="p-4 rounded-xl bg-white/4 border border-white/8">
                <p className="font-semibold text-white mb-1">{c.term}</p>
                <p className="text-sm text-slate-300">{c.explanation}</p>
              </div>
            ))}</div>
          </section>
        ) : null}
        {content.definitions?.length ? (
          <section>
            <h2 className="text-lg font-semibold text-violet-200 mb-2">Definitions</h2>
            <div className="space-y-2">{content.definitions.map((d, i) => (
              <p key={i} className="text-slate-300"><span className="font-semibold text-white">{d.term}:</span> {d.definition}</p>
            ))}</div>
          </section>
        ) : null}
        {content.raw && <p className="text-slate-300 whitespace-pre-wrap">{content.raw}</p>}
      </article>
    </div>
  )
}
