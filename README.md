<p align="center">
  <a href="https://pikaso.app">
    <img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/header.webp" alt="Pikaso. Put a design editor in your app. Below it, an editor with an ad of a cat in sunglasses, a list of templates and a list of layers." width="1000">
  </a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/pikaso"><img src="https://img.shields.io/npm/v/pikaso?logo=npm&labelColor=2a033a&color=ff6545" alt="Version on npm"></a>
  <a href="https://www.npmjs.com/package/pikaso"><img src="https://img.shields.io/npm/dm/pikaso?labelColor=2a033a&color=1a73f0" alt="Downloads from npm"></a>
  <a href="https://github.com/pikasojs/pikaso"><img src="https://img.shields.io/github/stars/pikasojs/pikaso?style=flat&logo=github&labelColor=2a033a&color=efb507" alt="Stars on GitHub"></a>
  <a href="https://github.com/pikasojs/pikaso/actions/workflows/build.yml"><img src="https://img.shields.io/github/actions/workflow/status/pikasojs/pikaso/build.yml?branch=master&label=tests&labelColor=2a033a" alt="Result of the tests"></a>
  <a href="https://github.com/pikasojs/pikaso/blob/master/LICENSE"><img src="https://img.shields.io/npm/l/pikaso?labelColor=2a033a&color=1a73f0" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://pikaso.app"><b>Website</b></a> ·
  <a href="https://pikaso.app/docs/"><b>Docs</b></a> ·
  <a href="https://pikaso.app/#examples"><b>Examples</b></a> ·
  <a href="https://pikaso.app/api/"><b>API</b></a> ·
  <a href="https://github.com/pikasojs/pikaso/discussions"><b>Discussions</b></a>
</p>

Pikaso is a TypeScript library that gives your users a real canvas: text, photos, cropping, layers, snapping, undo, templates and export. Use it when people edit what is on the canvas, such as posts, ads, menus or product pictures.

Pikaso draws the board and nothing around it. The toolbar, the panels and the buttons are yours, in your own framework and your own style.

## Used by

<p align="center">
  <a href="https://rechat.com"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/rechat.svg" alt="Rechat" width="250"></a>
  <a href="https://voomero.com"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/voomero.svg" alt="Voomero" width="250"></a>
  <a href="https://classquiz.de"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/classquiz.svg" alt="ClassQuiz" width="250"></a>
</p>

## Install

```sh
npm install pikaso konva
```

