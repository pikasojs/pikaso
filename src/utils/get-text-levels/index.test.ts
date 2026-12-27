import { getTextLevels } from '.'

describe('getTextLevels', () => {
  const getLevels = (text: string, isRightToLeft: boolean) =>
    getTextLevels(text, isRightToLeft).map(({ start, end, level }) => [
      text.slice(start, end),
      level
    ])

  it.each<[string, [string, number][], [string, number][]]>([
    [
      'Open house.',
      [['Open house.', 0]],
      [
        ['Open house', 2],
        ['.', 1]
      ]
    ],
    [
      'سعر ٥٠٪',
      [
        ['سعر ', 1],
        ['٥٠', 2],
        ['٪', 0]
      ],
      [
        ['سعر ', 1],
        ['٥٠', 2],
        ['٪', 1]
      ]
    ],
    ['للبيع؟', [['للبيع؟', 1]], [['للبيع؟', 1]]],
    ['טוב (דירה)', [['טוב (דירה)', 1]], [['טוב (דירה)', 1]]],
    [
      'שלום (abc)',
      [
        ['שלום', 1],
        [' (abc)', 0]
      ],
      [
        ['שלום (', 1],
        ['abc', 2],
        [')', 1]
      ]
    ],
    [
      'السعر $25',
      [
        ['السعر $', 1],
        ['25', 2]
      ],
      [
        ['السعر $', 1],
        ['25', 2]
      ]
    ],
    ['שלום עולם', [['שלום עולם', 1]], [['שלום עולם', 1]]],
    [
      'שלום!',
      [
        ['שלום', 1],
        ['!', 0]
      ],
      [['שלום!', 1]]
    ],
    [
      'שלום Pikaso עולם',
      [
        ['שלום', 1],
        [' Pikaso ', 0],
        ['עולם', 1]
      ],
      [
        ['שלום ', 1],
        ['Pikaso', 2],
        [' עולם', 1]
      ]
    ],
    [
      'מחיר $2,500 שקל',
      [
        ['מחיר ', 1],
        ['$2,500', 2],
        [' שקל', 1]
      ],
      [
        ['מחיר ', 1],
        ['$2,500', 2],
        [' שקל', 1]
      ]
    ],
    [
      'Unit 12 שלום',
      [
        ['Unit 12 ', 0],
        ['שלום', 1]
      ],
      [
        ['Unit 12', 2],
        [' שלום', 1]
      ]
    ]
  ])('should return the levels of "%s"', (text, ltr, rtl) => {
    expect(getLevels(text, false)).toEqual(ltr)
    expect(getLevels(text, true)).toEqual(rtl)
  })

  it('should return no levels for an empty text', () => {
    expect(getTextLevels('', false)).toEqual([])
  })
})
