import type { ReactNode } from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Panel({ title, icon: Icon, right, children, className, id, sticky }: { title: string; icon?: LucideIcon; right?: ReactNode; children: ReactNode; className?: string; id?: string; sticky?: boolean }) {
  return (
    <section id={id} className={cn('flex min-h-0 scroll-mt-12 flex-col rounded-xl border border-(--line) bg-(--panel) shadow-[0_1px_2px_rgba(16,24,40,0.05)]', className)}>
      <header className={cn('flex flex-wrap items-center justify-between gap-2 border-b border-(--line) px-4 py-3', sticky && 'sticky top-0 z-10 rounded-t-xl bg-(--panel)')}>
        <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          {Icon ? <Icon className="size-4 text-(--accent)" aria-hidden /> : null}
          {title}
        </h3>
        {right}
      </header>
      {children}
    </section>
  )
}

/** A section that starts closed: detail stays one click away instead of on screen. */
export function Fold({ title, icon: Icon, meta, children, defaultOpen, className }: { title: ReactNode; icon?: LucideIcon; meta?: ReactNode; children: ReactNode; defaultOpen?: boolean; className?: string }) {
  return (
    <details open={defaultOpen} className={cn('group border-b border-(--line) last:border-0', className)}>
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-xs font-medium hover:bg-(--panel-2) focus-visible:outline-2 focus-visible:outline-(--accent) [&::-webkit-details-marker]:hidden">
        {Icon ? <Icon className="size-3.5 text-(--muted)" aria-hidden /> : null}
        <span className="flex-1">{title}</span>
        {meta ? <span className="text-[11px] text-(--muted)">{meta}</span> : null}
        <ChevronDown className="size-3.5 text-(--muted) transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      {children}
    </details>
  )
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', className)}>{children}</span>
}

export function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('rounded-lg px-3 py-1 text-sm', active ? 'bg-(--fg) font-medium text-white' : 'text-(--muted) hover:text-(--fg)')}
    >
      {children}
    </button>
  )
}
