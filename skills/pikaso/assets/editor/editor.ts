import Pikaso, { ImageModel, LabelModel, LineModel, TextModel } from 'pikaso'

import type { JsonData, ShapeModel } from 'pikaso'

const SIZE = { width: 1080, height: 1350 }

const get = <T extends HTMLElement = HTMLButtonElement>(id: string) =>
  document.getElementById(id) as T

const status = get('status')
const color = get<HTMLInputElement>('color')
const container = get<HTMLDivElement>('board')
const editor = new Pikaso({ container, ...SIZE })

// shows the whole design, however large the window is
new ResizeObserver(() => editor.rescale()).observe(container)

const center = { x: SIZE.width / 2, y: SIZE.height / 2 }

get('add-text').addEventListener('click', () => {
  const text = editor.shapes.text.insert({
    text: 'Your text',
    x: center.x - 300,
    y: center.y - 50,
    width: 600,
    align: 'center',
    fontSize: 96,
    fontFamily: 'system-ui',
    fontStyle: 'bold',
    fill: '#1b1b21'
  })

  editor.selection.multi([text])
  text.startEditing()
})

get('add-box').addEventListener('click', () => {
  const box = editor.shapes.rect.insert({
    x: center.x - 180,
    y: center.y - 180,
    width: 360,
    height: 360,
    cornerRadius: 24,
    fill: '#ffb703'
  })

  editor.selection.multi([box])
})

get('add-circle').addEventListener('click', () => {
  const circle = editor.shapes.circle.insert({
    ...center,
    radius: 180,
    fill: '#fb5607'
  })

  editor.selection.multi([circle])
})

// a selected photo is replaced and keeps its frame
async function addPhoto(file?: File) {
  if (!file) {
    return
  }

  const [selected] = editor.selection.list

  try {
    if (selected instanceof ImageModel) {
      await selected.setImage(file)
    } else {
      editor.selection.multi([await editor.shapes.image.insert(file)])
    }
  } catch {
    status.textContent = 'This file is not a photo that can be shown'
  }
}

get<HTMLInputElement>('add-photo').addEventListener('change', event => {
  const input = event.target as HTMLInputElement

  addPhoto(input.files?.[0])
  input.value = ''
})

container.addEventListener('dragover', event => event.preventDefault())
container.addEventListener('drop', event => {
  event.preventDefault()
  addPhoto(event.dataTransfer?.files[0])
})

// a label has its color on its tag, a line on its stroke, and a photo has none
function getColor(shape: ShapeModel) {
  if (shape instanceof ImageModel || shape.type === 'group') {
    return null
  }

  const { attrs } = shape instanceof LabelModel ? shape.tagNode : shape.node

  return String((shape instanceof LineModel ? attrs.stroke : attrs.fill) ?? '')
}

function setColor(shape: ShapeModel, value: string) {
  if (shape instanceof LabelModel) {
    shape.updateTag({ fill: value })
  } else {
    shape.update(
      shape instanceof LineModel ? { stroke: value } : { fill: value }
    )
  }
}

// everything between begin() and end() is one step of the undo
let changing = false

color.addEventListener('input', () => {
  const [shape] = editor.selection.list

  if (!shape) {
    return
  }

  if (!changing) {
    changing = true
    editor.history.begin(shape.node)
  }

  setColor(shape, color.value)
})

color.addEventListener('change', () => {
  if (changing) {
    changing = false
    editor.history.end()
  }
})

get('duplicate').addEventListener('click', () => editor.selection.duplicate())
get('front').addEventListener('click', () => editor.selection.bringToFront())
get('delete').addEventListener('click', () => editor.selection.delete())

function createButton(text: string, name: string, onClick: () => void) {
  const button = document.createElement('button')

  button.textContent = text
  button.title = name
  button.ariaLabel = name
  button.addEventListener('click', onClick)

  return button
}

function createLayer(shape: ShapeModel) {
  const row = document.createElement('li')
  const off = shape.isInvisible
  const name =
    shape instanceof TextModel || shape instanceof LabelModel
      ? shape.textNode.text()
      : shape.node.id() || shape.type
  const select = createButton(name, `Select ${name}`, () =>
    editor.selection.multi([shape])
  )

  select.disabled = off
  row.classList.toggle('off', off)
  row.toggleAttribute('aria-current', editor.selection.list.includes(shape))
  row.append(
    select,
    createButton('↑', `Move ${name} up`, () => shape.bringForward()),
    createButton('↓', `Move ${name} down`, () => shape.sendBackward()),
    createButton(off ? '○' : '●', `${off ? 'Show' : 'Hide'} ${name}`, () =>
      off ? shape.show() : shape.hide()
    )
  )

  return row
}

function draw() {
  const [selected] = editor.selection.list
  const value = selected ? getColor(selected) : null

  get('selected').hidden = !selected
  get('color-row').hidden = value === null

  if (value?.startsWith('#')) {
    color.value = value
  }

  get('layers').replaceChildren(
    ...editor.board.shapes
      .filter(shape => !shape.isDeleted && !shape.hasGroup())
      .sort((one, other) => other.node.zIndex() - one.node.zIndex())
      .map(createLayer)
  )
}

editor.on('selection:change', draw)
editor.on(
  ['history:create', 'history:undo', 'history:redo', 'history:reset'],
  ({ data }) => {
    get('undo').disabled = !data.canUndo
    get('redo').disabled = !data.canRedo
    draw()
  }
)

get('undo').addEventListener('click', () => editor.undo())
get('redo').addEventListener('click', () => editor.redo())

// localStorage is too small: an uploaded photo is saved inside the JSON
async function openStore(mode: IDBTransactionMode) {
  const request = indexedDB.open('editor')

  request.onupgradeneeded = () => request.result.createObjectStore('designs')

  const database = await getResult(request)

  return database.transaction('designs', mode).objectStore('designs')
}

function getResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function save() {
  try {
    const store = await openStore('readwrite')

    await getResult(store.put(editor.export.toJson(), 'current'))
    status.textContent = 'Saved'
  } catch {
    status.textContent = 'Not saved'
  }
}

let timer: ReturnType<typeof setTimeout>

editor.on(['history:create', 'history:undo', 'history:redo'], () => {
  status.textContent = ''
  clearTimeout(timer)
  timer = setTimeout(save, 400)
})

get('download').addEventListener('click', async () => {
  const link = document.createElement('a')

  link.download = 'design.png'
  link.href = URL.createObjectURL(await editor.export.toBlob())
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
})

try {
  const store = await openStore('readonly')
  const design = await getResult<JsonData | undefined>(store.get('current'))

  if (design) {
    await editor.load(design)
    editor.rescale()
  }
} catch {
  status.textContent = 'The saved design could not be opened'
}

// without a color, the PNG is transparent and a JPEG is black
if (!editor.board.shapes.length) {
  editor.board.background.fill('#ffffff')
  editor.history.clear()
}

draw()
