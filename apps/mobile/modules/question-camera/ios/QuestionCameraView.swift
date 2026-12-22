import AVFoundation
import ExpoModulesCore
import Vision

/// Canlı kamera. Önizlemeyi gösterir, görüntüdeki yazı satırlarını cihazda okuyup bildirir, istenince fotoğraf çeker.
/// Kareler cihazdan çıkmaz ve saklanmaz; yalnızca çekilen fotoğraf dosyaya yazılır.
class QuestionCameraView: ExpoView {
  let onLines = EventDispatcher()
  let onFail = EventDispatcher()
  var active = false
  var reading = false
  var flash = false

  private let camera = CameraFeed()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    layer.addSublayer(camera.preview)
    camera.onLines = { [weak self] lines, size in
      self?.onLines(["lines": lines, "width": size.width, "height": size.height])
    }
    camera.onFail = { [weak self] in self?.onFail() }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    camera.preview.frame = bounds
    CATransaction.commit()
  }

  func update() {
    camera.set(active: active && window != nil, reading: reading)
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    update()
  }

  func takePicture(_ promise: Promise) {
    camera.takePicture(flash: flash) { data in
      guard let data else { return promise.reject("ERR_CAMERA", "Fotoğraf çekilemedi") }
      do {
        let folder = try FileManager.default.url(for: .cachesDirectory, in: .userDomainMask, appropriateFor: nil, create: true).appendingPathComponent("Camera")
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent("\(UUID().uuidString).jpg")
        try data.write(to: file)
        promise.resolve(file.absoluteString)
      } catch {
        promise.reject("ERR_CAMERA", "Fotoğraf yazılamadı")
      }
    }
  }
}

/// İki okuma arasındaki en kısa süre. Okuma uzun sürerse aradaki kareler atlanır.
let readEvery: TimeInterval = 0.15

#if targetEnvironment(simulator)
/// Simülatörde kamera yoktur: uygulamanın Belgeler klasöründeki `kamera.jpg` kameranın gördüğü sayfa yerine geçer. Telefon derlemesine girmez.
final class CameraFeed {
  let preview: CALayer = CALayer()
  var onLines: (([[String: Any]], CGSize) -> Void)?
  var onFail: (() -> Void)?
  private var timer: Timer?
  private let queue = DispatchQueue(label: "question-camera.frames")
  private var page: URL { FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("kamera.jpg") }

  func set(active: Bool, reading: Bool) {
    timer?.invalidate()
    timer = nil
    guard active else { return }
    guard let image = UIImage(contentsOfFile: page.path)?.cgImage else { onFail?(); return }
    preview.contents = image
    preview.contentsGravity = .resizeAspectFill
    guard reading else { return }
    let size = CGSize(width: image.width, height: image.height)
    timer = Timer.scheduledTimer(withTimeInterval: readEvery, repeats: true) { [weak self] _ in
      self?.queue.async {
        guard let now = UIImage(contentsOfFile: self?.page.path ?? "")?.cgImage else { return }
        let request = TextLines.request()
        try? VNImageRequestHandler(cgImage: now).perform([request])
        let lines = TextLines.read(request)
        DispatchQueue.main.async {
          self?.preview.contents = now
          self?.onLines?(lines, size)
        }
      }
    }
  }

  func takePicture(flash: Bool, done: @escaping (Data?) -> Void) { done(try? Data(contentsOf: page)) }
}
#else
final class CameraFeed: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate, AVCapturePhotoCaptureDelegate {
  var onLines: (([[String: Any]], CGSize) -> Void)?
  var onFail: (() -> Void)?
  let preview: AVCaptureVideoPreviewLayer

  private let session = AVCaptureSession()
  private let photos = AVCapturePhotoOutput()
  private let frames = AVCaptureVideoDataOutput()
  /// Oturumun kurulması ve başlaması uzun sürebilir; ekranı bekletmesin.
  private let sessionQueue = DispatchQueue(label: "question-camera.session")
  private let frameQueue = DispatchQueue(label: "question-camera.frames", qos: .userInitiated)
  private var ready = false
  private var wanted = false
  private var observers: [NSObjectProtocol] = []
  private var waiting: [Int64: (Data?) -> Void] = [:]
  // Yalnızca frameQueue üzerinde.
  private var isReading = false
  private var lastRead: TimeInterval = 0

