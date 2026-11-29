import type { ReactNode } from 'react'

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g)
  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={index}
          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px] text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={index} className="italic">
          {part.slice(1, -1)}
        </em>
      )
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      const [, label, href] = linkMatch
      const safeHref = /^https?:\/\//i.test(href) ? href : '#'
      return (
        <a
          key={index}
          href={safeHref}
          target="_blank"
          rel="noreferrer"
          className="text-brand-blue underline underline-offset-4 hover:opacity-80"
        >
          {label}
        </a>
      )
    }
    return part
  })
}

export function MarkdownPreview({ content }: { content: string }) {
  if (!content.trim()) {
    return <p className="text-meta">Nothing written yet. Switch to Write to start composing.</p>
  }

  const lines = content.split('\n')

  return (
    <div className="space-y-2.5 text-body text-foreground">
      {lines.map((line, index) => {
        if (line.startsWith('### ')) {
          return (
            <h3 key={index} className="pt-1 text-sm font-semibold text-foreground">
              {renderInline(line.slice(4))}
            </h3>
          )
        }
        if (line.startsWith('## ')) {
          return (
            <h2 key={index} className="pt-2 text-base font-semibold text-foreground">
              {renderInline(line.slice(3))}
            </h2>
          )
        }
        if (line.startsWith('# ')) {
          return (
            <h1 key={index} className="pt-2 text-lg font-semibold text-foreground">
              {renderInline(line.slice(2))}
            </h1>
          )
        }
        if (line.startsWith('> ')) {
          return (
            <blockquote
              key={index}
              className="border-l-2 border-brand-teal pl-3 text-text-secondary italic"
            >
              {renderInline(line.slice(2))}
            </blockquote>
          )
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-teal" />
              <span>{renderInline(line.slice(2))}</span>
            </div>
          )
        }
        if (!line.trim()) {
          return <div key={index} className="h-2" />
        }
        return (
          <p key={index} className="leading-relaxed">
            {renderInline(line)}
          </p>
        )
      })}
    </div>
  )
}
