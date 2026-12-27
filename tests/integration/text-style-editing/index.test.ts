import { createEditor } from '../../../jest/utils/create-editor'
import { mockTextSize } from '../../../jest/utils/mock-text-size'

import type { TextConfig, TextPart } from '../../../src/types'

type ShapeType = 'text' | 'label'

const TEXT = 'Open house Sunday'
const HOUSE: TextPart = { start: 5, end: 10, fontStyle: 'bold' }

describe.each<ShapeType>(['text', 'label'])(
  'Text style editing -> %s',
  type => {
    beforeAll(() => {
      mockTextSize()
    })

    afterEach(() => {
      document.body.replaceChildren()
    })

    it('should change the style of the selected letters', () => {
      const { shape } = startEditing(type)
      select(5, 10)

      shape.toggleStyle('bold')
      shape.updateStyle({ fill: 'red' })

      expect(shape.textNode.getAttrs().styles).toEqual([
        { ...HOUSE, fill: 'red' }
      ])
      expect(shape.isEditing).toBe(true)
    })

    it('should keep the direction of the selection', () => {
      const { shape } = startEditing(type)
      select(10, 5)

      shape.toggleStyle('bold')

      expect(getSelection()?.toString()).toBe('house')
      expect(getSelection()?.anchorNode?.textContent).toBe('house')
    })

    it('should change the style of a given range', () => {
      const { shape } = startEditing(type)
      select(0, 4)

      shape.toggleStyle('bold', HOUSE)

      expect(shape.textNode.getAttrs().styles).toEqual([HOUSE])
      expect(getSelection()?.toString()).toBe('Open')
    })

    it('should record the styles as one step', () => {
      const { editor, shape } = startEditing(type)
      const steps = editor.history.getList().length
      const onUpdate = jest.fn()
      editor.on(`${type}:update-text`, onUpdate)
      select(5, 10)

      shape.toggleStyle('bold')
      shape.toggleStyle('italic')
      shape.stopEditing()

      expect(editor.history.getList().length).toBe(steps + 1)
      expect(onUpdate).toHaveBeenCalledTimes(1)

      editor.undo()
      expect(shape.textNode.getAttrs().styles).toBeUndefined()

      editor.redo()
      expect(shape.textNode.getAttrs().styles).toEqual([
        { ...HOUSE, fontStyle: 'italic bold' }
      ])
    })

    it('should move the parts with the text', () => {
      const { shape } = startEditing(type, { styles: [HOUSE] })

      write(`An ${TEXT}`, 3)

      expect(getParts(shape.textNode.getAttrs())).toEqual(['house'])
    })

    it('should give the style to the next letter if nothing is selected', () => {
      const { shape } = startEditing(type)
      select(4)

      shape.toggleStyle('bold')
      expect(shape.textNode.getAttrs().styles).toBeUndefined()

      write('Openx house Sunday', 5)
      write('Openxy house Sunday', 6)

      expect(getParts(shape.textNode.getAttrs())).toEqual(['xy'])
    })

    it('should forget the style of the next letter if the cursor moves', () => {
      const { shape } = startEditing(type)
      select(4)
      shape.toggleStyle('bold')

      select(3)
      write('Opexn house Sunday', 4)

      expect(shape.textNode.getAttrs().styles).toBeUndefined()
    })

    it('should run the shortcuts and hide them from the page', () => {
      const { shape } = startEditing(type)
      const onKeyDown = jest.fn()
      document.body.addEventListener('keydown', onKeyDown)
      select(5, 10)

      expect(press('b').defaultPrevented).toBe(true)
      expect(getParts(shape.textNode.getAttrs())).toEqual(['house'])

      press('z')
      expect(shape.textNode.getAttrs().styles).toBeUndefined()

      press('z', { shiftKey: true })
      expect(getParts(shape.textNode.getAttrs())).toEqual(['house'])
      expect(onKeyDown).not.toHaveBeenCalled()

      press('s')
      expect(onKeyDown).toHaveBeenCalledTimes(1)
      document.body.removeEventListener('keydown', onKeyDown)
    })

    it('should undo the typed words one by one', () => {
      const { shape } = startEditing(type, { text: 'a' })

      ;['a ', 'a b', 'a bc', 'a bc ', 'a bc d'].forEach(text => write(text))
      const texts = [0, 1, 2, 3].map(() => {
        press('z')
        return shape.textNode.text()
      })

      expect(texts).toEqual(['a bc ', 'a ', 'a', 'a'])
      expect(getField().textContent).toBe('a')
    })

    it('should start another step when the cursor moves', () => {
      const { shape } = startEditing(type, { text: 'ab' })

      write('axb', 2)
      select(3)
      write('axby')
      press('z')

      expect(shape.textNode.text()).toBe('axb')
    })

    it('should undo a composed word at once', () => {
      const { shape } = startEditing(type, { text: 'a' })

      ;[
        ['aか', 'aかん'],
        ['aかんじ', 'aかんじを']
      ].forEach(texts => {
        getField().dispatchEvent(new CompositionEvent('compositionstart'))
        texts.forEach(text => {
          write(text, text.length, 'insertCompositionText')
          // the browser selects the word while the user composes it
          select(text.length - 1, text.length)
        })
        select(texts[1].length)
        getField().dispatchEvent(new CompositionEvent('compositionend'))
      })

      const texts = [0, 1].map(() => {
        press('z')
        return shape.textNode.text()
      })

      expect(texts).toEqual(['aかん', 'a'])
    })

    it('should keep the styles behind a word that the browser corrects', () => {
      const { shape } = startEditing(type, { styles: [HOUSE] })
      write(`${TEXT}s`)

      write('Oven house Sundays', 18, 'insertReplacementText')
      expect(getParts(shape.textNode.getAttrs())).toEqual(['house'])

      press('z')
      expect(shape.textNode.text()).toBe(`${TEXT}s`)
    })

    it('should not undo more than the edit', () => {
      const { editor, shape } = startEditing(type)
      const step = editor.history.getStep()

      press('z')

      expect(editor.history.getStep()).toBe(step)
      expect(shape.isEditing).toBe(true)
    })

    it('should select the letters again that undo brings back', () => {
      const { shape } = startEditing(type)
      select(5, 10)
      shape.toggleStyle('bold')
      select(0)

      press('z')

      expect(getSelection()?.toString()).toBe('house')
    })

    it('should bring back the styles with Escape', () => {
      const { editor, shape } = startEditing(type, { styles: [HOUSE] })
      const steps = editor.history.getList().length
      select(0, TEXT.length)

      shape.toggleStyle('bold')
      shape.updateStyle({ fill: 'red' })
      write('new')
      press('Escape', { ctrlKey: false })

      const { text, styles, fontStyle, fill } = shape.textNode.getAttrs()
      expect({ text, styles, fontStyle, fill }).toEqual({
        text: TEXT,
        styles: [HOUSE],
        fontStyle: undefined,
        fill: '#000'
      })
      expect(editor.history.getList().length).toBe(steps)
    })

    it('should close when another action changes the styles', () => {
      const { editor, shape } = startEditing(type)
      select(5, 10)
      shape.toggleStyle('bold')

      editor.undo()

      expect(shape.isEditing).toBe(false)
      expect(shape.textNode.getAttrs().styles).toBeUndefined()
    })

    it.each(['insertParagraph', 'insertLineBreak'])(
      'should write a line break for %s',
      inputType => {
        const { shape } = startEditing(type, { styles: [HOUSE] })
        select(7)

        expect(input(inputType).defaultPrevented).toBe(true)

        expect(shape.textNode.text()).toBe('Open ho\nuse Sunday')
        expect(getParts(shape.textNode.getAttrs())).toEqual(['ho\nuse'])
        expect(getField().textContent).toBe('Open ho\nuse Sunday')
      }
    )

    it.each([
      [undefined, 'pre'],
      [300, 'pre-wrap']
    ])('should wrap the lines of the width %s with %s', (width, expected) => {
      startEditing(type, { width })

      expect(getField().style.whiteSpace).toBe(expected)
    })

    it('should not select the letters again that the browser typed', () => {
      startEditing(type)
      write(`${TEXT}!`)
      const onSelect = jest.spyOn(Selection.prototype, 'setBaseAndExtent')
      const child = getField().firstChild?.firstChild

      child?.replaceWith(`${TEXT}!!`)
      getSelection()?.collapse(getField().firstChild?.firstChild ?? null, 19)
      input('insertText')

      expect(getField().textContent).toBe(`${TEXT}!!`)
      expect(onSelect).not.toHaveBeenCalled()
      onSelect.mockRestore()
    })

    it('should show an empty last line', () => {
      startEditing(type)

      input('insertParagraph')

      expect(getField().lastChild?.nodeName).toBe('BR')
    })

    it.each([
      ['formatBold', 'italic'],
      ['formatIndent', undefined]
    ])(
      'should prevent the command %s of the browser',
      (inputType, expected) => {
        const { shape } = startEditing(type)
        select(5, 10)
        shape.toggleStyle('bold')
        shape.toggleStyle('italic')

        expect(input(inputType).defaultPrevented).toBe(true)

        expect(shape.textNode.getAttrs().styles?.[0].fontStyle).toBe(
          expected ?? 'italic bold'
        )
      }
    )

    it('should undo with the menu of the browser', () => {
      const { shape } = startEditing(type)
      write(`${TEXT}!`)

      input('historyUndo')
      expect(shape.textNode.text()).toBe(TEXT)

      input('historyRedo')
      expect(shape.textNode.text()).toBe(`${TEXT}!`)
    })

    it('should paste plain text in the style at the cursor', () => {
      const { shape } = startEditing(type, { styles: [HOUSE] })
      select(7)

      useClipboard('paste', 'a\r\nb')

      expect(shape.textNode.text()).toBe('Open hoa\nbuse Sunday')
      expect(getParts(shape.textNode.getAttrs())).toEqual(['hoa\nbuse'])
    })

    it('should keep the selected letters if there is no text to paste', () => {
      const { shape } = startEditing(type)
      select(5, 10)

      useClipboard('paste', '')

      expect(shape.textNode.text()).toBe(TEXT)
    })

    it('should not let the browser move a dragged word', () => {
      startEditing(type)
      const event = new Event('dragstart', { cancelable: true })

      getField().dispatchEvent(event)

      expect(event.defaultPrevented).toBe(true)
    })

    it('should copy and cut plain text', () => {
      const { shape } = startEditing(type)
      select(5, 10)

      expect(useClipboard('copy')).toEqual([['text/plain', 'house']])
      expect(shape.textNode.text()).toBe(TEXT)

      expect(useClipboard('cut')).toEqual([['text/plain', 'house']])
      expect(shape.textNode.text()).toBe('Open  Sunday')
    })

    it('should not change the field while a word is composed', () => {
      const { shape } = startEditing(type)
      select(4)
      shape.toggleStyle('bold')
      const [child] = getField().childNodes

      getField().dispatchEvent(new CompositionEvent('compositionstart'))
      child.textContent = 'Openか house Sunday'
      select(5)
      input('insertCompositionText')

      expect([...getField().childNodes]).toEqual([child])
      expect(getParts(shape.textNode.getAttrs())).toEqual(['か'])

      getField().dispatchEvent(new CompositionEvent('compositionend'))

      expect(getField().childNodes.length).toBe(3)
      expect(shape.textNode.text()).toBe('Openか house Sunday')
    })

    it('should tell about the selected letters and their style', () => {
      const { editor, shape } = createShape(type, { styles: [HOUSE] })
      const selections: unknown[] = []
      editor.on('text:select', ({ shapes, data }) => {
        expect(shapes).toEqual([shape])
        selections.push(data)
      })
      const none = {
        bold: false,
        italic: false,
        underline: false,
        strikethrough: false,
        fill: '#000'
      }

      shape.startEditing()
      select(5, 10)
      select(5, 10)
      shape.toggleStyle('underline')
      shape.updateStyle({ fill: '#000' })
      select(2)
      shape.toggleStyle('italic')

      expect(selections).toEqual([
        { range: { start: 17, end: 17 }, style: none },
        { range: { start: 5, end: 10 }, style: { ...none, bold: true } },
        {
          range: { start: 5, end: 10 },
          style: { ...none, bold: true, underline: true }
        },
        { range: { start: 2, end: 2 }, style: none },
        { range: { start: 2, end: 2 }, style: { ...none, italic: true } }
      ])
    })

    it('should not listen to the page after the edit', () => {
      const { editor, shape } = startEditing(type)
      const field = getField()
      const onSelect = jest.fn()
      editor.on('text:select', onSelect)

      shape.stopEditing()
      document.body.append(field)
      select(2)

      expect(onSelect).not.toHaveBeenCalled()
    })
  }
)

