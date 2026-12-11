/** User preferences for the analyzer, stored as one localStorage object. Pure helpers live here so they can be tested. */

export type Theme = 'light' | 'dark' | 'auto'
export type Density = 'comfy' | 'compact'
export type NumberStyle = 'short' | 'full'
export type FormType = '10-K' | '10-Q'
export type ChartTabPref = 'income' | 'balance' | 'cash'

export const PANEL_IDS = ['rating', 'growth', 'observations', 'chart', 'trend', 'ratios', 'appendix'] as const
export type PanelId = (typeof PANEL_IDS)[number]

export type Settings = {
  theme: Theme
  density: Density
  numbers: NumberStyle
  panels: Record<PanelId, boolean>
  /** Ratio module ids switched off. Stored as "off" so new modules show up on by default. */
  disabledModules: string[]
  defaultForm: FormType
  defaultChart: ChartTabPref
  autoPrice: boolean
}

export const SETTINGS_KEY = 'analyzer.settings'
/** Keys used before settings were one object; read once for migration. */
export const LEGACY_MODULES_KEY = 'analyzer.disabledModules'
export const LEGACY_THEME_KEY = 'analyzer.theme'

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  density: 'comfy',
  numbers: 'short',
  panels: { rating: true, growth: true, observations: true, chart: true, trend: true, ratios: true, appendix: true },
  disabledModules: [],
  defaultForm: '10-K',
  defaultChart: 'income',
  autoPrice: true,
}

const pickEnum = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback)

/**
 * Reads stored settings, falling back to defaults field by field so a partial or old object never breaks the page.
 * `legacy` holds the raw values of the old keys, used only when no settings object exists yet.
 */
export function parseSettings(raw: string | null, legacy: { modules?: string | null; theme?: string | null } = {}): Settings {
  let obj: Record<string, unknown> = {}
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') obj = parsed
    } catch {}
  } else {
    try {
      const mods = legacy.modules ? JSON.parse(legacy.modules) : null
      if (Array.isArray(mods)) obj.disabledModules = mods
    } catch {}
    if (legacy.theme === 'dark' || legacy.theme === 'light') obj.theme = legacy.theme
  }
  const d = DEFAULT_SETTINGS
  const panelsIn = (obj.panels && typeof obj.panels === 'object' ? obj.panels : {}) as Record<string, unknown>
  const panels = Object.fromEntries(PANEL_IDS.map((id) => [id, typeof panelsIn[id] === 'boolean' ? panelsIn[id] : d.panels[id]])) as Settings['panels']
  return {
    theme: pickEnum(obj.theme, ['light', 'dark', 'auto'] as const, d.theme),
    density: pickEnum(obj.density, ['comfy', 'compact'] as const, d.density),
    numbers: pickEnum(obj.numbers, ['short', 'full'] as const, d.numbers),
    panels,
    disabledModules: Array.isArray(obj.disabledModules) ? obj.disabledModules.filter((x): x is string => typeof x === 'string') : d.disabledModules,
    defaultForm: pickEnum(obj.defaultForm, ['10-K', '10-Q'] as const, d.defaultForm),
    defaultChart: pickEnum(obj.defaultChart, ['income', 'balance', 'cash'] as const, d.defaultChart),
    autoPrice: typeof obj.autoPrice === 'boolean' ? obj.autoPrice : d.autoPrice,
  }
}

/** Formats dollars in the user's chosen style: $94.83B or $94,830,000,000. */
export function usd(v: number, style: NumberStyle): string {
  return new Intl.NumberFormat('en-US', style === 'full'
    ? { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }
    : { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2 }).format(v)
}
