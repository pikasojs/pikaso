import { defaultSettings } from '../../defaultSettings'
import { mergeOptions } from '../merge-options'
import { omit } from '../omit'

import type { Settings } from '../../types'

/**
 * Merges the settings of the user into the default settings
 *
 * @returns The merged settings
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
