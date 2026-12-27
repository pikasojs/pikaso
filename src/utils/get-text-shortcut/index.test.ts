import { getTextShortcut } from '.'

describe('Utils -> getTextShortcut', () => {
  it.each<[string | undefined, string, KeyboardEventInit]>([
    ['bold', 'b', { metaKey: true }],
    ['bold', 'b', { ctrlKey: true }],
    ['italic', 'i', { ctrlKey: true }],
    ['underline', 'u', { ctrlKey: true }],
    ['strikethrough', 'X', { ctrlKey: true, shiftKey: true }],
    ['undo', 'z', { ctrlKey: true }],
    ['redo', 'Z', { ctrlKey: true, shiftKey: true }],
    ['redo', 'y', { ctrlKey: true }],
    // the key of a Hebrew keyboard
    ['bold', 'נ', { ctrlKey: true, code: 'KeyB' }],
    [undefined, 'b', {}],
    [undefined, 'x', { ctrlKey: true }],
    [undefined, 'b', { ctrlKey: true, altKey: true }],
    [undefined, 'B', { ctrlKey: true, shiftKey: true }],
    [undefined, 'Enter', { ctrlKey: true, code: 'Enter' }]
  ])('should return %s for %s with %o', (expected, key, options) => {
    const event = new KeyboardEvent('keydown', { key, ...options })

    expect(getTextShortcut(event)).toBe(expected)
  })
})
