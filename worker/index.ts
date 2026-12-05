// Cloudflare Worker: answers /api/* routes, and serves the built site from dist/ (pages in HTML, or
// in Markdown for an agent that asks: worker/markdown.ts).
import { counters } from './counters'
import { fail, type Env } from './db'
import { github } from './github'
import { days, log, undo } from './log'
import { page } from './markdown'
import { nowPlaying } from './now-playing'
import { photos } from './photos'
import { scrobble } from './scrobble'
import { scroll } from './scroll'

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)
    switch (pathname) {
      case '/api/now-playing':
        return nowPlaying(env)
      case '/api/github':
        return github()
      case '/api/counters':
        return counters(request, env)
      case '/api/log':
        return log(request, env)
      case '/api/log/undo':
        return undo(request, env)
      case '/api/log/days':
        return days(request, env, ctx)
      case '/api/photos':
        return photos(request, env, ctx)
      case '/api/scroll':
        return scroll(request, env, ctx)
    }
    if (pathname.startsWith('/api/scrobble/1/')) return scrobble(request, env, pathname.slice('/api/scrobble/1/'.length))
    if (pathname.startsWith('/api/')) return fail('Not found.', 404)
    return page(request, env)
  },
} satisfies ExportedHandler<Env>
