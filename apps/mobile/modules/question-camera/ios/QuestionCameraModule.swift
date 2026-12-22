import ExpoModulesCore

public class QuestionCameraModule: Module {
  public func definition() -> ModuleDefinition {
    Name("QuestionCamera")

    View(QuestionCameraView.self) {
      Events("onLines", "onFail")

      Prop("active") { (view: QuestionCameraView, active: Bool) in view.active = active }
      Prop("reading") { (view: QuestionCameraView, reading: Bool) in view.reading = reading }
      Prop("flash") { (view: QuestionCameraView, flash: Bool) in view.flash = flash }

      OnViewDidUpdateProps { view in view.update() }

      AsyncFunction("takePicture") { (view: QuestionCameraView, promise: Promise) in view.takePicture(promise) }
    }
  }
}