[Konva](https://konvajs.org) draws the board. The types are part of the package, and there is no CSS to load. For yarn, pnpm or a script tag, see [installation](https://pikaso.app/docs/installation/).

## Build with AI

Claude Code, Cursor, Codex and other coding agents can learn Pikaso 4 with one command:

```sh
npx skills add pikasojs/pikaso
```

The skill has the rules, the usual mistakes, and a small editor to start from. Then ask for what you need, for example:

> Add a photo cropper to my app with Pikaso. People open a photo, choose a format, move the frame, undo it, and download the result in full resolution.

There are [more prompts to copy](https://pikaso.app/docs/ai/), and a [page made for agents](https://pikaso.app/docs/agents/) that works without the skill.

<p align="center">
  <a href="https://pikaso.app/docs/templates/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/template.webp" alt="Fill in a form. Get a finished post. On the left a form with a photo, a price and an address, in the middle the code, on the right the finished post of a house" width="1000"></a>
</p>

Save a design once as a [template](https://pikaso.app/docs/templates/), and give its texts and photos an `id`. After that your users only type the details:

```ts
await editor.load(template)

await editor.fillTemplate({
  photo: '/images/house.jpg',
  price: '$2,480,000',
  address: '14 Old Grove Lane, Austin'
})

const post = await editor.export.toBlob()
```

The same code [runs in Node](https://pikaso.app/docs/node/), without a page or a browser.

<p align="center">
  <a href="https://pikaso.app/docs/cropping/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/crop.webp" alt="Crop for every format: a photo of a pug with a crop frame, its handles and its guides" width="1000"></a>
</p>

A post, a story or an avatar. Your users move the frame, or the frame stays still and they move the photo behind it. [How cropping works](https://pikaso.app/docs/cropping/)

<p align="center">
  <a href="https://pikaso.app/docs/snapping/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/snap.webp" alt="Everything lines up: one of three photos is dragged, and a pink line shows that it lines up with the photo above it" width="1000"></a>
</p>

Drag a photo and it snaps to the edges and the centers of the others. You choose how close is close enough, and how the lines look. [How snapping works](https://pikaso.app/docs/snapping/)

<p align="center">
  <a href="https://pikaso.app/docs/size-tag/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/size.webp" alt="The exact size, as you drag: a selected photo of a house with a yellow tag below it that says 420 × 280" width="1000"></a>
</p>

A small tag follows every shape while it is drawn or resized. Give it the look of your app, or leave it off. [How the size tag works](https://pikaso.app/docs/size-tag/)

<p align="center">
  <a href="https://pikaso.app/docs/filters/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/filters.webp" alt="Twenty filters, and your own: the same photo of a dog twelve times, such as in sepia, pixelated and as a kaleidoscope" width="1000"></a>
</p>

They work on photos, on shapes and on the background, and you can combine them. If one is missing, [write it](https://pikaso.app/docs/custom-filters/). [All the filters](https://pikaso.app/docs/filters/)

<p align="center">
  <a href="https://pikaso.app/docs/labels/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/labels.webp" alt="Labels that grow with the words: a puppy with a speech bubble that says: Is it Friday yet?" width="1000"></a>
</p>

A price tag, a badge or a speech bubble. The box follows the text, and a double click edits it in its place. Select a few letters to give [only those another style](https://pikaso.app/docs/text/#style-a-part-of-a-text). [How labels work](https://pikaso.app/docs/labels/)

<p align="center">
  <a href="https://pikaso.app/docs/groups/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/blocks.webp" alt="Blocks that stay together: two cards of a menu, each with a pizza, a name and a price. One card is selected as a whole" width="1000"></a>
</p>

Group a photo, a name and a price into one card. Double-click it to change only the price. [How groups work](https://pikaso.app/docs/groups/)

<p align="center">
  <a href="https://pikaso.app/docs/json/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/data.webp" alt="JSON in, images out: a design that says Out of office, next to the JSON that describes it" width="1000"></a>
</p>

The whole design is one JSON object. [Save it and load it again](https://pikaso.app/docs/json/), and [export it at any size](https://pikaso.app/docs/export/).

<p align="center">
  <a href="https://pikaso.app/docs/undo/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/speed.webp" alt="Ten thousand shapes, still quick: a picture of a burger, made of ten thousand colored dots" width="1000"></a>
</p>

Every dot of this burger is a shape of its own. Throw all of them around, and [undo it in one step](https://pikaso.app/docs/undo/).

There is more: [undo and redo](https://pikaso.app/docs/undo/), [layers](https://pikaso.app/docs/layers/), [rotate and flip](https://pikaso.app/docs/rotation/), [zoom and pan](https://pikaso.app/docs/zoom/), [keyboard shortcuts](https://pikaso.app/docs/selection/#with-the-keyboard), [shapes, arrows and SVG](https://pikaso.app/docs/shapes/), [freehand drawing](https://pikaso.app/docs/drawing/), [events](https://pikaso.app/docs/events/), and [your own shapes](https://pikaso.app/docs/custom-shapes/) and [filters](https://pikaso.app/docs/custom-filters/).

<p align="center">
  <a href="https://pikaso.app/docs/quick-start/"><img src="https://raw.githubusercontent.com/pikasojs/pikaso/master/assets/readme/today.webp" alt="Add it to your app today." width="1000"></a>
</p>

## Your first editor in a few lines

Give the board a container with a size:

```html
<div id="board" style="width: 720px; height: 440px"></div>
```

Then put a photo and a text on it. Your users can move, resize, edit and undo them:

```ts
import Pikaso from 'pikaso'

const editor = new Pikaso({
  container: document.getElementById('board') as HTMLDivElement
})

await editor.shapes.image.insert('/burger.jpg')

editor.shapes.text.insert({
  text: '$1 vs $1,000',
  x: 40,
  y: 40,
  fontSize: 64
})

// save the design as JSON, and open it again
const design = editor.export.toJson()
await editor.load(design)

// export it as an image, twice as large as the board
const image = editor.export.toImage({ pixelRatio: 2 })
```

The [quick start](https://pikaso.app/docs/quick-start/) adds a toolbar, undo buttons, saving and a download.

## React and other frameworks

Create the editor once its container is on the page, and destroy it when the container goes away. For React there is a [hook](https://github.com/pikasojs/pikaso-react-hook) that does both:

```sh
npm install pikaso-react-hook pikaso konva
```

```tsx
import usePikaso from 'pikaso-react-hook'

export function Board() {
  const [ref, editor] = usePikaso()

  const addCircle = () => {
    editor?.shapes.circle.insert({ x: 200, y: 200, radius: 50, fill: 'tomato' })
  }

  return (
    <>
      <div ref={ref} style={{ width: 720, height: 440 }} />
      <button onClick={addCircle}>Add a circle</button>
    </>
  )
}
```

The [frameworks guide](https://pikaso.app/docs/frameworks/) shows Vue, Svelte, and apps that render on the server.

## Pikaso and Konva

Konva gives you shapes, dragging and handles. Pikaso adds what an editor needs on top: undo, text editing, cropping, groups, snapping, templates, and saving and loading. You can always reach the Konva object of a shape with `shape.node`.

If you only need to draw a chart or a game, Konva alone is enough.

## Learn more

- [Guides](https://pikaso.app/docs/), with live examples
- [API reference](https://pikaso.app/api/)
- [What changed in version 4](https://pikaso.app/docs/upgrade/), if you come from version 3

## Contributing

Bug reports, ideas and pull requests are welcome. Read the [contributing guide](https://github.com/pikasojs/pikaso/blob/master/CONTRIBUTING.md), open an [issue](https://github.com/pikasojs/pikaso/issues), or ask in the [discussions](https://github.com/pikasojs/pikaso/discussions).

## License

[MIT](https://github.com/pikasojs/pikaso/blob/master/LICENSE)
