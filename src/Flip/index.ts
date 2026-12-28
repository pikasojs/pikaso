import { Board } from '../Board'
import { ShapeModel } from '../shape/ShapeModel'

/**
 * Flips the board or some of its shapes. It is available as `editor.flip`
 */
export class Flip {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Creates the flip
   *
   * @example
   * Flips everything in the board horizontally
   * ```ts
   * editor.flip.horizontal()
   * ```
   *
   * @example
   * Flips everything in the board vertically
   *```ts
   * editor.flip.vertical()
   * ```
   *
   * @example
   * Flips selected shapes horizontally
   * ```ts
   * editor.flip.horizontal(editor.selection.shapes)
   * ```
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    this.board = board
  }

  /**
   * Flips the given shapes horizontally, from left to right
   *
   * @param shapes List of the [[ShapeModel | Shapes]]. It is the whole board by
   * default
   */
  public horizontal(shapes?: ShapeModel[]) {
    const list = (
      shapes ?? [...this.board.activeShapes, this.board.background.image]
    ).filter(shape => !shape.hasGroup())

    const nodes = list.map(shape => shape.node)

    this.board.history.create(nodes, () => {
      nodes.forEach(node => {
        const relativeTo = node.getParent() ?? undefined
        const rect = node.getClientRect({ relativeTo })

        node.scaleX(node.scaleX() * -1)

        const newRect = node.getClientRect({ relativeTo })

        node.setAttrs({
          x: node.x() + (rect.x - newRect.x),
          y: node.y() + (rect.y - newRect.y)
        })
      })
    })

    this.board.events.emit('flip:x', {
      shapes: list
    })
  }

  /**
   * Flips the given shapes vertically, from top to bottom
   *
   * @param shapes List of the [[ShapeModel | Shapes]]. It is the whole board by
   * default
   */
  public vertical(shapes?: ShapeModel[]) {
    const list = (
      shapes ?? [...this.board.activeShapes, this.board.background.image]
    ).filter(shape => !shape.hasGroup())

    const nodes = list.map(shape => shape.node)

    this.board.history.create(nodes, () => {
      nodes.forEach(node => {
        const relativeTo = node.getParent() ?? undefined
        const rect = node.getClientRect({ relativeTo })

        node.scaleY(node.scaleY() * -1)

        const newRect = node.getClientRect({ relativeTo })

        node.setAttrs({
          x: node.x() + (rect.x - newRect.x),
          y: node.y() + (rect.y - newRect.y)
        })
      })
    })

    this.board.events.emit('flip:y', {
      shapes: list
    })
  }
}
