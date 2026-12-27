import Konva from 'konva'

import { isBrowser } from '../detect-environment'
import { getTextFonts } from '../get-text-fonts'
import { loadFonts } from '../load-fonts'
import { updateCache } from '../update-cache'

import type { Board } from '../../Board'
import type { LabelModel } from '../../shape/models/LabelModel'
import type { TextModel } from '../../shape/models/TextModel'

/**
 * The attributes that can need another file of a font
 */
const ATTRIBUTES = ['text', 'fontFamily', 'fontStyle', 'fontVariant']

/**
 * Measures the text again when its font arrives after the text. It is not a
 * step of the history
 *
 * @param board The [[Board]]
 * @param shape The text or the label
 */
export function followFont(board: Board, { textNode }: LabelModel | TextModel) {
  let isUpdating = false

  const load = async () => {
    if (isUpdating || isFontReady(textNode)) {
      return
    }

    try {
      await loadFonts([textNode.getAttrs()])
    } catch {
      // the browser draws the text with another font
      return
    }

    isUpdating = true
    textNode.fire('fontFamilyChange')
    isUpdating = false

    updateCache(textNode)

    const layer = textNode.getLayer()

    // the board can be destroyed before the font arrives
    if (!layer) {
      return
    }

    board.selection.updateMeasurement()
    layer.batchDraw()
  }

  textNode.on(ATTRIBUTES.map(name => `${name}Change`).join(' '), () => {
    // attributes that change together need one font
    // shortcut: a private method of Konva, use a public one once it has that
    Konva.Node._runAfterUpdateBatch(load)
  })

  load()
}

/**
 * Checks whether the text can be measured. The browser does not know the fonts
 * that the page adds later
 *
 * @param node The text node
 */
function isFontReady(node: Konva.Text) {
  if (!isBrowser() || !document.fonts) {
    return true
  }

  try {
    return getTextFonts(node.getAttrs()).every(({ font, text }) =>
      document.fonts.check(font, text)
    )
  } catch {
    // the canvas ignores an invalid font name
    return true
  }
}
