import Konva from 'konva'

import { loadFonts } from '../utils/load-fonts'
import { loadImages } from '../utils/load-images'
import { omit } from '../utils/omit'
import { parseJson } from '../utils/parse-json'

import { Board } from '../Board'
import { ShapeModel } from '../shape/ShapeModel'
import { GroupModel } from '../shape/models/GroupModel'

import type {
  JsonData,
  BaseShapes,
  Filters,
  LoadOptions,
  Nullable,
  PreparedJson
} from '../types'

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
   * Adds the given JSON to the current board as one step of the history
   *
   * @param source The [[JsonData | JSON]] string or object
   * @param options The [[LoadOptions]]
   */
  public async json(source: string | JsonData, options?: Partial<LoadOptions>) {
    const prepared = await this.prepare(source, options)

    if (this.board.signal.aborted) {
      throw new Error(
        'The JSON is not loaded because the workspace was replaced or destroyed'
      )
    }

    this.build(prepared)
  }

  /**
   * Checks the given JSON and loads its images and fonts without changing the
   * board
   *
   * @param source The [[JsonData | JSON]] string or object
   * @param options The [[LoadOptions]]
   */
  public async prepare(
    source: string | JsonData,
    options?: Partial<LoadOptions>
  ): Promise<PreparedJson> {
    const json = parseJson(source)

    const [images] = await Promise.all([
      loadImages(this.getImageUrls(json), {
        ...options,
        crossOrigin: this.board.settings.image?.crossOrigin
      }),
      loadFonts(this.getTexts(json))
    ])

    return { json, images }
  }

  /**
   * Adds the prepared JSON to the board
   *
   * @param prepared The [[PreparedJson]]
   */
  public build({ json, images }: PreparedJson) {
    const { stage, layer, background } = this.board

    this.board.history.create([stage, layer, ...background.nodes], () => {
      this.updateBoard(json, images)
      this.createShapes(json, images)
    })
  }

  /**
   * Updates the background, the layer and the stage
   *
   * @param json The [[JsonData]]
   * @param images The loaded images
   */
  private updateBoard(
    { stage, layer, background }: JsonData,
    images: PreparedJson['images']
  ) {
    const { image, overlay } = this.board.background
    const { url } = background.image.attrs

    if (url) {
      this.board.background.setImage(
        new Konva.Image({ image: images.get(url as string) })
      )

      image.update(omit(background.image.attrs, ['url', 'image']))
    }

    overlay.update(background.overlay.attrs)

    this.addFilters(image, background.image.filters)
    this.addFilters(overlay, background.overlay.filters)

    this.board.layer.setAttrs(omit(layer.attrs, ['width', 'height']))
    this.board.stage.setAttrs(omit(stage.attrs, ['container']))
  }

  /**
   * Creates the groups and the shapes
   *
   * @param json The [[JsonData]]
   * @param images The loaded images
   */
  private createShapes({ shapes }: JsonData, images: PreparedJson['images']) {
    const groups = new Map<string, GroupModel>()

    shapes
      .filter(({ className }) => className === 'Group')
      .forEach(({ attrs }) => {
        const { container } = this.board.groups.create(attrs.name, attrs)

        groups.set(attrs.name, container)
      })

    const instances = shapes.map(json => ({
      json,
      shape: this.createShape(json, images)
    }))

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
   * @param images The loaded images
   */
  private createShape(
    { className, attrs, children }: JsonData['shapes'][0],
    images: PreparedJson['images']
  ): ShapeModel | undefined {
    switch (className) {
      case 'Image':
        return this.shapes.image.createShape(
          new Konva.Image({ image: images.get(attrs.url) }),
          omit(attrs, ['url', 'image'])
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
   * Returns the url of all images
   *
   * @param json The [[JsonData]]
   */
  private getImageUrls({ background, shapes }: JsonData) {
    const urls = shapes
      .filter(({ className }) => className === 'Image')
      .map(({ attrs }) => attrs.url)

    return [background.image.attrs.url, ...urls].filter(
      (url): url is string => typeof url === 'string' && url.length > 0
    )
  }

  /**
   * Returns the attributes of all texts
   *
   * @param json The [[JsonData]]
   */
  private getTexts({ shapes }: JsonData): Partial<Konva.TextConfig>[] {
    return shapes
      .flatMap(shape => [shape, ...(shape.children ?? [])])
      .filter(({ className }) => className === 'Text')
      .map(({ attrs }) => attrs)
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
  private addFilters(shape: ShapeModel, names?: Nullable<string[]>) {
    const filters = (names ?? [])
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
