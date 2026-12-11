'use client'

import type { ReactElement, ReactNode } from 'react'
import { Tooltip } from '@base-ui/react/tooltip'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { GlassTabs } from '@/components/liquid-glass'

export function Panel({ title, icon: Icon, right, children, className, id, sticky }: { title: ReactNode; icon?: LucideIcon; right?: ReactNode; children: ReactNode; className?: string; id?: string; sticky?: boolean }) {
  return (
    <section id={id} className={cn('panel flex min-h-0 scroll-mt-12 flex-col rounded-2xl', className)}>
      <header className={cn('flex flex-wrap items-center justify-between gap-2 border-b border-(--line) px-(--pad) py-2.5', sticky && 'sticky top-0 z-10 rounded-t-2xl bg-(--panel)')}>
        <h3 className="flex min-w-0 items-center gap-2 text-[15px] font-semibold tracking-tight">
          {Icon ? <IconTile icon={Icon} /> : null}
          {title}
        </h3>
        {right}
      </header>
      {children}
    </section>
  )
}

/** A small rounded tile holding an icon: the visual anchor of a heading or a row. */
export function IconTile({ icon: Icon, tone = 'accent', size = 'md' }: { icon: LucideIcon; tone?: 'accent' | 'up' | 'down' | 'warn' | 'muted' | 'violet' | 'teal'; size?: 'sm' | 'md' }) {
  const tones = {
    accent: 'bg-(--accent)/12 text-(--accent)',
    violet: 'bg-(--violet)/12 text-(--violet)',
    teal: 'bg-(--teal)/12 text-(--teal)',
    up: 'bg-(--up-bg) text-(--up)',
    down: 'bg-(--down-bg) text-(--down)',
    warn: 'bg-(--warn-bg) text-(--warn)',
    muted: 'bg-(--panel-2) text-(--muted)',
  }
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-lg', size === 'sm' ? 'size-6 [&_svg]:size-3.5' : 'size-7 [&_svg]:size-4', tones[tone])} aria-hidden>
      <Icon />
    </span>
  )
}

/** Hover / focus tooltip. Detail lives here instead of on screen. */
export function Tip({ content, children }: { content: ReactNode; children: ReactElement }) {
  if (!content) return children
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6} className="z-50">
          <Tooltip.Popup className="fa-panel max-w-64 rounded-xl px-3 py-2 text-xs leading-snug text-(--fg) shadow-lg">{content}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

/** Liquid-glass segmented control. */
export function Segmented<T extends string>({ value, onChange, options, label, size = 'sm', className }: { value: T; onChange: (v: T) => void; options: readonly { value: T; label: ReactNode; icon?: ReactNode }[]; label: string; size?: 'sm' | 'md'; className?: string }) {
  return <GlassTabs options={options} value={value} onValueChange={onChange} aria-label={label} size={size} className={className} />
}

/** A section that starts closed: detail stays one click away instead of on screen. */
export function Fold({ title, icon: Icon, meta, children, defaultOpen, className }: { title: ReactNode; icon?: LucideIcon; meta?: ReactNode; children: ReactNode; defaultOpen?: boolean; className?: string }) {
  return (
    <details open={defaultOpen} className={cn('group border-b border-(--line) last:border-0', className)}>
      <summary className="flex cursor-pointer list-none items-center gap-2 px-(--pad) py-2.5 text-xs font-medium hover:bg-(--panel-2)/60 focus-visible:outline-2 focus-visible:outline-(--accent) [&::-webkit-details-marker]:hidden">
        {Icon ? <Icon className="size-3.5 text-(--muted)" aria-hidden /> : null}
        <span className="flex-1">{title}</span>
        {meta ? <span className="rounded-full bg-(--panel-2) px-1.5 text-[11px] text-(--muted)">{meta}</span> : null}
        <ChevronDown className="size-3.5 text-(--muted) transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      {children}
    </details>
  )
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium [&_svg]:size-3', className)}>{children}</span>
}

export function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm [&_svg]:size-3.5', active ? 'bg-(--fg) font-medium text-(--bg)' : 'text-(--muted) hover:text-(--fg)')}
    >
      {children}
    </button>
  )
}
