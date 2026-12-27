import Konva from 'konva'

import { Board } from '../../Board'
import { imageUrls } from '../../utils/image-urls'
import { omit } from '../../utils/omit'
import { ShapeModel } from '../../shape/ShapeModel'
import { LabelModel } from '../../shape/models/LabelModel'
import { NODE_DELETED_ATTRIBUTE, NODE_FILTERS_ATTRIBUTE } from '../../constants'

import type { JsonData } from '../../types'

/**
 * @internal
 */
export class JsonExport {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  constructor(board: Board) {
    this.board = board
  }

  /**
   * Exports the current workspace to JSON format
   */
  export(): JsonData {
    const stage = this.board.zoom.runWithoutZoom(() =>
      this.nodeToObject(this.board.stage, ['container', 'children', 'zIndex'])
    )
    const layer = this.nodeToObject(this.board.layer, ['children', 'zIndex'])

    const shapes = this.board.shapes
      .filter(shape => !this.isDeleted(shape))
      .map(shape => {
        // the text input replaces the label while it is being edited
        const isEditing = shape instanceof LabelModel && shape.isEditing

        return {
          ...this.nodeToObject(shape.node, isEditing ? ['visible'] : []),
          group: shape.group ?? undefined
        }
      })

    const background = {
      image: {
        ...this.nodeToObject(this.board.background.image.node),
        group: this.board.background.image.group ?? undefined
      },
      overlay: {
        ...this.nodeToObject(this.board.background.overlay.node),
        group: this.board.background.overlay.group ?? undefined
      }
    }

    return {
      stage,
      layer,
      background,
      shapes
    }
  }

  /**
   * Checks whether the shape or its group is deleted
   *
   * @param shape The [[ShapeModel | Shape]]
   */
  private isDeleted({ node }: ShapeModel) {
    const deletedNodes = node.findAncestors(
      (node: Konva.Node) => node.getAttr(NODE_DELETED_ATTRIBUTE),
      true
    )

    return deletedNodes.length > 0
  }

  /**
   * Converts node to object
   * @param node The node
   */
  private nodeToObject(
    node: Konva.Stage | Konva.Layer | Konva.Node,
    exclude: string[] = []
  ) {
    const data = node.toObject()

    if (data.className === 'Image' && node.attrs.image) {
      data.attrs.url = imageUrls.get(node.attrs.image) ?? node.attrs.image.src
    }

    const names = Object.keys(Konva.Filters) as (keyof typeof Konva.Filters)[]

    // a custom filter has no name, so it is left out
    const filters = (node.filters() ?? []).flatMap(filter =>
      typeof filter === 'string'
        ? filter
        : (names.find(name => Konva.Filters[name] === filter) ?? [])
    )

    const attrs = omit(
      {
        ...data.attrs,
        ...Object.entries({
          x: node.x() ?? undefined,
          y: node.y() ?? undefined,
          width: node.width() || undefined,
          height: node.height() || undefined
        }).reduce(
          (acc, [key, value]) => ({
            ...acc,
            [key]: value ? Number(value?.toFixed(2)) : value
          }),
          {}
        )
      },
      [
        'draggable',
        'filters',
        NODE_DELETED_ATTRIBUTE,
        NODE_FILTERS_ATTRIBUTE,
        ...exclude
      ]
    )

    return {
      attrs,
      filters,
      className: data.className,
      ...(!exclude.includes('zIndex') && { zIndex: node.zIndex() }),
      ...(['Label'].includes(data.className) && { children: data.children })
    }
  }
}
