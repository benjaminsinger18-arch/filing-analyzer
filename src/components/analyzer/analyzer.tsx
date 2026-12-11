'use client'

import { Fragment } from 'react'
import { BarChart3, BookOpen, Building2, CalendarDays, Download, ExternalLink, Factory, FileSearch, FileText, History, Leaf, LineChart, ListChecks, Scale, Search, Sprout, Trash2 } from 'lucide-react'
import './terminal.css'

import { cn } from '@/lib/utils'
import { ChartLegend, FundamentalsChart, StatStrip, CHART_ITEMS, type ChartTab } from './charts'
import { scoreTone } from './format'
import { IndustryTable, MarketTable, NoteRow, RatioTable, RubricTable } from './tables'
import { Chip, Fold, IconTile, Panel, Segmented, Tab, Tip } from './ui'
import { ComparePanel } from './compare'
import { downloadCsv, ratiosCsv } from './export'
import { RatioBook } from './ratio-book'
import { TrendPanel } from './trend'
import { Footer } from './footer'
import { Loader } from './loader'
import { RatingCard } from './rating-card'
import { SettingsDialog } from './settings-dialog'

import { keyOf, useAnalyzer, type BottomTab } from './use-analyzer'

/** Scrolls only the app's own scroller, so the top bar never moves out of view. */
function jumpTo(e: React.MouseEvent, id: string) {
  e.preventDefault()
  const sc = document.getElementById('scroller')
  const el = document.getElementById(id)
  if (!sc || !el) return
  sc.scrollTo({ top: sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top, behavior: 'smooth' })
}

const HERO = [
  { icon: FileSearch, label: 'SEC data', tone: 'accent' },
  { icon: Scale, label: 'Ratios + formulas', tone: 'violet' },
  { icon: Sprout, label: 'Growth in context', tone: 'teal' },
] as const

