

<div align="center">
  <img src="https://user-images.githubusercontent.com/334716/158897748-f5cd569b-64b6-4551-be30-2d020b9efbde.svg" />
  
  <h3>Pikaso</h3>
  <p>Seamless, Fully-typed and Fully-tested HTML5 Canvas Library</p>
  <a href="https://pikaso.app"><strong>Learn more »</strong></a>
  <br />
  <br />
  
  <a href="https://pikaso.app">Website</a> ·
  <a href="https://pikaso.app/api/classes/Pikaso.html">API Documentation</a> ·
  <a href="https://github.com/pikasojs/pikaso/issues">Issues</a> . 
  <a href="https://github.com/pikasojs/pikaso/discussions">Discussion</a>
  
  <br />
  <br />
  
  ![Language](https://badgen.net/badge/icon/typescript?icon=typescript&label=Language)
  ![Test, Build and Publish](https://github.com/pikasojs/pikaso/workflows/Test/Build/Publish/badge.svg)
  ![npm](https://badgen.net/npm/v/pikaso)
  ![bundle](https://badgen.net/bundlephobia/minzip/pikaso)
  [![quality](https://app.codacy.com/project/badge/Grade/f16b7c57dbbd4cdfa02b05f5ca04750a)](https://www.codacy.com/gh/pikasojs/pikaso/dashboard)
  [![coverage](https://app.codacy.com/project/badge/Coverage/f16b7c57dbbd4cdfa02b05f5ca04750a)](https://www.codacy.com/gh/pikasojs/pikaso/dashboard) 
  <br />
  <br />
</div>



![2](https://user-images.githubusercontent.com/334716/158895397-e23b5d01-fd63-4db4-8f5d-174d9ddcac33.gif)

## Install   

#### NPM

Pikaso provides both ES module and CommonJS bundles, which is easy to use with the popular bundlers.
[Konva](https://konvajs.org) is a peer dependency and needs to be installed next to it

```sh
npm install pikaso konva
```

#### Yarn
```sh
yarn add pikaso konva
```


#### <script> tag

Pikaso also supports UMD loading. This bundle includes Konva

```html
<script src="https://cdn.jsdelivr.net/npm/pikaso@latest/umd/pikaso.min.js"></script>
```


## Getting Started

```js
import Pikaso from 'pikaso'

const editor = new Pikaso({
  container: document.getElementById('<YOUR_DIV_ID>'),
})
```

Call `editor.destroy()` when the editor is not needed anymore. It removes the canvas and all of the listeners.

## Recipes

#### Zoom and pan

The zoom only changes the view. It is not part of the history, the exported image and the exported JSON.

```js
editor.zoom.to(2)
editor.zoom.pan({ x: 50, y: 0 })
editor.zoom.fit(editor.selection.list)
editor.zoom.reset()

editor.on('board:zoom', ({ data }) => console.log(data.scale))
```

Zoom with the mouse wheel around the pointer:

```js
const { stage } = editor.board

stage.on('wheel', e => {
  e.evt.preventDefault()

  editor.zoom.by(e.evt.deltaY > 0 ? 0.9 : 1.1, stage.getPointerPosition())
})
```

Zooming is paused while the board is being cropped. The stage belongs to the board, so add the `wheel` listener again after `editor.load()` and `editor.reset()`.

#### Crop an image

The original image is kept, so the hidden parts can be brought back later.

```js
const image = await editor.shapes.image.insert('<IMAGE_URL>')

// crop to an area of the image
image.crop({ x: 20, y: 20, width: 200, height: 100 })

// let the user crop the image after a double click
image.node.on('dblclick', () => image.startCropping())
```

It stops when the image is deselected or by calling `image.stopCropping()`.

#### Duplicate shapes

```js
const copy = shape.duplicate()

editor.selection.duplicate()
```

#### Change the order of shapes

```js
shape.bringToFront()
shape.sendToBack()

// one step at a time
shape.bringForward()
shape.sendBackward()

editor.selection.bringToFront()
```

Several shapes keep their own order and are one step of the history. The shapes of a group change their order in the group, and the background image always stays at the back.

#### Clip shapes

A group can hide everything outside of an area:

```js
const { container } = editor.board.groups.attach([image], 'frame')

container.update({ clip: { x: 50, y: 50, width: 300, height: 200 } })
```

The selection box still surrounds the whole group, including the hidden parts.

#### Space around filters

Filters such as `Blur` are cut at the edges of the shape unless they have some space:

```js
shape.addFilter({ name: 'Blur', options: { blurRadius: 20 }, padding: 20 })
```

#### CSS filters

CSS filters are faster than the other filters, except in Safari:

```js
shape.addFilter({ css: 'blur(20px)' })
shape.removeFilter({ css: 'blur(20px)' })
```

`blur`, `brightness`, `contrast`, `grayscale`, `invert` and `sepia` work everywhere. The other CSS filters do not work in Safari and NodeJs, or together with the filters that are not CSS.

#### Listen to events

`on()` returns a function that unsubscribes again. TypeScript knows the content of each event by its name.

```ts
const unsubscribe = editor.on('selection:change', ({ shapes }) => {
  console.log(shapes.length)
})

unsubscribe()

editor.on('*', event => {
  if (event.name === 'group:create') {
    console.log(event.data.groupName)
  }
})
```

A listener that is written on its own gets its type from `ListenerCallback`:

```ts
import type { ListenerCallback } from 'pikaso'

const onZoom: ListenerCallback<'board:zoom'> = ({ data }) => {
  console.log(data.scale)
}

editor.on('board:zoom', onZoom)
```

#### Drag events

```js
editor.on(['shape:dragstart', 'shape:dragmove', 'shape:dragend'], e => {
  console.log(e.name, e.shapes)
})
```

#### Find a shape

`name` does not need to be unique, and shapes do not have a default name. Use `id` to identify a shape:

```js
editor.shapes.rect.insert({ id: 'cover', width: 200, height: 100 })

const cover = editor.board.find('cover')
```

#### Look of the selection

One color changes the border, the handles, the outlines and the selection zone. The sizes are pixels of the screen, so the handles look the same on a board of any size.

```ts
const editor = new Pikaso({
  container: document.getElementById('<YOUR_DIV_ID>'),
  selection: {
    transformer: {
      borderStroke: '#e5484d',
      anchorSize: 14
    }
  }
})
```

The opposite corner stays in its place while a shape is resized. Hold Alt to resize it from its center, or set `centeredScaling: true` to always do that. The corners keep the proportions of images, of groups with an image, and of several selected shapes.

All options of [Konva.Transformer](https://konvajs.org/api/Konva.Transformer.html) work here, also `anchorStyleFunc` for a completely different look.

#### Edit a text on the board

A double click or a double tap edits a text or a label in its place. A click outside of it saves the text as one step of the history, and Escape brings back the old text. An emptied text is deleted.

```js
label.startEditing() // the same as a double click
label.stopEditing()

editor.on(['text:editstart', 'text:editend'], ({ name, shapes }) => {
  console.log(name, shapes)
})
```

`text:update-text` and `label:update-text` tell you about a changed text or a changed style. If your app has its own text editor, turn this one off:

```js
new Pikaso({
  container: document.getElementById('<YOUR_DIV_ID>'),
  text: { editable: false }
})
```

These shortcuts work while a text is edited, with Ctrl instead of Cmd on Windows and Linux:

| Shortcut | Action |
| --- | --- |
| Cmd+B, Cmd+I, Cmd+U | Bold, italic or underline for the selected letters, or for the next ones if nothing is selected |
| Cmd+Shift+X | Strikethrough |
| Cmd+Z, Cmd+Shift+Z | Undo and redo inside of the edit |

Pasted text gets the style at the cursor.

A text with a fixed `height`, or with a `width` and `wrap: 'none'`, shows only the part that fits, also while it is edited. Use `maxFontSize` to fit all of it.

#### Resize a text

The handles on the sides of a text or a label change its `width`, so the text wraps. The corners change its `fontSize`, and the padding, borders and shadows follow in proportion. `fontSize()` is always the size on the screen.

To stretch a text like a picture instead, turn `keepScale` off. If the text is already selected, `reselect()` updates its handles:

```js
text.config.keepScale = false
editor.selection.reselect()
```

If several shapes are selected, the board shows the handles that all of them have. A text has only its corners then.

#### Style a part of a text

A part of a text or a label can have its own weight, slant, lines and color. The positions are the ones of the letters in `text()`:

```js
label.toggleStyle('bold', { start: 0, end: 10 })
label.updateStyle({ fill: '#c00' }, { start: 11, end: 17 })
```

`toggleStyle()` knows `bold`, `italic`, `underline` and `strikethrough`, and removes a style that the whole part already has. Without a range, both methods change the whole text. The parts can also be inserted with the text:

```js
editor.shapes.text.insert({
  text: 'Open house Sunday',
  fontSize: 40,
  styles: [{ start: 0, end: 10, fontStyle: 'bold' }]
})
```

`updateText()` of a label, `update()` of a text and `fillTemplate()` remove the parts if they change the text, unless they get new `styles`. A bold or an italic part needs the bold or the italic file of its font.

While a text is edited, both methods change the selected letters without a range, so you can build your own buttons. The event `text:select` tells which styles the selected letters have:

```js
const button = document.getElementById('bold')

// the editor closes if the button takes the focus
button.addEventListener('mousedown', e => e.preventDefault())
button.addEventListener('click', () => label.toggleStyle('bold'))

editor.on('text:select', ({ data }) => {
  // { bold, italic, underline, strikethrough, fill }
  button.classList.toggle('active', data.style.bold)
})
```

A color picker has to take the focus, which saves and closes the edit. Remember `data.range` of the last event and pass it to `updateStyle()`.

#### Web fonts

A text can be inserted before its font is loaded. It is measured, fitted and drawn again when the font arrives, which is not a step of the history. The page has to know the font before the text is inserted, by its CSS or `document.fonts.add()`. Browsers do not tell when a font is added later, so the text would keep its wrong size.

#### Fit a text into its box

`maxFontSize` turns on fitting. The font size follows every change of the text and its box, and no word is broken:

```js
editor.shapes.text.insert({
  text: 'Just listed in the heart of Austin',
  width: 400,
  height: 200,
  maxFontSize: 90,
  minFontSize: 30 // half of maxFontSize by default
})
```

A text that has only a `width` stays on its own lines. The `text` of a label has the same options.

#### Replace an image

The new image covers the frame of the old one from its center. The position, rotation, corners and filters stay:

```js
await image.setImage('<IMAGE_URL>') // or a File
```

#### Fill a template

Load a design and fill its texts, labels and images by their `id`:

```js
await editor.load(json)

await editor.fillTemplate({
  headline: 'Just listed',
  price: '$1,250,000',
  photo: '<IMAGE_URL>' // or a File
})
```

It waits for the images and fonts, and is one step of the history. It rejects and changes nothing if an `id` is unknown or used twice, an image or a font cannot be loaded, or a text does not fit its box. If the values come from users, check the URLs before.

In NodeJs, register the fonts first. Files are only supported in the browser.

#### Save and load

```js
const json = editor.export.toJson()

await editor.load(json)
```

The current board stays until the images and fonts are loaded. If something is wrong, `load()` rejects and nothing changes:

```js
try {
  await editor.load(json)
} catch (error) {
  console.log(error.message) // The image could not be loaded: https://…
}
```

`load()` creates a new board, so read `editor.board` and `editor.selection` again after it.

Check or change the URL of the images before they are requested. The exported JSON keeps the original URL:

```js
await editor.load(json, {
  resolveImage: url => `https://cdn.example.com/${url}`
})
```

In NodeJs, local images need `resolveImage`. If users can edit the JSON, use it to allow only the URLs that you trust.

The JSON of v3 still works. Since v4:

- Images without a URL, such as files, canvases and `blob:` URLs, are embedded once in `images`, and the `url` of a shape is the position in that list. An entry can be replaced with the URL of an uploaded image. A photo is smaller if its `File` is inserted instead of a `blob:` URL.
- The `type` of a custom shape has to be the name that it is registered with, and its `insert()` has to return the shape. `load()` rejects a shape that is not registered.
- Functions are not saved, such as custom filters and the `boundBoxFunc` of a label's transformer.

#### Images of other domains

Images are requested with `crossOrigin: 'anonymous'`, so their server needs to allow it. To show images of a server that does not allow it, set it to `null`. The browser does not let a board with such an image be exported:

```js
new Pikaso({
  container: document.getElementById('<YOUR_DIV_ID>'),
  image: { crossOrigin: null }
})
```

#### Export an image

`toImage()` returns a data URL. `toBlob()` returns a `Blob`, which is smaller and can be uploaded directly. Both have the same options and work in NodeJs:

```js
const blob = await editor.export.toBlob({
  mimeType: 'image/jpeg',
  quality: 0.9,
  pixelRatio: 2
})

await fetch('<UPLOAD_URL>', { method: 'POST', body: blob })
```

They throw an error if the image is too large. The limit depends on the browser, and is 32767 pixels for each side in NodeJs. A format that is not supported, such as WebP in Safari and NodeJs, becomes a PNG, so check `blob.type`.

#### Export to PDF

Pikaso does not create PDF files, but the exported image can be used with a library such as [jsPDF](https://github.com/parallax/jsPDF):

```js
const { width, height } = editor.board.stage.size()
const pdf = new jsPDF({
  orientation: width > height ? 'landscape' : 'portrait',
  unit: 'px',
  format: [width, height]
})

pdf.addImage(editor.export.toImage({ pixelRatio: 2 }), 'PNG', 0, 0, width, height)
pdf.save('board.pdf')
```

## React 
This is possible to directly import the library or reuse the official hook   
https://github.com/pikasojs/pikaso-react-hook

## NodeJs
Pikaso comes with support for NodeJs out of the box.   
Using Pikaso in a NodeJs environment is similar to using it in a browser.   

[https://pikaso.app/#/advanced/nodejs](https://pikaso.app/#/advanced/nodejs)

When a bundler puts Pikaso into the code of your server, like Next.js does, it takes the browser version. That one loads without `canvas`, but it can not draw there. To draw, install `canvas` and import the backend first:

```js
import 'konva/canvas-backend'
import { Pikaso } from 'pikaso'
```



## Features

- [Fully Typed](https://github.com/pikasojs/pikaso/tree/master/src/types)
- [Global Configurations](https://pikaso.app/#/getting-started/configuration)
- [Fully Customizable Cropping](https://pikaso.app/#/core/cropper)
- [Rotation and Transformation](https://pikaso.app/#/core/rotation)
- [Shape and FreeStyle Drawing](https://pikaso.app/#/core/drawing)
- [Built-in Shapes](https://pikaso.app/#/core/shapes)
- [Groups](https://pikaso.app/#/core/groups)
- [Interactive Text Editing](https://pikaso.app/#/core/label)
- [Customizable Shapes](https://pikaso.app/#/advanced/create-custom-shapes)
- [Image and SVG](https://pikaso.app/#/core/image)
- [Background Image](https://pikaso.app/#/core/background)
- [Event Management](https://pikaso.app/#/core/events)
- [State Management (Undo/Redo)](https://pikaso.app/#/core/history)
- [Flipping  ](https://pikaso.app/#/core/flip)
- [Zoom and Pan](#zoom-and-pan)
- [Layer Order](#change-the-order-of-shapes)
- [Image Cropping](#crop-an-image)
- [Interactive Selection Management](https://pikaso.app/#/core/selection)
- [Snap to Grid](https://pikaso.app/#/core/snap-grid)
- [Measurement Tag](https://pikaso.app/#/core/measurement-tag)
- [Export to PNG and JPEG](https://pikaso.app/#/core/import-export)
- [Import/Export JSON](https://pikaso.app/#/core/import-export)
- [Filters](https://pikaso.app/#/core/filters)
- [Custom Filters](https://pikaso.app/#/advanced/create-custom-filters)
- [NodeJs](https://pikaso.app/#/advanced/nodejs)

  
## Documentation
[Full Documentation](https://pikaso.app)
  
## API references
[Full API references](https://pikaso.app/api)
  
## Demos
[React Setup](https://codesandbox.io/s/pikaso-react-hook-example-i0uwg)   
[Vue 3 Setup](https://codesandbox.io/s/vue3-example-o3cig)   
[Svelte Setup](https://svelte.dev/repl/b3e372de4b404f67b70ce047623f0efc?version=3.46.4)    
[All Demos](https://pikaso.app)

  
### Pikaso vs. Konva
[Konva](https://konvajs.org/docs/index.html) is a great HTML5 Canvas TypeScript framework that extends the 2d context by enabling canvas interactivity for desktop and mobile applications.  

Pikaso is built on top of Konva to provide a couple of advanced features that Konva doesn't support out of the box.

| Library |  |
| - | - |
| HTML5 Canvas | Provides low level APIs to draw graphics |
| Konva | Provides Shapes, Dragging, Styling, Events, Transformation and Filters features to HTML5 canvas  |
| Pikaso | Adds a lot of Simplicity and provides Free style and Shape Drawing, Advanced Shapes and Groups, State Management (Undo/Redo/Reset), JSON Import/Export, Text Editing, Cropping, Rotation, Transformation, Event Manager, Snap to Grid, Advanced Transformation and Selection, Flipping, Background Image and Background Overlay management, Filter Management to Konva |


## Supporters
[![Stargazers repo roster for @pikasojs/pikaso](https://reporoster.com/stars/pikasojs/pikaso)](https://github.com/pikasojs/pikaso/stargazers)

  
## Contributing
See the [contributing guide](CONTRIBUTING.md).

## License
According to the terms of the [MIT license](LICENSE), Pikaso is freely distributable.

[![FOSSA Status][fossa-large-image]][fossa-large-url]
  
[fossa-large-image]: https://app.fossa.io/api/projects/git%2Bhttps%3A%2F%2Fgithub.com%2Fpikasojs%2Fpikaso.svg?type=large
[fossa-large-url]: https://app.fossa.io/projects/git%2Bhttps%3A%2F%2Fgithub.com%2Fpikasojs%2Fpikaso?ref=badge_large
