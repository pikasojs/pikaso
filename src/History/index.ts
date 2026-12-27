import Konva from 'konva'

import { cacheNode } from '../utils/cache-node'
import { isBrowser } from '../utils/detect-environment'
import { isEditableElement } from '../utils/is-editable-element'
import { NODE_OVERLAY_ATTRIBUTE } from '../constants'

import type { Events } from '../Events'
import type {
  HistoryAnimation,
  HistoryNode,
  HistorySnapshot,
  HistoryState,
  HistoryStep,
  Settings,
  UnknownObject
} from '../types'

export class History {
  /**
   * Represents the list of history steps
   */
  private list: HistoryStep[] = []

  /**
   * Represents the current step of the history
   */
  private step = -1

  /**
   * Represents the nodes of the open action with their state before it
   */
  private readonly snapshots = new Map<HistoryNode, HistorySnapshot>()

  /**
   * Represents how many nested actions are open
   */
  private depth = 0

  /**
   * Represents the running animations
   */
  private tweens: Konva.Tween[] = []

  /**
   * Represents the history settings
   */
  private readonly settings: Partial<Settings>

  /**
   * Represents the [[Events]]
   */
  private readonly events: Events

  /**
   * Removes the window listeners when the history is destroyed
   */
  private readonly listeners = new AbortController()

  constructor(settings: Partial<Settings>, events: Events) {
    this.settings = settings
    this.events = events

    if (isBrowser()) {
      window.addEventListener('keydown', this.onKeyDown.bind(this), {
        signal: this.listeners.signal
      })
    }
  }

  /**
   * Returns the current step
   */
  public getStep() {
    return this.step
  }

  /**
   * Returns the list of steps
   */
  public getList() {
    return this.list
  }

  /**
   * Returns the current step with its states
   */
  public getState(): HistoryStep | undefined {
    return this.list[this.step]
  }

  /**
   * Runs an action and records what it changes as one step
   *
   * Actions that run inside another action join its step
   *
   * @param node The node or nodes that the action changes
   * @param action The function that changes the nodes
   * @returns The value that the action returns
   *
   * @example
   * ```ts
   * editor.history.create(shape.node, () => shape.node.x(100))
   * ```
   */
  public create<T>(node: HistoryNode | HistoryNode[], action: () => T): T {
    this.begin(node)

    try {
      return action()
    } finally {
      this.end()
    }
  }

  /**
   * Opens an action that ends later, like dragging a shape.
   * Undo and redo are ignored until [[History.end]] is called
   *
   * @param node The node or nodes that the action changes
   */
  public begin(node: HistoryNode | HistoryNode[]) {
    this.finishAnimations()

    this.depth += 1

    const nodes = this.getNodesTree(node)
      .filter(node => !this.snapshots.has(node))
      .sort((a, b) => b.zIndex() - a.zIndex())

    nodes.forEach(node => this.snapshots.set(node, this.getSnapshot(node)))
  }

  /**
   * Closes the action that is opened by [[History.begin]] and records it
   */
  public end() {
    if (this.depth === 0) {
      return
    }

    this.depth -= 1

    if (this.depth > 0) {
      return
    }

    const states = this.getChanges()
    this.snapshots.clear()

    if (states.length === 0) {
      return
    }

    this.refreshCache(states.map(({ node }) => node))

    this.list.splice(this.step + 1)
    this.list.push({ states })
    this.list.splice(0, this.list.length - this.getLimit())
    this.step = this.list.length - 1

    this.events.emit('history:create', this.getEventData())
  }

  /**
   * Animates the nodes and records the animation as one step
   *
   * An animation that is still running finishes at once when another action
   * starts
   *
   * @param nodes The list of nodes
   * @param getAnimation Returns the target attributes of the given node
   * @returns A promise that resolves when the animation finishes
   */
  public async animate<T extends Konva.Shape | Konva.Group>(
    nodes: T[],
    getAnimation: (node: T) => HistoryAnimation
  ) {
    this.finishAnimations()

    await Promise.all(
      this.createTweens(nodes, getAnimation).map(
        ({ tween, onFinish, onUpdate }) =>
          new Promise<void>(resolve => {
            tween.onUpdate = onUpdate
            tween.onFinish = () => {
              tween.destroy()
              onFinish?.call(tween)
              resolve()
            }

            tween.play()
          })
      )
    )
  }

  /**
   * Reverses the last action
   */
  public undo() {
    this.finishAnimations()

    if (this.depth > 0 || this.step < 0) {
      return
    }

    const { states } = this.list[this.step]

    // a node is placed above its previous sibling, so the lowest one goes first
    this.apply(
      states.map(({ node, before }) => ({ node, snapshot: before })).reverse()
    )
    this.step -= 1

    this.events.emit('history:undo', this.getEventData())
  }

  /**
   * Reverses the last [[History.undo]]
   */
  public redo() {
    this.finishAnimations()

    if (this.depth > 0 || this.step === this.list.length - 1) {
      return
    }

    this.step += 1

    const { states } = this.list[this.step]

    this.apply(
      states
        .map(({ node, after }) => ({ node, snapshot: after }))
        .sort((a, b) => a.snapshot.index - b.snapshot.index)
    )

    this.events.emit('history:redo', this.getEventData())
  }

