import { refineMatte } from '../../../packages/core/matte.mjs'
self.onmessage = ({ data }: { data: { photo: ImageData; mask: ImageData } }) => {
  const { photo, mask } = data
  refineMatte(photo.data, mask.data, mask.width, mask.height)
  self.postMessage(mask, { transfer: [mask.data.buffer] })
}