  override init() {
    preview = AVCaptureVideoPreviewLayer(session: session)
    preview.videoGravity = .resizeAspectFill
    super.init()
    // Kamera servisi çökerse oturum kendiliğinden geri gelmez.
    observers.append(NotificationCenter.default.addObserver(forName: AVCaptureSession.runtimeErrorNotification, object: session, queue: nil) { [weak self] _ in
      self?.sessionQueue.async { if self?.wanted == true { self?.session.startRunning() } }
    })
  }

  deinit {
    observers.forEach(NotificationCenter.default.removeObserver)
    let session = self.session
    sessionQueue.async { if session.isRunning { session.stopRunning() } }
  }

  func set(active: Bool, reading: Bool) {
    frameQueue.async { self.isReading = active && reading }
    sessionQueue.async {
      self.wanted = active
      if active {
        guard self.setUp() else {
          DispatchQueue.main.async { self.onFail?() }
          return
        }
        if !self.session.isRunning { self.session.startRunning() }
      } else if self.session.isRunning {
        self.session.stopRunning()
      }
    }
  }

  private func setUp() -> Bool {
    if ready { return true }
    guard AVCaptureDevice.authorizationStatus(for: .video) == .authorized,
          let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back),
          let input = try? AVCaptureDeviceInput(device: device) else { return false }
    session.beginConfiguration()
    defer { session.commitConfiguration() }
    session.sessionPreset = .photo
    guard session.canAddInput(input), session.canAddOutput(photos), session.canAddOutput(frames) else { return false }
    session.addInput(input)
    session.addOutput(photos)
    photos.maxPhotoQualityPrioritization = .balanced
    frames.alwaysDiscardsLateVideoFrames = true
    frames.setSampleBufferDelegate(self, queue: frameQueue)
    session.addOutput(frames)
    // Ekran hep dik; kareler ve fotoğraf da dik gelsin.
    [photos.connection(with: .video), frames.connection(with: .video)].forEach { upright($0) }
    if (try? device.lockForConfiguration()) != nil {
      if device.isFocusModeSupported(.continuousAutoFocus) { device.focusMode = .continuousAutoFocus }
      if device.isAutoFocusRangeRestrictionSupported { device.autoFocusRangeRestriction = .near }
      device.unlockForConfiguration()
    }
    DispatchQueue.main.async { self.upright(self.preview.connection) }
    ready = true
    return true
  }

  private func upright(_ connection: AVCaptureConnection?) {
    guard let connection else { return }
    if #available(iOS 17.0, *) {
      if connection.isVideoRotationAngleSupported(90) { connection.videoRotationAngle = 90 }
    } else if connection.isVideoOrientationSupported {
      connection.videoOrientation = .portrait
    }
  }

  func captureOutput(_ output: AVCaptureOutput, didOutput buffer: CMSampleBuffer, from connection: AVCaptureConnection) {
    let now = ProcessInfo.processInfo.systemUptime
    guard isReading, now - lastRead >= readEvery, let image = CMSampleBufferGetImageBuffer(buffer) else { return }
    lastRead = now
    let request = TextLines.request()
    guard (try? VNImageRequestHandler(cvPixelBuffer: image).perform([request])) != nil else { return }
    let lines = TextLines.read(request)
    let size = CGSize(width: CVPixelBufferGetWidth(image), height: CVPixelBufferGetHeight(image))
    DispatchQueue.main.async { self.onLines?(lines, size) }
  }

  func takePicture(flash: Bool, done: @escaping (Data?) -> Void) {
    sessionQueue.async {
      guard self.ready, self.session.isRunning else { return DispatchQueue.main.async { done(nil) } }
      let settings = AVCapturePhotoSettings(format: [AVVideoCodecKey: AVVideoCodecType.jpeg])
      settings.photoQualityPrioritization = .balanced
      let mode: AVCaptureDevice.FlashMode = flash ? .on : .off
      if self.photos.supportedFlashModes.contains(mode) { settings.flashMode = mode }
      self.waiting[settings.uniqueID] = done
      self.photos.capturePhoto(with: settings, delegate: self)
    }
  }

  func photoOutput(_ output: AVCapturePhotoOutput, didFinishProcessingPhoto photo: AVCapturePhoto, error: Error?) {
    let id = photo.resolvedSettings.uniqueID
    let data = error == nil ? photo.fileDataRepresentation() : nil
    sessionQueue.async {
      guard let done = self.waiting.removeValue(forKey: id) else { return }
      DispatchQueue.main.async { done(data) }
    }
  }
}
#endif
