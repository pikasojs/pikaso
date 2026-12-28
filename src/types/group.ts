import { ShapeModel } from '../shape/ShapeModel'
import { GroupModel } from '../shape/models/GroupModel'

/**
 * A group with its shapes
 */
export interface Group {
  /**
   * The shape that stands for the whole group
   */
  container: GroupModel
  /**
   * The shapes in the group
   */
  children: ShapeModel[]
}
