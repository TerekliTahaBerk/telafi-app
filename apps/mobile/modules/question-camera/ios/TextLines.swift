import Foundation
import ImageIO
import Vision

/// Görüntüdeki yazı satırları. Hangi satırların bir soru ettiğine JavaScript tarafı karar verir (`src/lib/find-question.ts`).
/// UIKit kullanmaz: `tools/satirlar.swift` aynı dosyayı Mac'te çalıştırır.
enum TextLines {
  static func request() -> VNRecognizeTextRequest {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .fast
    request.usesLanguageCorrection = false
    // Hızlı okuyucu Türkçe bilmez; aranan şey soru numarası ve A) B) C) işaretleri.
    request.recognitionLanguages = ["en-US"]
    request.minimumTextHeight = 0.008
    return request
  }

  /// Kutular dik duran görüntünün sol üst köşesine göre, 0 ile 1 arasında.
  static func read(_ request: VNRecognizeTextRequest) -> [[String: Any]] {
    (request.results ?? []).compactMap { line in
      guard let text = line.topCandidates(1).first?.string else { return nil }
      let box = line.boundingBox
      return ["text": text, "x": box.minX, "y": 1 - box.maxY, "w": box.width, "h": box.height]
    }
  }
}
