package com.gamehub.app;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        int darkBg = Color.parseColor("#131314");
        EdgeToEdge.enable(this, SystemBarStyle.dark(darkBg), SystemBarStyle.dark(darkBg));
        getWindow().getDecorView().setBackgroundColor(darkBg);
    }
}
