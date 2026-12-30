import { prerenderToNodeStream } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import App from '../src/App'
import '../src/i18n'
import { preloadPublicPage } from '../src/pages/publicRoutes'

/** What the app shows at an address to someone new, in English, as HTML. */
export async function prerenderPage(path: string): Promise<string> {
  await preloadPublicPage(path)
  const errors: unknown[] = []
  const { prelude } = await prerenderToNodeStream(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>,
    {
      onError: (error) => {
        errors.push(error)
      },
      // By default React leaves long parts for a script to put in place.
      progressiveChunkSize: Infinity,
    },
  )
  let html = ''
  // The project has no Node types, which say that a stream can be read like this.
  for await (const chunk of prelude as unknown as AsyncIterable<unknown>) {
    html += String(chunk)
  }
  if (errors.length > 0) {
    throw new Error(`${path} cannot be written as HTML`, { cause: errors[0] })
  }
  return html
}
