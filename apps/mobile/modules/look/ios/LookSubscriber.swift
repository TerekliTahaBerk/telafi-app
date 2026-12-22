import ExpoModulesCore

/// Hesap > Görünüm'de seçilen tema JavaScript yüklenmeden önce pencereye uygulanır; açılışta öteki tema görünmez.
/// Kaydı `src/data/appearance.ts` yazar.
public class LookSubscriber: ExpoAppDelegateSubscriber {
  public func subscriberDidRegister() {
    NotificationCenter.default.addObserver(forName: UIWindow.didBecomeVisibleNotification, object: nil, queue: nil) { note in
      guard let window = note.object as? UIWindow else { return }
      MainActor.assumeIsolated {
        switch UserDefaults.standard.string(forKey: "look") {
        case "light": window.overrideUserInterfaceStyle = .light
        case "dark": window.overrideUserInterfaceStyle = .dark
        default: break
        }
        // Klavye ve uyarı pencereleri uygulamanın temasını belirlemez.
        guard window.windowLevel == .normal, !window.subviews.contains(where: { $0 is LookFollower }) else { return }
        window.addSubview(LookFollower())
      }
    }
  }
}

/// React Native kenarlık ve gölge rengini görünümün değil iş parçacığının temasından çözer. Uygulamanın teması telefonunkinden
/// ayrıysa sonradan değişen kenarlık yanlış temada kalırdı; bu görünmez görünüm iş parçacığını pencerenin temasında tutar.
private final class LookFollower: UIView {
  init() {
    super.init(frame: .zero)
    isHidden = true
    NotificationCenter.default.addObserver(self, selector: #selector(follow), name: UIApplication.didBecomeActiveNotification, object: nil)
  }

  required init?(coder: NSCoder) { nil }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    follow()
  }

  override func traitCollectionDidChange(_ previous: UITraitCollection?) {
    super.traitCollectionDidChange(previous)
    follow()
  }

  /// UIKit geri çağrı bitince eski temayı yerine koyar; bu yüzden bir sonraki turda yazılır.
  @objc private func follow() {
    DispatchQueue.main.async { [weak self] in
      guard let style = self?.window?.traitCollection.userInterfaceStyle else { return }
      UITraitCollection.current = UITraitCollection(traitsFrom: [UITraitCollection.current, UITraitCollection(userInterfaceStyle: style)])
    }
  }
}
