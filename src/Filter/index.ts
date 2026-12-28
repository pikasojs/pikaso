import Konva from 'konva'

import { Board } from '../Board'
import { ShapeModel } from '../shape/ShapeModel'
import { NODE_FILTERS_ATTRIBUTE } from '../constants'
import { cacheNode } from '../utils/cache-node'

import type { FilterFunctions, Filters } from '../types'

/**
 * Adds filters to shapes and removes them. It is available as `editor.filters`
 */
export class Filter {
  /**
   * Represents the [[Board]]
   */
  private board: Board

  /**
   * Creates the filters
   *
   * Basically every [[ShapeModel]] has exposed [[ShapeModel.addFilter]] and
   * [[ShapeModel.removeFilter]] to work with filters
   *
   * @param board The [[Board]]
   *
   * @example
   * Adds a blur filter to background image
   * ```ts
   * editor.board.background.image.addFilter({
   *  name: 'Blur',
   *  options: {
   *    blurRadius: 20
   *  }
   * })
   * ```
   *
   * @example
   * Adds blur and contrast filters to background image
   * ```ts
   * editor.board.background.image.addFilter([
   *  {
   *    name: 'Blur',
   *    options: {
   *      blurRadius: 20
   *    }
   *  },
   *  {
   *    name: 'Contrast',
   *    options: {
   *      contrast: 30
   *    }
   *  }
   * ])
   * ```
   *
   * @example
   * Adds a contrast filter to all selected shapes
   * ```ts
   * editor.selection.addFilter({
   *  name: 'Contrast',
   *  options: {
   *    contrast: 30
   *  }
   * })
   * ```
   *
   * @example
   * Removes the contrast filter of the selected shapes
   * ```ts
   * editor.selection.removeFilter({ name: 'Contrast' })
   * ```
   *
   * @example
   * Removes multiple filters. A custom filter is found by its function
   * ```ts
   * editor.selection.removeFilter([
   *  { name: 'Blur' },
   *  { customFn: theFunction },
   *  { name: 'Contrast' }
   * ])
   * ```
   *
   * @example
   * Adds a custom filter to all selected shapes
   * ```ts
   * editor.selection.addFilter({
   *  customFn: imageData => theCustomFunction(imageData),
   * })
   * ```
   *
   * @example
   * Adds a CSS filter to all selected shapes
   * ```ts
   * editor.selection.addFilter({ css: 'blur(20px)' })
   * ```
   *
   * @example
   * Lets a filter draw outside of the image, like an outline
   * ```ts
   * editor.board.background.image.addFilter({
   *  customFn: imageData => drawOutline(imageData),
   *  padding: 20
   * })
   * ```
   *
   * @example
   * Adds a filter to any shapes
   *
   * ```ts
   * editor.filters.apply([editor.board.background.image], {
   *  name: 'Grayscale',
   * })
   * ```
   */
  constructor(board: Board) {
    this.board = board
  }

  /**
   * Adds one or multiple filters to the given shapes
   *
   * @param shapes List of the [[ShapeModel | Shapes]]
   * @param filters The [[Filters | filter]] or a list of them
   */
  public apply(shapes: ShapeModel[], filters: Filters | Filters[]) {
    const list = Array.isArray(filters) ? filters : [filters]

    this.board.history.create(
      shapes.map(shape => shape.node),
      () => {
        shapes.forEach(shape => {
          const padding = Math.max(
            (shape.node as Konva.Node).getAttr('filterPadding') ?? 0,
            ...list.map(filter => filter.padding ?? 0)
          )

          shape.node.setAttrs({
            filterPadding: padding || undefined
          })
          cacheNode(shape.node)

          list.forEach(filter => {
            if ('options' in filter) {
              shape.node.setAttrs(filter.options)
            }

            const nodeFilters = shape.node.filters() || []
            const filterFn = this.getFilterFunction(filter)

            if (nodeFilters.includes(filterFn) === false) {
              shape.node.filters([...nodeFilters, filterFn])
            }
          })

          shape.node.setAttrs({
            [NODE_FILTERS_ATTRIBUTE]: [
              ...this.getFiltersDiff(shape, list),
              ...list
            ]
          })
        })
      }
    )

    this.board.events.emit('filter:add', {
      shapes,
      data: {
        filters
      }
    })
  }

  /**
   * Removes one or multiple filters from the given shapes
   *
   * @param shapes List of the [[ShapeModel | Shapes]]
   * @param filters The [[FilterFunctions | filter]] or a list of them
   */
  public remove(
    shapes: ShapeModel[],
    filters: FilterFunctions | FilterFunctions[]
  ) {
    const list = Array.isArray(filters) ? filters : [filters]
    const functions = list.map(this.getFilterFunction)

    this.board.history.create(
      shapes.map(shape => shape.node),
      () => {
        shapes.forEach(shape => {
          if (!shape.node.filters()) {
            return
          }

          const nextFilters = shape.node
            .filters()
            .filter(filter => !functions.includes(filter))

          if (nextFilters.length === 0) {
            shape.node.clearCache()
            shape.node.setAttrs({
              filterPadding: undefined
            })
          }

          shape.node.filters(nextFilters)
          shape.node.setAttrs({
            [NODE_FILTERS_ATTRIBUTE]: this.getFiltersDiff(shape, list)
          })
        })
      }
    )

    this.board.events.emit('filter:remove', {
      shapes,
      data: {
        filters
      }
    })
  }

  /**
   * Returns the filters of the shape without the given filters
   *
   * @param shape The [[ShapeModel | Shape]]
   * @param filters The list of filters
   */
  private getFiltersDiff(shape: ShapeModel, filters: FilterFunctions[]) {
    return shape.filters.filter(
      search =>
        !filters.find(item => {
          if ('name' in search && 'name' in item) {
            return item.name === search.name
          }

          if ('customFn' in search && 'customFn' in item) {
            return search.customFn === item.customFn
          }

          if ('css' in search && 'css' in item) {
            return search.css === item.css
          }

          return false
        })
    )
  }

  /**
   * Returns filter processor function
   *
   * @param filter The [[Filters | filter]]
   * @returns filter function or the CSS filter
   */
  private getFilterFunction(filter: Filters) {
    if ('css' in filter) {
      return filter.css
    }

    return 'customFn' in filter ? filter.customFn : Konva.Filters[filter.name]
  }
}
