import { prerenderToNodeStream } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import App from '../src/App'
import { AddressRouter } from '../src/components/AddressRouter'
import i18n, { type Language } from '../src/i18n'
import { publicAddress } from '../src/lib/publicAddress'
import { preloadPublicPage } from '../src/pages/publicRoutes'

/** What the app shows on a public page to someone new, in one language, as HTML. */
export async function prerenderPage(path: string, language: Language): Promise<string> {
  await i18n.changeLanguage(language)
  await preloadPublicPage(path)
  const errors: unknown[] = []
  const { prelude } = await prerenderToNodeStream(
    <StaticRouter location={publicAddress(path, language)}>
      <AddressRouter>
        <App />
      </AddressRouter>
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
    throw new Error(`${path} cannot be written as HTML in ${language}`, { cause: errors[0] })
  }
  return html
}
