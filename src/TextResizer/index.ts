import Konva from 'konva'

import { cacheNode } from '../utils/cache-node'
import { getTextSizes } from '../utils/get-text-sizes'
import { isTextShape } from '../utils/is-text-shape'

import { Board } from '../Board'
import { LabelModel } from '../shape/models/LabelModel'

import type { ShapeModel } from '../shape/ShapeModel'
import type { TextModel } from '../shape/models/TextModel'
import type { Dimensions, Point } from '../types'

/**
 * The smallest font size that a corner can reach
 */
const SMALLEST_FONT_SIZE = 1

/**
 * The part of the box that stays in its place, by the name of the handle
 */
const FIXED_EDGES: Record<string, number> = {
  left: 1,
  top: 1,
  center: 0.5,
  right: 0,
  bottom: 0
}

/**
 * The points of a text that can stay in their place while it is resized
 */
interface FixedPoints {
  edge: Point
  center: Point
}

/**
 * The attributes of a text that stay as they are while it is resized
 */
type TextTransform = Required<
  Pick<Konva.NodeConfig, 'rotation' | 'scaleX' | 'scaleY' | 'skewX' | 'skewY'>
>

/**
 * A text that is being resized
 */
interface ResizedText {
  shape: LabelModel | TextModel
  transform: TextTransform
  points: FixedPoints
}

/**
 * Resizes the texts and the labels of the selection. The handles of the sides
 * change the width, so the text wraps, and the corners change the font size.
 * The scale stays as it is
 *
 * @internal
 */
export class TextResizer {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the texts that are being resized
   */
  private texts: ResizedText[] = []

  /**
   * Represents the limit of the transformer that the app has set
   */
  private boundBoxFunc: Konva.TransformerConfig['boundBoxFunc']

  constructor(board: Board) {
    this.board = board
  }

  /**
   * Returns the handle that is being dragged, or nothing if it rotates
   */
  private get handle() {
    const handle = this.board.selection.transformer.getActiveAnchor()

    return handle?.startsWith('rotater') ? null : handle
  }

  /**
   * Returns whether a handle of the sides is being dragged
   */
  private get isWrapping() {
    return this.handle?.startsWith('middle')
  }

  /**
   * Remembers the texts before they are resized
   *
   * @param shapes The selected shapes
   */
  public start(shapes: ShapeModel[]) {
    this.texts = shapes
      .filter(isTextShape)
      .filter(shape => shape.config.keepScale !== false)
      .map(shape => ({
        shape,
        transform: this.getTransform(shape.node),
        points: this.getFixedPoints(shape.node)
      }))

    if (this.texts.length === 0) {
      return
    }

    const { transformer } = this.board.selection
    const boundBoxFunc = transformer.boundBoxFunc()

    this.boundBoxFunc = boundBoxFunc
    transformer.boundBoxFunc((oldBox, newBox) =>
      this.limitBox(oldBox, boundBoxFunc?.(oldBox, newBox) ?? newBox)
    )
  }

  /**
   * Turns the new scale of the texts into their sizes
   *
   * @param isCentered Whether the center stays in its place
   */
  public resize(isCentered: boolean) {
    if (!this.handle) {
      return
    }

    this.texts.forEach(text => {
      const { shape, transform } = text
      const node: Konva.Node = shape.node
      const ratio = {
        x: Math.abs(node.scaleX() / transform.scaleX),
        y: Math.abs(node.scaleY() / transform.scaleY)
      }

      node.setAttrs(transform)

      if (this.isWrapping) {
        this.wrap(shape, ratio.x)
      } else {
        this.scale(shape, ratio.y)
      }

      // several shapes keep their distances
      if (this.board.selection.list.length === 1) {
        this.place(text, isCentered)
      }

      // the filters of a node are drawn once
      if (node.isCached()) {
        cacheNode(node)
      }
    })
  }

