export declare type Filters = (
  | {
      name: 'Blur'
      options?: Partial<{
        blurRadius: number
      }>
    }
  | {
      name: 'Contrast'
      options?: Partial<{
        contrast: number
      }>
    }
  | {
      name: 'Brighten'
      options?: Partial<{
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
        threshold: number
      }>
    }
  | {
      name: 'Mask'
      options?: Partial<{
        threshold: number
      }>
    }
  | {
      name: 'Emboss'
      options?: Partial<{
        embossStrength: number
        embossWhiteLevel: number
        embossBlend: boolean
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
        enhance: number
      }>
    }
  | {
      name: 'HSL'
      options?: Partial<{
        luminance: number
      }>
    }
  | {
      name: 'HSV'
      options?: Partial<{
        value: number
      }>
    }
  | {
      name: 'Noise'
      options?: Partial<{
        noise: number
      }>
    }
  | {
      name: 'Pixelate'
      options?: Partial<{
        pixelSize: number
      }>
    }
  | {
      name: 'Posterize'
      options?: Partial<{
        levels: number
      }>
    }
  | {
      name: 'RGB'
      options?: Partial<{
        red: number
        green: number
        blue: number
      }>
    }
  | {
      name: 'RGBA'
      options?: Partial<{
        alpha: number
        red: number
        green: number
        blue: number
      }>
    }
  | {
      name: 'Kaleidoscope'
      options?: Partial<{
        kaleidoscopePower: number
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

export declare type FilterFunctions = Exclude<Filters, 'options'>
