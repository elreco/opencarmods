// Add the studio signature only on presentation copies, never on a model input.
export function signedExports() {
  return localStorage.getItem('exportSignature') !== 'off'
}
export async function brandMark() {
  const img = new Image()
  img.src = '/mark.svg'
  await Promise.all([img.decode(), document.fonts.load('700 24px "Manrope Variable"')])
  return img
}
export function wordmark(
  g: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  size: number,
) {
  g.save()
  g.translate(x, y)
  g.scale(size / 24, size / 24)
  g.drawImage(img, 0, -15, 42, 30)
  g.font = '750 24px "Manrope Variable", Arial, sans-serif'
  g.textBaseline = 'middle'
  g.fillStyle = '#F9FAFC'
  g.fillText('OpenCar', 49, 0)
  const offset = g.measureText('OpenCar').width
  g.font = '500 24px "Manrope Variable", Arial, sans-serif'
  g.fillStyle = '#BEC2CA'
  g.fillText('Mods', 49 + offset, 0)
  g.restore()
}
export function signature(g: CanvasRenderingContext2D, mark: HTMLImageElement) {
  const { width, height } = g.canvas
  const scale = Math.min(width / 1320, height / 620)
  g.save()
  g.translate(width - 248 * scale, height - 74 * scale)
  g.scale(scale, scale)
  g.fillStyle = 'rgba(12,13,16,.77)'
  g.strokeStyle = 'rgba(255,255,255,.17)'
  g.beginPath()
  g.roundRect(0, 0, 222, 48, 13)
  g.fill()
  g.stroke()
  wordmark(g, mark, 13, 24, 21)
  g.restore()
}
