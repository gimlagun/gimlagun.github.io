/** How a browser that does not offer its own dialog installs the app. */
export type BrowserWay = 'inApp' | 'iphone' | 'android' | 'macSafari' | 'computer'

/** The browsers inside other apps. They cannot install anything. `; wv)` is any Android web view. */
const inAppBrowser =
  /Instagram|Barcelona|FBAN|FBAV|FB_IAB|musical_ly|trill_|BytedanceWebview|; wv\)/i

export function browserWay(userAgent: string, touchPoints: number): BrowserWay {
  if (inAppBrowser.test(userAgent)) return 'inApp'
  // An iPad says that it is a Mac, but no Mac has a touch screen.
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)) {
    return 'iphone'
  }
  if (/Android/.test(userAgent)) return 'android'
  if (/Macintosh/.test(userAgent) && !/Chrome|Chromium|Firefox/.test(userAgent)) return 'macSafari'
  return 'computer'
}