  /**
   * Forgets the texts and restores the limit of the transformer
   */
  public stop() {
    if (this.texts.length === 0) {
      return
    }

    this.texts = []
    this.board.selection.transformer.setAttrs({
      boundBoxFunc: this.boundBoxFunc
    })
  }

  /**
   * Limits the box of the transformer. A handle cannot pass the opposite edge
   * of a text, so its letters are never turned over
   *
   * @param oldBox The current box
   * @param newBox The next box
   */
  private limitBox<T extends Dimensions>(oldBox: T, newBox: T): T {
    if (newBox.width > 0 && newBox.height > 0) {
      return newBox
    }

    return this.isWrapping ? { ...oldBox, width: 1 } : oldBox
  }

  /**
   * Changes the width of the text. It stops at the width of about one letter
   *
   * @param shape The text or the label
   * @param ratio The ratio of the new width of the shape to the old one
   */
  private wrap({ node, textNode }: LabelModel | TextModel, ratio: number) {
    if (ratio === 1) {
      return
    }

    // the box also has the border and the pointer, which keep their sizes
    const distance = this.getBox(node).width * (ratio - 1)
    const scale = node === textNode ? 1 : textNode.scaleX()

    textNode.width(
      Math.max(
        textNode.width() + distance / scale,
        textNode.fontSize() + textNode.padding() * 2
      )
    )
  }

  /**
   * Changes the font size and all other sizes in proportion
   *
   * @param shape The text or the label
   * @param ratio The ratio of the new sizes to the old ones
   */
  private scale(shape: LabelModel | TextModel, ratio: number) {
    const { textNode } = shape

    if (textNode.fontSize() * ratio < SMALLEST_FONT_SIZE) {
      return
    }

    if (shape instanceof LabelModel) {
      shape.tagNode.setAttrs(getTextSizes(shape.tagNode, ratio))
    }

    textNode.setAttrs(getTextSizes(textNode, ratio))
  }

  /**
   * Moves the text, so the edge on the other side of the handle stays in its
   * place
   *
   * @param text The text
   * @param isCentered Whether the center stays in its place
   */
  private place(text: ResizedText, isCentered: boolean) {
    const { node } = text.shape
    const name = isCentered ? 'center' : 'edge'
    const point = this.getFixedPoints(node)[name]

    node.move({
      x: text.points[name].x - point.x,
      y: text.points[name].y - point.y
    })

    text.points = this.getFixedPoints(node)
  }

  /**
   * Returns the rotation and the scale of the node
   *
   * @param node The node of the shape
   */
  private getTransform(node: Konva.Node): TextTransform {
    return {
      rotation: node.rotation(),
      scaleX: node.scaleX(),
      scaleY: node.scaleY(),
      skewX: node.skewX(),
      skewY: node.skewY()
    }
  }

  /**
   * Returns the box of the node without its rotation and scale
   *
   * @param node The node of the shape
   */
  private getBox(node: Konva.Node) {
    return node.getClientRect({
      skipTransform: true,
      skipShadow: true,
      skipStroke: this.board.selection.transformer.ignoreStroke()
    })
  }

  /**
   * Returns the points that stay in their place
   *
   * @param node The node of the shape
   */
  private getFixedPoints(node: Konva.Node): FixedPoints {
    const [vertical, horizontal] = (this.handle ?? 'center-center').split('-')
    const { x, y, width, height } = this.getBox(node)

    // the top handles of a mirrored shape are at its bottom
    const isMirrored = node.scaleX() * node.scaleY() < 0
    const top = FIXED_EDGES[vertical]

    const getPoint = (left: number, top: number) =>
      node.getTransform().point({
        x: x + width * left,
        // the pointer of a label stays at its height while the text wraps
        y: this.isWrapping ? 0 : y + height * top
      })

    return {
      edge: getPoint(FIXED_EDGES[horizontal], isMirrored ? 1 - top : top),
      center: getPoint(0.5, 0.5)
    }
  }
}
