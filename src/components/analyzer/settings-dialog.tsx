'use client'

import {
  BarChart3, Banknote, Building2, Droplet, Factory, Gauge, Hash, Landmark, LayoutGrid, LineChart, ListChecks,
  Monitor, Moon, Palette, Percent, RotateCcw, Rows3, Scale, Settings2, ShieldCheck, SlidersHorizontal, Sprout, Sun,
  Tag, Timer, TrendingUp, BookOpen, FileText, type LucideIcon,
} from 'lucide-react'
import { RATIO_MODULES } from '@/modules/registry'
import { cn } from '@/lib/utils'
import { GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogTitle, GlassDialogTrigger } from '@/components/liquid-glass/glass-dialog'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { PANEL_IDS, type PanelId, type Settings } from './settings'
import { IconTile, Segmented, Tip } from './ui'

export const MODULE_ICON: Record<string, LucideIcon> = {
  profitability: Percent,
  liquidity: Droplet,
  leverage: Scale,
  efficiency: Timer,
  growth: TrendingUp,
  cashflow: Banknote,
  bank: Landmark,
  scores: ShieldCheck,
  valuation: Tag,
  industry: Factory,
  market: LineChart,
}

const PANEL_META: Record<PanelId, { label: string; icon: LucideIcon }> = {
  rating: { label: 'Rating', icon: Gauge },
  growth: { label: 'Growth read', icon: Sprout },
  observations: { label: 'Observations', icon: ListChecks },
  chart: { label: 'Chart', icon: BarChart3 },
  trend: { label: 'Trends', icon: LineChart },
  ratios: { label: 'Ratio book', icon: BookOpen },
  appendix: { label: 'Appendix', icon: FileText },
}

function Section({ icon, title, right, children }: { icon: LucideIcon; title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <IconTile icon={icon} size="sm" />
        <h4 className="flex-1 text-sm font-semibold">{title}</h4>
        {right}
      </div>
      {children}
    </section>
  )
}

function Row({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon className="size-4 text-(--muted)" aria-hidden />
      <span className="flex-1 text-sm">{label}</span>
      {children}
    </div>
  )
}

export function SettingsDialog({ settings, update, reset, toggleModule, enableAll, disableAll, dark }: {
  settings: Settings
  update: (p: Partial<Settings>) => void
  reset: () => void
  toggleModule: (id: string) => void
  enableAll: () => void
  disableAll: () => void
  dark: boolean
}) {
  const off = new Set(settings.disabledModules)
  return (
    <GlassDialog>
      <GlassDialogTrigger size="sm" icon={<Settings2 />} aria-label="Settings" className="px-3">
        <span className="sr-only sm:not-sr-only">Settings</span>
      </GlassDialogTrigger>
      <GlassDialogContent className="w-[min(46rem,calc(100%-2rem))]! text-(--fg)">
        <GlassDialogTitle className="flex items-center gap-2 text-lg font-bold"><SlidersHorizontal className="size-5" aria-hidden />Settings</GlassDialogTitle>

        <div className="grid max-h-[calc(100dvh-11rem)] gap-5 overflow-x-hidden overflow-y-auto pr-1 md:grid-cols-2">
        <div className="flex flex-col gap-5">
        <Section icon={Palette} title="Look">
          <Row icon={settings.theme === 'dark' ? Moon : settings.theme === 'auto' ? Monitor : Sun} label="Theme">
            <Segmented label="Theme" value={settings.theme} onChange={(theme) => update({ theme })} options={[{ value: 'light', label: <Sun aria-label="Light" /> }, { value: 'dark', label: <Moon aria-label="Dark" /> }, { value: 'auto', label: <Monitor aria-label="Auto" /> }]} />
          </Row>
          <Row icon={Rows3} label="Density">
            <Segmented label="Density" value={settings.density} onChange={(density) => update({ density })} options={[{ value: 'comfy', label: 'Comfy' }, { value: 'compact', label: 'Compact' }]} />
          </Row>
          <Row icon={Hash} label="Numbers">
            <Segmented label="Numbers" value={settings.numbers} onChange={(numbers) => update({ numbers })} options={[{ value: 'short', label: '$94.8B' }, { value: 'full', label: 'Full' }]} />
          </Row>
        </Section>

        <Section icon={Settings2} title="Defaults">
          <Row icon={FileText} label="Form">
            <Segmented label="Default form" value={settings.defaultForm} onChange={(defaultForm) => update({ defaultForm })} options={[{ value: '10-K', label: '10-K' }, { value: '10-Q', label: '10-Q' }]} />
          </Row>
          <Row icon={BarChart3} label="Chart">
            <Segmented label="Default chart" value={settings.defaultChart} onChange={(defaultChart) => update({ defaultChart })} options={[{ value: 'income', label: 'Income' }, { value: 'balance', label: 'Balance' }, { value: 'cash', label: 'Cash' }]} />
          </Row>
          <label className="flex cursor-pointer items-center gap-2.5">
            <Tag className="size-4 text-(--muted)" aria-hidden />
            <span className="flex-1 text-sm">Auto price</span>
            <Switch size="sm" label="" checked={settings.autoPrice} onChange={(autoPrice) => update({ autoPrice })} theme={dark ? 'dark' : 'light'} />
          </label>
        </Section>
        </div>
        <div className="flex flex-col gap-5">
        <Section icon={LayoutGrid} title="Panels">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PANEL_IDS.map((id) => {
              const { label, icon: Icon } = PANEL_META[id]
              return (
                <label key={id} className="flex cursor-pointer items-center gap-2 rounded-xl bg-current/5 px-2.5 py-1.5">
                  <Icon className="size-4 text-(--muted)" aria-hidden />
                  <span className="flex-1 text-sm">{label}</span>
                  <Switch size="sm" label="" checked={settings.panels[id]} onChange={(on) => update({ panels: { ...settings.panels, [id]: on } })} theme={dark ? 'dark' : 'light'} />
                </label>
              )
            })}
          </div>
        </Section>

        <Section
          icon={Percent}
          title="Ratios"
          right={
            <span className="flex gap-1 text-xs">
              <button type="button" onClick={enableAll} className="rounded-full px-2 py-0.5 text-(--accent) hover:bg-current/5">All</button>
              <button type="button" onClick={disableAll} className="rounded-full px-2 py-0.5 text-(--accent) hover:bg-current/5">None</button>
            </span>
          }
        >
          <div className="grid grid-cols-3 gap-1.5">
            {RATIO_MODULES.map((m) => {
              const Icon = MODULE_ICON[m.id] ?? Building2
              const on = !off.has(m.id)
              return (
                <Tip key={m.id} content={m.description}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleModule(m.id)}
                    className={cn('flex flex-col items-center gap-1 rounded-xl border px-1.5 py-2 text-[11px] leading-tight font-medium transition-colors', on ? 'border-(--accent)/40 bg-(--accent)/10 text-(--fg)' : 'border-transparent bg-current/5 text-(--muted) opacity-60')}
                  >
                    <Icon className={cn('size-4', on ? 'text-(--accent)' : '')} aria-hidden />
                    <span className="line-clamp-2 text-center">{m.title}</span>
                  </button>
                </Tip>
              )
            })}
          </div>
        </Section>

        </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button type="button" onClick={reset} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-current/10 text-[15px] font-semibold hover:bg-current/15"><RotateCcw className="size-4" aria-hidden />Reset</button>
          <GlassDialogClose variant="solid" className="flex-1">Done</GlassDialogClose>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  )
}
