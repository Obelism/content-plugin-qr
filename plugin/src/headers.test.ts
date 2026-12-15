import { describe, expect, it } from 'vitest'

import { prefixHeaders } from './headers'

const headers = `# comment /not-a-rule
/*
  X-Content-Type-Options: nosniff

/manifest.json
  Access-Control-Allow-Origin: *
`

describe('prefixHeaders', () => {
	it('leaves the rules alone at the root', () => {
		expect(prefixHeaders(headers, '/')).toBe(headers)
	})

	it('prefixes rule paths with the base', () => {
		expect(prefixHeaders(headers, '/content-qr-codes/'))
			.toBe(`# comment /not-a-rule
/content-qr-codes/*
  X-Content-Type-Options: nosniff

/content-qr-codes/manifest.json
  Access-Control-Allow-Origin: *
`)
	})
})
