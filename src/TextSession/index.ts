import Konva from 'konva'

import { getCursorStyle } from '../utils/get-cursor-style'
import { getSelectedStyle } from '../utils/get-selected-style'
import { getTextChange } from '../utils/get-text-change'
import { getTextStyle } from '../utils/get-text-style'
import { hasTextStyle } from '../utils/has-text-style'
import { pickAttributes } from '../utils/pick-attributes'
import { replaceText } from '../utils/replace-text'
import { switchTextStyle } from '../utils/switch-text-style'
import { toggleTextStyle } from '../utils/toggle-text-style'
import { updateTextStyle } from '../utils/update-text-style'

import { TextField } from '../TextField'
import { TextSteps } from '../TextSteps'

import type {
  Nullable,
  TextChange,
  TextConfig,
  TextFieldRange,
  TextRange,
  TextSessionOptions,
  TextShortcut,
  TextState,
  TextStep,
  TextStyle,
  TextStyleName
} from '../types'

/**
 * An open edit of a text. It knows the selected letters and the steps of the
 * edit, and changes the text and its styles
 *
 * @internal
 */
export class TextSession {
  /**
   * Represents the [[TextField]]
   */
  private readonly field: TextField

  /**
   * Represents the text of the board
   */
  private readonly textNode: Konva.Text

  /**
   * Changes the attributes of the text
   */
  private readonly setAttributes: TextSessionOptions['setAttributes']

  /**
   * Tells about another selection, or another style of it
   */
  private readonly onSelect: TextSessionOptions['onSelect']

  /**
   * Represents the steps that Cmd+Z reverses
   */
  private readonly steps = new TextSteps()

  /**
   * Represents the selected part of the text
   */
  private range: TextFieldRange

  /**
   * Represents the style of the next letter, if it is not the one of the letter
   * before the cursor
   */
  private cursorStyle?: TextStyle

  /**
   * Represents the last selection that [[TextSession.onSelect]] got, as a JSON
   */
  private selection = ''

  constructor({
    field,
    textNode,
    setAttributes,
    onSelect
  }: TextSessionOptions) {
    const end = textNode.text().length

    this.field = field
    this.textNode = textNode
    this.setAttributes = setAttributes
    this.onSelect = onSelect
    this.range = { start: end, end }

    field.update(this.range)
  }

  /**
   * Returns the selected letters
   */
  public get selectedText() {
    return this.textNode.text().slice(this.range.start, this.range.end)
  }

  /**
   * Adds a style to the selected letters, or removes it if all of them have it.
   * If nothing is selected, the next letter gets it
   *
   * @param name The [[TextStyleName]]
   * @param range The [[TextRange]], the selected one by default
   */
  public toggleStyle(name: TextStyleName, range?: TextRange) {
    const config = this.getConfig()

    this.changeStyle({
      range,
      getAttributes: selected => toggleTextStyle(config, name, selected),
      getCursorStyle: style =>
        switchTextStyle({
          style,
          textStyle: getTextStyle(config),
          name,
          isAdded: !hasTextStyle(style, name)
        })
    })
  }

  /**
   * Changes the style of the selected letters. If nothing is selected, the next
   * letter gets it
   *
   * @param style The [[TextStyle]]
   * @param range The [[TextRange]], the selected one by default
   */
  public updateStyle(style: TextStyle, range?: TextRange) {
    this.changeStyle({
      range,
      getAttributes: selected =>
        updateTextStyle(this.getConfig(), () => style, selected),
      getCursorStyle: () => style
    })
  }

  /**
   * Writes a text over the selected letters
   *
   * @param text The text
   * @param range The [[TextRange]], the selected one by default
   */
  public write(text: string, range: TextRange = this.range) {
    this.replace({ ...range, text: text.replace(/\r\n?/g, '\n') })
  }

  /**
   * Runs a shortcut or a command of a menu
   *
   * @param command The [[TextShortcut]]
   */
  public run(command: TextShortcut) {
    if (command !== 'undo' && command !== 'redo') {
      this.toggleStyle(command)
      return
    }

    const state = this.steps[command]()

    if (state) {
      this.show(state)
    }
  }

