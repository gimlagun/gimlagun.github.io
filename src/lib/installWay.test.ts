// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { browserWay } from './installWay'

const safari = 'AppleWebKit/605.1.15 (KHTML, like Gecko)'
const mac = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${safari}`
const iphone = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) ${safari}`
const android = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)'

describe('browserWay', () => {
  it.each([
    ['Safari on an iPhone', `${iphone} Version/26.0 Mobile/15E148 Safari/604.1`, 5, 'iphone'],
    ['Chrome on an iPhone', `${iphone} CriOS/140.0 Mobile/15E148 Safari/604.1`, 5, 'iphone'],
    ['Safari on an iPad', `${mac} Version/26.0 Safari/605.1.15`, 5, 'iphone'],
    ['Safari on a Mac', `${mac} Version/26.0 Safari/605.1.15`, 0, 'macSafari'],
    ['Chrome on a Mac', `${mac} Chrome/140.0.0.0 Safari/537.36`, 0, 'computer'],
    ['Chrome on Android', `${android} Chrome/140.0.0.0 Mobile Safari/537.36`, 5, 'android'],
    [
      'Firefox on Linux',
      'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0',
      0,
      'computer',
    ],
    ['Instagram on an iPhone', `${iphone} Mobile/15E148 Instagram 400.0.0`, 5, 'inApp'],
    ['Facebook on Android', `${android} Chrome/140.0 Mobile [FB_IAB/FB4A;FBAV/500.0;]`, 5, 'inApp'],
    [
      'any Android web view',
      'Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) AppleWebKit/537.36 Chrome/140.0',
      5,
      'inApp',
    ],
  ])('knows %s', (_, userAgent, touchPoints, way) => {
    expect(browserWay(userAgent, touchPoints)).toBe(way)
  })
})
