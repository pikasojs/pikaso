import { getTextShortcut } from '../utils/get-text-shortcut'

import { TextField } from '../TextField'
import { TextSession } from '../TextSession'

import type { Nullable, TextRange, TextShortcut } from '../types'

/**
 * What the menus of a browser or a phone ask for
 */
const COMMANDS = new Map<string, TextShortcut>([
  ['formatBold', 'bold'],
  ['formatItalic', 'italic'],
  ['formatUnderline', 'underline'],
  ['formatStrikeThrough', 'strikethrough'],
  ['historyUndo', 'undo'],
  ['historyRedo', 'redo']
])

const LINE_BREAKS = ['insertParagraph', 'insertLineBreak']

const DROPS = ['insertFromDrop', 'insertFromYank']

/**
 * Tells a [[TextSession]] what the user does in a [[TextField]]. The browser
 * types the letters, everything else is done by the session
 *
 * @internal
 */
export class TextInput {
  /**
   * Represents the [[TextField]]
   */
  private readonly field: TextField

  /**
   * Represents the [[TextSession]]
   */
  private readonly session: TextSession

  /**
   * @param field The [[TextField]]
   * @param session The [[TextSession]]
   * @param signal Removes the listeners
   */
  constructor(field: TextField, session: TextSession, signal: AbortSignal) {
    const { element } = field
    const options = { signal }

    this.field = field
    this.session = session

    element.addEventListener('keydown', this.onKeyDown.bind(this), options)
    element.addEventListener(
      'beforeinput',
      this.onBeforeInput.bind(this),
      options
    )
    element.addEventListener('input', this.onInput.bind(this), options)
    element.addEventListener(
      'compositionend',
      this.onCompositionEnd.bind(this),
      options
    )
    element.addEventListener('paste', this.onPaste.bind(this), options)
    element.addEventListener('copy', this.onCopy.bind(this), options)
    element.addEventListener('cut', this.onCopy.bind(this), options)
    // browsers lose a word that is dragged to another place in the field
    element.addEventListener('dragstart', e => e.preventDefault(), options)
    element.ownerDocument.addEventListener(
      'selectionchange',
      () => session.updateRange(),
      options
    )
  }

  /**
   * Writes a text from outside of the field. An image does not have one
   *
   * @param text The text
   * @param range The [[TextRange]], the selected one by default
   */
  private paste(text?: Nullable<string>, range?: Nullable<TextRange>) {
    if (text) {
      this.session.write(text, range ?? undefined)
    }
  }

  /**
   * Runs the shortcuts of the field. Nothing else on the page gets them
   *
   * @param e The keyboard event
   */
  private onKeyDown(e: KeyboardEvent) {
    const shortcut = getTextShortcut(e)

    if (e.isComposing || !shortcut) {
      return
    }

    e.preventDefault()
    e.stopPropagation()

    this.session.updateRange()
    this.session.run(shortcut)
  }

  /**
   * Does what the browser would do with other elements, such as a line break
   *
   * @param e The event of the field
   */
  private onBeforeInput(e: InputEvent) {
    const { inputType, dataTransfer } = e
    const command = COMMANDS.get(inputType)

    this.session.updateRange()

    if (/^(format|history)/.test(inputType)) {
      e.preventDefault()

      if (command) {
        this.session.run(command)
      }

      return
    }

    if (LINE_BREAKS.includes(inputType)) {
      e.preventDefault()
      this.session.write('\n')
      return
    }

    if (DROPS.includes(inputType)) {
      e.preventDefault()

      const [target] = e.getTargetRanges()
      const range = target && this.field.getRange(target)

      this.paste(dataTransfer?.getData('text/plain') ?? e.data, range)
    }
  }

  /**
   * Updates the text after the browser typed or deleted letters
   *
   * @param e The event of the field
   */
  private onInput(e: Event) {
    if (this.field.isComposing) {
      this.session.readText('typing')
      return
    }

    const isCorrected =
      'inputType' in e && e.inputType === 'insertReplacementText'

    this.session.readText(isCorrected ? 'other' : undefined)
  }

  /**
   * Updates the text after a word is composed. The next one is a new step
   */
  private onCompositionEnd() {
    this.session.readText('typing')
    this.session.closeStep()
  }

  /**
   * Pastes plain text. It gets the style of the letters around it
   *
   * @param e The event of the field
   */
  private onPaste(e: ClipboardEvent) {
    e.preventDefault()

    this.session.updateRange()
    this.paste(e.clipboardData?.getData('text/plain'))
  }

  /**
   * Copies plain text, because the letters of the field are invisible
   *
   * @param e The event of the field
   */
  private onCopy(e: ClipboardEvent) {
    this.session.updateRange()

    const { selectedText } = this.session

    if (selectedText === '') {
      return
    }

    e.preventDefault()
    e.clipboardData?.setData('text/plain', selectedText)

    if (e.type === 'cut') {
      this.session.write('')
    }
  }
}
