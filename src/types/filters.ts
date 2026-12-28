/**
 * A filter with its options. The options that are left out have the default of
 * Konva
 */
export declare type Filters = (
  | {
      name: 'Blur'
      options?: Partial<{
        /**
         * The radius in pixels
         */
        blurRadius: number
      }>
    }
  | {
      name: 'Contrast'
      options?: Partial<{
        /**
         * The change between `-100` and `100`
         */
        contrast: number
      }>
    }
  | {
      name: 'Brighten'
      options?: Partial<{
        /**
         * The light to add, between `-1` and `1`
         */
        brightness: number
      }>
    }
  | {
      name: 'Brightness'
      options?: Partial<{
        /**
         * Multiplies the colors like the CSS filter. `1` does not change them
         */
        brightness: number
      }>
    }
  | {
      name: 'Threshold'
      options?: Partial<{
        /**
         * The level between `0` and `1` that separates black and white
         */
        threshold: number
      }>
    }
  | {
      name: 'Solarize'
      options?: Partial<{
        /**
         * Konva does not use it. The level is always in the middle
         */
        threshold: number
      }>
    }
  | {
      name: 'Mask'
      options?: Partial<{
        /**
         * How far a color can be from the one of the corners to be hidden,
         * between `0` and `255`
         */
        threshold: number
      }>
    }
  | {
      name: 'Emboss'
      options?: Partial<{
        /**
         * The depth between `0` and `1`
         */
        embossStrength: number
        /**
         * The light of the flat parts between `0` and `1`
         */
        embossWhiteLevel: number
        /**
         * Whether the image keeps its colors
         */
        embossBlend: boolean
        /**
         * The direction of the relief
         */
        embossDirection:
          | 'top-left'
          | 'top'
          | 'top-right'
          | 'right'
          | 'bottom-right'
          | 'bottom-left'
          | 'bottom'
          | 'left'
      }>
    }
  | {
      name: 'Enhance'
      options?: Partial<{
        /**
         * The strength of the colors between `-1` and `1`
         */
        enhance: number
      }>
    }
  | {
      name: 'HSL'
      options?: Partial<{
        /**
         * The light to add, between `-1` and `1`
         */
        luminance: number
      }>
    }
  | {
      name: 'HSV'
      options?: Partial<{
        /**
         * The light of the colors. `1` doubles it and `-1` halves it
         */
        value: number
      }>
    }
  | {
      name: 'Noise'
      options?: Partial<{
        /**
         * The strength between `0` and `1`
         */
        noise: number
      }>
    }
  | {
      name: 'Pixelate'
      options?: Partial<{
        /**
         * The size of the blocks in pixels
         */
        pixelSize: number
      }>
    }
  | {
      name: 'Posterize'
      options?: Partial<{
        /**
         * The number of colors between `0` and `1`. A lower value has fewer
         * colors
         */
        levels: number
      }>
    }
  | {
      name: 'RGB'
      options?: Partial<{
        /**
         * The red between `0` and `255`
         */
        red: number
        /**
         * The green between `0` and `255`
         */
        green: number
        /**
         * The blue between `0` and `255`
         */
        blue: number
      }>
    }
  | {
      name: 'RGBA'
      options?: Partial<{
        /**
         * The strength of the color between `0` and `1`
         */
        alpha: number
        /**
         * The red between `0` and `255`
         */
        red: number
        /**
         * The green between `0` and `255`
         */
        green: number
        /**
         * The blue between `0` and `255`
         */
        blue: number
      }>
    }
  | {
      name: 'Kaleidoscope'
      options?: Partial<{
        /**
         * The number of steps. Each one doubles the repeated parts
         */
        kaleidoscopePower: number
        /**
         * The angle of the repeated part in degrees
         */
        kaleidoscopeAngle: number
      }>
    }
  | {
      name: 'Grayscale'
      options?: {}
    }
  | {
      name: 'Invert'
      options?: {}
    }
  | {
      name: 'Sepia'
      options?: {}
    }
  | {
      /**
       * Changes the pixels of the shape in place
       */
      customFn: (imageData: ImageData) => void
    }
  | {
      /**
       * The CSS filter, such as `blur(20px)`. It is faster than the other
       * filters in the browsers that support it
       *
       * `blur`, `brightness`, `contrast`, `grayscale`, `invert` and `sepia` work
       * everywhere. The other CSS filters do not work in Safari and NodeJs, or
       * together with the filters that are not CSS
       */
      css: string
    }
) & {
  /**
   * The space around the shape that the filter can draw on
   */
  padding?: number
}

/**
 * A filter to remove. The options do not matter
 */
export declare type FilterFunctions = Exclude<Filters, 'options'>
