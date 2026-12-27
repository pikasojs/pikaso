import { loadFonts } from '.'

describe('Utils -> loadFonts', () => {
  const setFonts = (load: (font: string, text: string) => Promise<unknown>) => {
    const mock = jest.fn(load)
    Object.defineProperty(document, 'fonts', {
      value: { load: mock },
      configurable: true
    })

    return mock
  }

  afterEach(() => {
    Reflect.deleteProperty(document, 'fonts')
  })

  it('should wait for each font once with all of its texts', async () => {
    const load = setFonts(async () => [])

    await loadFonts([
      { text: 'ab', fontFamily: 'Inter', fontSize: 20 },
      { text: 'cd', fontFamily: 'Inter', fontSize: 20 },
      { text: 'ef', fontFamily: 'Inter', fontSize: 20, fontStyle: 'bold' }
    ])

    expect(load.mock.calls.map(([, text]) => text)).toEqual(['abcd', 'ef'])
    expect(load.mock.calls[0][0]).toContain('20px')
    expect(load.mock.calls[1][0]).toContain('bold')
  })

  it('should reject when a font cannot be loaded', async () => {
    setFonts(() => Promise.reject(new DOMException('', 'NetworkError')))

    await expect(
      loadFonts([{ text: 'ab', fontFamily: 'Inter' }])
    ).rejects.toThrow('The font could not be loaded')
  })

  it('should ignore a font name that is not valid', async () => {
    setFonts(() => Promise.reject(new DOMException('', 'SyntaxError')))

    await expect(
      loadFonts([{ text: 'ab', fontFamily: '' }])
    ).resolves.toBeUndefined()
  })
})
