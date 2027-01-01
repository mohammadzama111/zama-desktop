package com.zamastudio.zamadesktop;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;

/** Halka Chromium (WebView) browser window - Edge jaisa kaam, par system engine par. */
public class BrowserActivity extends Activity {
    private WebView web;
    private EditText url;
    private ProgressBar bar;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#0B1220"));

        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setPadding(10, 10, 10, 6);
        top.setGravity(Gravity.CENTER_VERTICAL);

        Button back = new Button(this);
        back.setText("←");
        back.setOnClickListener(v -> { if (web.canGoBack()) web.goBack(); });
        top.addView(back);

        url = new EditText(this);
        url.setSingleLine(true);
        url.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        url.setTextColor(Color.WHITE);
        url.setHintTextColor(Color.parseColor("#6C7C94"));
        url.setHint("https://...");
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        top.addView(url, lp);

        Button go = new Button(this);
        go.setText("Go");
        go.setOnClickListener(v -> load());
        top.addView(go);

        Button close = new Button(this);
        close.setText("✕");
        close.setOnClickListener(v -> finish());
        top.addView(close);

        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView v, int p) {
                bar.setProgress(p);
                bar.setVisibility(p >= 100 ? View.GONE : View.VISIBLE);
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String u) { url.setText(u); }
        });

        root.addView(top);
        root.addView(bar);
        root.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(root);

        String start = getIntent() != null ? getIntent().getStringExtra("url") : null;
        String first = (start == null || start.length() == 0) ? "https://zama-pc-web.onrender.com/" : start;
        if (!first.startsWith("http")) first = "https://" + first;
        url.setText(first);
        web.loadUrl(first);
    }

    private void load() {
        String u = url.getText().toString().trim();
        if (u.length() == 0) return;
        if (!u.startsWith("http")) u = "https://" + u;
        url.setText(u);
        web.loadUrl(u);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
