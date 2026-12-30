plugins { id("com.android.application") version "8.7.3"; id("org.jetbrains.kotlin.android") version "2.1.10" }
android {
    namespace = "ir.amin.widget"; compileSdk = 35
    defaultConfig { applicationId = "ir.amin.widget"; minSdk = 26; targetSdk = 34; versionCode = 2; versionName = "0.2" }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
