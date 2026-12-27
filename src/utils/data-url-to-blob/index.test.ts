import { convertDataUrlToBlob } from '.'

describe('convertDataUrlToBlob', () => {
  it('should keep every byte', async () => {
    const bytes = Array.from({ length: 256 }, (_, index) => index)
    const base64 = Buffer.from(bytes).toString('base64')

    const blob = convertDataUrlToBlob(`data:image/png;base64,${base64}`)

    expect(await readBytes(blob)).toEqual(bytes)
  })

  it('should use the type of the url', () => {
    const blob = convertDataUrlToBlob('data:image/jpeg;base64,AAAA')

    expect(blob.type).toBe('image/jpeg')
  })
})

/**
 * Returns the bytes of a blob. The blobs of jsdom do not have `arrayBuffer`
 */
function readBytes(blob: Blob) {
  return new Promise<number[]>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => {
      resolve(
        reader.result instanceof ArrayBuffer
          ? Array.from(new Uint8Array(reader.result))
          : []
      )
    }
    reader.readAsArrayBuffer(blob)
  })
}
