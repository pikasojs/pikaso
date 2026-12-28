import Konva from 'konva'

import { Settings } from './types'

/**
 * The default options of the handles
 */
export const defaultTransformerSettings: Partial<Konva.TransformerConfig> = {
  borderDash: [15, 10],
  borderStroke: '#fff',
  borderStrokeWidth: 3,
  anchorSize: 15,
  anchorFill: '#fff',
  anchorStroke: '#fff',
  anchorStrokeWidth: 1,
  anchorCornerRadius: 30
}

/**
 * The default settings of the editor
 */
export const defaultSettings: Omit<Settings, 'container' | 'width' | 'height'> =
  {
    disableCanvasContextMenu: true,
    containerClassName: 'pikaso',
    transformer: defaultTransformerSettings,
    snapToGrid: null,
    image: {
      crossOrigin: 'anonymous'
    },
    cropper: {
      circular: false,
      fixed: false,
      keepRatio: true,
      aspectRatio: 1,
      minWidth: 100,
      minHeight: 100,
      marginRatio: 1.1,
      overlay: {
        color: '#262626',
        opacity: 0.5
      },
      guides: {
        show: true,
        count: 3,
        color: '#fff',
        width: 1,
        dash: [15, 10]
      }
    },
    drawing: {
      autoSelect: false,
      keyboard: {
        cancelOnEscape: true
      }
    },
    selection: {
      interactive: true,
      keyboard: {
        enabled: true,
        movingSpaces: 5,
        map: {
          delete: ['Backspace', 'Delete'],
          moveLeft: ['ArrowLeft'],
          moveRight: ['ArrowRight'],
          moveUp: ['ArrowUp'],
          moveDown: ['ArrowDown'],
          deselect: ['Escape']
        }
      },
      transformer: {
        borderDash: [],
        borderStroke: '#1a73f0',
        borderStrokeWidth: 1.5,
        anchorSize: 12,
        anchorFill: '#fff',
        anchorStrokeWidth: 1.5,
        anchorCornerRadius: 30,
        rotateLineVisible: false,
        rotateAnchorOffset: 26,
        rotateAnchorCursor: 'grab'
      },
      zone: {
        strokeWidth: 1
      }
    },
    text: {
      editable: true
    },
    history: {
      limit: 100,
      keyboard: {
        enabled: true
      }
    },
    measurement: null
  }
