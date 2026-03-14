// 使用Node.js纯js生成PNG图标（无需任何npm包）
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

function pack32(v) {
  return Buffer.from([v >>> 24, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff])
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type)
  const combined = Buffer.concat([typeBytes, data])
  const crc = zlib.crc32(combined) >>> 0
  return Buffer.concat([pack32(data.length), combined, pack32(crc)])
}

function createPNG(width, height, pixels) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

  // IHDR
  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0)
  ihdrData.writeUInt32BE(height, 4)
  ihdrData[8] = 8  // bit depth
  ihdrData[9] = 2  // RGB
  const ihdr = pngChunk('IHDR', ihdrData)

  // image data
  let rawBytes = []
  for (let y = 0; y < height; y++) {
    rawBytes.push(0) // filter byte
    for (let x = 0; x < width; x++) {
      rawBytes.push(pixels[y][x][0], pixels[y][x][1], pixels[y][x][2])
    }
  }
  const rawBuf = Buffer.from(rawBytes)
  const compressed = zlib.deflateSync(rawBuf, { level: 9 })
  const idat = pngChunk('IDAT', compressed)

  const iend = pngChunk('IEND', Buffer.alloc(0))

  return Buffer.concat([signature, ihdr, idat, iend])
}

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t)
}

function generateIcon(size) {
  const pixels = []
  for (let y = 0; y < size; y++) {
    pixels.push([])
    for (let x = 0; x < size; x++) {
      pixels[y].push([18, 18, 62]) // dark bg
    }
  }

  const cx = size / 2
  const cy = size / 2
  const r = size * 0.46

  // Main gradient circle
  const c1 = [66, 133, 244]   // blue
  const c2 = [26, 115, 232]   // dark blue

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx
      const dy = y - cy
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < r) {
        const t = y / size
        const color = [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]
        if (dist > r - 1.5) {
          const alpha = (r - dist) / 1.5
          const bg = [18, 18, 62]
          pixels[y][x] = [
            Math.round(bg[0] * (1 - alpha) + color[0] * alpha),
            Math.round(bg[1] * (1 - alpha) + color[1] * alpha),
            Math.round(bg[2] * (1 - alpha) + color[2] * alpha),
          ]
        } else {
          pixels[y][x] = [...color]
        }
      }
    }
  }

  // Inner white circle (rabbit body hint)
  const ir = r * 0.42
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx
      const dy = y - (cy + r * 0.05)
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < ir) {
        const alpha = dist > ir - 1.5 ? (ir - dist) / 1.5 : 1.0
        const cur = pixels[y][x]
        pixels[y][x] = [
          Math.round(cur[0] * (1 - alpha) + 255 * alpha),
          Math.round(cur[1] * (1 - alpha) + 255 * alpha),
          Math.round(cur[2] * (1 - alpha) + 255 * alpha),
        ]
      }
    }
  }

  // Rabbit ears (two small circles on top)
  const earR = r * 0.22
  for (const earCx of [cx - r * 0.24, cx + r * 0.24]) {
    const earCy = cy - r * 0.62
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - earCx
        const dy = y - earCy
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < earR) {
          const alpha = dist > earR - 1.5 ? (earR - dist) / 1.5 : 1.0
          const cur = pixels[y][x]
          pixels[y][x] = [
            Math.round(cur[0] * (1 - alpha) + 255 * alpha),
            Math.round(cur[1] * (1 - alpha) + 255 * alpha),
            Math.round(cur[2] * (1 - alpha) + 255 * alpha),
          ]
        }
      }
    }
  }

  // Pink inner ears
  const pinkEarR = earR * 0.5
  for (const earCx of [cx - r * 0.24, cx + r * 0.24]) {
    const earCy = cy - r * 0.62
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - earCx
        const dy = y - earCy
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < pinkEarR) {
          const alpha = dist > pinkEarR - 1 ? (pinkEarR - dist) : 1.0
          const cur = pixels[y][x]
          pixels[y][x] = [
            Math.round(cur[0] * (1 - alpha) + 255 * alpha),
            Math.round(cur[1] * (1 - alpha) + 182 * alpha),
            Math.round(cur[2] * (1 - alpha) + 193 * alpha),
          ]
        }
      }
    }
  }

  // Eyes (two small dark dots)
  const eyeR = r * 0.08
  for (const eyeCx of [cx - r * 0.18, cx + r * 0.18]) {
    const eyeCy = cy + r * 0.02
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - eyeCx
        const dy = y - eyeCy
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < eyeR) {
          const alpha = dist > eyeR - 1 ? (eyeR - dist) : 1.0
          const cur = pixels[y][x]
          pixels[y][x] = [
            Math.round(cur[0] * (1 - alpha) + 30 * alpha),
            Math.round(cur[1] * (1 - alpha) + 30 * alpha),
            Math.round(cur[2] * (1 - alpha) + 30 * alpha),
          ]
        }
      }
    }
  }

  return pixels
}

const outDir = path.join(__dirname, 'public', 'icons')
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true })

for (const size of [16, 32, 48, 128]) {
  const pixels = generateIcon(size)
  const pngData = createPNG(size, size, pixels)
  const outPath = path.join(outDir, `icon${size}.png`)
  fs.writeFileSync(outPath, pngData)
  console.log(`Generated icon${size}.png`)
}

console.log('All icons generated!')
