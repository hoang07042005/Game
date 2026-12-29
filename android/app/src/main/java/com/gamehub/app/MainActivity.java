package com.gamehub.app;

import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean isDarkTheme;
    private boolean isFullscreenMode;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        isDarkTheme = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        applySystemBarTheme(isDarkTheme);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void setDarkMode(boolean isDark) { applySystemBarTheme(isDark); }
                @JavascriptInterface
                public void setOrientation(String mode) { applyOrientation(mode); }
                @JavascriptInterface
                public void setFullscreen(boolean enable) { applyFullscreen(enable); }
            }, "GameHubNative");
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && isFullscreenMode) applyFullscreenInternal(true);
    }

    private void applyOrientation(String mode) {
        runOnUiThread(() -> {
            if ("landscape".equalsIgnoreCase(mode)) {
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                applyFullscreenInternal(true);
            } else if ("portrait".equalsIgnoreCase(mode)) {
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
                applyFullscreenInternal(false);
            } else {
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                applyFullscreenInternal(false);
            }
        });
    }

    private void applyFullscreen(boolean enable) {
        runOnUiThread(() -> applyFullscreenInternal(enable));
    }

    private void applyFullscreenInternal(boolean enable) {
        isFullscreenMode = enable;
        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.layoutInDisplayCutoutMode = enable
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;
            window.setAttributes(lp);
        }
        WindowCompat.setDecorFitsSystemWindows(window, !enable);
        View decor = window.getDecorView();
        WindowInsetsControllerCompat ctl = WindowCompat.getInsetsController(window, decor);
        if (enable) {
            int bg = Color.parseColor("#090a0d");
            window.setStatusBarColor(bg);
            window.setNavigationBarColor(bg);
            decor.setBackgroundColor(bg);
            if (ctl != null) {
                ctl.setAppearanceLightStatusBars(false);
                ctl.setAppearanceLightNavigationBars(false);
                ctl.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                ctl.hide(WindowInsetsCompat.Type.systemBars());
            }
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
                decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN);
            }
        } else {
            applySystemBarThemeInternal(isDarkTheme);
            if (ctl != null) ctl.show(WindowInsetsCompat.Type.systemBars());
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        }
    }

    private void applySystemBarTheme(boolean isDark) {
        isDarkTheme = isDark;
        runOnUiThread(() -> { if (!isFullscreenMode) applySystemBarThemeInternal(isDark); });
    }

    private void applySystemBarThemeInternal(boolean isDark) {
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
    }
}
