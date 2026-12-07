plugins { id("com.android.application") version "8.7.3"; id("org.jetbrains.kotlin.android") version "2.1.10" }
android {
 namespace = "ir.amin.ytd"; compileSdk = 35
 defaultConfig { applicationId = "ir.amin.ytd"; minSdk = 29; targetSdk = 34; versionCode = 1; versionName = "0.1"; ndk { abiFilters += "arm64-v8a" } }
 packaging { jniLibs { useLegacyPackaging = true } }
 compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
 kotlinOptions { jvmTarget = "17" }
}
dependencies {
 implementation("io.github.junkfood02.youtubedl-android:library:0.17.3")
 implementation("io.github.junkfood02.youtubedl-android:ffmpeg:0.17.3")
}
