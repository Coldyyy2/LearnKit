package io.github.coldyyy2.learnkit;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import java.util.Set;

/**
 * LearnKit for Android.
 *
 * The web app runs in a WebView and is served straight from the APK's assets (assets/www), under a
 * made-up https address that only this app answers. The app has no INTERNET permission, so nothing
 * can leave the phone. A small bridge ("LearnKitAndroid") gives the page what WebView lacks:
 * read-aloud through Android's text-to-speech, and saving drawings and backups.
 */
public class MainActivity extends Activity {

    /** Reserved by Android for serving app assets; it never reaches a real website. */
    static final String HOST = "appassets.androidplatform.net";
    static final String START_URL = "https://" + HOST + "/index.html";

    private static final int PICK_FILE = 1;
    private static final int ASK_STORAGE = 2;

    private WebView web;
    private TextToSpeech tts;
    /** 0 = starting, 1 = ready, -1 = no text-to-speech on this phone. */
    private volatile int ttsState = 0;
    private Locale ttsLocale;
    private boolean ttsLocaleOk;
    private ValueCallback<Uri[]> pendingPick;
    private byte[] pendingBytes;
    private String pendingName;
    private String pendingMime;

    // JavaScript is on because the app is a web app; the WebView only ever loads the app's own files.
    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.background));
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.background));
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 35) Api35.keepClearOfSystemBars(root);
        if (Build.VERSION.SDK_INT >= 33) Api33.handleBack(this);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // progress is kept in localStorage
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);                    // the layout is designed for its own font sizes
        s.setSupportZoom(false);

        web.setWebViewClient(new LocalFiles());
        web.setWebChromeClient(new FilePicker());
        web.addJavascriptInterface(new Bridge(), "LearnKitAndroid");

        tts = new TextToSpeech(this, status -> ttsState = status == TextToSpeech.SUCCESS ? 1 : -1);
        web.loadUrl(START_URL);
    }

    // ---------------------------------------------------------------------------------------------
    // Serving the app from the APK
    // ---------------------------------------------------------------------------------------------

    private final class LocalFiles extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String scheme = url.getScheme();
            // pictures the page makes itself (drawings, undo) stay inside WebView
            if ("data".equals(scheme) || "blob".equals(scheme) || "about".equals(scheme)) return null;
            if (!"https".equals(scheme) || !HOST.equals(url.getHost())) return blocked();
            String path = url.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
            if (path.contains("..")) return blocked();
            try {
                InputStream in = getAssets().open("www" + path);
                String type = mimeType(path);
                return new WebResourceResponse(type, type.startsWith("text/") || type.endsWith("json") ? "utf-8" : null, in);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if ("https".equals(url.getScheme()) && HOST.equals(url.getHost())) return false;
            // The app has no outside links; should one appear, it opens in the phone's browser.
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, url));
            } catch (ActivityNotFoundException ignored) {
                // nothing can open it
            }
            return true;
        }
    }

    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "utf-8", 403, "Blocked", null, new ByteArrayInputStream(new byte[0]));
    }

    static String mimeType(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".json") || p.endsWith(".webmanifest")) return "application/json";
        if (p.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    // ---------------------------------------------------------------------------------------------
    // What the page can ask for (window.LearnKitAndroid)
    // ---------------------------------------------------------------------------------------------

    private final class Bridge {
        @JavascriptInterface
        public boolean canSpeak() {
            return ttsState >= 0;
        }

        @JavascriptInterface
        public void speak(String text, String lang) {
            if (text == null || text.isEmpty()) return;
            runOnUiThread(() -> speakNow(text, lang == null ? "en-US" : lang));
        }

        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(() -> {
                if (ttsState == 1) tts.stop();
            });
        }

        @JavascriptInterface
        public void saveFile(String name, String mime, String base64) {
            if (name == null || mime == null || base64 == null) return;
            final byte[] bytes;
            try {
                bytes = Base64.decode(base64, Base64.DEFAULT);
            } catch (IllegalArgumentException e) {
                return;
            }
            runOnUiThread(() -> save(safeName(name), mime, bytes));
        }
    }

    // ---------------------------------------------------------------------------------------------
    // Read-aloud
    // ---------------------------------------------------------------------------------------------

    private void speakNow(String text, String lang) {
        if (ttsState != 1 || isFinishing()) return;
        Locale want = Locale.forLanguageTag(lang);
        if (!want.equals(ttsLocale)) {
            ttsLocale = want;
            ttsLocaleOk = tts.setLanguage(want) >= TextToSpeech.LANG_AVAILABLE;
            // Better silence than Polish words read with an English voice: tell the grown-up once.
            if (!ttsLocaleOk) {
                Toast.makeText(this, getString(R.string.no_voice, want.getDisplayLanguage(want)), Toast.LENGTH_LONG).show();
                return;
            }
            // The app cannot go online, so pick a voice that is installed on the phone.
            Voice best = null;
            Set<Voice> voices = null;
            try {
                voices = tts.getVoices();
            } catch (RuntimeException ignored) {
                // some engines throw while they are still loading
            }
            if (voices != null) {
                for (Voice v : voices) {
                    Locale vl = v.getLocale();
                    if (vl == null || !vl.getLanguage().equals(want.getLanguage()) || v.isNetworkConnectionRequired()) continue;
                    Set<String> features = v.getFeatures();
                    if (features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                    if (best == null || voiceScore(v, want) > voiceScore(best, want)) best = v;
                }
            }
            if (best != null) tts.setVoice(best);
        }
        if (!ttsLocaleOk) return;
        tts.setSpeechRate(0.92f);
        tts.setPitch(1.15f);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "learnkit");
    }

    private static int voiceScore(Voice v, Locale want) {
        int score = v.getQuality();
        if (want.getCountry().equals(v.getLocale().getCountry())) score += 1000;
        return score;
    }

    // ---------------------------------------------------------------------------------------------
    // Saving drawings (Pictures/LearnKit) and backups (Download/LearnKit)
    // ---------------------------------------------------------------------------------------------

    static String safeName(String name) {
        String n = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (n.isEmpty() || n.startsWith(".")) n = "learnkit" + n;
        return n.length() > 100 ? n.substring(n.length() - 100) : n;
    }

    private void save(String name, String mime, byte[] bytes) {
        boolean picture = mime.startsWith("image/");
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                values.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, (picture ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS) + "/LearnKit");
                ContentResolver resolver = getContentResolver();
                Uri item = resolver.insert(picture ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (item == null) throw new IOException("could not create " + name);
                try (OutputStream out = resolver.openOutputStream(item)) {
                    if (out == null) throw new IOException("could not open " + name);
                    out.write(bytes);
                }
            } else {
                if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                    pendingName = name;
                    pendingMime = mime;
                    pendingBytes = bytes;
                    requestPermissions(new String[] {Manifest.permission.WRITE_EXTERNAL_STORAGE}, ASK_STORAGE);
                    return;
                }
                @SuppressWarnings("deprecation")
                File dir = new File(Environment.getExternalStoragePublicDirectory(picture ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS), "LearnKit");
                if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("could not create " + dir);
                File file = freeFile(dir, name);
                try (OutputStream out = new FileOutputStream(file)) {
                    out.write(bytes);
                }
                MediaScannerConnection.scanFile(this, new String[] {file.getAbsolutePath()}, new String[] {mime}, null);
            }
            Toast.makeText(this, picture ? R.string.saved_pictures : R.string.saved_downloads, Toast.LENGTH_LONG).show();
        } catch (IOException | RuntimeException e) {
            Toast.makeText(this, R.string.save_failed, Toast.LENGTH_LONG).show();
        }
    }

    /** "name.png", or "name (2).png" if that is taken. */
    private static File freeFile(File dir, String name) {
        File f = new File(dir, name);
        int dot = name.lastIndexOf('.');
        String base = dot > 0 ? name.substring(0, dot) : name;
        String ext = dot > 0 ? name.substring(dot) : "";
        for (int i = 2; f.exists() && i < 1000; i++) f = new File(dir, base + " (" + i + ")" + ext);
        return f;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != ASK_STORAGE || pendingBytes == null) return;
        byte[] bytes = pendingBytes;
        pendingBytes = null;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) save(pendingName, pendingMime, bytes);
        else Toast.makeText(this, R.string.save_failed, Toast.LENGTH_LONG).show();
    }

    // ---------------------------------------------------------------------------------------------
    // Restoring a backup (the page's file picker)
    // ---------------------------------------------------------------------------------------------

    private final class FilePicker extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (pendingPick != null) pendingPick.onReceiveValue(null);
            pendingPick = callback;
            // Backup files are often not labelled as JSON on phones, so every file is offered;
            // the app checks the contents itself.
            Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
            pick.addCategory(Intent.CATEGORY_OPENABLE);
            pick.setType("*/*");
            try {
                startActivityForResult(Intent.createChooser(pick, null), PICK_FILE);
                return true;
            } catch (ActivityNotFoundException e) {
                pendingPick = null;
                return false;
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == PICK_FILE) {
            if (pendingPick != null) pendingPick.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            pendingPick = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    // ---------------------------------------------------------------------------------------------
    // Back button: the page steps back (out of a game, back home); from home the app goes to the background
    // ---------------------------------------------------------------------------------------------

    void askPageToGoBack() {
        web.evaluateJavascript("window.LKAndroidBack ? LKAndroidBack() : 'exit'", result -> {
            if (!"\"handled\"".equals(result)) moveTaskToBack(true);
        });
    }

    // Only Android 12 and older come here; newer versions use the callback registered in Api33.
    @SuppressLint("GestureBackNavigation")
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        askPageToGoBack();
    }

    // ---------------------------------------------------------------------------------------------
    // Lifecycle
    // ---------------------------------------------------------------------------------------------

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
        web.pauseTimers();   // nothing runs (or counts as screen time) in the background
        if (ttsState == 1) tts.stop();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.resumeTimers();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        if (web != null) {
            web.removeJavascriptInterface("LearnKitAndroid");
            web.destroy();
        }
        super.onDestroy();
    }

    /** Android 13+: back gestures arrive through this callback. */
    private static final class Api33 {
        static void handleBack(MainActivity activity) {
            if (Build.VERSION.SDK_INT < 33) return;
            activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, activity::askPageToGoBack);
        }
    }

    /** Android 15+ draws apps edge to edge: keep the page clear of the status bar, navigation bar and keyboard. */
    private static final class Api35 {
        static void keepClearOfSystemBars(View root) {
            if (Build.VERSION.SDK_INT < 35) return;
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                return WindowInsets.CONSUMED;
            });
        }
    }
}
