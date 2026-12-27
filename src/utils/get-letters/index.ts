/**
 * A flag, or a letter with its accents. The code points of an emoji belong
 * together too
 */
export const LETTERS =
  /\p{RI}\p{RI}|\P{M}(?:\p{M}|\p{Emoji_Modifier}|\uFE0F|\u200D\P{M})*|\p{M}+/gu

/**
 * Splits a text into the letters that a person sees
 *
 * @param text The text
 */
export function getLetters(text: string): string[] {
  return text.match(LETTERS) ?? []
}
