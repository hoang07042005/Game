package com.gamehub.app;

import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        boolean initialDark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        applySystemBarTheme(initialDark);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void setDarkMode(boolean isDark) { applySystemBarTheme(isDark); }
                @JavascriptInterface
                public void setOrientation(String mode) { applyOrientation(mode); }
            }, "GameHubNative");
        }
    }

    private void applyOrientation(String mode) {
        runOnUiThread(() -> {
            if ("landscape".equalsIgnoreCase(mode)) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            else if ("portrait".equalsIgnoreCase(mode)) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
            else setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        });
    }

    private void applySystemBarTheme(boolean isDark) {
        runOnUiThread(() -> {
            Window window = getWindow();
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            int bg = Color.parseColor(isDark ? "#131314" : "#FFFFFF");
            window.setStatusBarColor(bg);
            window.setNavigationBarColor(bg);
            window.getDecorView().setBackgroundColor(bg);
            WindowInsetsControllerCompat ctl = WindowCompat.getInsetsController(window, window.getDecorView());
            if (ctl != null) {
                ctl.setAppearanceLightStatusBars(!isDark);
                ctl.setAppearanceLightNavigationBars(!isDark);
            }
        });
    }
}
