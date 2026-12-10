// Bundles cli/src/main.ts and the app's analysis code into one runnable file.
import { build } from 'esbuild'
import { readFileSync, chmodSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const pkg = JSON.parse(readFileSync(path.join(here, 'package.json'), 'utf8'))
const version = process.env.CLI_VERSION || pkg.version
const out = path.join(here, 'dist/filing-analyzer.mjs')
await build({
  entryPoints: [path.join(here, 'src/main.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile: out,
  alias: { '@': path.join(here, '../src') },
  define: { __VERSION__: JSON.stringify(version) },
  banner: { js: '#!/usr/bin/env node' },
  legalComments: 'none',
  logLevel: 'warning',
})
chmodSync(out, 0o755)
console.log(`Built ${path.relative(process.cwd(), out)} (v${version})`)
