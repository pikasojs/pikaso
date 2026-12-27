import type { TextRange } from '../../types'

/**
 * The classes of characters that the Unicode Bidirectional Algorithm knows:
 * European and Arabic numbers, the signs next to and between numbers, Arabic
 * letters, other right-to-left letters and left-to-right letters
 */
const CLASSES =
  /(?:(?<en>[0-9\u06F0-\u06F9]+)|(?<an>[\u0600-\u0605\u0660-\u0669\u066B\u066C\u06DD]+)|(?<et>[\p{Sc}#%°‰\u066A]+)|(?<es>[+-])|(?<cs>[,.:/\u00A0\u060C])|(?<sign>[\u0606\u0607\u060E\u060F\u06DE\u06E9])|(?<al>[\u0608-\u07BF\u0860-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC\u{1EC70}-\u{1EFFF}])|(?<r>[\u0590-\u05FF\u07C0-\u085F\u200F\uFB1D-\uFB4F\u{10800}-\u{10FFF}\u{1E800}-\u{1EC6F}])|(?<l>[\p{L}\p{Nd}\u200E])|.)[\p{M}\u200C\u200D]*/gsu

/**
 * Matches the letters of the right-to-left scripts
 */
const RIGHT_TO_LEFT =
  /[\u0590-\u08FF\u200F\uFB1D-\uFDFF\uFE70-\uFEFC\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u

const BRACKETS = ['()', '[]', '{}']

type Direction = 'l' | 'r'

interface Run extends TextRange {
  text: string
  type: string
}

interface LevelRange extends TextRange {
  /**
   * The letters of a range with an odd level are read from right to left. A
   * range with a higher level is a part of the lower one around it
   */
  level: number
}

/**
 * Splits a line into ranges with one direction, the way the canvas does it
 *
 * @see https://unicode.org/reports/tr9
 * @param line The text of the line
 * @param isRightToLeft Whether the text is written from right to left
 */
export function getTextLevels(
  line: string,
  isRightToLeft: boolean
): LevelRange[] {
  if (!isRightToLeft && !RIGHT_TO_LEFT.test(line)) {
    return line ? [{ start: 0, end: line.length, level: 0 }] : []
  }

  const base = isRightToLeft ? 'r' : 'l'
  const left = isRightToLeft ? 2 : 0
  const runs = [...line.matchAll(CLASSES)].map<Run>(
    ({ 0: text, index, groups = {} }) => ({
      text,
      start: index,
      end: index + text.length,
      type: Object.keys(groups).find(name => groups[name] !== undefined) ?? ''
    })
  )

  setNumbers(runs, base)
  setBrackets(runs, base)

  return runs
    .map(({ start, end, type }, index) => {
      if (type === 'en' || type === 'an') {
        return { start, end, level: 2 }
      }

      const previous = getDirection(runs.slice(0, index + 1).reverse(), base)
      const next = getDirection(runs.slice(index), base)
      // a sign between two directions has the one of the line
      const direction = previous === next ? next : base

      return { start, end, level: direction === 'r' ? 1 : left }
    })
    .reduce<LevelRange[]>((ranges, range) => {
      const last = ranges[ranges.length - 1]

      if (last?.level === range.level) {
        last.end = range.end
        return ranges
      }

      return [...ranges, range]
    }, [])
}

/**
 * Finds the signs that belong to a number, and the numbers that belong to the
 * letters before them
 *
 * @param runs The runs of the line
 * @param base The direction of the line
 */
function setNumbers(runs: Run[], base: Direction) {
  let letters: string = base

  runs.forEach(run => {
    if (['l', 'r', 'al'].includes(run.type)) {
      letters = run.type
    }

    if (run.type === 'en' && letters === 'al') {
      run.type = 'an'
    }
  })

  runs.forEach((run, index) => {
    const previous = runs[index - 1]?.type
    const next = runs[index + 1]?.type

    if (
      previous === next &&
      ((next === 'en' && run.type === 'es') ||
        (['en', 'an'].includes(next) && run.type === 'cs'))
    ) {
      run.type = next
    }
  })

  runs.forEach((run, index) => {
    const isNextToNumber =
      runs[index - 1]?.type === 'en' || runs[index + 1]?.type === 'en'

    if (run.type === 'et' && isNextToNumber) {
      run.type = 'en'
    }
  })

  letters = base

  runs.forEach(run => {
    if (['l', 'r', 'al'].includes(run.type)) {
      letters = run.type
    }

    if (run.type === 'en' && letters === 'l') {
      run.type = 'l'
    }
  })
}

/**
 * Gives both brackets of a pair the same direction
 *
 * @param runs The runs of the line
 * @param base The direction of the line
 */
function setBrackets(runs: Run[], base: Direction) {
  const opened: number[] = []
  const pairs: [number, number][] = []

  runs.forEach(({ text }, index) => {
    if (BRACKETS.some(([open]) => open === text)) {
      opened.push(index)
    }

    const position = opened
      .map(start => BRACKETS.includes(`${runs[start].text}${text}`))
      .lastIndexOf(true)

    if (position !== -1) {
      pairs.push([opened[position], index])
      opened.splice(position)
    }
  })

  pairs
    .sort(([first], [second]) => first - second)
    .forEach(([start, end]) => {
      const directions = runs
        .slice(start + 1, end)
        .map(run => getDirection([run]))
        .filter(Boolean)

      if (directions.length === 0) {
        return
      }

      const before = getDirection(runs.slice(0, start).reverse(), base)
      const type = directions.includes(base) ? base : before

      runs[start].type = type
      runs[end].type = type
    })
}

/**
 * Returns the direction of the first run that has one. Numbers count as
 * right-to-left letters
 *
 * @param runs The runs
 * @param base The direction if no run has one
 */
function getDirection(runs: Run[], base: Direction): Direction
function getDirection(runs: Run[]): Direction | undefined
function getDirection(runs: Run[], base?: Direction) {
  const run = runs.find(({ type }) =>
    ['l', 'r', 'al', 'en', 'an'].includes(type)
  )

  if (!run) {
    return base
  }

  return run.type === 'l' ? 'l' : 'r'
}
