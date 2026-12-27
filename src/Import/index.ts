import Konva from 'konva'

import { omit } from '../utils/omit'

import { Board } from '../Board'
import { ShapeModel } from '../shape/ShapeModel'
import { GroupModel } from '../shape/models/GroupModel'

import type { JsonData, BaseShapes, Filters } from '../types'

/**
 * @internal
 */
export class Import {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the [[ShapeModel | Shapes]]
   */
  private readonly shapes: BaseShapes

  constructor(board: Board, shapes: BaseShapes) {
    this.board = board
    this.shapes = shapes
  }

  /**
   * Loads the given JSON object
   *
   * @param data The [[JsonData | data]]
   */
  public async json({ stage, layer, background, shapes }: JsonData) {
    const { image, overlay } = this.board.background

    if (background.image.attrs.url) {
      await this.board.background.setImageFromUrl(
        background.image.attrs.url as string
      )

      image.update(omit(background.image.attrs, ['url']))
    }

    overlay.update(background.overlay.attrs)

    this.addFilters(image, background.image.filters)
    this.addFilters(overlay, background.overlay.filters)

    // update layer attributes
    this.board.layer.setAttrs(omit(layer.attrs, ['width', 'height']))

    // update stage attributes
    this.board.stage.setAttrs(stage.attrs)

    // create groups instances
    const groups = new Map<string, GroupModel>()

    shapes
      .filter(({ className }) => className === 'Group')
      .forEach(({ attrs }) => {
        const { container } = this.board.groups.create(attrs.name, attrs)

        groups.set(attrs.name, container)
      })

    const instances = await Promise.all(
      shapes.map(async json => ({
        json,
        shape: await this.createShape(json)
      }))
    )

    // the images finish loading in any order, so the shapes are sorted at the end
    instances
      .sort((a, b) => (a.json.zIndex ?? 0) - (b.json.zIndex ?? 0))
      .forEach(({ json, shape }) => {
        if (!shape) {
          return
        }

        if (json.group) {
          this.attach(
            shape,
            groups.get(json.group) ??
              this.board.groups.findOrCreate(json.group).container
          )
        }

        shape.node.moveToTop()
      })

    instances.forEach(({ json, shape }) => {
      if (shape) {
        this.addFilters(shape, json.filters)
      }
    })
  }

  /**
   * Creates the shape of the given JSON object
   *
   * @param json The JSON object of the shape
   */
  private async createShape({
    className,
    attrs,
    children
  }: JsonData['shapes'][0]): Promise<ShapeModel | undefined> {
    switch (className) {
      case 'Image':
        return this.shapes.image.insert(
          attrs.url as string,
          omit(attrs, ['url'])
        )

      case 'Label':
        return this.shapes.label.insert({
          container: attrs as Konva.LabelConfig,
          tag: children![0].attrs as Konva.TagConfig,
          text: children![1].attrs as Konva.TextConfig
        })

      case 'Text':
        return this.shapes.text.insert(attrs as Konva.TextConfig)

      case 'Line':
        return this.shapes.line.insert(attrs as Konva.LineConfig)

      case 'Arrow':
        return this.shapes.arrow.insert(attrs as Konva.ArrowConfig)

      case 'Circle':
        return this.shapes.circle.insert(attrs as Konva.CircleConfig)

      case 'Ellipse':
        return this.shapes.ellipse.insert(attrs as Konva.EllipseConfig)

      case 'RegularPolygon':
        return this.shapes.polygon.insert(attrs as Konva.RegularPolygonConfig)

      case 'Rect':
        return this.shapes.rect.insert(attrs as Konva.RectConfig)

      case 'Path':
        return this.shapes.svg.insert(attrs as Konva.PathConfig)

      case 'Group':
        return this.board.groups.find(attrs.name)?.container
    }
  }

  /**
   * Adds the shape to its group. The position of the shape is already relative
   * to the group
   *
   * @param shape The [[ShapeModel | Shape]]
   * @param container The container of the group
   */
  private attach(shape: ShapeModel, container: GroupModel) {
    container.node.add(shape.node)
    shape.node.draggable(false)
  }

  /**
   * Adds the filters to the shape. Custom filters are functions, so they are
   * not part of the JSON object
   *
   * @param shape The [[ShapeModel | Shape]]
   * @param names The names of the filters and the CSS filters
   */
  private addFilters(shape: ShapeModel, names: string[] = []) {
    const filters = names
      .filter(name => name in Konva.Filters || this.isCssFilter(name))
      .map(name =>
        this.isCssFilter(name) ? { css: name } : ({ name } as Filters)
      )

    if (filters.length > 0) {
      shape.addFilter(filters)
    }
  }

  /**
   * Checks whether the filter is a CSS filter, such as `blur(20px)`
   *
   * @param name The name of the filter
   */
  private isCssFilter(name: string) {
    return name.includes('(')
  }
}
