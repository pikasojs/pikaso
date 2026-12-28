import Konva from 'konva'

import type { LineDrawer } from '../shape/drawers/LineDrawer'
import type { RectDrawer } from '../shape/drawers/RectDrawer'
import type { ArrowDrawer } from '../shape/drawers/ArrowDrawer'
import type { LabelDrawer } from '../shape/drawers/LabelDrawer'
import type { ImageDrawer } from '../shape/drawers/ImageDrawer'
import type { CircleDrawer } from '../shape/drawers/CircleDrawer'
import type { EllipseDrawer } from '../shape/drawers/EllipseDrawer'
import type { PolygonDrawer } from '../shape/drawers/PolygonDrawer'
import type { TriangleDrawer } from '../shape/drawers/TriangleDrawer'
import type { TextDrawer } from '../shape/drawers/TextDrawer'
import type { PencilDrawer } from '../shape/drawers/PencilDrawer'
import { SvgDrawer } from '../shape/drawers/SvgDrawer'

import { Board } from '../Board'

import type { TextPart } from './text-styles'

/**
 * The shapes that every editor has in `editor.shapes`
 */
export declare interface BaseShapes {
  line: LineDrawer
  rect: RectDrawer
  arrow: ArrowDrawer
  label: LabelDrawer
  image: ImageDrawer
  circle: CircleDrawer
  ellipse: EllipseDrawer
  triangle: TriangleDrawer
  polygon: PolygonDrawer
  text: TextDrawer
  pencil: PencilDrawer
  svg: SvgDrawer
}

/**
 * A shape that can be inserted
 */
export declare interface IShape {
  insert: (config: Konva.ShapeConfig) => void
}

/**
 * The attributes of a text
 */
export interface TextConfig extends Konva.TextConfig {
  /**
   * Fits the text into its `width` and `height` with the largest font size up
   * to this one. A text that has only a `width` stays on its own lines
   */
  maxFontSize?: number

  /**
   * The smallest font size of a text with `maxFontSize`. It is half of
   * `maxFontSize` by default
   */
  minFontSize?: number

  /**
   * The parts of the text that have their own style. A new list replaces the
   * old one, a list is never changed in place
   */
  styles?: TextPart[]
}

/**
 * Where a shape moves among the other shapes
 */
export type Arrangement = 'front' | 'back' | 'forward' | 'backward'

/**
 * The options of a shape on the board
 */
export declare interface ShapeConfig {
  /**
   * The options of the handles while the shape is selected
   */
  transformer?: Konva.TransformerConfig
  /**
   * Whether the user can select the shape. It is `selection.interactive` of the
   * settings by default
   */
  selectable?: boolean
  /**
   * Whether inserting the shape is a step of the history
   */
  history?: boolean
  /**
   * Whether the shape is a part of the editor, such as the background. It is
   * not in the list of the shapes
   */
  internal?: boolean
}

/**
 * The options of a text or a label on the board
 */
export declare interface LabelConfig extends ShapeConfig {
  /**
   * Whether the letters keep their shape while the text is resized. If it is
   * `false`, the handles stretch the text like a picture
   */
  keepScale?: boolean
}

/**
 * Creates the drawers of the custom shapes for a new board
 */
export declare type RegisterShapesFn<T> = (
  board: Board
) => Omit<T, keyof BaseShapes>
