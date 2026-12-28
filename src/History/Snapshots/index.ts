import Konva from 'konva'

import { batchUpdates } from '../../utils/batch-updates'
import { cacheNode } from '../../utils/cache-node'
import { isTextPart } from '../../utils/is-text-part'
import { moveAbove } from '../../utils/move-above'
import { NODE_OVERLAY_ATTRIBUTE } from '../../constants'

import type {
  HistoryNode,
  HistorySnapshot,
  HistoryState,
  UnknownObject
} from '../../types'

/**
 * Keeps the state of the nodes before an action, finds what the action changed
 * and restores the nodes
 *
 * @internal
 */
export class Snapshots {
  /**
   * Represents the nodes of the open action with their state before it
   */
  private readonly list = new Map<HistoryNode, HistorySnapshot>()

  /**
   * Keeps the current state of the given nodes and their children, unless the
   * open action already has them
   *
   * @param node The node or nodes
   */
  public add(node: HistoryNode | HistoryNode[]) {
    const nodes = this.getNodesTree(node)
      .filter(node => !this.list.has(node))
      .sort((a, b) => b.zIndex() - a.zIndex())

    nodes.forEach(node => this.list.set(node, this.getSnapshot(node)))
  }

  /**
   * Forgets the given nodes
   *
   * @param nodes The list of nodes
   */
  public remove(nodes: Set<HistoryNode>) {
    nodes.forEach(node => this.list.delete(node))
  }

  /**
   * Forgets all nodes
   */
  public clear() {
    this.list.clear()
  }

  /**
   * Returns the nodes of the open action that have been changed
   */
  public getChanges(): HistoryState[] {
    const states = [...this.list].map(([node, before]) => ({
      node,
      before,
      after: this.getSnapshot(node)
    }))
    const moved = this.getMovedNodes(states)
    const changes: HistoryState[] = []

    states.forEach(({ node, before, after }) => {
      const keys = Object.keys({
        ...before.attributes,
        ...after.attributes
      }).filter(
        key => !this.isEqual(before.attributes[key], after.attributes[key])
      )

      if (keys.length === 0 && !moved.has(node)) {
        return
      }

      changes.push({
        node,
        before: { ...before, attributes: this.pick(before.attributes, keys) },
        after: { ...after, attributes: this.pick(after.attributes, keys) }
      })
    })

    return changes
  }

  /**
   * Restores the given snapshots
   *
   * @param list The nodes with the snapshot to restore
   */
  public restore(list: { node: HistoryNode; snapshot: HistorySnapshot }[]) {
    batchUpdates(() =>
      list.forEach(({ node, snapshot }) => {
        this.restorePosition(node, snapshot)

        node.setAttrs(
          this.pick(snapshot.attributes, Object.keys(snapshot.attributes))
        )

        if ('filters' in snapshot.attributes && !node.filters()?.length) {
          node.clearCache()
        }
      })
    )

    this.refreshCache(list.map(({ node }) => node))
  }

  /**
   * Caches the changed nodes and their groups again, since Konva draws the
   * filters once and keeps the result
   *
   * @param nodes The list of the changed nodes
   */
  public refreshCache(nodes: HistoryNode[]) {
    const cached = new Set(
      nodes.flatMap(node =>
        node.findAncestors(
          (node: Konva.Node) => node.isCached() || node.filters()?.length > 0,
          true
        )
      )
    )

    cached.forEach(node => {
      if (node.isVisible()) {
        cacheNode(node)
      }
    })
  }

  /**
   * Returns the given nodes with the children of the groups
   *
   * @param node The node or nodes
   */
  public getNodesTree(node: HistoryNode | HistoryNode[]): HistoryNode[] {
    const nodes = Array.isArray(node) ? node : [node]

    return nodes.flatMap(node =>
      node instanceof Konva.Group
        ? [node, ...this.getNodesTree(node.getChildren())]
        : [node]
    )
  }

  /**
   * Returns the current state of the given node
   *
   * @param node The node
   */
  private getSnapshot(node: HistoryNode): HistorySnapshot {
    const parent = node.getParent()
    const attributes = this.pick(node.attrs, Object.keys(node.attrs))

    return {
      // the shapes of a group can only be dragged while the user has it open
      attributes:
        parent instanceof Konva.Group
          ? { ...attributes, draggable: false }
          : attributes,
      parent,
      previous: this.getPrevious(node),
      index: node.zIndex()
    }
  }

  /**
   * Returns the nodes that have another place among their siblings. A node that
   * is above a moved node has moved too, even if they are still neighbors
   *
   * @param states The states of the nodes
   */
  private getMovedNodes(states: HistoryState[]) {
    const moved = new Set<Konva.Node | null>()

    ;[...states]
      .sort((a, b) => a.after.index - b.after.index)
      .forEach(({ node, before, after }) => {
        if (
          before.parent !== after.parent ||
          before.previous !== after.previous ||
          moved.has(after.previous)
        ) {
          moved.add(node)
        }
      })

    return moved
  }

  /**
   * Returns the sibling below the given node. The transformer and the other
   * overlays are skipped because they move to the top on their own
   *
   * @param node The node
   */
  private getPrevious(node: HistoryNode): Konva.Node | null {
    const siblings: Konva.Node[] = node.getParent()?.children ?? []
    let index = node.zIndex() - 1

    while (siblings[index]?.getAttr(NODE_OVERLAY_ATTRIBUTE)) {
      index -= 1
    }

    return siblings[index] ?? null
  }

  /**
   * Moves the node back to its parent and above its previous sibling
   *
   * @param node The node
   * @param snapshot The snapshot of the node
   */
  private restorePosition(
    node: HistoryNode,
    { parent, previous }: HistorySnapshot
  ) {
    if (!parent) {
      return
    }

    if (node.getParent() !== parent) {
      node.moveTo(parent)
    }

    if (this.getPrevious(node) === previous) {
      return
    }

    if (!previous) {
      node.moveToBottom()
      return
    }

    if (previous.getParent() === parent) {
      moveAbove(node, previous)
    }
  }

  /**
   * Copies the given keys of the attributes. Lists are copied too, because
   * they can be changed in place
   *
   * @param attributes The attributes of a node
   * @param keys The list of keys
   */
  private pick(attributes: UnknownObject, keys: string[]): UnknownObject {
    return Object.fromEntries(
      keys.map(key => {
        const value = attributes[key]

        return [key, Array.isArray(value) ? [...value] : value]
      })
    )
  }

  /**
   * Checks whether two attributes have the same value
   *
   * @param first The first value
   * @param second The second value
   */
  private isEqual(first: unknown, second: unknown) {
    if (!Array.isArray(first) || !Array.isArray(second)) {
      return first === second
    }

    return (
      first.length === second.length &&
      first.every(
        (value, index) =>
          value === second[index] ||
          // the parts of a styled text are objects
          (isTextPart(value) &&
            JSON.stringify(value) === JSON.stringify(second[index]))
      )
    )
  }
}
