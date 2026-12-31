plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.android")
}

val storeFlavor = (project.findProperty("storeFlavor") as? String)?.takeIf { it.isNotEmpty() }
    ?: System.getenv("STORE_FLAVOR")?.takeIf { it.isNotEmpty() }
    ?: "foss"

val penFlavor = (project.findProperty("penFlavor") as? String)?.takeIf { it.isNotEmpty() }
    ?: System.getenv("PEN_FLAVOR")?.takeIf { it.isNotEmpty() }
    ?: "genericPen"

android {
    namespace = "com.readest.native_bridge"
    compileSdk = 36

    defaultConfig {
        minSdk = 23 // androidx.window needs it; the app itself is at 26.
        targetSdk = 36 // Keep the instrumented test APK aligned with the app.

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        consumerProguardFiles("consumer-rules.pro")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
    kotlinOptions {
        jvmTarget = "1.8"
    }

    sourceSets {
        getByName("main") {
            java.srcDirs(
                "src/main/java",
                "src/$storeFlavor/java",
                "src/$penFlavor/java"
            )
        }
    }
}

// Default builds never declare (or contact) the BOOX repository. The app
// module declares it too, as consumers resolve with their own repositories.
if (penFlavor == "booxPen" || findProperty("penFlavor") == "booxPen") {
    repositories {
        maven { url = uri("https://repo.boox.com/repository/maven-public/") }
    }
}

dependencies {
    if (penFlavor == "booxPen") {
        implementation("com.onyx.android.sdk:onyxsdk-pen:1.4.11") {
            // An old transitive dependency (easypermissions) drags in the pre-AndroidX
            // support library, which clashes with androidx.core.
            exclude(group = "com.android.support")
        }
        // The Pen SDK reflects into BOOX's framework classes, which Android hides
        // from apps that target a recent SDK (see BooxPenInputController).
        implementation("org.lsposed.hiddenapibypass:hiddenapibypass:6.1")
    }
    if (storeFlavor == "googleplay") {
        implementation("com.android.billingclient:billing:9.1.0")
        implementation("com.google.android.gms:play-services-base:18.5.0")
        implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.6.4")
    }
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("com.google.android.material:material:1.7.0")
    // EncryptedSharedPreferences (sync passphrase keychain backing).
    // Stays on the 1.1.0-alpha line because the stable 1.0.x release
    // doesn't support modern API targets cleanly; alpha is widely used
    // in production and the API is stable.
    implementation("androidx.security:security-crypto:1.1.0-alpha06")
    implementation("androidx.media:media:1.7.1")
    // Galaxy Z Fold cover screen: WindowAreaController (rear display presentation).
    implementation("androidx.window:window:1.5.1")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.1.5")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.1")
    implementation(project(":tauri-android"))
}
