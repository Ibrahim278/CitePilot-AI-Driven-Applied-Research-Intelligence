// Chart export (F22): draw a chart's SVG onto a canvas, with its title and legend, and download a PNG.

export interface LegendItem {
  label: string
  color: string
}

const SCALE = 2
const PAD = 16

export async function downloadChartPng(
  container: HTMLElement,
  filename: string,
  title: string,
  legend: LegendItem[] = [],
  note = '',
): Promise<void> {
  const svg = container.querySelector('svg.recharts-surface') ?? container.querySelector('svg')
  if (!svg) return
  const { width, height } = svg.getBoundingClientRect()
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(width))
  clone.setAttribute('height', String(height))
  const font = getComputedStyle(container).fontFamily || 'sans-serif'
  clone.setAttribute('style', `font-family: ${font}`)

  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`
  await image.decode()

  const header = 32 + (legend.length ? 22 : 0)
  const footer = note ? 24 : 0
  const canvas = document.createElement('canvas')
  canvas.width = (width + PAD * 2) * SCALE
  canvas.height = (height + header + footer + PAD * 2) * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(SCALE, SCALE)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width + PAD * 2, height + header + footer + PAD * 2)

  ctx.fillStyle = '#111827'
  ctx.font = `600 15px ${font}`
  ctx.fillText(title, PAD, PAD + 14)
  let x = PAD
  ctx.font = `12px ${font}`
  for (const item of legend) {
    ctx.fillStyle = item.color
    ctx.fillRect(x, PAD + 30, 10, 10)
    ctx.fillStyle = '#374151'
    ctx.fillText(item.label, x + 14, PAD + 39)
    x += 14 + ctx.measureText(item.label).width + 16
  }
  ctx.drawImage(image, PAD, PAD + header, width, height)
  if (note) {
    ctx.fillStyle = '#6b7280'
    ctx.font = `11px ${font}`
    ctx.fillText(note, PAD, PAD + header + height + 18)
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
