import type { TextStep } from '../types'

import { TextSteps } from '.'

describe('TextSteps', () => {
  it('should undo and redo a step', () => {
    const steps = new TextSteps()
    const step = createStep('other', 'a', 'ab')
    steps.add(step)

    expect(steps.undo()).toEqual(step.before)
    expect(steps.undo()).toBeUndefined()
    expect(steps.redo()).toEqual(step.after)
    expect(steps.redo()).toBeUndefined()
  })

  it('should join typed letters', () => {
    const steps = new TextSteps()
    steps.add(createStep('typing', '', 'a'))
    steps.add(createStep('typing', 'a', 'ab'))

    expect(steps.undo()?.attributes.text).toBe('')
    expect(steps.redo()?.attributes.text).toBe('ab')
  })

  it('should keep the attributes that only one of the joined steps has', () => {
    const steps = new TextSteps()
    const first = createStep('typing', '', 'a')
    first.before.attributes.fill = 'black'
    first.after.attributes.fill = 'red'
    steps.add(first)
    steps.add(createStep('typing', 'a', 'ab'))

    expect(steps.undo()?.attributes).toEqual({ text: '', fill: 'black' })
    expect(steps.redo()?.attributes).toEqual({ text: 'ab', fill: 'red' })
  })

  it.each<[string, (steps: TextSteps) => void, TextStep['type']]>([
    ['another type', () => undefined, 'deleting'],
    ['a closed step', steps => steps.close(), 'typing'],
    [
      'a step after undo and redo',
      steps => {
        steps.undo()
        steps.redo()
      },
      'typing'
    ]
  ])('should not join %s', (_, act, type) => {
    const steps = new TextSteps()
    steps.add(createStep('typing', '', 'a'))
    act(steps)
    steps.add(createStep(type, 'a', 'ab'))

    expect(steps.undo()?.attributes.text).toBe('a')
  })

  it('should not join other steps', () => {
    const steps = new TextSteps()
    steps.add(createStep('other', '', 'a'))
    steps.add(createStep('other', 'a', 'ab'))

    expect(steps.undo()?.attributes.text).toBe('a')
  })

  it('should remove the steps after a new one', () => {
    const steps = new TextSteps()
    steps.add(createStep('other', '', 'a'))
    steps.add(createStep('other', 'a', 'ab'))
    steps.undo()
    steps.add(createStep('other', 'a', 'ac'))

    expect(steps.redo()).toBeUndefined()
    expect(steps.undo()?.attributes.text).toBe('a')
    expect(steps.undo()?.attributes.text).toBe('')
  })
})

function createStep(
  type: TextStep['type'],
  before: string,
  after: string
): TextStep {
  const getState = (text: string) => ({
    attributes: { text },
    range: { start: text.length, end: text.length }
  })

  return { type, before: getState(before), after: getState(after) }
}
