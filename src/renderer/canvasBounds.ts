/** The part of the window the canvas fills, which shrinks when a terminal is open. */
export const canvasBounds = (): DOMRect =>
  document.querySelector('.react-flow')?.getBoundingClientRect() ??
  new DOMRect(0, 0, window.innerWidth, window.innerHeight)
