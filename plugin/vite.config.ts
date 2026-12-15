import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vite'

import { prefixHeaders } from './src/headers'
import { manifest } from './src/manifest'

// The manifest names the address the page is served from, so it is only
// written when that is known (`npm run deploy` requires it).
const url = process.env.PLUGIN_URL

const basePath = (url: string | undefined) => {
	if (!url) return '/'
	const { protocol, hostname, pathname, search, hash } = new URL(url)
	const fail = (reason: string) => {
		throw new Error(`PLUGIN_URL ${reason}: ${url}`)
	}
	if (protocol !== 'https:') fail('must be https')
	// Content refuses plugins on its own site.
	if (hostname === 'obelism.studio' || hostname.endsWith('.obelism.studio'))
		fail('must be outside obelism.studio')
	if (search || hash) fail('must have no query or hash')
	// Cloudflare looks assets up by the decoded path, which then names a folder
	// in dist and a rule in _headers.
	if (!/^\/([\w.-]+\/)*$/.test(pathname))
		fail('path must be plain and end with /')
	return pathname
}

const base = basePath(url)
const dist = fileURLToPath(new URL('dist/', import.meta.url))

export default defineConfig({
	base,
	// Assets are looked up by the full request path, so the page lives under
	// its path inside dist.
	build: { outDir: `${dist}${base.slice(1)}` },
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
			// Vite only empties outDir, so a build for another path would leave
			// the previous page and _headers deployed beside this one.
			name: 'clean',
			apply: 'build',
			buildStart() {
				rmSync(dist, { recursive: true, force: true })
			},
		},
		{
			name: 'headers',
			apply: 'build',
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
