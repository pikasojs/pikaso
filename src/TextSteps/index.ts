import type { TextState, TextStep } from '../types'

/**
 * Remembers the steps of an edit. The browser forgets its own ones when the
 * text field is drawn again
 *
 * @internal
 */
export class TextSteps {
  /**
   * Represents the list of the steps
   */
  private list: TextStep[] = []

  /**
   * Represents how many steps are not undone
   */
  private count = 0

  /**
   * Represents whether the next letter belongs to the last step
   */
  private isOpen = false

  /**
   * Adds a step. Letters that are typed or deleted after each other are one
   *
   * @param step The [[TextStep]]
   */
  public add(step: TextStep) {
    const last = this.list[this.count - 1]
    const isJoined =
      this.isOpen && step.type !== 'other' && step.type === last?.type

    this.count += isJoined ? 0 : 1
    this.list.splice(
      this.count - 1,
      this.list.length,
      isJoined ? this.join(last, step) : step
    )
    this.isOpen = true
  }

  /**
   * Finishes the last step, so the next letter starts a new one
   */
  public close() {
    this.isOpen = false
  }

  /**
   * Returns the [[TextState]] before the last step, if there is one
   */
  public undo(): TextState | undefined {
    this.close()

    if (this.count === 0) {
      return undefined
    }

    this.count -= 1

    return this.list[this.count].before
  }

  /**
   * Returns the [[TextState]] after the step that was undone, if there is one
   */
  public redo(): TextState | undefined {
    this.close()

    if (this.count === this.list.length) {
      return undefined
    }

    this.count += 1

    return this.list[this.count - 1].after
  }

  /**
   * Returns one step for two that follow each other
   *
   * @param first The first [[TextStep]]
   * @param second The second [[TextStep]]
   */
  private join(first: TextStep, second: TextStep): TextStep {
    return {
      type: second.type,
      before: {
        range: first.before.range,
        attributes: { ...second.before.attributes, ...first.before.attributes }
      },
      after: {
        range: second.after.range,
        attributes: { ...first.after.attributes, ...second.after.attributes }
      }
    }
  }
}
