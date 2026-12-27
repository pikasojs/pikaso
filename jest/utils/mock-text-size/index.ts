/**
 * Makes each letter half as wide as the font size, because the canvas of jsdom
 * ignores the font. It has to be called before the first text is created
 */
export function mockTextSize() {
  CanvasRenderingContext2D.prototype.measureText = function (text) {
    const fontSize = parseFloat(this.font.match(/[\d.]+(?=px)/)?.[0] ?? '0')

    return { width: (text.length * fontSize) / 2 } as TextMetrics
  }
}
