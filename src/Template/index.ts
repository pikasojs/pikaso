import Konva from 'konva'

import { isBrowser } from '../utils/detect-environment'
import { getFontSize } from '../utils/get-font-size'
import { loadFonts } from '../utils/load-fonts'
import { loadImage } from '../utils/load-image'

import { Board } from '../Board'
import { ImageModel } from '../shape/models/ImageModel'
import { LabelModel } from '../shape/models/LabelModel'
import { TextModel } from '../shape/models/TextModel'

import type { TemplateValues } from '../types'

/**
 * Fills the texts, the labels and the images of the board
 *
 * @internal
 */
export class Template {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the previous calls, which the next one waits for
   */
  private previous: Promise<unknown> = Promise.resolve()

  constructor(board: Board) {
    this.board = board
  }

  /**
   * Fills the shapes with the given values. The calls are applied in their
   * order, and nothing changes if it rejects
   *
   * @param values The [[TemplateValues]]
   */
  public fill(values: TemplateValues): Promise<void> {
    const filling = this.fillShapes(values, this.previous)

    // a call can fail before the previous one finishes
    this.previous = Promise.allSettled([this.previous, filling])

    return filling
  }

  /**
   * Loads the images and the fonts, and changes the shapes in one step
   *
   * @param values The [[TemplateValues]]
   * @param previous The previous calls
   */
  private async fillShapes(values: TemplateValues, previous: Promise<unknown>) {
    const fields = Object.entries(values).map(([id, value]) => ({
      id,
      value,
      shape: this.getShape(id, value)
    }))

    const texts = fields.flatMap(({ id, value, shape }) =>
      shape instanceof ImageModel || typeof value !== 'string'
        ? []
        : [{ id, shape, text: value }]
    )

    const [images] = await Promise.all([
      Promise.all(
        fields.flatMap(({ id, value, shape }) =>
          shape instanceof ImageModel
            ? [this.loadImage(id, value).then(image => ({ shape, image }))]
            : []
        )
      ),
      loadFonts(
        texts.map(({ shape, text }) => ({
          ...this.getTextNode(shape).getAttrs(),
          text
        }))
      )
    ])

    await previous

    if (
      this.board.signal.aborted ||
      fields.some(({ id, shape }) => this.board.find(id) !== shape)
    ) {
      throw new Error(
        'The template is not filled because its shapes were replaced or deleted'
      )
    }

    texts.forEach(({ id, shape, text }) => {
      const attributes = this.getTextNode(shape).getAttrs()

      if (!getFontSize({ ...attributes, text }).isFitting) {
        throw new Error(`The text of "${id}" does not fit its box`)
      }
    })

    this.board.history.create([], () => {
      images.forEach(({ shape, image }) => shape.replaceImage(image))

      texts.forEach(({ shape, text }) => {
        if (shape instanceof LabelModel) {
          shape.updateText({ text })
          return
        }

        shape.update({ text })
      })
    })
  }

  /**
   * Returns the shape with the given id and checks whether it can have the
   * value
   *
   * @param id The id of the shape
   * @param value The new value of the shape
   */
  private getShape(id: string, value: string | File) {
    const [shape, ...others] = this.board.findAll(id)

    if (!shape) {
      throw new Error(`There is no shape with the id "${id}"`)
    }

    if (others.length > 0) {
      throw new Error(`Several shapes have the id "${id}"`)
    }

    if (shape instanceof ImageModel) {
      if (!value || (typeof value !== 'string' && !this.isFile(value))) {
        throw new Error(`The value of "${id}" is not an image`)
      }

      return shape
    }

    if (!(shape instanceof TextModel || shape instanceof LabelModel)) {
      throw new Error(`The shape "${id}" is not a text, a label or an image`)
    }

    if (typeof value !== 'string') {
      throw new Error(`The value of "${id}" is not a text`)
    }

    return shape
  }

  /**
   * Returns the node that has the text of the shape
   *
   * @param shape The text or the label
   */
  private getTextNode(shape: TextModel | LabelModel): Konva.Text {
    return shape instanceof LabelModel ? shape.textNode : shape.node
  }

  /**
   * Checks whether the value is a file. NodeJs cannot read the image of a file
   *
   * @param value The new value of a shape
   */
  private isFile(value: unknown) {
    return isBrowser() && value instanceof File
  }

  /**
   * Loads the new image of a shape
   *
   * @param id The id of the shape
   * @param source The url or the file
   */
  private async loadImage(id: string, source: string | File) {
    const { image } = this.board.settings

    return loadImage(source, image?.crossOrigin).catch(() => {
      throw new Error(`The image of "${id}" could not be loaded`)
    })
  }
}
