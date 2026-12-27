/**
 * Checks whether the user is typing in the given event target
 *
 * @param target The target of a keyboard event
 */
export function isEditableElement(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    target.closest('input, textarea, select, [contenteditable]') !== null
  )
}
