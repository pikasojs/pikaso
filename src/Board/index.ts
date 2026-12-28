import Konva from 'konva'

import { History } from '../History'
import { Events } from '../Events'
import { Groups } from '../grouping/Groups'
import { SnapGrid } from '../SnapGrid'
import { Zoom } from '../Zoom'

import { Selection } from '../Selection'
import { Background } from '../Background'

import { ShapeModel } from '../shape/ShapeModel'

import { isBrowser } from '../utils/detect-environment'
import { emitHistoryChanges } from '../utils/emit-history-changes'

import type { HistoryStep, Point, Settings } from '../types'

/**
 * Board class create and controls the main canvas
 * and manages the shapes in the workspace
 */
export class Board {
  /**
   * The stage that contains all layers
   * @see [[https://konvajs.org/api/Konva.Stage.html | Stage]]
   */
  public readonly stage: Konva.Stage

  /**
   * The main layer that contains all shapes and transformers
   * @see [[https://konvajs.org/api/Konva.Layer.html | Layer]]
   */
  public readonly layer: Konva.Layer

  /**
   * The html container element which the editor renders into that
   */
  public readonly container: HTMLDivElement | undefined

  /**
   * The settings
   */
  public readonly settings: Settings

  /**
   * The background of main layer that contains image and overlay
   *
   * @remarks
   * Background component is a not selectable shape that represents Image and Rect nodes.
   * The nodes are accessible with `background.image` and `background.overlay` APIs
   * @see [[https://konvajs.org/api/Konva.Image.html | Image]] and [[ https://konvajs.org/api/Konva.Rect.html | Rect]]
   *
   * @example
   * ```ts
   * editor.board.background.setImageFromUrl('<url>')
   * ```
   *
   * @example
   * ```ts
   * editor.board.background.fill('rgba(0, 0, 0, 0.5)')
   * ```
   *
   * @example
   * ```ts
   * editor.board.background.filter({
   *  name: 'Blur',
   *  options: {
   *    blurRadius: 20
   *  }
   * })
   * ```
   */
  public readonly background: Background

  /**
   * The selection manager components that lets select and manage shapes with UI or API
   *
   * @example
   * Selects all shapes
   * ```ts
   * editor.board.selection.selectAll()
   * ```
   *
   * @example
   * Deselects all shapes
   * ```ts
   * editor.board.selection.deselectAll()
   * ```
   */
  public readonly selection: Selection

  /**
   * Demonstrates the current active drawing. it's a string value or `null`.
   *
   * This property is managing by [[ShapeDrawer]] directly
   */
  public activeDrawing: string | null = null

  /**
   * @see [[Events]]
   */
  public readonly events: Events

  /**
   * @see [[History]]
   */
  public readonly history: History

  /**
   * @see [[Groups]]
   */
  public readonly groups: Groups

  /**
   * @see [[Zoom]]
   */
  public readonly zoom: Zoom

  /**
   * @see [[SnapGrid]]
   */
  public readonly snapGrid: SnapGrid

  /**
   * The array that contains all created shapes including active and deleted items. this property is managing by [[ShapeDrawer]] and [[Selection]]
   *
   * @see [[Board.addShape]] and [[Board.setShapes]]
   *
   */
  private shapesList: Array<ShapeModel> = []

  /**
   * Removes the window listeners when the board is destroyed
   */
  private readonly listeners = new AbortController()

  /**
   * Creates a new stage, layer, background and selection instance
   *
   * @param settings The [[Settings]]
   * @param events The [[Events]]
   * @param history The [[History]]
   */
  constructor(settings: Settings, events: Events, history: History) {
    this.settings = settings
    this.history = history
    this.events = events

    const width =
      this.settings.width ?? this.settings.container?.clientWidth ?? 0
    const height =
      this.settings.height ?? this.settings.container?.clientHeight ?? 0

    this.stage = new Konva.Stage({
      width,
      height,
      container: this.settings.container
    } as Konva.StageConfig)

    if (this.stage.content) {
      // rename class name
      this.stage.content.className = this.settings.containerClassName!

      // set container position to center-center
      Object.assign(this.stage.content.style, {
        position: 'relative',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%,-50%)'
      })
    }

    if (isBrowser()) {
      this.stage.on('widthChange', this.rescale.bind(this))
      this.stage.on('heightChange', this.rescale.bind(this))
    }

    // disable context menu
    if (this.settings.disableCanvasContextMenu) {
      this.settings.container?.addEventListener(
        'contextmenu',
        (e: MouseEvent) => e.preventDefault(),
        { signal: this.signal }
      )
    }

    this.layer = new Konva.Layer()
    this.stage.add(this.layer)

    this.background = new Background(this)
    this.selection = new Selection(this)
    this.groups = new Groups(this)
    this.zoom = new Zoom(this)
    this.snapGrid = new SnapGrid(this)

