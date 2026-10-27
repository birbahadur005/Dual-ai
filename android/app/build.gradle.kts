plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.kapt)
    alias(libs.plugins.compose.compiler)
}

android {
    namespace = "com.dualvision.ai"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.dualvision.ai"
        minSdk = 28
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables {
            useSupportLibrary = true
        }

        ndk {
            abiFilters += listOf("armeabi-v7a", "arm64-v8a", "x86", "x86_64")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    // Jetpack Compose & Material 3
    implementation(platform("androidx.compose:compose-bom:2024.10.01"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.navigation:navigation-compose:2.8.3")

    // CameraX (Concurrent Camera & VideoCapture)
    val cameraxVersion = "1.4.0"
    implementation("androidx.camera:camera-core:\${cameraxVersion}")
    implementation("androidx.camera:camera-camera2:\${cameraxVersion}")
    implementation("androidx.camera:camera-lifecycle:\${cameraxVersion}")
    implementation("androidx.camera:camera-video:\${cameraxVersion}")
    implementation("androidx.camera:camera-view:\${cameraxVersion}")
    implementation("androidx.camera:camera-extensions:\${cameraxVersion}")

    // TensorFlow Lite (On-device AI with GPU Delegate)
    val tfliteVersion = "2.14.0"
    implementation("org.tensorflow:tensorflow-lite:\${tfliteVersion}")
    implementation("org.tensorflow:tensorflow-lite-gpu:\${tfliteVersion}")
    implementation("org.tensorflow:tensorflow-lite-gpu-api:\${tfliteVersion}")
    implementation("org.tensorflow:tensorflow-lite-support:0.4.4")

    // Room Database
    val roomVersion = "2.6.1"
    implementation("androidx.room:room-runtime:\${roomVersion}")
    implementation("androidx.room:room-ktx:\${roomVersion}")
    kapt("androidx.room:room-compiler:\${roomVersion}")

    // Coroutines & Concurrency
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.8.1")

    // Coil for Compose image loading
    implementation("io.coil-kt:coil-compose:2.7.0")

    // Accompanist Permissions
    implementation("com.google.accompanist:accompanist-permissions:0.36.0")

    // WorkManager for background uploads & compression
    implementation("androidx.work:work-runtime-ktx:2.9.1")
}
