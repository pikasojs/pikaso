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

export declare interface IShape {
  insert: (config: Konva.ShapeConfig) => void
}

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

export type Arrangement = 'front' | 'back' | 'forward' | 'backward'

export declare interface ShapeConfig {
  transformer?: Konva.TransformerConfig
  selectable?: boolean
  history?: boolean
  internal?: boolean
}

export declare interface LabelConfig extends ShapeConfig {
  /**
   * Whether the letters keep their shape while the text is resized. If it is
   * `false`, the handles stretch the text like a picture
   */
  keepScale?: boolean
}

export declare type RegisterShapesFn<T> = (
  board: Board
) => Omit<T, keyof BaseShapes>
