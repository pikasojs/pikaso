/**
 * Converts a base64 data url to a blob of the same type
 *
 * @param url The data url
 */
export function convertDataUrlToBlob(url: string) {
  const [header, content] = url.split(',')
  const text = atob(content)
  const bytes = new Uint8Array(text.length)

  // a loop is 15 times faster than `Uint8Array.from` for a large image
  for (let index = 0; index < text.length; index++) {
    bytes[index] = text.charCodeAt(index)
  }

  return new Blob([bytes], {
    type: header.slice('data:'.length, header.indexOf(';'))
  })
}
