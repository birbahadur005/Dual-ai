# DualVision AI - Android Dual-Camera AI Enhancement & Adaptive Compression

An AI-enabled mobile camera app inspired by the research project *"An Artificial Intelligence-Enabled Image Processing Method and Apparatus Thereof"*.

One tap captures both the front (selfie) and rear (environment) cameras simultaneously, executes on-device neural enhancement (DnCNN denoising, CLAHE contrast correction, unsharp edge detail sharpening, and optional super-resolution), and adaptively compresses both frames based on content entropy and network telemetry before persistent storage or cloud sharing.

---

## 🛠 Tech Stack & Architecture

- **Language:** Kotlin (JVM 17)
- **UI Framework:** Jetpack Compose (Material 3)
- **Camera Engine:** CameraX 1.4.0 (Concurrent Camera bindings with rapid sequential fallback)
- **On-Device AI:** TensorFlow Lite 2.14.0 (GPU Delegate with OpenCL/Vulkan backend)
- **Database:** Room 2.6.1 (Linked `CapturePairEntity` with EXIF and compression telemetry)
- **Architecture:** Clean Architecture + MVVM + Kotlin Coroutines / StateFlow
- **Min SDK:** 28 (Android 9.0 Pie)
- **Target SDK:** 35 (Android 15)

---

## 📂 Project Architecture

```
com.dualvision.ai
├── DualVisionApplication.kt     # App lifecycle & TFLite delegate initialization
├── MainActivity.kt              # Single-Activity Jetpack Compose navigation host
├── camera/
│   ├── ConcurrentCameraManager  # Dual stream orchestration & sequential fallback
│   └── CameraCaptureResult      # Front/Back bitmaps + latency metrics
├── ai/
│   ├── TfLiteEnhancementEngine  # Neural pipeline (DnCNN, CLAHE, Unsharp, Super-Res)
│   └── EnhancementConfig        # User toggles & Auto-Enhance parameters
├── compression/
│   ├── AdaptiveCompressionEngine# Shannon entropy calculator & network-adaptive quality
│   └── VideoDifferencingEngine  # Frame differencing to drop redundant video frames
├── data/
│   ├── db/
│   │   ├── AppDatabase.kt       # Room database definition
│   │   ├── CapturePairEntity.kt # Linked capture schema
│   │   └── CaptureDao.kt        # CRUD operations & storage analytics
│   └── repository/
│       └── CaptureRepository.kt # Reactive data layer
└── ui/
    ├── CameraScreen.kt          # Split-screen & Picture-in-Picture viewfinders
    ├── EnhancementScreen.kt     # Interactive Before/After comparison slider
    ├── GalleryScreen.kt         # Linked dual pair grid with date filters
    ├── DashboardScreen.kt       # KPIs: storage saved, avg latency, GPU status
    └── SettingsScreen.kt        # Resolutions, compression levels, filter toggles
```

---

## 🚀 Building & Running the Android App

### 1. Requirements
- Android Studio Ladybug (2024.2.1+) or newer
- Android SDK 35 installed
- JDK 17
- Physical Android device with Android 9.0+ (recommended for physical concurrent dual camera testing)

### 2. Adding Custom TFLite Models
Place your customized TFLite models in:
`app/src/main/assets/models/`

Supported models:
- `dncnn_denoise_float16.tflite` (Input: [1, H, W, 3] Float32, Output: [1, H, W, 3])
- `esrgan_2x_superres.tflite` (Input: [1, H, W, 3], Output: [1, 2H, 2W, 3])

### 3. Build via Command Line
```bash
# Build Debug APK
./gradlew assembleDebug

# Build Release APK
./gradlew assembleRelease
```

The compiled APK will be located at:
`app/build/outputs/apk/release/app-release.apk`
