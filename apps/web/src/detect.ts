import * as tf from '@tensorflow/tfjs-core'
import { loadGraphModel } from '@tensorflow/tfjs-converter'
import '@tensorflow/tfjs-backend-webgl'
import '@tensorflow/tfjs-backend-cpu'
import { resize, canvas } from './images'

// DeepLab v3 Pascal VOC class 7 is car. Work on a small local copy only.
export async function detect(src: string) {
  const input = await resize(src, 513)
  await tf.ready()
  const model = await loadGraphModel('/car-segmentation/model.json')
  const result = tf.tidy(
    () => model.execute(tf.expandDims(tf.browser.fromPixels(input), 0)) as tf.Tensor,
  )
  try {
    const labels = await result.data()
    const mask = canvas(input.width, input.height)
    const ctx = mask.getContext('2d')!
    const pixels = ctx.createImageData(mask.width, mask.height)
    let n = 0
    for (let i = 0; i < labels.length; i++) {
      if (labels[i] !== 7) continue
      pixels.data.set([83, 203, 255, 255], 4 * i)
      n++
    }
    if (n < labels.length * 0.012 || n > labels.length * 0.95) throw Error('No car detected')
    ctx.putImageData(pixels, 0, 0)
    return mask
  } finally {
    result.dispose()
    model.dispose()
  }
}
