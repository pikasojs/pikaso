import { mergeSettings } from './utils/merge-settings'

import { Board } from './Board'
import { Events } from './Events'
import { History } from './History'
import { Export } from './Export'
import { Import } from './Import'

import { Flip } from './Flip'
import { Filter } from './Filter'
import { Cropper } from './Cropper'
import { Rotation } from './Rotation'
import { Template } from './Template'
import { Selection } from './Selection'
import { Zoom } from './Zoom'

import { SvgDrawer } from './shape/drawers/SvgDrawer'
import { TextDrawer } from './shape/drawers/TextDrawer'
import { LineDrawer } from './shape/drawers/LineDrawer'
import { RectDrawer } from './shape/drawers/RectDrawer'
import { ArrowDrawer } from './shape/drawers/ArrowDrawer'
import { LabelDrawer } from './shape/drawers/LabelDrawer'
import { PencilDrawer } from './shape/drawers/PencilDrawer'
import { ImageDrawer } from './shape/drawers/ImageDrawer'
import { CircleDrawer } from './shape/drawers/CircleDrawer'
import { EllipseDrawer } from './shape/drawers/EllipseDrawer'
import { PolygonDrawer } from './shape/drawers/PolygonDrawer'
import { TriangleDrawer } from './shape/drawers/TriangleDrawer'

import { isBrowser } from './utils/detect-environment'

import type { SnapGrid } from './SnapGrid'
import type {
  Settings,
  EventListenerNames,
  ListenerCallback,
  BaseShapes,
  RegisterShapesFn,
  BackgroundOptions,
  JsonData,
  LoadOptions,
  TemplateValues,
  SubscribedEvents
} from './types'

/**
 * The editor. It creates a board in the given container and gives access to all
 * of its features
 */
export default class Pikaso<Shapes extends BaseShapes = BaseShapes> {
  /**
   * Represents the [[Board]], which has the shapes and the background
   */
  public board: Board

  /**
   * Represents the [[Export]], which exports images, files and JSON
   */
  public export: Export

  /**
   * Represents the [[Import]]. Use [[load]] to load a JSON
   */
  public import: Import

  /**
   * Represents the drawers, which insert the shapes and let the user draw them
   */
  public shapes: Shapes

  /**
   * Represents the [[Selection]], which selects and changes shapes
   */
  public selection: Selection

  /**
   * Represents the [[Zoom]], which zooms and pans the board
   */
  public zoom: Zoom

  /**
   * Represents the [[Rotation]], which rotates the board
   */
  public rotation: Rotation

  /**
   * Represents the [[Cropper]], which crops the board
   */
  public cropper: Cropper

  /**
   * Represents the [[Flip]], which flips the board or shapes
   */
  public flip: Flip

  /**
   * Represents the [[Events]]. The methods [[on]] and [[off]] of the editor are
   * shortcuts to it
   *
   * @see [[EventPayloads]] for the names and the content of all events
   */
  public readonly events: Events

  /**
   * Represents the [[History]], which undoes and redoes
   */
  public history: History

  /**
   * Represents the [[Filter]], which adds filters to shapes
   */
  public filters: Filter

  /**
   * Represents the [[SnapGrid]], which aligns dragged shapes
   */
  public snapGrid: SnapGrid

  /**
   * Represents the [[Template]]
   */
  private template: Template

  /**
   * Represents [[Settings]]
   */
  private settings: Settings

  /**
   * Represents the function that creates the custom shapes
   */
  private registerShapes?: RegisterShapesFn<Shapes>

  /**
   * Represents the number of times that the board is replaced or destroyed
   */
  private requests = 0

  /**
   * Creates a new editor instance
   *
   * @param settings The editor settings
   * @param registerShapes Returns the drawers of the custom shapes
   *
   * @example
   * ```ts
   * const editor = new Pikaso({
   *   container: document.getElementById('myDiv') as HTMLDivElement
   * })
   * ```
   * @public
   */
  constructor(settings: Settings, registerShapes?: RegisterShapesFn<Shapes>) {
    if (isBrowser() && !settings.container) {
      throw new Error('It needs to have a container element')
    }

    this.settings = mergeSettings(settings)
    this.registerShapes = registerShapes
    this.events = new Events()

    this.init()

    this.events.on('history:undo', () =>
      this.board.onHistoryChange(
        this.history.getList()[this.history.getStep() + 1]
      )
    )
    this.events.on('history:redo', () =>
      this.board.onHistoryChange(this.history.getList()[this.history.getStep()])
    )
  }

  /**
   * Loads the background image from the given file
   * This method is a shortcut to [[Background.setImageFromFile]]
   *
   * @param file The image file
   * @param options The background options
   */
  public async loadFromFile(file: File, options?: Partial<BackgroundOptions>) {
    await this.board.background.setImageFromFile(file, options)
  }

  /**
   * Loads the background image from url
   * This method is a shortcut to [[Background.setImageFromUrl]]
   *
   * @param url The image url
   * @param options The background options
   */
  public async loadFromUrl(url: string, options?: Partial<BackgroundOptions>) {
    await this.board.background.setImageFromUrl(url, options)
  }

  /**
   * Fits the board into its container. The board is never larger than its real
   * size
   *
   * This method is a shortcut to [[Board.rescale]]
   *
   * @remarks
   * Call it again when the size of the container changes
   *
   * @example
   *
   * ```ts
   * const editor = new Pikaso({
   *   container: document.getElementById('myDiv') as HTMLDivElement
   * })
   *
   * window.addEventListener('resize', () => {
   *  editor.rescale()
   * })
   * ```
   */
  public rescale() {
    this.board.rescale()
  }

