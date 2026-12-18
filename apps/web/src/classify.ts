import * as tf from '@tensorflow/tfjs-core'

// EfficientNet-B1 with folded batch normalization. Dequantize one layer at a
// time and release intermediates between blocks on memory-limited devices.
export function classify(input: ImageData, buffer: ArrayBuffer) {
  let offset = 0
  const swish = (x: tf.Tensor4D) => tf.mul(x, tf.sigmoid(x)) as tf.Tensor4D
  const conv = (x: tf.Tensor4D, stride = 1, depthwise = false): tf.Tensor4D => {
    const [outputs, inputs, k] = new Uint32Array(buffer, offset, 3)
    offset += 12
    const bias = new Float32Array(buffer, offset, outputs)
    const scales = new Float32Array(buffer, offset + 4 * outputs, outputs)
    offset += 8 * outputs
    const values = new Int8Array(buffer, offset, inputs * outputs * k * k)
    offset += values.length
    const weights = new Float32Array(values.length)
    for (let i = 0; i < values.length; i++) weights[i] = values[i] * scales[i % outputs]
    const kernel = tf.tensor4d(weights, depthwise ? [k, k, outputs, 1] : [k, k, inputs, outputs])
    const pad = (k - 1) / 2
    const result = depthwise
      ? tf.depthwiseConv2d(x, kernel, stride, pad)
      : tf.conv2d(x, kernel, stride, pad)
    return tf.add(result, tf.tensor1d(bias)) as tf.Tensor4D
  }
  const pool = (x: tf.Tensor4D) => tf.mean(x, [1, 2], true) as tf.Tensor4D
  let x = tf.tidy(() => {
    const pixels = tf.div(tf.browser.fromPixels(input), 255)
    const normalized = tf.div(tf.sub(pixels, [0.485, 0.456, 0.406]), [0.229, 0.224, 0.225])
    return swish(conv(tf.expandDims(normalized, 0) as tf.Tensor4D, 2))
  })
  try {
    for (const [stage, count] of [2, 3, 3, 4, 4, 5, 2].entries())
      for (let b = 0; b < count; b++) {
        const block = tf.tidy(() => {
          const stride = !b && [1, 2, 3, 5].includes(stage) ? 2 : 1
          const f = swish(conv(stage ? swish(conv(x)) : x, stride, true))
          const gate = tf.sigmoid(conv(swish(conv(pool(f)))))
          const out = conv(tf.mul(f, gate) as tf.Tensor4D)
          return b ? (tf.add(out, x) as tf.Tensor4D) : out
        })
        x.dispose()
        x = block
      }
    return tf.tidy(() => tf.softmax(conv(pool(swish(conv(x))))).dataSync()[0])
  } finally {
    x.dispose()
  }
}
