/**
 * Private advanced-nuclear companies on the /nuclear page. Curated by hand: every stat has a source link,
 * and anything not confirmed is left out rather than guessed. Last reviewed 2026-11-29.
 */
export type Segment = 'Fission' | 'Fusion'

export type PrivateCompany = {
  name: string
  segment: Segment
  /** Two or three words. */
  tech: string
  hq: string
  bayArea?: boolean
  /** Short sourced stats: a big value and a few words of label. */
  stats: { value: string; label: string }[]
  source?: string
  website?: string
}

export const PRIVATE_COMPANIES: PrivateCompany[] = [
  {
    name: 'Kairos Power',
    segment: 'Fission',
    tech: 'Salt-cooled reactor',
    hq: 'Alameda, CA',
    bayArea: true,
    stats: [{ value: '500 MW', label: 'Google/TVA deal' }, { value: 'Apr 2026', label: 'Hermes 2 groundbreaking' }],
    source: 'https://www.ans.org/news/2026-04-21/article-7964/kairos-power-breaks-ground-on-first-powerproducing-reactor-in-oak-ridge/',
    website: 'https://kairospower.com',
  },
  {
    name: 'Deep Fission',
    segment: 'Fission',
    tech: 'Borehole reactor',
    hq: 'Berkeley, CA',
    bayArea: true,
    stats: [{ value: '$80M', label: 'raised, Feb 2026' }, { value: 'May 2026', label: 'Nasdaq IPO filing' }],
    source: 'https://www.orrick.com/en/News/2026/02/Deep-Fission-Closes-80-Million-Private-Placement',
    website: 'https://deepfission.com',
  },
  {
    name: 'Radiant',
    segment: 'Fission',
    tech: 'Portable microreactor',
    hq: 'El Segundo, CA',
    stats: [{ value: '1 MWe', label: 'Kaleidos reactor' }, { value: 'Aug 2026', label: 'shipped to Idaho lab for testing' }],
    source: 'https://radiantnuclear.com/news/kaleidos-has-left-the-building',
    website: 'https://www.radiantnuclear.com',
  },
  {
    name: 'Valar Atomics',
    segment: 'Fission',
    tech: 'Gas-cooled small reactor',
    hq: 'Los Angeles area, CA',
    stats: [{ value: 'Jun 2026', label: 'reactor went critical' }, { value: '2nd', label: 'in DOE pilot program' }],
    source: 'https://www.energy.gov/node/4859111',
    website: 'https://www.valaratomics.com',
  },
  {
    name: 'Antares Nuclear',
    segment: 'Fission',
    tech: 'Military microreactor',
    hq: 'United States',
    stats: [{ value: '$470M', label: 'Series C, 2026' }, { value: '1 MW', label: 'per reactor' }],
    source: 'https://smr.nucnet.org/news/us-startup-raises-usd470-million-to-build-reactors-for-military-bases-7-2-2026',
  },
  {
    name: 'Aalo Atomics',
    segment: 'Fission',
    tech: 'Data-center reactor',
    hq: 'Austin, TX',
    stats: [{ value: '$100M', label: 'Series B, Aug 2025' }, { value: '10 MWe', label: 'test reactor at Idaho lab' }],
    source: 'https://www.businesswire.com/news/home/20250820559252/en/Aalo-Atomics-Secures-100-Million-in-Series-B-Funding-to-Build-Modular-Nuclear-Plants-Purpose-Built-for-Powering-AI-Data-Centers/',
    website: 'https://www.aalo.com',
  },
  {
    name: 'Last Energy',
    segment: 'Fission',
    tech: 'Micro water reactor',
    hq: 'Washington, DC',
    stats: [{ value: '$100M', label: 'Series C, Dec 2025' }, { value: '5 MW', label: 'pilot at Texas A&M' }],
    source: 'https://techcrunch.com/2025/12/16/nuclear-startup-last-energy-raises-100m-for-its-steel-encased-micro-reactor',
    website: 'https://www.lastenergy.com',
  },
  {
    name: 'X-energy',
    segment: 'Fission',
    tech: 'Pebble-bed reactor',
    hq: 'Rockville, MD',
    stats: [{ value: 'Nov 2026', label: 'NRC construction permit' }, { value: '4 units', label: 'with Dow in Texas' }],
    source: 'https://www.ans.org/news/article-8573/nrc-issues-construction-permit-for-dowxenergy-long-mott-project/',
    website: 'https://x-energy.com',
  },
  {
    name: 'TerraPower',
    segment: 'Fission',
    tech: 'Sodium fast reactor',
    hq: 'Bellevue, WA',
    stats: [{ value: 'Mar 2026', label: 'NRC construction permit' }, { value: '1st', label: 'commercial non-water reactor permit' }],
    source: 'https://www.ans.org/news/2026-03-04/article-7818/nrc-approves-terrapower-construction-permit/',
    website: 'https://www.terrapower.com',
  },
  {
    name: 'newcleo',
    segment: 'Fission',
    tech: 'Lead-cooled reactor',
    hq: 'Paris, France',
    stats: [{ value: '$85M', label: 'raised, 2026' }],
    source: 'https://www.nucnet.org/news/european-nuclear-company-newcleo-closes-latest-funding-round-of-usd85-million-2-3-2026',
    website: 'https://www.newcleo.com',
  },
  {
    name: 'Pacific Fusion',
    segment: 'Fusion',
    tech: 'Pulser fusion',
    hq: 'Fremont, CA',
    bayArea: true,
    stats: [{ value: '~$900M', label: 'Series A' }, { value: 'Tranches', label: 'paid on milestones' }],
    source: 'https://techcrunch.com/2026/08/15/every-fusion-startup-that-has-raised-over-100m/',
    website: 'https://www.pacificfusion.com',
  },
  {
    name: 'Helion',
    segment: 'Fusion',
    tech: 'Pulsed fusion',
    hq: 'Everett, WA',
    stats: [{ value: '$465M', label: 'Series G, Jun 2026' }, { value: '$15.5B', label: 'reported valuation' }, { value: '2028', label: 'Microsoft power deal' }],
    source: 'https://techcrunch.com/2026/08/15/every-fusion-startup-that-has-raised-over-100m/',
    website: 'https://www.helionenergy.com',
  },
  {
    name: 'Commonwealth Fusion Systems',
    segment: 'Fusion',
    tech: 'Tokamak fusion',
    hq: 'Devens, MA',
    stats: [{ value: '~$1B', label: 'round, Jul 2026' }, { value: 'Google, Eni', label: 'among backers' }],
    source: 'https://dealroom.co/charts/fusion-startups',
    website: 'https://cfs.energy',
  },
  {
    name: 'Zap Energy',
    segment: 'Fusion',
    tech: 'Z-pinch fusion',
    hq: 'Seattle, WA',
    stats: [{ value: 'Oct 2026', label: '2 DOE milestones approved' }],
    source: 'https://ans.org/news/article-8481/three-fusion-companies-in-does-milestone-program-have-updates',
    website: 'https://www.zapenergy.com',
  },
]
