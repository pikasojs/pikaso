/**
 * A value that can be `null`
 */
export type Nullable<T> = T | null

/**
 * An object whose keys are not known
 */
export interface UnknownObject {
  [key: string]: boolean | number | string | object | null | undefined
}

/**
 * A size in pixels
 */
export declare interface Dimensions {
  width: number
  height: number
}

/**
 * A position in pixels
 */
export declare interface Point {
  x: number
  y: number
}
