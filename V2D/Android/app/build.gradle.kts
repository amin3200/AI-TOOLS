plugins { id("com.android.application") version "8.7.3"; id("org.jetbrains.kotlin.android") version "2.1.10" }
android {
 namespace = "ir.aai.v2d"; compileSdk = 35
 defaultConfig { applicationId = "ir.aai.v2d"; minSdk = 29; targetSdk = 34; versionCode = 4; versionName = "0.4"; ndk { abiFilters += "arm64-v8a" } }
 packaging { jniLibs { useLegacyPackaging = true } }
 // The release key comes from repository secrets; without it the debug key is used.
 val releaseKey = System.getenv("RELEASE_KEYSTORE_FILE")
 signingConfigs {
  if (releaseKey != null) create("release") {
   storeFile = file(releaseKey); storePassword = System.getenv("RELEASE_KEYSTORE_PASSWORD")
   keyAlias = "v2d"; keyPassword = System.getenv("RELEASE_KEYSTORE_PASSWORD")
  }
 }
 buildTypes { getByName("release") { signingConfig = signingConfigs.getByName(if (releaseKey != null) "release" else "debug") } }
 compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
 kotlinOptions { jvmTarget = "17" }
}
dependencies {
 implementation("io.github.junkfood02.youtubedl-android:library:0.18.1")
 implementation("io.github.junkfood02.youtubedl-android:ffmpeg:0.18.1")
}
