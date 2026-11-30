import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Panel({ title, right, children, className, id, sticky }: { title: string; right?: ReactNode; children: ReactNode; className?: string; id?: string; sticky?: boolean }) {
  return (
    <section id={id} className={cn('flex min-h-0 scroll-mt-12 flex-col rounded-2xl border border-(--line) bg-(--panel) shadow-[0_1px_2px_rgba(16,24,40,0.05)]', className)}>
      <header className={cn('flex flex-wrap items-center justify-between gap-2 border-b border-(--line) px-4 py-3', sticky && 'sticky top-0 z-10 rounded-t-2xl bg-(--panel)')}>
        <h3 className="text-base font-bold">{title}</h3>
        {right}
      </header>
      {children}
    </section>
  )
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-medium', className)}>{children}</span>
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
