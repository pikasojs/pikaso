import Konva from 'konva'

import { Dimensions, Point } from './common'
import { ExportImageConfig } from './export'

interface BaseCropOptions {
  /**
   * The area to crop. It is the area in the frame by default
   */
  rect: Point & Dimensions
}

/**
 * The options of [[Cropper.crop]]
 */
export type CropOptions = BaseCropOptions & ExportImageConfig

/**
 * The options of all kinds of crop frames
 */
export interface BaseCropperOptions {
  /**
   * The horizontal position of the frame, or of the center of a circular one.
   * The frame is in the center of the board by default
   */
  x: number
  /**
   * The vertical position of the frame, or of the center of a circular one
   */
  y: number
  /**
   * Whether the frame keeps its proportions. A circular frame always does
   */
  keepRatio: boolean
  /**
   * Whether the frame stands still and the user moves the board behind it
   */
  fixed: boolean
  /**
   * How much larger than the frame the board is. It is used when the frame has
   * no size
   */
  marginRatio: number
  /**
   * The smallest width that the user can give the frame
   */
  minWidth: number
  /**
   * The smallest height that the user can give the frame
   */
  minHeight: number
  /**
   * The shade outside of the frame
   */
  overlay: Partial<{
    /**
     * The color of the shade
     */
    color: string
    /**
     * The opacity of the shade between `0` and `1`
     */
    opacity: number
  }>
  /**
   * The lines in the frame
   */
  guides: Partial<{
    /**
     * Whether the lines are shown
     */
    show: boolean
    /**
     * The number of lines in each direction
     */
    count: number
    /**
     * The color of the lines
     */
    color: string
    /**
     * The width of the lines in pixels
     */
    width: number
    /**
     * The lengths of the dashes and the gaps
     */
    dash: number[]
  }>
  /**
   * The options of the border and the handles of the frame
   */
  transformer: Partial<Konva.TransformerConfig>
}

/**
 * The options of a rectangular crop frame
 */
export interface RectangleCropperOptions extends BaseCropperOptions {
  /**
   * Whether the frame is circular
   */
  circular: false
  /**
   * The width of the frame at the start
   */
  width: number
  /**
   * The height of the frame at the start
   */
  height: number
  /**
   * The width of the frame divided by its height
   */
  aspectRatio: number
}

/**
 * The options of a circular crop frame
 */
export interface CircularCropperOptions extends BaseCropperOptions {
  /**
   * Whether the frame is circular
   */
  circular: true
  /**
   * The radius of the frame at the start
   */
  radius: number
  /**
   * The border of the frame. The one of `transformer` is the default
   */
  circle: {
    /**
     * The color of the border
     */
    borderStroke?: string
    /**
     * The lengths of the dashes and the gaps
     */
    borderDash?: number[]
    /**
     * The width of the border in pixels
     */
    borderStrokeWidth?: number
  }
}

/**
 * The options of [[Cropper.start]]
 */
export declare type CropperOptions =
  RectangleCropperOptions | CircularCropperOptions
