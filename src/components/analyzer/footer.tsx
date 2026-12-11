'use client'

import { BookMarked, Building2, Code2, Landmark, LineChart, ShieldAlert } from 'lucide-react'
import { Tip } from './ui'

const SOURCES = [
  { icon: Landmark, label: 'SEC EDGAR', detail: 'Filings' },
  { icon: Building2, label: 'Damodaran', detail: 'Industry averages, US, Jan 2026' },
  { icon: LineChart, label: 'Finnhub', detail: 'Market ratios' },
  { icon: BookMarked, label: 'Alpha Vantage / Yahoo', detail: 'Prices' },
]

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center gap-3 px-4 py-5 text-xs text-(--muted)">
      {SOURCES.map(({ icon: Icon, label, detail }) => (
        <Tip key={label} content={detail}>
          <span tabIndex={0} className="inline-flex items-center gap-1.5"><Icon className="size-3.5" aria-hidden />{label}</span>
        </Tip>
      ))}
      <span className="inline-flex items-center gap-1.5"><ShieldAlert className="size-3.5" aria-hidden />Not investment advice</span>
      <a className="ml-auto inline-flex items-center gap-1.5 hover:text-(--fg)" href="https://github.com/benjaminsinger18-arch/filing-analyzer" target="_blank" rel="noreferrer">
        <Code2 className="size-3.5" aria-hidden />Source
      </a>
    </footer>
  )
}
