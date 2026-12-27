/**
 * Makes each letter half as wide as the font size, and a bold letter as wide as
 * the font size, because the canvas of jsdom ignores the font. It has to be
 * called before the first text is created
 */
export function mockTextSize() {
  CanvasRenderingContext2D.prototype.measureText = function (text) {
    const fontSize = parseFloat(this.font.match(/[\d.]+(?=px)/)?.[0] ?? '0')

    const ratio = this.font.includes('bold') ? 1 : 0.5

    return { width: text.length * fontSize * ratio } as TextMetrics
  }
}
