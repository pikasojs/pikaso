import Konva from 'konva'

import { getImageUrl } from '../../utils/get-image-url'
import { omit } from '../../utils/omit'

import { Board } from '../../Board'
import { ShapeModel } from '../../shape/ShapeModel'
import { GroupModel } from '../../shape/models/GroupModel'
import { LabelModel } from '../../shape/models/LabelModel'
import {
  JSON_VERSION,
  LABEL_TRANSFORMER,
  NODE_DELETED_ATTRIBUTE,
  NODE_FILTERS_ATTRIBUTE
} from '../../constants'

import type { JsonData, JsonShape } from '../../types'

/**
 * The attributes that have another default value when the shape is inserted, so
 * they are always exported
 */
const REQUIRED_ATTRIBUTES: Record<string, string> = {
  image: 'rotation',
  line: 'hitStrokeWidth',
  triangle: 'radius'
}

/**
 * @internal
 */
export class JsonExport {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the images that are embedded in the JSON
   */
  private images: string[] = []

  constructor(board: Board) {
    this.board = board
  }

  /**
   * Exports the current workspace to JSON format
   */
  export(): JsonData {
    this.images = []

    const stage = this.board.zoom.runWithoutZoom(() =>
      this.nodeToObject(this.board.stage, ['container', 'children'])
    )
    const layer = this.nodeToObject(this.board.layer, ['children'])

    const { image, overlay } = this.board.background
    const shapes = this.board.shapes.filter(
      shape => !shape.config.internal && !this.isDeleted(shape)
    )
    const positions = this.getPositions([image, overlay, ...shapes])
    const groups = this.getGroups(shapes)

    const background = {
      image: this.backgroundToObject(image, positions),
      overlay: this.backgroundToObject(overlay, positions)
    }

    return {
      version: JSON_VERSION,
      images: this.images,
      stage,
      layer,
      background,
      shapes: shapes.map(shape => this.shapeToObject(shape, groups, positions))
    }
  }

  /**
   * Converts the image or the overlay of the background to object
   *
   * @param shape The image or the overlay
   * @param positions The positions of the exported nodes
   */
  private backgroundToObject(
    { node, isSelectable }: ShapeModel,
    positions: Map<Konva.Node, number>
  ): JsonData['background']['image'] {
    return {
      ...this.nodeToObject(node),
      selectable: isSelectable || undefined,
      zIndex: positions.get(node)
    }
  }

  /**
   * Converts a shape to object
   *
   * @param shape The [[ShapeModel | Shape]]
   * @param groups The name or the position of the groups
   * @param positions The positions of the exported nodes
   */
  private shapeToObject(
    shape: ShapeModel,
    groups: Map<unknown, string | number>,
    positions: Map<Konva.Node, number>
  ): JsonShape {
    const { node, type, isSelectable } = shape
    const isLabel = shape instanceof LabelModel
    const interactive = this.board.settings.selection?.interactive ?? true

    // the text input replaces the label while it is being edited
    const { attrs, ...rest } = this.nodeToObject(
      node,
      isLabel && shape.isEditing ? ['visible'] : []
    )
    const required = REQUIRED_ATTRIBUTES[type]

    return {
      type,
      ...rest,
      attrs: {
        ...attrs,
        ...(required && {
          [required]: (node as Konva.Node).getAttr(required)
        })
      },
      ...(isLabel && {
        config: this.getLabelConfig(shape),
        children: shape.node.getChildren().map(child => ({
          attrs: this.getAttributes(child),
          className: child.getClassName()
        }))
      }),
      group: groups.get(node.getParent()) ?? (shape.group || undefined),
      selectable: isSelectable === interactive ? undefined : isSelectable,
      zIndex: positions.get(node)
    }
  }

  /**
   * Returns the position of the nodes among the exported nodes of their parent.
   * The order on the board also counts the deleted shapes and the transformer
   *
   * @param shapes The exported shapes and the background
   */
  private getPositions(shapes: ShapeModel[]) {
    const positions = new Map<Konva.Node, number>()
    const lengths = new Map<unknown, number>()

    shapes
      .map(({ node }) => node)
      .sort((a, b) => a.zIndex() - b.zIndex())
      .forEach(node => {
        const position = lengths.get(node.getParent()) ?? 0

        positions.set(node, position)
        lengths.set(node.getParent(), position + 1)
      })

    return positions
  }

  /**
   * Returns how the shapes refer to their group: by its name, or by its position
   * if the name is not unique
   *
   * @param shapes The exported shapes
   */
  private getGroups(shapes: ShapeModel[]) {
    const names = shapes
      .filter(shape => shape instanceof GroupModel)
      .map(({ name }) => name)

    return new Map<unknown, string | number>(
      shapes.map(({ node, name }, position) => [
        node,
        name !== '' && names.indexOf(name) === names.lastIndexOf(name)
          ? String(name)
          : position
      ])
    )
  }

  /**
   * Returns the options of the label that are not the default ones
   *
   * @param label The [[LabelModel | Label]]
   */
  private getLabelConfig({
    config: { keepScale, transformer = {} }
  }: LabelModel): JsonShape['config'] {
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
   *
   * @param node The node
   * @param exclude The attributes that are left out
   */
  private nodeToObject(node: Konva.Node, exclude: string[] = []) {
    const names = Object.keys(Konva.Filters) as (keyof typeof Konva.Filters)[]

    // a custom filter has no name, so it is left out
    const filters = (node.filters() ?? []).flatMap(filter =>
      typeof filter === 'string'
        ? filter
        : (names.find(name => Konva.Filters[name] === filter) ?? [])
    )

    const dimensions = {
      x: node.x(),
      y: node.y(),
      // the size of a text changes with its value unless it is set
      ...(!(node instanceof Konva.Text) && {
        width: node.width() || undefined,
        height: node.height() || undefined
      })
    }

    // the dimensions come first, so the order of the keys is always the same
    const attrs = omit(
      { ...dimensions, ...this.getAttributes(node), ...dimensions },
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
      className: node.getClassName()
    }
  }

  /**
   * Returns the attributes of the node. Its images are replaced with their url,
   * or their position in the embedded images
   *
   * @param node The node
   */
  private getAttributes(node: Konva.Node): Record<string, unknown> {
    const { image, fillPatternImage } = node.attrs
    const isImage = node.getClassName() === 'Image'

    return {
      ...omit(node.toObject().attrs, isImage ? ['image'] : []),
      ...(isImage && image && { url: this.getUrl(image) }),
      ...(fillPatternImage && {
        fillPatternImage: this.getUrl(fillPatternImage)
      })
    }
  }

  /**
   * Returns the url of the image. A data url is embedded once, and its position
   * is returned
   *
   * @param image The image element or canvas
   */
  private getUrl(image: HTMLImageElement) {
    const url = getImageUrl(image)

    if (!/^data:/.test(url)) {
      return url
    }

    if (!this.images.includes(url)) {
      this.images.push(url)
    }

    return this.images.indexOf(url)
  }
}
