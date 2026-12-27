if (global.document) {
  global.document.createElement = (function (create) {
    return function (
      this: Document,
      ...parameters: [tagName: string, options?: ElementCreationOptions]
    ) {
      const element: HTMLElement = create.apply(this, parameters)

      if (element.tagName === 'IMG') {
        setTimeout(() => {
          const src = element.getAttribute('src') || ''
          const [, width, height] = src.match(/(\d+)x(\d+)/) ?? [
            '',
            '1200',
            '800'
          ]

          if (src.includes('missing')) {
            element.onerror!(new Event('error'))
            return
          }

          element.setAttribute('width', width)
          element.setAttribute('naturalWidth', width)
          element.setAttribute('height', height)
          element.setAttribute('naturalHeight', height)

          setTimeout(
            () => element.onload!(new Event('load')),
            src.includes('slow') ? 100 : 0
          )
        }, 100)
      }

      return element
    }
  })(document.createElement)
}
