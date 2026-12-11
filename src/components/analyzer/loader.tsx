'use client'

import { Check, DollarSign, Layers, RefreshCw, Search, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'
import { GlassButton } from '@/components/liquid-glass'
import { GlassPopover, GlassPopoverContent, GlassPopoverTrigger } from '@/components/liquid-glass/glass-popover'
import { Segmented, Tip } from './ui'
import { EXAMPLES, type useAnalyzer } from './use-analyzer'

type A = ReturnType<typeof useAnalyzer>

export function Loader({ a, fileRef }: { a: A; fileRef: React.RefObject<HTMLInputElement | null> }) {
  const { fin, filings } = a
  return (
    <>
      <div className={cn('grid grid-cols-1 gap-3 p-(--pad)', !fin && 'md:grid-cols-[minmax(0,1fr)_200px]')}>
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-(--muted)" aria-hidden />
              <input
                value={a.ticker}
                onChange={(e) => {
                  a.setTicker(e.target.value)
                  a.setSymbol(null)
                  a.setSuggestOpen(true)
                  if (!e.target.value.trim()) a.setSuggest([])
                }}
                onFocus={() => a.setSuggestOpen(true)}
                onBlur={() => setTimeout(() => a.setSuggestOpen(false), 150)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    a.setSuggestOpen(true)
                    a.setActive((i) => Math.min(i + 1, a.suggest.length - 1))
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    a.setActive((i) => Math.max(i - 1, -1))
                  } else if (e.key === 'Escape') a.setSuggestOpen(false)
                  else if (e.key === 'Enter') a.submit()
                }}
                placeholder="Apple or AAPL"
                aria-label="Company or ticker"
                autoComplete="off"
                className="h-10 w-60 rounded-full! pr-3 pl-9"
              />
              {a.suggestOpen && a.suggest.length > 0 && !a.symbol ? (
                <ul className="absolute z-30 mt-1 max-h-72 w-80 overflow-y-auto rounded-2xl border border-(--line) bg-(--panel) py-1 shadow-xl" role="listbox">
                  {a.suggest.map((c, i) => (
                    <li key={c.ticker}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={i === a.active}
                        onMouseDown={(e) => { e.preventDefault(); a.pick(c) }}
                        onMouseEnter={() => a.setActive(i)}
                        className={cn('flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs', i === a.active && 'bg-(--accent)/10')}
                      >
                        <span className="num w-14 shrink-0 font-semibold">{c.ticker}</span>
                        <span className="truncate text-(--muted)">{c.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <Segmented label="Form type" value={a.formType} onChange={(f) => a.changeForm(f)} options={[{ value: '10-K', label: '10-K' }, { value: '10-Q', label: '10-Q' }]} size="md" />
            <PricePopover a={a} />
          </div>

          {!fin && !filings?.length ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {EXAMPLES.map((sym) => (
                <GlassButton key={sym} size="sm" onClick={() => void a.quickStart(sym)} className="num font-semibold">{sym}</GlassButton>
              ))}
            </div>
          ) : null}

          {filings?.length ? (
            <ul className="flex flex-col overflow-hidden rounded-xl border border-(--line)">
              {filings.map((f) => {
                const selected = fin?.meta.sourceUrl === f.url
                return (
                  <li key={f.url}>
                    <button
                      type="button"
                      onClick={() => void a.loadFiling(f.url)}
                      aria-current={selected ? 'true' : undefined}
                      className={cn('flex w-full items-center justify-between gap-2 border-b border-(--line) px-3 py-1.5 text-left text-xs last:border-0 hover:bg-(--accent)/5', selected && 'bg-(--accent)/10 font-semibold')}
                    >
                      <span className="num flex items-center gap-1.5">
                        {selected ? <Check className="size-3.5 text-(--accent)" aria-label="Loaded" /> : null}
                        {f.form} · {f.reportDate}
                      </span>
                      <span className="num font-normal text-(--muted)">{f.filingDate}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {filings && filings.length > 1 && filings[0].form === '10-K' ? (
            <div className="flex items-center gap-2 text-[11px] text-(--muted)">
              <GlassButton size="sm" icon={<Layers />} disabled={!!a.bulkNote} onClick={() => void a.loadMany(filings)}>Last 5</GlassButton>
              {a.bulkNote}
            </div>
          ) : null}
        </div>

        <div
          onDragOver={(e) => { e.preventDefault(); a.setDrag(true) }}
          onDragLeave={() => a.setDrag(false)}
          onDrop={(e) => { e.preventDefault(); a.setDrag(false); const f = e.dataTransfer.files[0]; if (f) void a.handleFile(f) }}
          className={cn('flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-(--line) p-4 text-center', a.drag && 'bg-(--accent)/10', fin && 'hidden')}
        >
          <span className="grid size-10 place-items-center rounded-xl bg-(--accent)/12 text-(--accent)"><Upload className="size-5" aria-hidden /></span>
          <input ref={fileRef} type="file" accept=".htm,.html,.xhtml" className="hidden" onChange={(e) => e.target.files?.[0] && void a.handleFile(e.target.files[0])} />
          <Tip content="EDGAR inline-XBRL .htm, 2019+">
            <button type="button" onClick={() => fileRef.current?.click()} className="text-xs font-semibold text-(--accent) hover:underline">Drop .htm</button>
          </Tip>
        </div>
      </div>
      <div role="status" aria-live="polite">
        {a.loading ? (
          <>
            <span className="sr-only">Loading...</span>
            <div className="absolute inset-x-0 bottom-0 h-0.5 animate-pulse rounded-b bg-(--accent)" />
          </>
        ) : null}
      </div>
      <div role="alert">
        {a.error ? (
          <p className="mx-3 mb-3 flex items-center gap-2 rounded-xl bg-(--down-bg) px-3 py-2 text-xs text-(--down)">
            {a.error}
            {a.retry ? <button type="button" onClick={() => { const r = a.retry; a.setRetry(null); r?.() }} className="inline-flex items-center gap-1 underline"><RefreshCw className="size-3" aria-hidden />Retry</button> : null}
          </p>
        ) : null}
      </div>
    </>
  )
}

function PricePopover({ a }: { a: A }) {
  return (
    <GlassPopover>
      <GlassPopoverTrigger aria-label="Share price" className="h-10 px-3"><DollarSign className="size-4" aria-hidden /><span className="num text-sm">{a.price || 'Price'}</span></GlassPopoverTrigger>
      <GlassPopoverContent className="flex w-64 flex-col gap-2 p-3 text-(--fg)">
        <div className="flex items-center gap-2">
          <input value={a.price} onChange={(e) => { a.setPrice(e.target.value); a.setPriceNote(null) }} inputMode="decimal" placeholder="185.50" aria-label="Share price" className="num h-9 w-28 rounded-lg border border-(--line) bg-transparent px-2 text-sm" />
          <button type="button" onClick={() => void a.fetchMarket()} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-current/10 px-3 text-xs font-semibold hover:bg-current/15"><RefreshCw className="size-3.5" aria-hidden />Latest</button>
        </div>
        {a.priceNote ? <p className="text-[11px] opacity-70">{a.priceNote}</p> : null}
        {a.gapMonths > 6 ? <p className="text-[11px] text-(--warn)">{a.gapMonths} mo after period end</p> : null}
      </GlassPopoverContent>
    </GlassPopover>
  )
}
