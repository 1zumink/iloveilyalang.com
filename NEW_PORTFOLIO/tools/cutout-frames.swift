// Вырезает персонажа из кадров: фон студии и тень на полу становятся прозрачными.
// Маска — Vision (VNGenerateForegroundInstanceMaskRequest). Край маски чуть
// сжимается, а цвет полупрозрачных пикселей очищается от светлого фона
// (c = (c − (1 − a)·bg) / a) — на чёрном футере не будет белого ореола.
// Если Vision не нашёл объект (сильное размытие), запасной ключ по отличию от фона.
//
// Запуск: swift tools/cutout-frames.swift <папка с PNG> <папка вывода>
// (вызывается из tools/make-landing-frames.py)

import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers
import Vision

let args = CommandLine.arguments
guard args.count == 3 else {
  print("Использование: swift tools/cutout-frames.swift <вход> <выход>")
  exit(1)
}
let inDir = URL(fileURLWithPath: args[1])
let outDir = URL(fileURLWithPath: args[2])
try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

func load(_ url: URL) -> CGImage {
  let src = CGImageSourceCreateWithURL(url as CFURL, nil)!
  return CGImageSourceCreateImageAtIndex(src, 0, nil)!
}

// RGBA8 без премультипликации
func rgba(_ img: CGImage) -> [UInt8] {
  let w = img.width, h = img.height
  var data = [UInt8](repeating: 0, count: w * h * 4)
  let ctx = CGContext(data: &data, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                      space: CGColorSpaceCreateDeviceRGB(),
                      bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
  return data
}

// Маска Vision в размере кадра, значения 0…1
func visionMask(_ img: CGImage) -> [Float]? {
  let handler = VNImageRequestHandler(cgImage: img, options: [:])
  let req = VNGenerateForegroundInstanceMaskRequest()
  do { try handler.perform([req]) } catch { return nil }
  guard let obs = req.results?.first, !obs.allInstances.isEmpty,
        let buf = try? obs.generateScaledMaskForImage(forInstances: obs.allInstances, from: handler)
  else { return nil }
  CVPixelBufferLockBaseAddress(buf, .readOnly)
  defer { CVPixelBufferUnlockBaseAddress(buf, .readOnly) }
  let w = CVPixelBufferGetWidth(buf), h = CVPixelBufferGetHeight(buf)
  guard w == img.width, h == img.height else { return nil }
  let row = CVPixelBufferGetBytesPerRow(buf)
  let base = CVPixelBufferGetBaseAddress(buf)!
  var out = [Float](repeating: 0, count: w * h)
  for y in 0..<h {
    let p = base.advanced(by: y * row).assumingMemoryBound(to: Float32.self)
    for x in 0..<w { out[y * w + x] = p[x] }
  }
  return out
}

// Сжатие маски на 1 px (минимум по окрестности 3×3)
func erode(_ m: [Float], _ w: Int, _ h: Int) -> [Float] {
  var out = m
  for y in 0..<h {
    for x in 0..<w {
      var v: Float = 1
      for dy in -1...1 {
        for dx in -1...1 {
          let xx = min(max(x + dx, 0), w - 1), yy = min(max(y + dy, 0), h - 1)
          v = min(v, m[yy * w + xx])
        }
      }
      out[y * w + x] = v
    }
  }
  return out
}

let files = try FileManager.default.contentsOfDirectory(atPath: inDir.path).filter { $0.hasSuffix(".png") }.sorted()
var fallbacks = 0
for name in files {
  let img = load(inDir.appendingPathComponent(name))
  let w = img.width, h = img.height
  var px = rgba(img)

  // цвет фона — среднее по верхним углам кадра
  var bg: [Float] = [0, 0, 0]
  var n: Float = 0
  for (cx, cy) in [(0, 0), (w - 24, 0)] {
    for y in cy..<(cy + 24) { for x in cx..<(cx + 24) {
      let i = (y * w + x) * 4
      for c in 0..<3 { bg[c] += Float(px[i + c]) }
      n += 1
    } }
  }
  bg = bg.map { $0 / n }

  var mask: [Float]
  if let m = visionMask(img) {
    mask = m
  } else {
    // запасной ключ: всё, что заметно темнее или насыщеннее фона — персонаж
    fallbacks += 1
    mask = [Float](repeating: 0, count: w * h)
    for i in 0..<(w * h) {
      let r = Float(px[i * 4]), g = Float(px[i * 4 + 1]), b = Float(px[i * 4 + 2])
      let d = abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2])
      mask[i] = min(1, max(0, (d - 40) / 60))
    }
  }
  mask = erode(mask, w, h)

  for i in 0..<(w * h) {
    let a = mask[i]
    let j = i * 4
    if a <= 0.02 {
      px[j] = 0; px[j + 1] = 0; px[j + 2] = 0; px[j + 3] = 0
      continue
    }
    if a < 0.98 {
      for c in 0..<3 {
        let v = (Float(px[j + c]) - (1 - a) * bg[c]) / a
        px[j + c] = UInt8(min(255, max(0, v)))
      }
    }
    px[j + 3] = UInt8(min(255, max(0, a * 255)))
  }

  // CGContext не принимает неспремультипликованную альфу — собираем картинку через провайдер
  let provider = CGDataProvider(data: Data(px) as CFData)!
  let out = CGImage(width: w, height: h, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: w * 4,
                    space: CGColorSpaceCreateDeviceRGB(),
                    bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.last.rawValue),
                    provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent)!
  let dst = CGImageDestinationCreateWithURL(outDir.appendingPathComponent(name) as CFURL,
                                            UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(dst, out, nil)
  CGImageDestinationFinalize(dst)
}
print("вырезано кадров: \(files.count), запасной ключ: \(fallbacks)")
