import type { TextChange } from '../../types'

/**
 * Returns the part of a text that the user changed. The cursor is at the end of
 * the new letters, which tells apart letters that look the same
 *
 * @param before The old text
 * @param after The new text
 * @param cursor The position of the cursor in the new text, `0` if it does not
 * tell where the change is
 */
export function getTextChange({
  before,
  after,
  cursor
}: {
  before: string
  after: string
  cursor: number
}): TextChange {
  const length = Math.min(before.length, after.length)

  const ending = getSharedLength(
    before.split('').reverse(),
    after.split('').reverse(),
    Math.min(length, after.length - cursor)
  )
  const start = getSharedLength(
    before.split(''),
    after.split(''),
    length - ending
  )

  return {
    start,
    end: before.length - ending,
    text: after.slice(start, after.length - ending)
  }
}

/**
 * Returns how many letters are the same at the start of two texts
 *
 * @param first The letters of the first text
 * @param second The letters of the second text
 * @param length The most letters to compare
 */
function getSharedLength(first: string[], second: string[], length: number) {
  const index = first
    .slice(0, length)
    .findIndex((letter, position) => letter !== second[position])

  return index === -1 ? length : index
}
