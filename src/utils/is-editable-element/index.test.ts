import { isEditableElement } from '.'

describe('Utils -> isEditableElement', () => {
  it('should accept the elements that the user types in', () => {
    const editable = document.createElement('div')
    editable.setAttribute('contenteditable', '')
    const child = document.createElement('b')
    editable.append(child)

    expect(isEditableElement(document.createElement('input'))).toBe(true)
    expect(isEditableElement(document.createElement('textarea'))).toBe(true)
    expect(isEditableElement(child)).toBe(true)
  })

  it('should reject other targets', () => {
    expect(isEditableElement(document.createElement('button'))).toBe(false)
    expect(isEditableElement(window)).toBe(false)
    expect(isEditableElement(null)).toBe(false)
  })
})
