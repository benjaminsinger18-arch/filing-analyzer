/**
 * NRC licensing pipeline for new US reactors. Curated by hand: every row has a source link, and dates
 * that sources disagree on use the NRC's own page. Last reviewed 2026-12-03.
 */
export const STAGES = ['Applied', 'Accepted for review', 'Construction permit', 'Operating'] as const
export type Stage = (typeof STAGES)[number]

export type PipelineProject = {
  project: string
  developer: string
  /** Public ticker when the developer is on the tracker. */
  ticker?: string
  design: string
  site: string
  stage: Stage
  /** What happened at the current stage, e.g. "Mar 2026". */
  when: string
  source: string
}

export const PIPELINE: PipelineProject[] = [
  {
    project: 'Kemmerer Unit 1',
    developer: 'TerraPower',
    design: 'Natrium sodium fast reactor, 840 MWt',
    site: 'Kemmerer, WY',
    stage: 'Construction permit',
    when: 'Mar 2026',
    source: 'https://www.nrc.gov/facilities-safety/new-reactors/advanced-reactors/highlights/2026',
  },
  {
    project: 'Clinch River',
    developer: 'TVA',
    design: 'GE Vernova BWRX-300 SMR',
    site: 'Oak Ridge, TN',
    stage: 'Construction permit',
    when: 'Sep 2026',
    source: 'https://voltgridnews.com/story/nrc-advanced-reactor-permits-3-in-2026-move-the-bottleneck-to-owners',
  },
  {
    project: 'Long Mott',
    developer: 'X-energy / Dow',
    ticker: 'XE',
    design: 'Four Xe-100 pebble-bed reactors',
    site: 'Seadrift, TX',
    stage: 'Construction permit',
    when: 'Nov 2026',
    source: 'https://dailycaller.com/2026/11/22/nrc-reactor-permits-long-mott-dow-texas-democrats-congress-nuclear-oversight/',
  },
  {
    project: 'Palisades SMR-300',
    developer: 'Holtec',
    design: 'Two SMR-300 units',
    site: 'Covert, MI',
    stage: 'Accepted for review',
    when: 'Feb 2026',
    source: 'https://www.nrc.gov/facilities-safety/new-reactors/advanced-reactors/highlights/2026',
  },
  {
    project: 'Belews Creek',
    developer: 'Duke Energy',
    design: 'Early site permit',
    site: 'Stokes County, NC',
    stage: 'Accepted for review',
    when: 'Feb 2026',
    source: 'https://www.nrc.gov/facilities-safety/new-reactors/advanced-reactors/highlights/2026',
  },
  {
    project: 'UIUC microreactor',
    developer: 'University of Illinois / NANO Nuclear',
    ticker: 'NNE',
    design: 'KRONOS micro modular reactor',
    site: 'Urbana-Champaign, IL',
    stage: 'Applied',
    when: '2026, acceptance review ongoing',
    source: 'https://www.nrc.gov/facilities-safety/new-reactors/advanced-reactors/highlights/2026',
  },
]
