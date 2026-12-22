/** While someone is typing, shortcuts belong to the text and not the board. */
export const isTyping = (): boolean =>
  document.activeElement instanceof HTMLTextAreaElement ||
  (document.activeElement instanceof HTMLInputElement && document.activeElement.type !== 'checkbox')
