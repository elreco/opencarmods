import { classify } from './classify'
import * as tf from '@tensorflow/tfjs-core'
import { loadGraphModel } from '@tensorflow/tfjs-converter'
import { setWasmPaths } from '@tensorflow/tfjs-backend-wasm'
import base from '@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm.wasm?url'
import simd from '@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-simd.wasm?url'
import threaded from '@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-threaded-simd.wasm?url'
setWasmPaths({
  'tfjs-backend-wasm.wasm': new URL(base, self.location.href).href,
  'tfjs-backend-wasm-simd.wasm': new URL(simd, self.location.href).href,
  'tfjs-backend-wasm-threaded-simd.wasm': new URL(threaded, self.location.href).href,
})
import '@tensorflow/tfjs-backend-cpu'

// An isolated worker keeps even the CPU fallback off the editor's UI thread.
// The caller terminates the worker (including the graph and tensors) after one inference.
self.onmessage = async ({ data: input }: MessageEvent<ImageData | ImageData[]>) => {
  try {
    if (!(await tf.setBackend('wasm').catch(() => false))) await tf.setBackend('cpu')
    await tf.ready()
    if (Array.isArray(input)) {
      const weights = await (await fetch('/cabin/efficientnet-b1-v1.bin')).arrayBuffer()
      if (weights.byteLength !== 6802416) throw Error('Incomplete classifier')
      self.postMessage(input.map((photo) => classify(photo, weights)))
      return
    }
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
    self.postMessage('unavailable')
  }
}
