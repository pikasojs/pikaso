import Konva from 'konva'

import { LabelConfig, Nullable, UnknownObject } from '.'

export interface JsonNode {
  attrs: UnknownObject
  filters?: string[]
}

export interface JsonBackgroundNode extends JsonNode {
  className: string
  /**
   * Represents whether the node is selectable. It is not by default
   */
  selectable?: boolean
  zIndex?: number
}

export interface JsonShape {
  /**
   * The name of the shape in `editor.shapes`, or `group`. It depends on the
   * `className` if it is left out
   */
  type?: string
  className: string
  /**
   * The attributes of the node. The `url` of an image and `fillPatternImage`
   * are urls, or positions in the `images` of the JSON
   */
  attrs: Record<string, any>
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

export declare interface JsonData {
  /**
   * The version of the format. A JSON of v3 does not have it
   */
  version?: number
  /**
   * The embedded images. An entry is a data url, or the url that replaces it
   */
  images?: string[]
  stage: {
    attrs: UnknownObject
    className: string
  }
  layer: {
    attrs: UnknownObject
    className: string
  }
  background: {
    image: JsonBackgroundNode
    overlay: JsonBackgroundNode
  }
  shapes: JsonShape[]
}

export declare type ExportImageConfig = Parameters<Konva.Stage['toDataURL']>[0]

export type ExportBlobConfig = Omit<NonNullable<ExportImageConfig>, 'callback'>