    this.container = this.settings.container
  }

  /**
   * Returns the signal that aborts when the board is destroyed. The listeners
   * outside of the stage have to use it
   */
  public get signal() {
    return this.listeners.signal
  }

  /**
   * Returns all created shapes
   *
   * @see [[ShapeModel]]
   */
  public get shapes() {
    return this.shapesList
  }

  /**
   * Returns all created shapes except deleted and hidden shpaes
   *
   * @see [[ShapeModel]]
   */
  public get activeShapes() {
    return this.shapesList.filter(shape => shape.isActive)
  }

  /**
   * Calculates the board dimensions based on different components
   *
   * @returns [[Dimension]]
   */
  public getDimensions() {
    return {
      width:
        this.background.image.node.width() ||
        this.background.overlay.node.width() ||
        this.stage.width() ||
        this.settings.width!,
      height:
        this.background.image.node.height() ||
        this.background.overlay.node.height() ||
        this.stage.height() ||
        this.settings.height!
    }
  }

  /**
   * Returns the position of the pointer on the board. Unlike the position on
   * the stage, it does not depend on the zoom
   *
   * @example
   * ```ts
   * const { x, y } = editor.board.getPointerPosition()
   * ```
   */
  public getPointerPosition(): Point {
    return this.layer.getRelativePointerPosition() ?? { x: 0, y: 0 }
  }

  /**
   * Returns all nodes in the main layer including background nodes
   *
   * @returns array of [[ShapeModel.node]]
   */
  public getNodes() {
    return [
      ...this.background.nodes,
      ...this.shapesList.map(shape => shape.node)
    ]
  }

  /**
   * Returns the shape with the given `id`, or `undefined` if there is none. The
   * background is included and deleted shapes are not
   *
   * @param id The id of the shape
   *
   * @example
   * ```ts
   * editor.board.find('price')?.update({ fill: 'white' })
   * ```
   */
  public find(id: string): ShapeModel | undefined {
    return this.findAll(id)[0]
  }

  /**
   * Returns all shapes with the given `id`
   *
   * @param id The id of the shapes
   *
   * @internal
   */
  public findAll(id: string): ShapeModel[] {
    const { image, overlay } = this.background

    return [...this.shapesList, image, overlay].filter(
      shape => !shape.isDeleted && shape.node.id() === id
    )
  }

  /**
   * Adds a new shape to the list of the shapes
   */
  public addShape(shape: ShapeModel) {
    if (this.shapesList.includes(shape)) {
      return
    }

    this.shapesList.push(shape)
  }

  /**
   * Removes a shape from the list of the shapes
   */
  public removeShape(shape: ShapeModel) {
    this.shapesList = this.shapesList.filter(({ node }) => node !== shape.node)
  }

  /**
   * Updates list of the shapes
   */
  public setShapes(shapes: ShapeModel[]) {
    this.shapesList = shapes
  }

  /**
   * Rescales the container based on its width and height
   */
  public rescale() {
    const transform = this.getContainerTransform()

    if (!transform || this.stage.content.style.transform === transform) {
      return
    }

    this.stage.content.style.transform = transform

    // the handles of the selection keep their size on the screen
    this.draw()

    this.events.emit('board:rescale', {
      data: {
        transform
      }
    })
  }

  /**
   * Changes the active drawing mode
   *
   * @param drawType The drawing type string
   */
  public setActiveDrawing(drawType: string | null) {
    if (drawType) {
      this.selection.transformer.hide()
      this.draw()
    }

    if (drawType !== this.activeDrawing) {
      this.events.emit('board:change-active-drawing', {
        data: {
          type: drawType
        }
      })
    }

    this.activeDrawing = drawType
  }

  /**
   * Calculates the CSS transformations of board based on stage width and height
   *
   * @returns transform style of the container
   */
  public getContainerTransform() {
    if (!this.container) {
      return
    }

    const size = this.getDimensions()

    let scale =
      this.container.clientWidth < this.container.clientHeight
        ? this.stage.width() / size.width
        : this.stage.height() / size.height

    if (scale * this.stage.width() > this.container.clientWidth) {
      scale = this.container.clientWidth / this.stage.width()
    }

    if (scale * this.stage.height() > this.container.clientHeight) {
      scale = this.container.clientHeight / this.stage.height()
    }

    return `translate(-50%, -50%) scale(${scale.toFixed(6)})`
  }

  /**
   * Redraws the main layer
   */
  public draw() {
    this.layer.batchDraw()
  }

  /**
   * Deletes all removed shapes in order to free up memory
   */
  public gc() {
    const shapes = this.shapesList.filter(shape => shape.isDeleted)

    this.history.remove(shapes.map(shape => shape.node))
    this.shapesList = this.shapesList.filter(shape => !shape.isDeleted)

    shapes.forEach(shape => shape.node.destroy())
  }

  /**
   * Updates the selection and emits the events of an undone or redone step
   *
   * @param step The [[HistoryStep]]
   */
  public onHistoryChange({ states }: HistoryStep) {
    if (this.selection.isVisible) {
      this.selection.reselect()
    }

    const moved = new Set(
      states
        .filter(({ before, after }) => before.parent !== after.parent)
        .map(({ node }) => node)
    )

    // the group of a returned shape can be open or closed by now
    this.shapes
      .filter(shape => moved.has(shape.node) && shape.hasGroup())
      .forEach(shape => shape.node.draggable(this.selection.isDraggable(shape)))

    emitHistoryChanges(this, states)
  }

  /**
   * Destroys the stage and stops listening to the page. The board cannot be
   * used after that
   */
  public destroy() {
    this.listeners.abort()
    this.history.destroy()
    this.stage.destroy()
  }
}
