import Konva from 'konva'

/**
 * Runs an action and updates the transformer once at the end of it, not after
 * every selected shape that changes
 *
 * @param action The function that changes the nodes
 * @returns The value that the action returns
 */
export function batchUpdates<T>(action: () => T): T {
  const finish = Konva.beginUpdateBatch()

  try {
    return action()
  } finally {
    finish()
  }
}
