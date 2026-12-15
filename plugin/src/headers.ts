// Cloudflare reads `_headers` only at the assets root, so rule paths carry the
// base the page is served under.
export const prefixHeaders = (headers: string, base: string) => {
	const prefix = base.replace(/\/$/, '')
	return headers.replace(/^\//gm, `${prefix}/`)
}
