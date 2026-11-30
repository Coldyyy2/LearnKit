import java.util.Properties

plugins {
    id("com.android.application")
}

// The web app lives one folder up. It is copied into the APK at build time, so there is only one copy of it.
val webApp: File = rootProject.projectDir.parentFile
val webAssets = layout.buildDirectory.dir("generated/webapp")
val copyWebApp by tasks.registering(Sync::class) {
    from(webApp) {
        include("index.html", "manifest.webmanifest", "css/**", "js/**", "icons/**", "fonts/**")
    }
    into(webAssets.map { it.dir("www") })
}
tasks.named("preBuild") { dependsOn(copyWebApp) }

// Release signing: android/keystore.properties (kept out of git) or LEARNKIT_* environment variables.
val signing = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.isFile) f.inputStream().use { load(it) }
    System.getenv("LEARNKIT_KEYSTORE")?.let { setProperty("storeFile", it) }
    System.getenv("LEARNKIT_KEYSTORE_PASSWORD")?.let { setProperty("storePassword", it) }
    System.getenv("LEARNKIT_KEY_ALIAS")?.let { setProperty("keyAlias", it) }
    System.getenv("LEARNKIT_KEY_PASSWORD")?.let { setProperty("keyPassword", it) }
}
val canSign = listOf("storeFile", "storePassword", "keyAlias", "keyPassword").all { !signing.getProperty(it).isNullOrBlank() }

android {
    namespace = "io.github.coldyyy2.learnkit"
    compileSdk = 36
    buildToolsVersion = "36.1.0"

    defaultConfig {
        applicationId = "io.github.coldyyy2.learnkit"
        minSdk = 24
        targetSdk = 36
        versionCode = 2
        versionName = "1.1.0"
    }

    sourceSets["main"].assets.srcDir(webAssets)

    signingConfigs {
        if (canSign) {
            create("release") {
                storeFile = rootProject.file(signing.getProperty("storeFile"))
                storePassword = signing.getProperty("storePassword")
                keyAlias = signing.getProperty("keyAlias")
                keyPassword = signing.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            // The app is a few hundred lines of Java: nothing worth shrinking.
            isMinifyEnabled = false
            if (canSign) signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
