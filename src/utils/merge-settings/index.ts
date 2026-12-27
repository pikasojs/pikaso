import { defaultSettings } from '../../defaultSettings'
import { mergeOptions } from '../merge-options'
import { omit } from '../omit'

import type { Settings } from '../../types'

/**
 * Merges default settings with user settings
 *
 * @returns the merged settings
 * @param settings The user settings
 */
export function mergeSettings(settings: Settings): Settings {
  const { container, selection, transformer } = settings

  return {
    container,
    ...mergeOptions<Settings>(defaultSettings, {
      ...omit(settings, ['container']),
      // the options of the app are preferred to the defaults of the selection
      selection: {
        ...selection,
        transformer: { ...transformer, ...selection?.transformer }
      }
    })
  }
}
