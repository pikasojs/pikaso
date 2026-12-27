import merge from 'deepmerge'

/**
 * Merges the given options with the default options. The lists are replaced
 * instead of being joined
 *
 * @returns The merged options
 * @param defaults The default options
 * @param options The given options
 */
export function mergeOptions<T extends object>(
  defaults: Partial<T>,
  options: Partial<T>
): T {
  return merge<T>(defaults, options, {
    arrayMerge: (_, list) => list
  })
}
