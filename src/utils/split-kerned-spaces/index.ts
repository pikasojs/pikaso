import { measureText } from '../measure-text'

/**
 * Cuts a text at the spaces that a browser places closer to their letters on a
 * page than on a canvas, such as the ones of "To A View" in Chrome
 *
 * @param text The text
 * @param font The CSS font
 * @returns The pieces of the text, a cut space is one of them
 */
export function splitKernedSpaces(text: string, font: string) {
  const kerned = [...text.matchAll(/ /g)].filter(({ index }) => {
    const letters = text.slice(Math.max(index - 1, 0), index + 2)

    return (
      measureText({ text: letters, font }) !==
      measureText({ text: letters, font, textRendering: 'optimizeLegibility' })
    )
  })
  const cuts = kerned.flatMap(({ index }) => [index, index + 1])

  return [0, ...cuts]
    .map((start, index) => text.slice(start, cuts[index]))
    .filter(piece => piece !== '')
}
