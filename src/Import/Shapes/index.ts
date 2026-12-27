import Konva from 'konva'

import { omit } from '../../utils/omit'

import { Board } from '../../Board'
import { ShapeModel } from '../../shape/ShapeModel'
import { TextModel } from '../../shape/models/TextModel'

import type {
  BaseShapes,
  Filters,
  JsonData,
  JsonShape,
  PreparedJson,
  TextConfig
} from '../../types'

interface Drawer {
  insert(config: Konva.ShapeConfig): unknown
}

/**
 * Creates the shapes of a JSON object
 *
 * @internal
 */
export class ShapesImport {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the [[ShapeModel | Shapes]] creators
   */
  private readonly shapes: BaseShapes

  /**
   * Represents the creator of each shape type including the custom ones
   */
  private readonly drawers: Map<string, Drawer>

  constructor(board: Board, shapes: BaseShapes) {
    this.board = board
    this.shapes = shapes
    this.drawers = new Map(Object.entries(shapes))
  }

  /**
   * Checks that the types of all shapes are registered
   *
   * @param shapes The shapes of the [[JsonData]]
   */
  public check(shapes: JsonShape[]) {
    const unknown = shapes.find(
      ({ type }) => type && type !== 'group' && !this.drawers.has(type)
    )

    if (unknown) {
      throw new Error(`The shape type "${unknown.type}" is not registered`)
    }
  }

  /**
   * Creates the shapes, adds them to their groups and updates the background
   *
   * @param json The [[JsonData]]
   * @param images The loaded images
   */
  public create(
    { background, shapes }: JsonData,
    images: PreparedJson['images']
  ) {
    const { image, overlay } = this.board.background

    const instances = shapes.map(json => ({
      json,
      shape: this.createShape(json, images)
    }))
    const nodes = [
      { json: background.image, shape: image },
      { json: background.overlay, shape: overlay },
      ...instances
    ]

    nodes.forEach(({ json: { selectable }, shape }) => {
      if (selectable !== undefined && selectable !== shape.isSelectable) {
        shape.isSelectable = selectable
      }
    })

    this.arrange(background, instances)

    nodes.forEach(({ json, shape }) => this.addFilters(shape, json.filters))
  }

  /**
   * Returns the attributes with the loaded images instead of their urls
   *
   * @param json The JSON object of the node
   * @param images The loaded images
   */
  public getAttributes(
    { attrs, className }: Pick<JsonShape, 'attrs' | 'className'>,
    images: PreparedJson['images']
  ): Konva.ShapeConfig {
    const { url, fillPatternImage } = attrs

    return {
      ...omit(attrs, className === 'Image' ? ['url'] : []),
      ...(className === 'Image' && { image: images.get(url) }),
      ...(fillPatternImage && {
        fillPatternImage: images.get(fillPatternImage)
      })
    }
  }

  /**
   * Creates the shape of the given JSON object
   *
   * @param json The JSON object of the shape
   * @param images The loaded images
   */
  private createShape(
    json: JsonShape,
    images: PreparedJson['images']
  ): ShapeModel {
    const attributes = this.getAttributes(json, images)
    const { type = '', children = [] } = json
    const config = {
      keepScale: json.config?.keepScale,
      transformer: json.config?.transformer ?? {}
    }

    if (type === 'group') {
      return this.board.groups.create(attributes.name ?? '', attributes)
        .container
    }

    if (type === 'image') {
      return this.shapes.image.createShape(
        new Konva.Image({ image: attributes.image }),
        attributes
      )
    }

    if (type === 'label') {
      const [tag, text] = children.map(child =>
        this.getAttributes(child, images)
      )

      return this.shapes.label.insert({
        container: attributes,
        tag,
        text: text as TextConfig,
        config
      })
    }

    const shape = this.drawers.get(type)?.insert(attributes)

    if (!(shape instanceof ShapeModel)) {
      throw new Error(
        `The shape type "${type}" cannot be loaded because its insert() does not return a shape`
      )
    }

    if (shape instanceof TextModel) {
      shape.config = { ...shape.config, ...config }
    }

    return shape
  }

  /**
   * Adds the shapes to their groups and restores their order
   *
   * @param background The background of the [[JsonData]]
   * @param instances The shapes with their JSON objects
   */
  private arrange(
    background: JsonData['background'],
    instances: { json: JsonShape; shape: ShapeModel }[]
  ) {
    const { image, overlay } = this.board.background

    // the background is below the shapes unless its position is exported
    const nodes = [
      { node: image.node, zIndex: background.image.zIndex ?? -2 },
      { node: overlay.node, zIndex: background.overlay.zIndex ?? -1 }
    ].sort((a, b) => a.zIndex - b.zIndex)

    if (nodes[0].node === overlay.node) {
      overlay.node.zIndex(image.node.zIndex())
    }

    const groups = new Map(
      instances
        .filter(({ json }) => json.type === 'group')
        .map(({ json, shape }) => [String(json.attrs.name), shape])
    )

    instances
      .map(({ json, shape }) => ({
        shape,
        group:
          typeof json.group === 'number'
            ? instances[json.group].shape
            : json.group,
        zIndex: json.zIndex ?? nodes.length
      }))
      .sort((a, b) => a.zIndex - b.zIndex)
      .forEach(({ shape, group, zIndex }) => {
        if (group) {
          this.attach(
            shape,
            typeof group === 'string'
              ? (groups.get(group) ??
                  this.board.groups.findOrCreate(group).container)
              : group
          )
          return
        }

        const above = nodes.find(node => node.zIndex > zIndex)

        if (above) {
          shape.node.zIndex(above.node.zIndex())
          return
        }

        shape.node.moveToTop()
      })
  }

  /**
   * Adds the shape to its group. The position of the shape is already relative
   * to the group
   *
   * @param shape The [[ShapeModel | Shape]]
   * @param container The container of the group
   */
  private attach({ node }: ShapeModel, container: ShapeModel) {
    const group = container.node as Konva.Group

    if (
      node === group ||
      (node instanceof Konva.Group && node.isAncestorOf(group))
    ) {
      throw new Error('A group of the JSON contains itself')
    }

    group.add(node)
    node.moveToTop()
    node.draggable(false)
  }

  /**
   * Adds the filters to the shape. Custom filters are functions, so they are
   * not part of the JSON object
   *
   * @param shape The [[ShapeModel | Shape]]
   * @param names The names of the filters and the CSS filters
   */
  private addFilters(shape: ShapeModel, names: string[] = []) {
    if (names.length === 0) {
      return
    }

    shape.addFilter(
      names.map(name =>
        name.includes('(') ? { css: name } : ({ name } as Filters)
      )
    )
  }
}
