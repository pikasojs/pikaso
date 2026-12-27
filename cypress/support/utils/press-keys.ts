const CODES: Record<string, number> = {
  Backspace: 8,
  Enter: 13,
  Escape: 27,
  ArrowLeft: 37,
  ArrowRight: 39
}

const MODIFIERS: Record<string, number> = { Alt: 1, Ctrl: 2, Meta: 4, Shift: 8 }

/**
 * Presses real keys, like a person at the keyboard. `cy.type` only sends the
 * events of the keys
 *
 * @param keys The list of the keys, such as `a`, `Enter` or `Ctrl+b`
 */
export function pressKeys(...keys: string[]) {
  return cy.wrap(null, { log: false }).then(async () => {
    for (const name of keys) {
      const parts = name.length > 1 ? name.split('+') : [name]
      const key = parts[parts.length - 1]
      const modifiers = parts
        .slice(0, -1)
        .reduce((sum, modifier) => sum + MODIFIERS[modifier], 0)
      const isTyped = modifiers === 0 || modifiers === MODIFIERS.Shift
      const text = key === 'Enter' ? '\r' : key
      const params = {
        key,
        modifiers,
        code: /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key,
        windowsVirtualKeyCode: CODES[key] ?? key.toUpperCase().charCodeAt(0)
      }

      await send({
        ...params,
        type: 'keyDown',
        text: isTyped && text.length === 1 ? text : undefined
      })
      await send({ ...params, type: 'keyUp' })
    }
  })
}

function send(params: object) {
  return Cypress.automation('remote:debugger:protocol', {
    command: 'Input.dispatchKeyEvent',
    params
  })
}