  /**
   * Jumps to a specific step
   *
   * @param to The step number to jump in. `-1` is the initial state
   */
  public jump(to: number) {
    if (this.depth > 0 || to < -1 || to > this.list.length - 1) {
      return
    }

    while (to < this.step) {
      this.undo()
    }

    while (to > this.step) {
      this.redo()
    }
  }

  /**
   * Removes the given nodes and their children from all steps
   *
   * It has to be called before destroying a node
   *
   * @param node The node or nodes
   */
  public remove(node: HistoryNode | HistoryNode[]) {
    this.finishAnimations()

    const nodes = new Set(this.getNodesTree(node))

    nodes.forEach(node => this.snapshots.delete(node))

    const list = this.list.map(({ states }) => ({
      states: states.filter(({ node }) => !nodes.has(node))
    }))

    this.step -= list
      .slice(0, this.step + 1)
      .filter(({ states }) => states.length === 0).length

    this.list = list.filter(({ states }) => states.length > 0)
  }

  /**
   * Removes all steps without changing the board
   */
  public clear() {
    this.finishAnimations()

    this.list = []
    this.step = -1

    this.events.emit('history:reset', this.getEventData())
  }

  /**
   * Removes all steps and stops listening to the keyboard
   */
  public destroy() {
    this.finishAnimations()
    this.listeners.abort()

    this.list = []
    this.step = -1
  }

  /**
   * Returns the maximum number of steps
   */
  private getLimit() {
    return Math.max(this.settings.history?.limit ?? Infinity, 1)
  }

  /**
   * Returns the nodes of the open action that have been changed
   */
  private getChanges(): HistoryState[] {
    const changes: HistoryState[] = []

    this.snapshots.forEach((before, node) => {
      const after = this.getSnapshot(node)

      const keys = Object.keys({
        ...before.attributes,
        ...after.attributes
      }).filter(
        key => !this.isEqual(before.attributes[key], after.attributes[key])
      )

      if (
        keys.length === 0 &&
        before.parent === after.parent &&
        before.previous === after.previous
      ) {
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
   * Returns the current state of the given node
   *
   * @param node The node
   */
  private getSnapshot(node: HistoryNode): HistorySnapshot {
    return {
      attributes: this.pick(node.attrs, Object.keys(node.attrs)),
      parent: node.getParent(),
      previous: this.getPrevious(node),
      index: node.zIndex()
    }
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
   * Restores the given snapshots
   *
   * @param list The nodes with the snapshot to restore
   */
  private apply(list: { node: HistoryNode; snapshot: HistorySnapshot }[]) {
    list.forEach(({ node, snapshot }) => {
      this.restorePosition(node, snapshot)

      node.setAttrs(
        this.pick(snapshot.attributes, Object.keys(snapshot.attributes))
      )

      if ('filters' in snapshot.attributes && !node.filters()?.length) {
        node.clearCache()
      }
    })

    this.refreshCache(list.map(({ node }) => node))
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
      node.zIndex(
        previous.zIndex() + (previous.zIndex() < node.zIndex() ? 1 : 0)
      )
    }
  }

  /**
   * Caches the changed nodes and their groups again, since Konva draws the
   * filters once and keeps the result
   *
   * @param nodes The list of the changed nodes
   */
  private refreshCache(nodes: HistoryNode[]) {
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
   * Creates the animations and records their result. The animations start
   * from the beginning after that
   *
   * @param nodes The list of nodes
   * @param getAnimation Returns the target attributes of the given node
   */
  private createTweens<T extends Konva.Shape | Konva.Group>(
    nodes: T[],
    getAnimation: (node: T) => HistoryAnimation
  ) {
    const animations = nodes.map(node => {
      const { onFinish, onUpdate, ...attributes } = getAnimation(node)

      return {
        tween: new Konva.Tween({ ...attributes, node }),
        onFinish,
        onUpdate
      }
    })

    this.create(nodes, () => animations.forEach(({ tween }) => tween.finish()))

    this.tweens = animations.map(({ tween }) => tween.reset())

    return animations
  }

  /**
   * Finishes the running animations
   */
  private finishAnimations() {
    const tweens = this.tweens

    this.tweens = []

    tweens.forEach(tween => tween.finish())
  }

  /**
   * Returns the given nodes with the children of the groups
   *
   * @param node The node or nodes
   */
  private getNodesTree(node: HistoryNode | HistoryNode[]): HistoryNode[] {
    const nodes = Array.isArray(node) ? node : [node]

    return nodes.flatMap(node =>
      node instanceof Konva.Group
        ? [node, ...this.getNodesTree(node.getChildren())]
        : [node]
    )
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
      first.every((value, index) => value === second[index])
    )
  }

  /**
   * Returns the event data of current step
   */
  private getEventData() {
    return {
      data: {
        step: this.step,
        total: this.list.length,
        canUndo: this.step > -1,
        canReset: this.step > -1,
        canRedo: this.step < this.list.length - 1
      }
    }
  }

  /**
   * Handles global keyboard events
   *
   * @param e The keyboard event
   */
  private onKeyDown(e: KeyboardEvent) {
    if (
      this.settings.history?.keyboard?.enabled === false ||
      isEditableElement(e.target)
    ) {
      return
    }

    const isSpecialKey = e.metaKey || e.ctrlKey

    if (!isSpecialKey || e.key?.toLowerCase() !== 'z') {
      return
    }

    if (e.shiftKey) {
      this.redo()
      return
    }

    this.undo()
  }
}
