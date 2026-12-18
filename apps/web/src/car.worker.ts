import * as tf from '@tensorflow/tfjs-core'
import { loadGraphModel } from '@tensorflow/tfjs-converter'
import '@tensorflow/tfjs-backend-webgl'
import '@tensorflow/tfjs-backend-cpu'

// An isolated worker keeps even the CPU fallback off the editor's UI thread.
// The caller terminates the worker (including the graph and tensors) after one inference.
self.onmessage = async ({ data: input }: MessageEvent<ImageData>) => {
  try {
    await tf.ready()
    const model = await loadGraphModel('/car-segmentation/model.json')
    const result = tf.tidy(
      () => model.execute(tf.expandDims(tf.browser.fromPixels(input), 0)) as tf.Tensor,
    )
    const labels = await result.data()
    // DeepLab v3 Pascal VOC class 7 is car.
    let n = 0
    for (let i = 0; i < labels.length; i++) {
      if (labels[i] === 7) {
        input.data.set([83, 203, 255, 255], 4 * i)
        n++
      } else input.data[4 * i + 3] = 0
    }
    self.postMessage(n < labels.length * 0.012 || n > labels.length * 0.95 ? null : input)
  } catch {
    self.postMessage(null)
  }
}
