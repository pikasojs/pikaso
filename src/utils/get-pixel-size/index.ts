import Konva from 'konva'

/**
 * Returns the size of a pixel of the screen on the board. It is `1` if the
 * board is not on the screen
 *
 * @param stage The stage
 */
export function getPixelSize(stage: Konva.Stage) {
  // there is no element in NodeJs
  const width = stage.content?.getBoundingClientRect?.().width

  return width ? stage.width() / width : 1
}