/**
 * Creates a board on the page with one shape
 */
function createShape(type: ShapeType, attributes: TextConfig = {}) {
  const editor = createEditor()
  const text = { text: TEXT, fontSize: 40, fill: '#000', ...attributes }
  document.body.append(editor.board.container ?? '')

  const shape =
    type === 'text'
      ? editor.shapes.text.insert(text)
      : editor.shapes.label.insert({ container: {}, text })

  return { editor, shape }
}

function startEditing(type: ShapeType, attributes?: TextConfig) {
  const { editor, shape } = createShape(type, attributes)
  shape.startEditing()

  return { editor, shape }
}

/**
 * Returns the texts of the parts that have their own style
 */
function getParts({ text = '', styles = [] }: TextConfig) {
  return styles.map(({ start, end }) => text.slice(start, end))
}

/**
 * Returns the field of the open edit
 */
function getField() {
  const field = document.querySelector<HTMLElement>('[contenteditable]')

  if (!field) {
    throw new Error('There is no text field')
  }

  return field
}

/**
 * Selects letters of the field like a user
 */
function select(start: number, end = start) {
  const [first, last] = [start, end].map(position => {
    let offset = position
    const node = [...getField().childNodes].find(({ textContent }) => {
      const length = textContent?.length ?? 0

      if (offset <= length) {
        return true
      }

      offset -= length
      return false
    })

    return { node: node?.firstChild ?? node ?? getField(), offset }
  })

  getSelection()?.setBaseAndExtent(
    first.node,
    first.offset,
    last.node,
    last.offset
  )
  document.dispatchEvent(new Event('selectionchange'))
}

