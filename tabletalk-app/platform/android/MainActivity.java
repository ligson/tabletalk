package org.tabletalk.offline;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;

public final class MainActivity extends Activity {
    private WebView view;
    private PermissionRequest microphone;
    private void answerMic(boolean allowed) {
        if (microphone == null) return;
        if (allowed) microphone.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        else microphone.deny();
        microphone = null;
    }
    @Override public void onRequestPermissionsResult(int code, String[] names, int[] grants) {
        super.onRequestPermissionsResult(code, names, grants);
        if (code == 42) answerMic(grants.length > 0 && grants[0] == 0);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        view = new WebView(this);
        view.setFitsSystemWindows(true);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(false);
        view.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest req) {
                if (microphone != null || !"file:///android_asset/index.html".equals(view.getUrl())
                    || !"file".equals(req.getOrigin().getScheme())
                    || !java.util.Arrays.asList(req.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) {
                    req.deny();
                    return;
                }
                microphone = req;
                String permission = android.Manifest.permission.RECORD_AUDIO;
                if (checkSelfPermission(permission) == 0) answerMic(true);
                else requestPermissions(new String[]{permission}, 42);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest req) {
                if (microphone == req) microphone = null;
            }
        });
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true;
            }
        });
        setContentView(view);
        view.loadUrl("file:///android_asset/index.html");
    }

    @Override public void onBackPressed() {
        view.evaluateJavascript("document.querySelector('header') ? (menu(),true) : false",
            value -> { if (!"true".equals(value)) finish(); });
    }
    @Override protected void onPause() { view.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); view.onResume(); }
    @Override protected void onDestroy() { view.destroy(); super.onDestroy(); }
}
