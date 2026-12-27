import type { JsonShape, LabelConfig } from '../../types'

/**
 * Returns the options of a text or a label that are not the default ones.
 * Functions, such as `boundBoxFunc`, are left out
 *
 * @param config The [[LabelConfig]]
 */
export function getTextShapeConfig({
  keepScale,
  transformer = {}
}: LabelConfig): JsonShape['config'] {
  const options = JSON.parse(JSON.stringify(transformer))

  if (keepScale !== false && Object.keys(options).length === 0) {
    return undefined
  }

  return {
    keepScale,
    transformer: options
  }
}
