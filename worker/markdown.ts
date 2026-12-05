// Pages for AI agents (acceptmarkdown.com): a page asked for with Accept: text/markdown gets its
// Markdown copy (seo.ts writes one per public page and post), and an address that does not exist
// gets a Markdown 404 (dist/404.md). A browser gets the same HTML as before. Both carry
// Vary: Accept, so a cache keeps them apart. The Accept header is read by negotiator (Express's
// parser), so q-values count: "text/markdown, text/html;q=0.9" is Markdown, "*/*" is HTML.
// Only paths with no file extension come here (wrangler.jsonc: run_worker_first).
import Negotiator from 'negotiator'
import type { Env } from './db'

const wantsMarkdown = (request: Request) =>
  new Negotiator({ headers: { accept: request.headers.get('accept') ?? '*/*' } }).mediaType(['text/html', 'text/markdown']) === 'text/markdown'

// A static file at another path, with the request's method and headers (so If-None-Match still
// gets a 304).
const asset = (request: Request, env: Env, pathname: string) => {
  const url = new URL(request.url)
  url.pathname = pathname
  return env.ASSETS.fetch(new Request(url, request))
}

export async function page(request: Request, env: Env) {
  const markdown = wantsMarkdown(request)
  let res: Response | undefined
  let negotiated = false
  if (markdown) {
    // / → /index.md, /blog/ → /blog.md, /blog/<slug> → /blog/<slug>.md
    const copy = await asset(request, env, `${new URL(request.url).pathname.replace(/\/+$/, '') || '/index'}.md`)
    if (copy.ok || copy.status === 304) [res, negotiated] = [copy, true]
  }
  // No copy (a private page such as /log, or no such page): the HTML, as for a browser.
  res ??= await env.ASSETS.fetch(request)
  if (markdown && res.status === 404) {
    const body = await asset(request, env, '/404.md')
    if (body.ok) [res, negotiated] = [new Response(body.body, { status: 404, headers: body.headers }), true]
  }
  const out = new Response(res.body, res)
  out.headers.append('Vary', 'Accept')
  // The Markdown copies' own addresses (/*.md) stay out of search (public/_headers); this answer is
  // the page's own address, so it must not say noindex.
  if (negotiated) out.headers.delete('X-Robots-Tag')
  return out
}
