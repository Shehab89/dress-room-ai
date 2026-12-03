plugins { id("com.android.application") }

android {
    namespace = "com.dressroom.app"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.dressroom.app"
        minSdk = 21
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }
    buildTypes {
        release { isMinifyEnabled = false }
    }
}

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.5.0")
}