  /**
   * Reverses the last action
   */
  public undo() {
    this.history.undo()
  }

  /**
   * Reverses the last [[undo]]
   */
  public redo() {
    this.history.redo()
  }

  /**
   * Subscribes to one or multiple events
   *
   * This method is a shortcut to [[Events.on]]
   *
   * @returns A function that unsubscribes the callback again
   *
   * @example
   * ```ts
   * const unsubscribe = editor.on('board:zoom', ({ data }) => {
   *   console.log(data.scale)
   * })
   *
   * unsubscribe()
   * ```
   */
  public on<Name extends EventListenerNames>(
    name: Name | Name[],
    callback: ListenerCallback<SubscribedEvents<Name>>
  ) {
    return this.events.on(name, callback)
  }

  /**
   * Unsubscribes from one or multiple events
   *
   * This method is a shortcut to [[Events.off]]
   */
  public off<Name extends EventListenerNames>(
    name: Name | Name[],
    callback: ListenerCallback<SubscribedEvents<Name>>
  ) {
    this.events.off(name, callback)
  }

  /**
   * Resets everything and reinitializes the editor. The event listeners and
   * the options of the snap grid are kept
   */
  public reset() {
    this.requests += 1

    this.board.destroy()
    this.init()
    this.history.clear()
  }

  /**
   * Replaces the workspace with the given JSON. The current workspace stays
   * until everything is loaded, and nothing changes if it rejects
   *
   * It rejects if the JSON is not valid, an image or a font cannot be loaded,
   * or the workspace is loaded, reset or destroyed again before it finishes
   *
   * @param source The [[JsonData | JSON]] string or object
   * @param options The [[LoadOptions]]
   *
   * @example
   * ```ts
   * await editor.load(json)
   * ```
   *
   * @example
   * Changes the url of the images
   * ```ts
   * await editor.load(json, {
   *   resolveImage: url => `https://cdn.example.com/${url}`
   * })
   * ```
   */
  public async load(source: string | JsonData, options?: Partial<LoadOptions>) {
    this.requests += 1

    const request = this.requests
    const prepared = await this.import.prepare(source, options)

    if (request !== this.requests) {
      throw new Error(
        'The JSON is not loaded because the workspace was replaced or destroyed'
      )
    }

    this.events.defer(() =>
      this.replaceBoard(() => {
        this.history.skip(() => this.import.build(prepared))
        this.history.clear()
      })
    )
  }

  /**
   * Fills the texts, the labels and the images that have the given ids. It
   * waits for the images and the fonts, and is one step of the history
   *
   * It rejects and changes nothing if an id is unknown or used twice, a shape
   * cannot have the value, an image or a font cannot be loaded, or a text does
   * not fit its box
   *
   * @param values The [[TemplateValues]]
   *
   * @example
   * ```ts
   * await editor.fillTemplate({
   *   price: '$1,250,000',
   *   photo: '<IMAGE_URL>'
   * })
   * ```
   */
  public async fillTemplate(values: TemplateValues) {
    await this.template.fill(values)
  }

  /**
   * Removes the editor from the page and stops listening to the mouse and the
   * keyboard. The editor cannot be used after that
   *
   * @example
   * ```ts
   * editor.destroy()
   * ```
   */
  public destroy() {
    this.requests += 1

    this.board.destroy()
  }

  /**
   * Replaces the board with a new one. The current board comes back if the
   * action throws
   *
   * @param action The function that builds the new board
   */
  private replaceBoard(action: () => void) {
    const current = { ...this }
    const { container } = this.settings
    const children = [...(container?.childNodes ?? [])]

    try {
      this.init()
      action()
    } catch (error) {
      if (this.board !== current.board) {
        this.board.destroy()
      }

      container?.replaceChildren(...children)
      Object.assign(this, current)

      throw error
    }

    current.board.destroy()
  }

  /**
   * Initializes the editor
   */
  private init() {
    const history = new History(this.settings, this.events)
    const board = new Board(this.settings, this.events, history)
    const transform = this.board?.stage.content?.style.transform

    // the first board has no snap grid before it
    if (this.snapGrid) {
      board.snapGrid.copy(this.snapGrid)
    }

    this.selection = board.selection
    this.snapGrid = board.snapGrid
    this.zoom = board.zoom

    this.flip = new Flip(board)
    this.filters = new Filter(board)
    this.cropper = new Cropper(board)
    this.rotation = new Rotation(board)

    this.shapes = {
      arrow: new ArrowDrawer(board),
      circle: new CircleDrawer(board),
      ellipse: new EllipseDrawer(board),
      image: new ImageDrawer(board),
      label: new LabelDrawer(board),
      line: new LineDrawer(board),
      pencil: new PencilDrawer(board),
      polygon: new PolygonDrawer(board),
      rect: new RectDrawer(board),
      triangle: new TriangleDrawer(board),
      text: new TextDrawer(board),
      svg: new SvgDrawer(board),
      ...this.registerShapes?.(board)
    } as Shapes

    this.import = new Import(board, this.shapes)
    this.export = new Export(board, this.cropper)
    this.template = new Template(board)

    this.board = board
    this.history = history

    // a board that was fitted into its container stays fitted
    if (transform?.includes('scale')) {
      board.rescale()
    }
  }
}
