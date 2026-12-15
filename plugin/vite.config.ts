import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vite'

import { prefixHeaders } from './src/headers'
import { manifest } from './src/manifest'

// The manifest names the address the page is served from, so it is only
// written when that is known (`npm run deploy` requires it).
const url = process.env.PLUGIN_URL

const basePath = () => {
	if (!url) return '/'
	const { protocol, pathname } = new URL(url)
	if (protocol !== 'https:') throw new Error(`PLUGIN_URL must be https: ${url}`)
	if (!pathname.endsWith('/')) {
		throw new Error(`PLUGIN_URL must end with /: ${url}`)
	}
	return pathname
}

const base = basePath()
const dist = fileURLToPath(new URL('dist/', import.meta.url))

export default defineConfig({
	base,
	// Assets are looked up by the full request path, so the page lives under
	// its path inside dist.
	build: { outDir: `dist${base}` },
	plugins: [
		{
			name: 'manifest',
			generateBundle() {
				if (!url) {
					this.warn('PLUGIN_URL is not set: no manifest.json')
					return
				}
				this.emitFile({
					type: 'asset',
					fileName: 'manifest.json',
					source: `${JSON.stringify(manifest(url), null, '\t')}\n`,
				})
			},
		},
		{
			name: 'headers',
			apply: 'build',
			buildStart() {
				rmSync(dist, { recursive: true, force: true })
			},
			writeBundle() {
				const headers = readFileSync(
					new URL('_headers', import.meta.url),
					'utf8',
				)
				writeFileSync(`${dist}_headers`, prefixHeaders(headers, base))
			},
		},
	],
})
