package com.fraud.gmail;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class GmailAutoScanScheduler {

    private final GmailOAuthService oauthService;
    private final GmailScanService scanService;

    public GmailAutoScanScheduler(
            GmailOAuthService oauthService,
            GmailScanService scanService) {

        this.oauthService = oauthService;
        this.scanService = scanService;
    }

    @Value("${gmail.polling.enabled:true}")
    private boolean enabled;

    @Scheduled(
        fixedDelayString = "${gmail.polling.fixed-delay-ms:60000}",
        initialDelayString = "${gmail.polling.initial-delay-ms:15000}"
    )
    public void automaticallyScanGmail() {

        if (!enabled) {
            return;
        }

        if (!oauthService.isConnected()) {
            System.out.println(
                "[GMAIL AUTO SCAN] Gmail is not connected. Waiting..."
            );
            return;
        }

        try {
            System.out.println(
                "[GMAIL AUTO SCAN] Checking for new emails..."
            );

            Map<String, Object> result =
                scanService.scanInbox(20);

            System.out.println(
                "[GMAIL AUTO SCAN] Completed. Fetched: "
                + result.get("fetched")
                + ", Analyzed: "
                + result.get("analyzed")
                + ", Skipped: "
                + result.get("skipped")
            );

        } catch (Exception e) {
            System.err.println(
                "[GMAIL AUTO SCAN] Scanning failed: "
                + e.getMessage()
            );
        }
    }
}
