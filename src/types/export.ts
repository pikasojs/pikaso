import Konva from 'konva'

import { LabelConfig, Nullable, UnknownObject } from '.'

/**
 * A node in the JSON
 */
export interface JsonNode {
  /**
   * The attributes of the node
   */
  attrs: UnknownObject
  /**
   * The names of its filters. A custom filter has no name and is left out
   */
  filters?: string[]
}

/**
 * The image or the overlay of the background in the JSON
 */
export interface JsonBackgroundNode extends JsonNode {
  /**
   * The class of the Konva node
   */
  className: string
  /**
   * Represents whether the node is selectable. It is not by default
   */
  selectable?: boolean
  /**
   * The position of the node among the exported nodes of the board
   */
  zIndex?: number
}

/**
 * A shape in the JSON
 */
export interface JsonShape {
  /**
   * The name of the shape in `editor.shapes`, or `group`. It depends on the
   * `className` if it is left out
   */
  type?: string
  /**
   * The class of the Konva node, such as `Rect`
   */
  className: string
  /**
   * The attributes of the node. The `url` of an image and `fillPatternImage`
   * are urls, or positions in the `images` of the JSON
   */
  attrs: Record<string, any>
  /**
   * The names of its filters. A custom filter has no name and is left out
   */
  filters?: string[]
  /**
   * The tag and the text of a label
   */
  children?: Pick<JsonShape, 'attrs' | 'className'>[]
  /**
   * The options of a text or a label
   */
  config?: Pick<LabelConfig, 'keepScale' | 'transformer'>
  /**
   * The name of the group, or the position of the group in the `shapes` of the
   * JSON if the name is not unique
   */
  group?: Nullable<string | number>
  /**
   * Represents whether the shape is selectable. It is left out when it is the
   * same as `selection.interactive` of the settings
   */
  selectable?: boolean
  /**
   * The position of the shape among the exported nodes of its parent
   */
  zIndex?: number
}

/**
 * A saved design, made by [[Export.toJson]] and loaded by [[Pikaso.load]]
 */
export declare interface JsonData {
  /**
   * The version of the format. A JSON of v3 does not have it
   */
  version?: number
  /**
   * The embedded images. An entry is a data url, or the url that replaces it
   */
  images?: string[]
  /**
   * The stage with the size of the board
   */
  stage: {
    /**
     * The attributes, such as `width` and `height`
     */
    attrs: UnknownObject
    /**
     * The class of the Konva node
     */
    className: string
  }
  /**
   * The layer of the shapes
   */
  layer: {
    /**
     * The attributes
     */
    attrs: UnknownObject
    /**
     * The class of the Konva node
     */
    className: string
  }
  /**
   * The image and the color behind the shapes
   */
  background: {
    /**
     * The background image
     */
    image: JsonBackgroundNode
    /**
     * The color above the image
     */
    overlay: JsonBackgroundNode
  }
  /**
   * The shapes of the board without the deleted ones
   */
  shapes: JsonShape[]
}

/**
 * The options of [[Export.toImage]], such as `mimeType` and `pixelRatio`
 */
export declare type ExportImageConfig = Parameters<Konva.Stage['toDataURL']>[0]

/**
 * The options of [[Export.toBlob]]
 */
export type ExportBlobConfig = Omit<NonNullable<ExportImageConfig>, 'callback'>
