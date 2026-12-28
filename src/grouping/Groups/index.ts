import Konva from 'konva'

import { ShapeModel } from '../../shape/ShapeModel'
import { GroupsManager } from '../GroupsManager'
import type { Group } from '../../types'

/**
 * Creates, finds, splits and deletes groups of shapes. It is available as
 * `editor.board.groups`
 */
export class Groups extends GroupsManager {
  /**
   * Creates a new group
   *
   * @param groupName The group name
   * @param config The group configurations
   * @returns The created [[Group]]
   */
  public create(groupName: string, config: Konva.ContainerConfig = {}): Group {
    return this.createGroup(groupName, config)
  }

  /**
   * Returns the group with the given name, or `undefined` if there is none
   *
   * @param groupName The name of the group
   * @returns The found [[Group]]
   */
  public find(groupName: string): Group | undefined {
    return this.findGroup(groupName)
  }

  /**
   * Returns the group with the given name, and creates it if there is none
   *
   * @param groupName The group name
   * @param config The group configurations
   * @returns The [[Group]]
   */
  public findOrCreate(
    groupName: string,
    config: Konva.ContainerConfig = {}
  ): Group {
    return this.findOrCreateGroup(groupName, config)
  }

  /**
   * Deletes a group with the given name
   * Undoing this action is possible
   *
   * @param groupName The group name
   */
  public delete(groupName: string): void {
    this.deleteGroup(groupName)
  }

  /**
   * Restores a deleted group with the given name
   *
   * @param groupName The group name
   */
  public undelete(groupName: string): void {
    this.undeleteGroup(groupName)
  }

  /**
   * Destroys a group
   * Undoing this action is impossible
   *
   * @param groupName The group name
   */
  public destroy(groupName: string): void {
    this.destroyGroup(groupName)
  }

  /**
   * Splits the shapes of the given group and removes the group
   * The filters of the group are removed with it
   *
   * @param groupName The group name
   */
  public ungroup(groupName: string): void {
    this.splitGroup(groupName)
  }

  /**
   * Adds the given shapes to a group
   * The group is created if there is none with this name
   *
   * @param shapes The array of [[ShapeModel]]
   * @param groupName The group name
   * @returns The created [[Group]]
   */
  public attach(shapes: ShapeModel[], groupName: string): Group {
    return this.addToGroup(shapes, groupName)
  }

  /**
   * Removes the given shapes from a group
   * An empty group is not deleted
   *
   * @param shapes The array of [[ShapeModel]]
   * @param groupName The group name
   */
  public detach(shapes: ShapeModel[], groupName: string): void {
    this.removeFromGroup(shapes, groupName)
  }
}