/**
 * Changes the text of the field like a browser
 */
function write(text: string, cursor = text.length, inputType = 'insertText') {
  getField().textContent = text
  getSelection()?.collapse(getField().firstChild, cursor)
  input(inputType)
}

/**
 * Sends the event of an input. The browser asks before it runs a command
 */
function input(inputType: string) {
  const name = /^insert(Text|Comp|Replacement)/.test(inputType)
    ? 'input'
    : 'beforeinput'
  const event = new InputEvent(name, {
    inputType,
    bubbles: true,
    cancelable: true
  })
  getField().dispatchEvent(event)

  return event
}

/**
 * Presses a key together with Ctrl
 */
function press(key: string, options: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', {
    key,
    ctrlKey: true,
    bubbles: true,
    cancelable: true,
    ...options
  })
  getField().dispatchEvent(event)

  return event
}

/**
 * Sends the event of the clipboard and returns what is written into it
 */
function useClipboard(name: 'copy' | 'cut' | 'paste', text = '') {
  const written: string[][] = []
  const clipboardData = {
    getData: () => text,
    setData: (...values: string[]) => written.push(values)
  }

  getField().dispatchEvent(
    Object.assign(new Event(name, { bubbles: true, cancelable: true }), {
      clipboardData
    })
  )

  return written
}
