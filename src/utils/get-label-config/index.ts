import { LABEL_TRANSFORMER } from '../../constants'
import { omit } from '../omit'

import type { JsonShape, LabelConfig } from '../../types'

/**
 * Returns the options of a label that are not the default ones. Functions, such
 * as `boundBoxFunc`, are left out
 *
 * @param config The [[LabelConfig]]
 */
export function getLabelConfig({
  keepScale,
  transformer = {}
}: LabelConfig): JsonShape['config'] {
  const defaults = Object.entries(LABEL_TRANSFORMER)
    .filter(
      ([name, value]) =>
        JSON.stringify(value) === JSON.stringify(transformer[name])
    )
    .map(([name]) => name)
  const options = JSON.parse(JSON.stringify(omit(transformer, defaults)))

  if (keepScale !== false && Object.keys(options).length === 0) {
    return undefined
  }

  return {
    keepScale,
    transformer: options
  }
}
