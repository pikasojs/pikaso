import { createEditor } from '../../../jest/utils/create-editor'

import { getPixelSize } from '.'

describe('Utils -> getPixelSize', () => {
  it('should return the size of a pixel of the screen on the board', () => {
    const { stage } = createEditor().board

    jest
      .spyOn(stage.content, 'getBoundingClientRect')
      .mockReturnValue({ width: stage.width() / 4 } as DOMRect)

    expect(getPixelSize(stage)).toBe(4)
  })

  it('should return 1 if the board is not on the screen', () => {
    expect(getPixelSize(createEditor().board.stage)).toBe(1)
  })
})
