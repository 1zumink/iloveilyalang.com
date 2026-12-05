// Нарезка куска видео в секвенцию JPEG-кадров для героя.
// Запуск из папки NEW_PORTFOLIO:
//   swift tools/extract-frames.swift source/hero-turn.mp4 images/hero/frames 4.2 7.6 24 1800 2160 1000
// Аргументы: видео, папка вывода, начало (с), конец (с), кадров в секунду,
// ширина и высота кропа (в пикселях видео), ширина кадра на выходе.
// Камера в видео облетает персонажа, поэтому кроп в каждом кадре центрируется
// по оси корпуса (центр масс чёрной футболки внизу кадра) — персонаж стоит на месте.
// Кроп прижат к низу кадра. Старые frame_*.jpg в папке вывода удаляются.

import AVFoundation
import Foundation
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
guard args.count == 9 else {
  print("Использование: swift tools/extract-frames.swift <видео> <папка> <начало> <конец> <fps> <ширина кропа> <высота кропа> <ширина на выходе>")
  exit(1)
}

let videoURL = URL(fileURLWithPath: args[1])
let outDir = URL(fileURLWithPath: args[2])
let start = Double(args[3])!
let end = Double(args[4])!
let fps = Double(args[5])!
let cropW = Int(args[6])!
let cropH = Int(args[7])!
let outW = Int(args[8])!
let outH = Int((Double(outW) * Double(cropH) / Double(cropW)).rounded())
let quality = 0.82
let smoothWindow = 9 // окно сглаживания оси корпуса, кадров

let fm = FileManager.default
try fm.createDirectory(at: outDir, withIntermediateDirectories: true)
for name in try fm.contentsOfDirectory(atPath: outDir.path) where name.hasPrefix("frame_") {
  try fm.removeItem(at: outDir.appendingPathComponent(name))
}

let asset = AVURLAsset(url: videoURL)
let generator = AVAssetImageGenerator(asset: asset)
// Точные кадры, без подстановки ближайшего ключевого
generator.requestedTimeToleranceBefore = .zero
generator.requestedTimeToleranceAfter = .zero
generator.appliesPreferredTrackTransform = true

let count = Int(((end - start) * fps).rounded()) + 1
let frameAt = { (i: Int) -> CGImage in
  try! generator.copyCGImage(at: CMTime(seconds: start + Double(i) / fps, preferredTimescale: 600), actualTime: nil)
}

// Картинка → уменьшенный RGBA-буфер для анализа
func pixels(_ image: CGImage, width: Int) -> (data: [UInt8], w: Int, h: Int) {
  let h = Int((Double(width) * Double(image.height) / Double(image.width)).rounded())
  var data = [UInt8](repeating: 0, count: width * h * 4)
  let ctx = CGContext(data: &data, width: width, height: h, bitsPerComponent: 8, bytesPerRow: width * 4,
                      space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.draw(image, in: CGRect(x: 0, y: 0, width: width, height: h))
  return (data, width, h)
}

// Проход 1: ось корпуса в каждом кадре
var axis = [Double]()
var videoW = 0, videoH = 0
for i in 0..<count {
  let image = frameAt(i)
  videoW = image.width
  videoH = image.height
  let (d, w, h) = pixels(image, width: 480)
  var sum = 0.0, n = 0.0
  // строки буфера идут сверху вниз: полоса 85–98 % высоты кадра
  for y in Int(Double(h) * 0.85)..<Int(Double(h) * 0.98) {
    for x in 0..<w {
      let p = (y * w + x) * 4
      let lum = (Int(d[p]) + Int(d[p + 1]) + Int(d[p + 2])) / 3
      if lum < 45 { sum += Double(x); n += 1 }
    }
  }
  axis.append(n > 0 ? sum / n * Double(videoW) / Double(w) : Double(videoW) / 2)
}

// Сглаживание скользящим средним, чтобы кроп не дрожал
let half = smoothWindow / 2
let smooth = axis.indices.map { i -> Double in
  let slice = axis[max(0, i - half)...min(axis.count - 1, i + half)]
  return slice.reduce(0, +) / Double(slice.count)
}

let cropRect = { (i: Int) -> CGRect in
  let x = min(max(0, Int(smooth[i].rounded()) - cropW / 2), videoW - cropW)
  return CGRect(x: x, y: videoH - cropH, width: cropW, height: cropH)
}

// Проход 2: кроп по оси, масштаб, запись
for i in 0..<count {
  guard let cropped = frameAt(i).cropping(to: cropRect(i)) else { fatalError("Кроп за пределами кадра") }

  let ctx = CGContext(data: nil, width: outW, height: outH, bitsPerComponent: 8, bytesPerRow: 0,
                      space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  ctx.interpolationQuality = .high
  ctx.draw(cropped, in: CGRect(x: 0, y: 0, width: outW, height: outH))

  let url = outDir.appendingPathComponent(String(format: "frame_%03d.jpg", i))
  let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(dest, ctx.makeImage()!, [kCGImageDestinationLossyCompressionQuality: quality] as CFDictionary)
  CGImageDestinationFinalize(dest)
}

// Цвет фона — средний по верхним углам кадра из середины отрезка
let (d, w, h) = pixels(frameAt(count / 2).cropping(to: cropRect(count / 2))!, width: 200)
var rgb = [0, 0, 0], n = 0
for y in 0..<h / 10 {
  for x in Array(0..<w / 10) + Array(w - w / 10..<w) {
    let p = (y * w + x) * 4
    for c in 0..<3 { rgb[c] += Int(d[p + c]) }
    n += 1
  }
}
let bg = rgb.map { String(format: "%02x", $0 / n) }.joined()

let drift = Int((smooth.max()! - smooth.min()!).rounded())
print("Готово: \(count) кадров, \(outW)×\(outH), дрейф оси скомпенсирован на \(drift) px, фон ≈ #\(bg)")
