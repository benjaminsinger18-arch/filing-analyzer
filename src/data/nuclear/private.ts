/**
 * Private advanced-nuclear companies on the /nuclear page. Curated by hand: every funding or deal
 * claim has a source link, and anything not confirmed is left out rather than guessed.
 * Last reviewed 2026-11-29.
 */
export type Segment = 'Fission' | 'Fusion'

export type PrivateCompany = {
  name: string
  segment: Segment
  tech: string
  hq: string
  bayArea?: boolean
  /** One sourced, dated highlight. Omitted when there is nothing confirmed to say. */
  highlight?: string
  source?: string
  website?: string
}

export const PRIVATE_COMPANIES: PrivateCompany[] = [
  {
    name: 'Kairos Power',
    segment: 'Fission',
    tech: 'Fluoride salt-cooled, high-temperature reactor',
    hq: 'Alameda, CA',
    bayArea: true,
    website: 'https://kairospower.com',
    highlight: 'Broke ground on Hermes 2 in Oak Ridge, TN (Apr 2026), tied to a 500 MW Google/TVA deal',
    source: 'https://www.ans.org/news/2026-04-21/article-7964/kairos-power-breaks-ground-on-first-powerproducing-reactor-in-oak-ridge/',
  },
  {
    name: 'Deep Fission',
    segment: 'Fission',
    tech: 'Pressurized water reactor placed in a mile-deep borehole',
    hq: 'Berkeley, CA',
    bayArea: true,
    website: 'https://deepfission.com',
    highlight: '$80M private placement including Blue Owl (Feb 2026); filed for a Nasdaq IPO (May 2026)',
    source: 'https://www.orrick.com/en/News/2026/02/Deep-Fission-Closes-80-Million-Private-Placement',
  },
  {
    name: 'Radiant',
    segment: 'Fission',
    tech: 'Factory-built, high-temperature gas-cooled microreactor',
    hq: 'El Segundo, CA',
    website: 'https://www.radiantnuclear.com',
    highlight: 'Kaleidos microreactor shipped to Idaho National Lab for DOME testing (Aug 2026)',
    source: 'https://radiantnuclear.com/news/kaleidos-has-left-the-building',
  },
  {
    name: 'Valar Atomics',
    segment: 'Fission',
    tech: 'Small gas-cooled modular reactors',
    hq: 'Los Angeles area, CA',
    highlight: "Ward 250 reached criticality in Utah (June 2026), the second in DOE's Reactor Pilot Program",
    source: 'https://www.energy.gov/node/4859111',
  },
  {
    name: 'Antares Nuclear',
    segment: 'Fission',
    tech: 'Factory-produced microreactors (up to 1 MW) for military bases',
    hq: 'United States',
    highlight: '$470M Series C (2026), including about $100M of debt',
    source: 'https://smr.nucnet.org/news/us-startup-raises-usd470-million-to-build-reactors-for-military-bases-7-2-2026',
  },
  {
    name: 'Aalo Atomics',
    segment: 'Fission',
    tech: 'Factory-built small modular reactors aimed at data centers',
    hq: 'Austin, TX',
    website: 'https://www.aalo.com',
    highlight: '$100M Series B led by Valor (Aug 2025); building the 10 MWe Aalo-X at Idaho National Lab',
    source: 'https://www.businesswire.com/news/home/20250820559252/en/Aalo-Atomics-Secures-100-Million-in-Series-B-Funding-to-Build-Modular-Nuclear-Plants-Purpose-Built-for-Powering-AI-Data-Centers/',
  },
  {
    name: 'Last Energy',
    segment: 'Fission',
    tech: 'Modular 20 MW pressurized water micro-reactors',
    hq: 'Washington, DC',
    website: 'https://www.lastenergy.com',
    highlight: '$100M Series C (Dec 2025) to fully fund a 5 MW pilot at Texas A&M',
    source: 'https://techcrunch.com/2025/12/16/nuclear-startup-last-energy-raises-100m-for-its-steel-encased-micro-reactor',
  },
  {
    name: 'X-energy',
    segment: 'Fission',
    tech: 'Pebble-bed high-temperature gas-cooled small modular reactor',
    hq: 'Rockville, MD',
    website: 'https://x-energy.com',
    highlight: 'NRC construction permit for the 4-unit Long Mott plant with Dow in Texas (Nov 2026)',
    source: 'https://www.ans.org/news/article-8573/nrc-issues-construction-permit-for-dowxenergy-long-mott-project/',
  },
  {
    name: 'TerraPower',
    segment: 'Fission',
    tech: 'Sodium-cooled fast reactor with molten-salt storage (Natrium)',
    hq: 'Bellevue, WA',
    website: 'https://www.terrapower.com',
    highlight: 'First NRC construction permit for a commercial non-light-water reactor: Natrium, Wyoming (Mar 2026)',
    source: 'https://www.ans.org/news/2026-03-04/article-7818/nrc-approves-terrapower-construction-permit/',
  },
  {
    name: 'newcleo',
    segment: 'Fission',
    tech: 'Lead-cooled fast reactors',
    hq: 'Paris, France',
    highlight: '$85M funding round (2026)',
    source: 'https://www.nucnet.org/news/european-nuclear-company-newcleo-closes-latest-funding-round-of-usd85-million-2-3-2026',
    website: 'https://www.newcleo.com',
  },
  {
    name: 'Pacific Fusion',
    segment: 'Fusion',
    tech: 'Pulser-driven inertial fusion',
    hq: 'Fremont, CA',
    bayArea: true,
    highlight: 'About $900M of Series A commitments, paid out in milestone tranches',
    source: 'https://techcrunch.com/2026/08/15/every-fusion-startup-that-has-raised-over-100m/',
    website: 'https://www.pacificfusion.com',
  },
  {
    name: 'Helion',
    segment: 'Fusion',
    tech: 'Pulsed magneto-inertial fusion; power deal with Microsoft for 2028',
    hq: 'Everett, WA',
    highlight: '$465M Series G (June 2026) at a reported $15.5B valuation',
    source: 'https://techcrunch.com/2026/08/15/every-fusion-startup-that-has-raised-over-100m/',
    website: 'https://www.helionenergy.com',
  },
  {
    name: 'Commonwealth Fusion Systems',
    segment: 'Fusion',
    tech: 'High-field superconducting tokamak (SPARC, then ARC)',
    hq: 'Devens, MA',
    highlight: 'About $1B round (July 2026) backed by Google, Eni and Hyundai',
    source: 'https://dealroom.co/charts/fusion-startups',
    website: 'https://cfs.energy',
  },
  {
    name: 'Zap Energy',
    segment: 'Fusion',
    tech: 'Sheared-flow Z-pinch fusion',
    hq: 'Seattle, WA',
    website: 'https://www.zapenergy.com',
    highlight: 'DOE approved two capacitor milestones in its fusion milestone program (Oct 2026)',
    source: 'https://ans.org/news/article-8481/three-fusion-companies-in-does-milestone-program-have-updates',
  },
]
