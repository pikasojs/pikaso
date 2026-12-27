import { mergeOptions } from '.'

describe('Utils -> mergeOptions', () => {
  const defaults = {
    color: 'red',
    dash: [1, 2],
    guides: { count: 3, width: 1 }
  }

  it('should merge the nested options', () => {
    const options = mergeOptions<object>(defaults, { guides: { count: 5 } })

    expect(options).toEqual({ ...defaults, guides: { count: 5, width: 1 } })
  })

  it('should replace the lists', () => {
    const options = mergeOptions(defaults, { dash: [3] })

    expect(options.dash).toEqual([3])
  })
})
