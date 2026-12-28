import Konva from 'konva'

/**
 * The names of the drawing tools, as in [[Board.activeDrawing]]
 */
export enum DrawType {
  Svg = 'Svg',
  Text = 'Text',
  Pencil = 'Pencil',
  Line = 'Line',
  Arrow = 'Arrow',
  Circle = 'Circle',
  Rect = 'Rect',
  Ellipse = 'Ellipse',
  Polygon = 'Polygon',
  Triangle = 'Triangle'
}

/**
 * The options of a [[ShapeDrawer]]
 */
export interface DrawingOptions {
  /**
   * Whether the size of the shape is shown while the user draws it. The
   * `measurement` of the settings has to be set too
   */
  measurement?: boolean
}

/**
 * A shape that the user can draw
 */
export declare interface IDrawableShape {
  draw(config: Partial<Konva.ShapeConfig>): void
  stopDrawing(): void
}

/**
 * The attributes of a triangle
 */
export interface TriangleConfig extends Omit<
  Konva.RegularPolygonConfig,
  'sides'
> {
  sides?: 3
}
