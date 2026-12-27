import Konva from 'konva'

import { loadFonts } from '../utils/load-fonts'
import { loadImages } from '../utils/load-images'
import { omit } from '../utils/omit'
import { parseJson } from '../utils/parse-json'

import { Board } from '../Board'
import { ShapesImport } from './Shapes'

import type {
  JsonData,
  BaseShapes,
  LoadOptions,
  PreparedJson,
  TextConfig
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
   * Represents the creator of the shapes
   */
  private readonly shapes: ShapesImport

  constructor(board: Board, shapes: BaseShapes) {
    this.board = board
    this.shapes = new ShapesImport(board, shapes)
  }

  /**
   * Adds the given JSON to the current board as one step of the history. If a
   * custom shape throws, the shapes before it stay until the step is undone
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
    this.shapes.check(json.shapes)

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
      this.shapes.create(json, images)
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
    const attributes = this.shapes.getAttributes(background.image, images)

    if (attributes.image) {
      this.board.background.setImage(
        new Konva.Image({ image: attributes.image })
      )
    }

    // a JSON without a background image does not remove the current one
    if (attributes.image || !image.node.image()) {
      image.update(attributes)
    }

    overlay.update(this.shapes.getAttributes(background.overlay, images))

    this.board.layer.setAttrs(omit(layer.attrs, ['width', 'height']))
    this.board.stage.setAttrs(omit(stage.attrs, ['container']))
  }

  /**
   * Returns the url of all images including the ones of the patterns
   *
   * @param json The [[JsonData]]
   */
  private getImageUrls({ background, shapes }: JsonData) {
    return [
      background.image,
      background.overlay,
      ...shapes.flatMap(shape => [shape, ...(shape.children ?? [])])
    ]
      .flatMap(({ className, attrs }) => [
        className === 'Image' && attrs.url,
        attrs.fillPatternImage
      ])
      .filter((url): url is string => typeof url === 'string' && url.length > 0)
  }

  /**
   * Returns the attributes of all texts
   *
   * @param json The [[JsonData]]
   */
  private getTexts({ shapes }: JsonData): Partial<TextConfig>[] {
    return shapes
      .flatMap(shape => [shape, ...(shape.children ?? [])])
      .filter(({ className }) => className === 'Text')
      .map(({ attrs }) => attrs)
  }
}
