// Konva measures all texts of a test file with one canvas
let isLoaded = false

/**
 * Adds a font to the page that is not loaded yet. Until it arrives, each letter
 * is as wide as the font size, and then half as wide. It has to be called
 * before the first text is created
 *
 * @param family The name of the font
 */
export function mockLateFont(family: string) {
  isLoaded = false

  let settle = (_error?: Error) => {}

  const loading = new Promise<void>((resolve, reject) => {
    settle = error => (error ? reject(error) : resolve())
  })
  const fonts = {
    check: jest.fn((font: string) => isLoaded || !font.includes(family)),
    load: jest.fn((_font: string, _text: string) => loading)
  }

  Object.defineProperty(document, 'fonts', { value: fonts, configurable: true })

  CanvasRenderingContext2D.prototype.measureText = function (text) {
    const fontSize = parseFloat(this.font.match(/[\d.]+(?=px)/)?.[0] ?? '0')
    const ratio = isLoaded || !this.font.includes(family) ? 0.5 : 1

    return { width: text.length * fontSize * ratio } as TextMetrics
  }

  const wait = () => new Promise(resolve => setTimeout(resolve))

  return {
    ...fonts,
    arrive: () => {
      isLoaded = true
      settle()

      return wait()
    },
    fail: () => {
      settle(new DOMException('', 'NetworkError'))

      return wait()
    }
  }
}
