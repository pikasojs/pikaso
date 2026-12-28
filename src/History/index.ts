import Konva from 'konva'

import { batchUpdates } from '../utils/batch-updates'
import { isBrowser } from '../utils/detect-environment'
import { isEditableElement } from '../utils/is-editable-element'

import { Snapshots } from './Snapshots'

import type { Events } from '../Events'
import type {
  HistoryAnimation,
  HistoryNode,
  HistoryStep,
  Nullable,
  Settings
} from '../types'

/**
 * Undoes and redoes the changes of the board. It is available as
 * `editor.history`
 */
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
   * Represents the [[Snapshots]] of the open action
   */
  private readonly snapshots = new Snapshots()

  /**
   * Represents how many nested actions are open
   */
  private depth = 0

  /**
   * Represents whether the actions are recorded as steps
   */
  private recording = true

  /**
   * Represents the running animations
   */
  private tweens: Konva.Tween[] = []

  /**
   * Represents the function that records a change which is not finished yet
   */
  private pendingAction: Nullable<() => void> = null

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
      return batchUpdates(action)
    } finally {
      this.end()
    }
  }

  /**
   * Runs an action without recording it
   *
   * @param action The function that changes the nodes
   *
   * @internal
   */
  public skip(action: () => void) {
    this.recording = false

    try {
      action()
    } finally {
      this.recording = true
    }
  }

  /**
   * Opens an action that ends later, like dragging a shape.
   * Undo and redo are ignored until [[History.end]] is called
   *
   * @param node The node or nodes that the action changes
   */
  public begin(node: HistoryNode | HistoryNode[]) {
    this.finishActions()

    this.depth += 1

    this.snapshots.add(node)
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

    const states = this.snapshots.getChanges()
    this.snapshots.clear()

    if (states.length === 0) {
      return
    }

    this.snapshots.refreshCache(states.map(({ node }) => node))

    if (!this.recording) {
      return
    }

    this.list.splice(this.step + 1)
    this.list.push({ states })
    this.list.splice(0, this.list.length - this.getLimit())
    this.step = this.list.length - 1

    this.events.emit('history:create', this.getEventData())
  }

  /**
   * Sets the function that is called before another action starts. A change
   * that takes long, like typing a text, uses it to record itself first
   *
   * @param action The function, or `null` when the change is finished
   *
   * @internal
   */
  public setPendingAction(action: Nullable<() => void>) {
    this.pendingAction = action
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
    this.finishActions()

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
    this.finishActions()

    if (this.depth > 0 || this.step < 0) {
      return
    }

    const { states } = this.list[this.step]

    // a node is placed above its previous sibling, so the lowest one goes first
    this.snapshots.restore(
      states.map(({ node, before }) => ({ node, snapshot: before })).reverse()
    )
    this.step -= 1

    this.events.emit('history:undo', this.getEventData())
  }

  /**
   * Reverses the last [[History.undo]]
   */
  public redo() {
    this.finishActions()

    if (this.depth > 0 || this.step === this.list.length - 1) {
      return
    }

    this.step += 1

    const { states } = this.list[this.step]

    this.snapshots.restore(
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
    this.finishActions()

    const nodes = new Set(this.snapshots.getNodesTree(node))

    this.snapshots.remove(nodes)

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
    this.finishActions()

    this.list = []
    this.step = -1

    this.events.emit('history:reset', this.getEventData())
  }

  /**
   * Removes all steps and stops listening to the keyboard
   */
  public destroy() {
    this.finishActions()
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
   * Finishes the running animations and records the pending action
   */
  private finishActions() {
    const tweens = this.tweens

    this.tweens = []

    tweens.forEach(tween => tween.finish())

    this.pendingAction?.()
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
