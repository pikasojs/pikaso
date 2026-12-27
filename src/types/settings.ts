import Konva from 'konva'

import { CropperOptions } from './cropper'

import { Nullable } from '.'

export declare interface BaseSettings {
  container?: HTMLDivElement
  width: number
  height: number
  disableCanvasContextMenu: boolean
  containerClassName: string
  transformer: Konva.TransformerConfig
  cropper: Partial<CropperOptions>
  snapToGrid: Nullable<Konva.LineConfig>
  image: Partial<{
    crossOrigin: Nullable<string>
  }>
  drawing: Partial<{
    autoSelect: boolean
    keyboard: {
      cancelOnEscape: boolean
    }
  }>
  selection: Partial<{
    interactive: boolean
    keyboard: Partial<
      Nullable<{
        enabled: boolean
        movingSpaces: number
        map: Partial<
          Nullable<{
            delete?: string[]
            moveLeft?: string[]
            moveRight?: string[]
            moveUp?: string[]
            moveDown?: string[]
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
    limit: number
    keyboard: {
      enabled: boolean
    }
  }>
  measurement: Partial<
    Nullable<{
      margin: number
      background: Konva.TagConfig
      text: Konva.TextConfig
    }>
  >
}

export declare type Settings = Partial<BaseSettings>
