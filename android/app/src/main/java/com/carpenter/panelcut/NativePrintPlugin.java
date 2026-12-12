package com.carpenter.panelcut;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NativePrint")
public class NativePrintPlugin extends Plugin {

    @PluginMethod
    public void print(PluginCall call) {
        String jobName = call.getString("jobName", "تقطيع ألواح — تقرير التقطيع");
        if (jobName == null || jobName.trim().isEmpty()) {
            jobName = "تقطيع ألواح — تقرير التقطيع";
        }
        final String finalJobName = jobName;

        if (getActivity() == null) {
            call.reject("Activity unavailable");
            return;
        }

        getActivity().runOnUiThread(() -> {
            try {
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                PrintManager printManager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                if (webView == null || printManager == null) {
                    call.reject("Print service unavailable");
                    return;
                }

                PrintDocumentAdapter printAdapter = webView.createPrintDocumentAdapter(finalJobName);
                PrintAttributes attributes = new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                        .build();

                printManager.print(finalJobName, printAdapter, attributes);
                call.resolve();
            } catch (Exception e) {
                call.reject("Failed to open print dialog: " + e.getMessage(), e);
            }
        });
    }
}
