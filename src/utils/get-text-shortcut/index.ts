import type { TextShortcut } from '../../types'

const SHORTCUTS = new Map<string, TextShortcut>([
  ['b', 'bold'],
  ['i', 'italic'],
  ['u', 'underline'],
  ['shift+x', 'strikethrough'],
  ['z', 'undo'],
  ['shift+z', 'redo'],
  ['y', 'redo']
])

/**
 * Returns what a shortcut does in a text field
 *
 * @param e The keyboard event
 */
export function getTextShortcut(e: KeyboardEvent) {
  if (e.altKey || !(e.metaKey || e.ctrlKey)) {
    return undefined
  }

  // the keys of other alphabets, such as Hebrew, have only the code in common
  const key = /^[a-z]$/i.test(e.key) ? e.key : e.code.replace('Key', '')

  return SHORTCUTS.get(`${e.shiftKey ? 'shift+' : ''}${key.toLowerCase()}`)
}
