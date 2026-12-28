import Konva from 'konva'

import { rotateAroundCenter } from '../../../utils/rotate-around-center'

import { ShapeModel } from '../../ShapeModel'

/**
 * A group, which behaves like one shape
 */
export class GroupModel extends ShapeModel<Konva.Group, Konva.ContainerConfig> {
  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'group'
  }

  /**
   * Creates a copy of the group with its shapes
   *
   * @param attributes The attributes of the copy. Its name is the name of the
   * group followed by `copy` by default
   * @returns The new container of the group
   *
   * @override
   */
  public duplicate(attributes: Partial<Konva.ContainerConfig> = {}): this {
    const children = this.board.shapes
      .filter(shape => shape.node.getParent() === this.node && !shape.isDeleted)
      .sort((a, b) => a.node.zIndex() - b.node.zIndex())

    return this.board.history.create([], () => {
      const copy = super.duplicate({
        name: this.getCopyName(),
        ...attributes
      })

      // the children are created again, because each one needs its own shape
      copy.node.destroyChildren()
      children.forEach(shape => {
        const { node } = shape.duplicate({ x: shape.x(), y: shape.y() })

        copy.node.add(node)
        node.draggable(false)
      })

      this.board.events.emit('group:create', {
        data: {
          groupName: copy.name
        }
      })

      return copy
    })
  }

  /**
   * @inheritdoc
   * @override
   */
  public rotate(theta: number) {
    this.board.history.create(this.node, () =>
      rotateAroundCenter(this.node, theta)
    )

    this.board.events.emit('shape:rotate', {
      shapes: [this]
    })
  }

  /**
   * Returns a name that no other group has
   */
  private getCopyName() {
    let name = `${this.name} copy`

    while (this.board.groups.find(name)) {
      name = `${name} copy`
    }

    return name
  }
}
