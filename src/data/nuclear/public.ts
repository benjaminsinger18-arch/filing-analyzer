/**
 * Public advanced-nuclear companies on the /nuclear page. The tickers here must match TICKERS in
 * scripts/build-nuclear.mjs (a test checks this).
 */
export type PublicGroup = 'Reactors' | 'Fuel & parts'

export type PublicCompany = {
  name: string
  group: PublicGroup
  /** Two or three words. */
  tech: string
  site: string
  /** Listed within the last year: share counts jump at listing, so they are left out of the dilution insight. */
  newlyListed?: boolean
  /** Why the share count moves for reasons other than new stock sales. Shown in the detail view. */
  shareNote?: string
}

export const PUBLIC_COMPANIES: Record<string, PublicCompany> = {
  OKLO: { name: 'Oklo', group: 'Reactors', tech: 'Fast microreactor', site: 'https://www.oklo.com' },
  SMR: {
    name: 'NuScale Power',
    group: 'Reactors',
    tech: 'Light-water SMR',
    site: 'https://www.nuscalepower.com',
    shareNote: 'NuScale reports Class A shares only, so Class B shares converting to Class A show up as growth.',
  },
  XE: { name: 'X-energy', group: 'Reactors', tech: 'Pebble-bed gas reactor', site: 'https://x-energy.com', newlyListed: true },
  NNE: { name: 'NANO Nuclear', group: 'Reactors', tech: 'Portable microreactor', site: 'https://nanonuclearenergy.com' },
  IMSR: { name: 'Terrestrial Energy', group: 'Reactors', tech: 'Molten-salt reactor', site: 'https://www.terrestrialenergy.com', newlyListed: true },
  NKLR: { name: 'Terra Innovatum', group: 'Reactors', tech: 'Micro-modular reactor', site: 'https://www.terrainnovatum.com', newlyListed: true },
  FISN: { name: 'Deep Fission', group: 'Reactors', tech: 'Borehole reactor', site: 'https://www.deepfission.com', newlyListed: true },
  LEU: { name: 'Centrus Energy', group: 'Fuel & parts', tech: 'Uranium enrichment', site: 'https://www.centrusenergy.com' },
  BWXT: { name: 'BWX Technologies', group: 'Fuel & parts', tech: 'Reactors and fuel for the Navy', site: 'https://www.bwxt.com' },
  ASPI: { name: 'ASP Isotopes', group: 'Fuel & parts', tech: 'Isotope enrichment', site: 'https://aspisotopes.com' },
  STDN: { name: 'Standard Nuclear', group: 'Fuel & parts', tech: 'TRISO fuel', site: 'https://www.standardnuclear.com', newlyListed: true },
  LTBR: { name: 'Lightbridge', group: 'Fuel & parts', tech: 'Metallic fuel', site: 'https://www.ltbridge.com' },
}
