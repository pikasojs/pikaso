import Konva from 'konva'

import { CropperOptions } from './cropper'

import { Nullable } from '.'

/**
 * All settings of the editor
 */
export declare interface BaseSettings {
  /**
   * The element that the board goes in. Only NodeJs works without it
   */
  container?: HTMLDivElement
  /**
   * The width of the board in pixels. It is the one of the container by default
   */
  width: number
  /**
   * The height of the board in pixels. It is the one of the container by
   * default
   */
  height: number
  /**
   * Whether the menu of the browser stays closed on a right click
   */
  disableCanvasContextMenu: boolean
  /**
   * The class of the element of the board
   */
  containerClassName: string
  /**
   * The options of the handles of the selection and of the crop frame
   */
  transformer: Konva.TransformerConfig
  /**
   * The default options of [[Cropper.start]]
   */
  cropper: Partial<CropperOptions>
  /**
   * The style of the guide lines. The snap grid is active from the start if it
   * is set
   */
  snapToGrid: Nullable<Konva.LineConfig>
  image: Partial<{
    /**
     * How the images of other domains are requested
     */
    crossOrigin: Nullable<string>
  }>
  drawing: Partial<{
    /**
     * Whether a shape is selected after it is drawn
     */
    autoSelect: boolean
    keyboard: {
      /**
       * Whether the Escape key stops drawing
       */
      cancelOnEscape: boolean
    }
  }>
  selection: Partial<{
    /**
     * Whether the user can select and move the shapes
     */
    interactive: boolean
    keyboard: Partial<
      Nullable<{
        /**
         * Whether the keys work on the selected shapes
         */
        enabled: boolean
        /**
         * The distance in pixels that an arrow key moves the shapes
         */
        movingSpaces: number
        /**
         * The keys of each action, as in `KeyboardEvent.key`
         */
        map: Partial<
          Nullable<{
            /**
             * Deletes the shapes
             */
            delete?: string[]
            /**
             * Moves the shapes to the left
             */
            moveLeft?: string[]
            /**
             * Moves the shapes to the right
             */
            moveRight?: string[]
            /**
             * Moves the shapes up
             */
            moveUp?: string[]
            /**
             * Moves the shapes down
             */
            moveDown?: string[]
            /**
             * Deselects the shapes
             */
            deselect?: string[]
          }>
        >
      }>
    >
    /**
     * The options of the handles. The sizes are pixels of the screen, and the
     * color of `borderStroke` is also used for the edge of the handles, the
     * outlines and the zone. The options of `transformer` are the default
     */
    transformer: Konva.TransformerConfig
    /**
     * The options of the area that selects the shapes in it
     */
    zone: Konva.RectConfig
  }>
  text: Partial<{
    /**
     * Whether a double click edits the texts and the labels
     */
    editable: boolean
  }>
  history: Partial<{
    /**
     * The number of steps that can be undone
     */
    limit: number
    keyboard: {
      /**
       * Whether Ctrl+Z or Cmd+Z undoes, and with Shift redoes
       */
      enabled: boolean
    }
  }>
  /**
   * The tag with the size of a shape while it is drawn, selected or resized. It
   * is not shown by default
   */
  measurement: Partial<
    Nullable<{
      /**
       * The distance between the shape and the tag in pixels
       */
      margin: number
      /**
       * The style of the tag
       */
      background: Konva.TagConfig
      /**
       * The style of the size
       */
      text: Konva.TextConfig
    }>
  >
}

/**
 * The settings of a new editor. The ones that are left out have a default
 */
export declare type Settings = Partial<BaseSettings>
