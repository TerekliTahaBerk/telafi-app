// Fotoğraflardaki satırları telefondakiyle aynı ayarla okur ve JSON yazar.
//   swiftc -O ios/TextLines.swift tools/satirlar.swift -o /tmp/satirlar && /tmp/satirlar foto.jpg ...
import CoreGraphics
import Foundation
import ImageIO
import Vision

@main struct Satirlar {
  static func main() throws {
    var out: [[String: Any]] = []
    for path in CommandLine.arguments.dropFirst() {
      let url = URL(fileURLWithPath: path)
      guard let source = CGImageSourceCreateWithURL(url as CFURL, nil), let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { continue }
      let request = TextLines.request()
      if ProcessInfo.processInfo.environment["DOGRU"] != nil { request.recognitionLevel = .accurate; request.recognitionLanguages = ["tr-TR", "en-US"] }
      let start = Date()
      try VNImageRequestHandler(cgImage: image).perform([request])
      out.append(["file": url.lastPathComponent, "width": image.width, "height": image.height, "ms": Int(Date().timeIntervalSince(start) * 1000), "lines": TextLines.read(request)])
    }
    FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject: out, options: [.sortedKeys]))
  }
}