export function Analyzer() {
  const a = useAnalyzer()
  const { fin, history, rating, results, settings } = a
  const show = settings.panels
  const dark = settings.theme === 'dark'

  const appendixTabs: { id: BottomTab; label: string; icon: typeof FileText; on: boolean }[] = [
    { id: 'ratios', label: 'Ratios', icon: BookOpen, on: true },
    { id: 'industry', label: 'Industry', icon: Factory, on: !!a.industryRows },
    { id: 'market', label: 'Market', icon: LineChart, on: !!a.marketRows },
    { id: 'rubric', label: 'Rubric', icon: Scale, on: true },
    { id: 'filing', label: 'Filing', icon: FileText, on: true },
  ]

  return (
    <div className="terminal flex h-svh flex-col overflow-clip">
      <nav className="flex h-14 shrink-0 items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-2.5">
          <span className="brand-mark grid size-8 place-items-center rounded-xl text-white shadow-sm" aria-hidden>
            <Leaf className="size-4" />
          </span>
          <span className="whitespace-nowrap text-lg font-bold tracking-tight">Filing Analyzer</span>
        </div>
        <div className="flex items-center gap-1.5">
          {fin && show.appendix ? (
            <Tip content="Appendix">
              <a href="#appendix" onClick={(e) => jumpTo(e, 'appendix')} aria-label="Appendix" className="grid size-9 place-items-center rounded-full text-(--muted) hover:bg-(--panel)/60 hover:text-(--fg)"><FileText className="size-4" /></a>
            </Tip>
          ) : null}
          <SettingsDialog settings={settings} update={a.updateSettings} reset={a.resetSettings} toggleModule={a.toggleModule} enableAll={a.enableAllModules} disableAll={a.disableAllModules} dark={dark} />
        </div>
      </nav>

      <div id="scroller" className="min-h-0 flex-1 overflow-y-auto scroll-smooth">
        {fin ? (
          <nav aria-label="Sections" className="sticky top-0 z-20 flex shrink-0 gap-1 px-2 py-1 text-xs backdrop-blur lg:hidden">
            {([['Rating', 'rating', show.rating], ['Ratios', 'ratios', show.ratios], ['Chart', 'chart', show.chart], ['Appendix', 'appendix', show.appendix]] as const).filter((x) => x[2]).map(([label, id]) => (
              <a key={id} href={`#${id}`} onClick={(e) => jumpTo(e, id)} className="rounded-full px-2.5 py-1 text-(--muted) hover:text-(--fg)">{label}</a>
            ))}
          </nav>
        ) : null}
        <main className={cn('grid grid-cols-1 gap-(--gap) p-(--pad)', fin || history.length ? 'lg:h-[calc(100svh-3.5rem)] lg:grid-cols-[280px_minmax(0,1fr)_380px] lg:overflow-hidden 2xl:grid-cols-[320px_minmax(0,1fr)_480px]' : 'mx-auto w-full max-w-5xl pt-8')}>
          {/* Left: history, rating, observations */}
          {fin || history.length ? (
            <div className="flex min-h-0 flex-col gap-(--gap) lg:overflow-y-auto">
              {history.length ? (
                <section className="panel shrink-0 overflow-hidden rounded-2xl">
                  <Fold key={fin ? 'open-filing' : 'no-filing'} defaultOpen={!fin} icon={History} title={<span className="text-sm font-semibold">Analyzed</span>} meta={history.length}>
                    <div className="max-h-72 overflow-y-auto">
                      <ul>
                        {history.map((h) => {
                          const s = a.ratingOf(h)
                          const active = fin === h
                          return (
                            <li key={`${h.meta.name}${h.meta.form}${h.meta.periodEnd}`} className={cn('flex items-center gap-2 border-t border-(--line) px-3 py-1.5 hover:bg-(--accent)/5', active && 'bg-(--accent)/10 shadow-[inset_3px_0_0_var(--accent)]')}>
                              <input
                                type="checkbox"
                                aria-label={`Compare ${h.meta.ticker ?? h.meta.name} ${h.meta.form} ${h.meta.periodEnd}`}
                                checked={a.compareKeys.includes(keyOf(h))}
                                onChange={() => a.setCompareKeys((c) => (c.includes(keyOf(h)) ? c.filter((k) => k !== keyOf(h)) : [...c, keyOf(h)].slice(-2)))}
                              />
                              <button type="button" onClick={() => a.setFin(h)} aria-current={active ? 'true' : undefined} className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left">
                                <span className="min-w-0">
                                  <span className="block truncate font-semibold">{h.meta.ticker ?? h.meta.name}</span>
                                  <span className="num block text-[11px] text-(--muted)">{h.meta.form} · {h.meta.periodEnd}</span>
                                </span>
                                <span className={cn('num text-sm font-semibold', scoreTone(s))}>{s ?? ''}</span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                    <div className="flex justify-end border-t border-(--line) px-2 py-1">
                      <button type="button" onClick={a.clearHistory} aria-label="Clear history" className="grid size-7 place-items-center rounded-full text-(--muted) hover:text-(--down)"><Trash2 className="size-3.5" /></button>
                    </div>
                  </Fold>
                </section>
              ) : null}

              {show.rating && rating && rating.composite !== null ? <RatingCard rating={rating} summary={a.ratingSummary} potential={a.potential} showGrowth={show.growth} /> : null}

              {show.observations && results && results.notes.notes.length ? (
                <Panel title="Observations" icon={ListChecks} className="shrink-0">
                  <ul>{results.notes.notes.slice(0, 3).map((n, i) => <NoteRow key={i} n={n} />)}</ul>
                  {results.notes.notes.length > 3 ? (
                    <Fold title="More" meta={results.notes.notes.length - 3} className="border-t">
                      <ul>{results.notes.notes.slice(3).map((n, i) => <NoteRow key={i} n={n} />)}</ul>
                    </Fold>
                  ) : null}
                </Panel>
              ) : null}
            </div>
          ) : null}

          {/* Center: hero or chart, loader, compare, trend */}
          <div className="flex min-h-0 flex-col gap-(--gap) lg:overflow-y-auto">
            {!fin ? (
              <section className="panel rounded-3xl p-6 sm:p-8">
                <h1 className="text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl">Any filing.<br />Scored in seconds.</h1>
                <div className="mt-6 flex flex-wrap gap-2">
                  {HERO.map(({ icon, label, tone }) => (
                    <span key={label} className="panel-soft inline-flex items-center gap-2 rounded-full py-1 pr-3.5 pl-1 text-sm font-medium">
                      <IconTile icon={icon} tone={tone} size="sm" />
                      {label}
                    </span>
                  ))}
                </div>
              </section>
            ) : null}

            {fin ? (
              <section className="panel relative shrink-0 rounded-2xl">
                <Fold key={fin.meta.sourceUrl ?? fin.meta.name} icon={Search} title={<span className="text-sm font-semibold">Load another</span>} defaultOpen={!!a.error}>
                  <Loader a={a} fileRef={a.fileRef} />
                </Fold>
              </section>
            ) : (
              <section className="panel relative shrink-0 rounded-3xl"><Loader a={a} fileRef={a.fileRef} /></section>
            )}

            {a.compared.length === 2 ? (
              <ComparePanel a={a.compared[0]} b={a.compared[1]} ra={a.histResults.get(a.compared[0]) ?? {}} rb={a.histResults.get(a.compared[1]) ?? {}} onClose={() => a.setCompareKeys([])} />
            ) : null}

            {fin && show.chart ? (
              <Panel
                id="chart"
                icon={BarChart3}
                title={<span className="truncate"><span className="num">{fin.meta.ticker ?? ''}</span> <span className="font-normal text-(--muted)">{fin.meta.name}</span></span>}
                right={
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Chip className="bg-(--fg) text-(--bg)">{fin.meta.form}{fin.meta.fiscalPeriod ? ` ${fin.meta.fiscalPeriod}` : ''}</Chip>
                    {fin.basis === 'quarter' ? <Tip content="Quarter ratios annualized x4"><Chip className="bg-(--warn-bg) text-(--warn)">x4</Chip></Tip> : null}
                    <Chip className="num bg-(--panel-2) text-(--muted)"><CalendarDays aria-hidden />{fin.meta.periodEnd}</Chip>
                    <label className="relative inline-flex items-center">
                      <Building2 className="pointer-events-none absolute left-2 size-3.5 text-(--muted)" aria-hidden />
                      <select
                        value=""
                        onChange={(e) => e.target.value && void a.loadIndustry(`name=${encodeURIComponent(e.target.value)}`)}
                        aria-label="Industry"
                        className="h-7 max-w-44 rounded-full! pr-2 pl-7 text-[11px]"
                      >
                        <option value="">{a.industry ? a.industry.name : 'Industry'}</option>
                        {a.industryOptions.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    </label>
                    {fin.meta.sourceUrl ? (
                      <Tip content="Open filing on SEC">
                        <a className="grid size-7 place-items-center rounded-full text-(--accent) hover:bg-(--accent)/10" href={fin.meta.sourceUrl} target="_blank" rel="noreferrer" aria-label="Open filing"><ExternalLink className="size-3.5" /></a>
                      </Tip>
                    ) : null}
                  </div>
                }
                className="order-first shrink-0"
              >
                <StatStrip fin={fin} numbers={settings.numbers} />
                <div className="flex flex-wrap items-center gap-2 px-(--pad) py-1.5">
                  <Segmented<ChartTab> label="Chart" value={a.chartTab} onChange={a.setChartTab} options={(Object.keys(CHART_ITEMS) as ChartTab[]).map((t) => ({ value: t, label: CHART_ITEMS[t].label }))} />
                  <span className="ml-auto"><ChartLegend fin={fin} tab={a.chartTab} /></span>
                </div>
                <FundamentalsChart fin={fin} tab={a.chartTab} />
              </Panel>
            ) : null}

            {show.trend ? <TrendPanel series={a.series} /> : null}
          </div>

          {/* Right: ratio book */}
          {fin || history.length ? (
            <div className="flex min-h-0 flex-col gap-(--gap) lg:overflow-y-auto">
              {show.ratios && a.book.length ? <RatioBook rows={a.book} prior={a.priorMap} industry={results?.industry} /> : null}
            </div>
          ) : null}
        </main>

        {fin && show.appendix ? (
          <section id="appendix" className="p-(--pad) pt-0">
            <Panel
              sticky
              title="Appendix"
              icon={FileText}
              className="min-h-60"
              right={
                <div className="flex flex-wrap items-center gap-1">
                  {appendixTabs.filter((t) => t.on).map(({ id, label, icon: Icon }) => (
                    <Tab key={id} active={a.tab === id} onClick={() => a.setBottomTab(id)}><Icon aria-hidden />{label}</Tab>
                  ))}
                  {a.tab === 'ratios' && a.ratioRows.length ? (
                    <Tip content="Download CSV">
                      <button type="button" aria-label="Download CSV" onClick={() => downloadCsv(`${fin.meta.ticker ?? 'filing'}-ratios.csv`, ratiosCsv(a.ratioRows))} className="grid size-8 place-items-center rounded-full text-(--accent) hover:bg-(--accent)/10"><Download className="size-4" /></button>
                    </Tip>
                  ) : null}
                </div>
              }
            >
              {a.tab === 'industry' ? (
                results ? <IndustryTable result={results.industry} /> : null
              ) : a.tab === 'market' ? (
                results ? <MarketTable result={results.market} /> : null
              ) : a.tab === 'rubric' ? (
                <RubricTable />
              ) : a.tab === 'filing' ? (
                <dl className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-1.5 p-3 text-xs">
                  {([
                    ['Company', fin.meta.name], ['Ticker', fin.meta.ticker], ['CIK', fin.meta.cik], ['Form', `${fin.meta.form} ${fin.meta.fiscalPeriod}`.trim()],
                    ['Period end', fin.meta.periodEnd], ['Basis', fin.basis === 'annual' ? 'Annual' : 'Quarter (ratios x4; cash flow YTD)'],
                    ['Balance sheet vs.', fin.bsPrior.assets ? 'prior fiscal year-end' : undefined],
                  ] as [string, string | undefined][]).filter((row): row is [string, string] => !!row[1]).map(([k, v]) => (
                    <Fragment key={k}>
                      <dt className="text-(--muted)">{k}</dt>
                      <dd className="num">{v}</dd>
                    </Fragment>
                  ))}
                </dl>
              ) : results ? (
                <RatioTable metrics={a.ratioRows} />
              ) : null}
            </Panel>
          </section>
        ) : null}
        <Footer />
      </div>
    </div>
  )
}