  /**
   * Reads the text that the browser changed
   *
   * @param type The type of the [[TextStep]]
   */
  public readText(type?: TextStep['type']) {
    const { range, text } = this.field
    const before = this.textNode.text()
    const change = getTextChange({
      before,
      after: text,
      // the cursor is not at a word that the browser corrects
      cursor: type === 'other' ? 0 : (range?.end ?? 0)
    })

    if (change.start === change.end && change.text === '') {
      this.field.update()
      return
    }

    // each word is a step
    if (/^\S/.test(change.text) && /\s$/.test(before.slice(0, change.start))) {
      this.steps.close()
    }

    this.replace(
      change,
      type ?? (change.text === '' ? 'deleting' : 'typing'),
      range
    )
  }

  /**
   * Reads the selected part of the text from the page
   */
  public updateRange() {
    const { range, text } = this.field

    // a browser can move the cursor before it tells about the new letter
    if (!range || this.field.isComposing || text !== this.textNode.text()) {
      return
    }

    const { start, end } = this.range
    this.range = range

    if (range.start === start && range.end === end) {
      return
    }

    this.cursorStyle = undefined
    this.steps.close()
    this.emitSelection()
  }

  /**
   * Finishes the step, so the next letter starts a new one
   */
  public closeStep() {
    this.steps.close()
  }

  /**
   * Tells about the selection and its style, if they are not the last ones
   */
  public emitSelection() {
    const { start, end } = this.range
    const selection = {
      range: { start, end },
      style: getSelectedStyle(this.getConfig(), this.range, this.cursorStyle)
    }
    const json = JSON.stringify(selection)

    if (json === this.selection) {
      return
    }

    this.selection = json
    this.onSelect(selection)
  }

  /**
   * Returns the attributes of the text
   */
  private getConfig(): TextConfig {
    return this.textNode.getAttrs()
  }

  /**
   * Changes the style of a range or of the next letter
   *
   * @param range The [[TextRange]], the selected one by default
   * @param getAttributes Returns the changed attributes of the text
   * @param getCursorStyle Returns the changed style of the next letter
   */
  private changeStyle({
    range,
    getAttributes,
    getCursorStyle: getNextStyle
  }: {
    range?: TextRange
    getAttributes: (range: TextRange) => Partial<TextConfig>
    getCursorStyle: (style: TextStyle) => TextStyle
  }) {
    this.updateRange()

    const { start, end } = this.range

    if (range || start !== end) {
      this.change(getAttributes(range ?? this.range), this.range)
      return
    }

    const style = this.cursorStyle ?? getCursorStyle(this.getConfig(), start)

    this.cursorStyle = { ...style, ...getNextStyle(style) }
    this.emitSelection()
  }

  /**
   * Replaces a part of the text
   *
   * @param change The [[TextChange]]
   * @param type The type of the [[TextStep]]
   * @param range The selection after it, the end of the new letters by default
   */
  private replace(
    change: TextChange,
    type: TextStep['type'] = 'other',
    range?: Nullable<TextFieldRange>
  ) {
    const end = change.start + change.text.length

    this.change(
      replaceText(this.getConfig(), change, this.cursorStyle),
      range ?? { start: end, end },
      type
    )
  }

  /**
   * Changes the text as a step of the edit
   *
   * @param attributes The changed attributes
   * @param range The selection after it
   * @param type The type of the [[TextStep]]
   */
  private change(
    attributes: Partial<TextConfig>,
    range: TextFieldRange,
    type: TextStep['type'] = 'other'
  ) {
    const before = pickAttributes(this.textNode, attributes)

    if (JSON.stringify(before) !== JSON.stringify(attributes)) {
      this.steps.add({
        type,
        before: { attributes: before, range: this.range },
        after: { attributes, range }
      })
    }

    this.show({ attributes, range })
  }

  /**
   * Shows a state of the edit
   *
   * @param state The [[TextState]]
   */
  private show({ attributes, range }: TextState) {
    this.cursorStyle = undefined
    this.range = range

    this.setAttributes(attributes)
    this.field.update(range)
    this.emitSelection()
  }
}
