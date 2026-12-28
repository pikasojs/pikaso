---
name: pikaso
description: Use when building or changing anything with Pikaso (npm package `pikaso`) or when an app needs a canvas design editor - photo editor, crop, filters, poster, card or social post maker, layers panel, templates filled with data, images generated in Node - and when upgrading from Pikaso 3 to 4.
license: MIT
---

# Pikaso

Pikaso puts a design editor on a canvas: text, photos, shapes, selection, crop, filters, undo, JSON and export. It has no buttons or panels. Those are the part you build.

This is about version 4. Older code from memory is often version 3, so check it against the guides below.

```sh
npm install pikaso konva
```

## Start here

| The task                                     | Do this                                                                                                                                                                                                                                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A new editor with a toolbar and layers       | Copy the files of `assets/editor` into the app and change them. They run as they are with Vite and TypeScript                                                                                                                                                                                  |
| A photo editor                               | The photo is the board: `await editor.loadFromFile(file)`, then `editor.history.clear()`. Filters go on `editor.board.background.image`, and a new photo keeps those of the one before. Read [cropping](https://pikaso.app/docs/cropping.md) and [filters](https://pikaso.app/docs/filters.md) |
| The same in React, Vue or Svelte             | Read [frameworks](https://pikaso.app/docs/frameworks.md), use `assets/editor/editor.ts` as the example for the logic                                                                                                                                                                           |
| Add Pikaso to a page that has its own design | Follow the design of the page. Take only the parts that you need from `editor.ts`                                                                                                                                                                                                              |
| A form that fills a template                 | Read [templates](https://pikaso.app/docs/templates.md). `fillTemplate()` rejects if a text doesn't fit its box, so show a message                                                                                                                                                              |
| An image or a template without a page        | Read [Node](https://pikaso.app/docs/node.md): `npm install canvas`, `new Pikaso({ width, height })`                                                                                                                                                                                            |
| Upgrade from version 3                       | Read [upgrade](https://pikaso.app/docs/upgrade.md) and check each row of its tables                                                                                                                                                                                                            |

## The basics

```ts
import Pikaso from 'pikaso'

const container = document.getElementById('board') as HTMLDivElement
const editor = new Pikaso({ container, width: 1080, height: 1350 })

editor.board.background.fill('#ffffff')

const title = editor.shapes.text.insert({
  id: 'title',
  text: 'Open house',
  x: 80,
  y: 80,
  width: 920,
  height: 200,
  maxFontSize: 160,
  fontFamily: 'Gabarito',
  fill: '#1b1b21'
})

await editor.shapes.image.insert('/house.jpg', { id: 'photo', x: 80, y: 320 })

title.update({ fill: '#1a73f0' })
editor.undo()

const json = editor.export.toJson()
const blob = await editor.export.toBlob({ pixelRatio: 2 })

await editor.load(json)
```

- The container needs a width and a height in CSS. If the height comes from `aspect-ratio`, add `overflow: hidden`, or the board stretches it. `width` and `height` in the settings are the size of the design.
- Call `editor.rescale()` when the container changes its size, in a `ResizeObserver`. Then all of the design is visible. Version 4.0.0 also needs it after `load()` and `reset()`.
- Change shapes with their methods (`update`, `rotate`, `delete`, `updateTag`), not with `shape.node.setAttrs()`. Only the methods make a step for undo.
- Wrap changes that belong together: `editor.history.create(shapes.map(({ node }) => node), () => { … })`. For a slider or a color input, use `history.begin(shape.node)` and `history.end()`.
- Redraw your panels on `selection:change`, `history:create`, `history:undo`, `history:redo` and `history:reset`. The board holds the design, not the state of your app.

## Traps

| What goes wrong                                    | Do this                                                                                                                                                                                                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node.getAttr('fill')` is a type error             | `shape.node.attrs.fill`, or check the class first: `shape instanceof TextModel`                                                                                                                                                             |
| The color of a label doesn't change                | The color is on its box: `label.updateTag({ fill })`. Its text: `label.updateText({ fill })`                                                                                                                                                |
| A layers panel has the wrong order                 | Neither `board.shapes` nor the JSON is in the order of the layers. Sort by `shape.node.zIndex()`                                                                                                                                            |
| Deleted shapes are in a list                       | `board.shapes` keeps them for undo. Filter with `!shape.isDeleted`. `board.activeShapes` leaves out the hidden ones too                                                                                                                     |
| Listeners or `editor.board` are old after `load()` | `load()` and `reset()` make a new board. Read `editor.board` each time, and add listeners on `board.stage` again. Those of `editor.on()` stay                                                                                               |
| Saving fails with an uploaded photo                | It is inside the JSON, which is too large for `localStorage`. Use IndexedDB, or upload the file and save its URL                                                                                                                            |
| A headline breaks into two lines                   | Give it `width`, `height` and `maxFontSize`. The letters get smaller until it fits                                                                                                                                                          |
| An inserted photo is stretched                     | `width` and `height` don't keep its proportions. To fill a frame, insert it with the frame and call `await image.setImage(url)`, which cuts off what doesn't fit                                                                            |
| The font is wrong in a design or an export         | The JSON has only its name. The page needs the font in its CSS, and Node needs `registerFont()` of `canvas` before the design is loaded                                                                                                     |
| A JPEG is black, a PNG is transparent              | Fill the board: `editor.board.background.fill('#ffffff')`                                                                                                                                                                                   |
| A cropped board isn't exported in the real size    | The board keeps about its old size. Take the pixels of the photo: `const { node } = editor.board.background.image`, then `pixelRatio: node.cropWidth() ? node.cropWidth() / node.width() : 1`                                               |
| The crop handles are tiny on a large photo         | They are measured in pixels of the board. Pass `cropper.start({ transformer: { anchorSize: 14 * scale, borderStrokeWidth: 2 * scale } })`, where `scale` is `stage.width() / stage.content.getBoundingClientRect().width` of `editor.board` |
| A CSS filter gets stronger with each change        | `{ css: 'sepia(0.6)' }` doesn't replace `{ css: 'sepia(0.2)' }`. Remove the old one first, both in one `history.create()`                                                                                                                   |
| Escape removes the typed text                      | That is how it cancels. A click outside keeps the text                                                                                                                                                                                      |
| The server fails with a missing `canvas`           | A page needs Pikaso only in the browser: `await import('pikaso')` in an effect. Call `destroy()` in its cleanup                                                                                                                             |

## Look at the result

Check what people will see, not only that it builds.

An editor: open it in a browser. Add, select, edit, undo, reload and export once.

A design: draw it as a PNG and look at it. In Node, with `npm install canvas`:

```ts
import { writeFile } from 'node:fs/promises'

import { registerFont } from 'canvas'
import Pikaso from 'pikaso'

registerFont('fonts/Gabarito-Bold.ttf', { family: 'Gabarito', weight: 'bold' })

const editor = new Pikaso({ width: 1080, height: 1350 })

await editor.load(json, { resolveImage: url => `./public${url}` })

const blob = await editor.export.toBlob()

await writeFile('preview.png', Buffer.from(await blob.arrayBuffer()))
```

A good design has one headline that is much larger than the rest, two or three colors, the same distance to all edges, and real fonts instead of Arial.

## Guides

Each page as Markdown. Read the one for your task instead of guessing an option:

- Editor: [quick start](https://pikaso.app/docs/quick-start.md), [settings](https://pikaso.app/docs/settings.md), [selection and keyboard](https://pikaso.app/docs/selection.md), [undo](https://pikaso.app/docs/undo.md), [layers](https://pikaso.app/docs/layers.md), [zoom](https://pikaso.app/docs/zoom.md), [snapping](https://pikaso.app/docs/snapping.md), [events](https://pikaso.app/docs/events.md)
- Photos: [images](https://pikaso.app/docs/images.md), [cropping](https://pikaso.app/docs/cropping.md), [filters](https://pikaso.app/docs/filters.md), [board and background](https://pikaso.app/docs/board.md)
- Content: [text](https://pikaso.app/docs/text.md), [labels](https://pikaso.app/docs/labels.md), [shapes](https://pikaso.app/docs/shapes.md), [groups](https://pikaso.app/docs/groups.md), [drawing](https://pikaso.app/docs/drawing.md)
- Data: [save and load](https://pikaso.app/docs/json.md), [templates](https://pikaso.app/docs/templates.md), [export](https://pikaso.app/docs/export.md), [Node](https://pikaso.app/docs/node.md)
- Everything else: https://pikaso.app/llms.txt
