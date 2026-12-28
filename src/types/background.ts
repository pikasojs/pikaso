/**
 * The options of a background image
 */
export declare interface BackgroundOptions {
  /**
   * How the image fits the board. `resize` is the default and gives the board
   * the size of the image. `cover` fills the board, `contain` shows the whole
   * image, `stretch` ignores its proportions and `auto` keeps its size
   */
  size: 'auto' | 'resize' | 'cover' | 'contain' | 'stretch'
  /**
   * The horizontal position of the image
   */
  x: number
  /**
   * The vertical position of the image
   */
  y: number
}
