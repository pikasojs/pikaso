import Konva from 'konva'

import { Board } from '../../Board'
import { ShapeModel } from '../../shape/ShapeModel'
import { GroupModel } from '../../shape/models/GroupModel'
import { moveToContainer } from '../../utils/move-to-container'

import type { Group } from '../../types'

/**
 * Shapes can be arranged into multiple groups using the Groups Manager
 * The class provides a variety of APIs for working with groups
 */
export abstract class GroupsManager {
  /**
   * Represents the [[Board]]
   */
  private board: Board

  /**
   * Creates the GroupsManaer
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    this.board = board
  }

  /**
   * Returns list of the created groups
   */
  public get list(): Group[] {
    return this.containers
      .map(container => this.getGroup(container))
      .filter(
        ({ container, children }) => !container.isDeleted || children.length > 0
      )
  }

  /**
   * Returns the containers of all groups including the deleted ones
   */
  private get containers() {
    return this.board.shapes.filter(shape => shape instanceof GroupModel)
  }

  /**
   * Looks up a group by the given name
   *
   * @param groupName The name of the group
   * @returns The found [[Group]]
   */
  protected findGroup(groupName: string): Group | undefined {
    const container = this.containers.find(
      ({ name, isDeleted }) => name === groupName && !isDeleted
    )

    return container && this.getGroup(container)
  }

  /**
   * Creates a new group
   *
   * @param groupName The group name
   * @param config The group configurations
   * @returns The created [[Group]]
   */
  protected createGroup(
    groupName: string,
    config: Konva.ContainerConfig = {}
  ): Group {
    const container = new GroupModel(
      this.board,
      new Konva.Group({
        name: groupName,
        draggable: this.isDraggable(),
        ...config
      })
    )

    this.board.events.emit('group:create', {
      data: {
        groupName
      }
    })

    return this.getGroup(container)
  }

  /**
   * Looks up a group by its name and creates a new one if it doesn't exist
   *
   * @param groupName The group name
   * @param config The group configurations
   * @returns The created group
   */
  protected findOrCreateGroup(
    groupName: string,
    config: Konva.ContainerConfig = {}
  ): Group {
    return this.findGroup(groupName) ?? this.createGroup(groupName, config)
  }

  /**
   * Deletes a group
   *
   * @param groupName The group name
   */
  protected deleteGroup(groupName: string): void {
    const group = this.findGroup(groupName)

    if (!group) {
      return
    }

    this.board.history.create(group.container.node, () => {
      group.container.delete()
      group.children.forEach(shape => shape.delete())
    })

    this.board.events.emit('group:delete', {
      data: {
        groupName
      }
    })
  }

  /**
   * Restores a group
   *
   * @param groupName The group name
   */
  protected undeleteGroup(groupName: string): void {
    const container = this.containers.find(
      ({ name, isDeleted }) => name === groupName && isDeleted
    )

    if (!container) {
      return
    }

    this.board.history.create(container.node, () => {
      container.undelete()
      this.getGroup(container).children.forEach(shape => shape.undelete())
    })

    this.board.events.emit('group:undelete', {
      data: {
        groupName
      }
    })
  }

  /**
   * Destory a group. Undoing this action is not possible
   *
   * @param groupName The group name
   */
  protected destroyGroup(groupName: string): void {
    const group = this.findGroup(groupName)

    if (!group) {
      return
    }

    group.children.forEach(shape => shape.destroy())
    group.container.destroy()

    this.board.events.emit('group:destroy', {
      data: {
        groupName
      }
    })
  }

  /**
   * Splits the shapes of the given group. The filters of the group are removed
   * with it
   *
   * @param groupName The group name
   */
  protected splitGroup(groupName: string): void {
    const group = this.findGroup(groupName)

    if (!group) {
      return
    }

    this.board.history.create(group.container.node, () => {
      this.removeFromGroup(group.children, groupName)
      group.container.delete()
    })

    this.board.events.emit('group:ungroup', {
      data: {
        groupName
      }
    })
  }

  /**
   * Adds a list of the given shapes to the group
   *
   * @param shapes The array of [[ShapeModel]]
   * @param groupName The group name
   * @returns The created [[Group]]
   */
  protected addToGroup(shapes: ShapeModel[], groupName: string): Group {
    const nodes = shapes.map(shape => shape.node)

    this.board.history.create(nodes, () => {
      const { container } = this.findOrCreateGroup(groupName)

      shapes
        .filter(({ node }) => node.getParent() !== container.node)
        .forEach(shape => {
          moveToContainer(shape.node, container.node)
          shape.node.draggable(this.board.selection.isDraggable(shape))
        })
    })

    this.board.events.emit('group:attach', {
      shapes,
      data: {
        groupName
      }
    })

    return this.findOrCreateGroup(groupName)
  }

  /**
   * Removes a list of the given shapes from the group
   *
   * @param shapes The array of [[ShapeModel]]
   * @param groupName The group name
   */
  protected removeFromGroup(shapes: ShapeModel[], groupName: string): void {
    const group = this.findGroup(groupName)

    if (!group) {
      return
    }

    const list = shapes.filter(shape => group.children.includes(shape))

    this.board.history.create(
      list.map(shape => shape.node),
      () => {
        list.forEach(shape => {
          moveToContainer(shape.node, this.board.layer)
          shape.node.draggable(shape.isSelectable)
        })
      }
    )

    this.board.events.emit('group:detach', {
      shapes,
      data: {
        groupName
      }
    })
  }

  /**
   * Returns the group of the given container with its shapes
   *
   * @param container The [[GroupModel | container]] of the group
   */
  private getGroup(container: GroupModel): Group {
    return {
      container,
      children: this.board.shapes.filter(
        shape => shape.node.getParent() === container.node
      )
    }
  }

  /**
   * Checks whether the group can be dragged
   *
   * @returns a boolean value indicating whether a group can be dragged
   */
  private isDraggable(): boolean {
    return this.board.settings.selection?.interactive ?? true
  }
}
