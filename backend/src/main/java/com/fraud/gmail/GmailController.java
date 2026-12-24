
package com.fraud.gmail;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.Map;

@CrossOrigin(origins = {
        "http://localhost:5173",
        "https://localhost:5173",
        "http://192.168.1.47:5173",
        "https://192.168.1.47:5173"
})
@RestController
@RequestMapping("/api/gmail")
public class GmailController {

    private final GmailOAuthService gmailOAuthService;
    private final GmailScanService gmailScanService;

    @Value("${gmail.polling.enabled:true}")
    private boolean pollingEnabled;

    @Value("${gmail.polling.fixed-delay-ms:60000}")
    private long pollingInterval;

    @Value("${gmail.polling.initial-delay-ms:15000}")
    private long initialDelay;

    public GmailController(
            GmailOAuthService gmailOAuthService,
            GmailScanService gmailScanService) {

        this.gmailOAuthService = gmailOAuthService;
        this.gmailScanService = gmailScanService;
    }

    @GetMapping("/connect")
    public void connect(HttpServletResponse response)
            throws IOException {

        response.sendRedirect(
                gmailOAuthService.createAuthorizationUrl()
        );
    }

    @GetMapping("/oauth2/callback")
    public ResponseEntity<Map<String, String>> callback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error) {

        try {
            if (error != null) {
                return ResponseEntity.badRequest().body(
                        Map.of(
                                "status", "error",
                                "message", "Google authorization was denied."
                        )
                );
            }

            if (code == null || state == null) {
                return ResponseEntity.badRequest().body(
                        Map.of(
                                "status", "error",
                                "message", "Authorization code or state missing."
                        )
                );
            }

            gmailOAuthService.exchangeAuthorizationCode(code, state);

            return ResponseEntity.ok(
                    Map.of(
                            "status", "connected",
                            "message", "Gmail connected successfully."
                    )
            );

        } catch (Exception e) {
            System.err.println("Gmail OAuth callback failed:");
            e.printStackTrace();

            return ResponseEntity.badRequest().body(
                    Map.of(
                            "status", "error",
                            "message", "Gmail connection failed."
                    )
            );
        }
    }

    @GetMapping("/status")
    public Map<String, Object> status() {

        return Map.of(
                "connected",
                gmailOAuthService.isConnected()
        );
    }

    @GetMapping("/auto-status")
    public Map<String, Object> autoStatus() {

        return Map.of(
                "monitoringEnabled", pollingEnabled,
                "gmailConnected", gmailOAuthService.isConnected(),
                "pollingIntervalSeconds", pollingInterval / 1000,
                "initialDelaySeconds", initialDelay / 1000,
                "mode", "LOCAL_BACKEND_POLLING"
        );
    }

    @PostMapping("/scan")
    public ResponseEntity<?> scanInbox(
            @RequestParam(defaultValue = "10") int maxResults) {

        try {
            if (!gmailOAuthService.isConnected()) {
                return ResponseEntity.status(401).body(
                        Map.of(
                                "status", "error",
                                "message", "Connect Gmail before scanning."
                        )
                );
            }

            Map<String, Object> result =
                    gmailScanService.scanInbox(maxResults);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            System.err.println("Invalid Gmail scan request:");
            e.printStackTrace();

            return ResponseEntity.badRequest().body(
                    Map.of(
                            "status", "error",
                            "message", e.getMessage()
                    )
            );

        } catch (Exception e) {
            System.err.println("Gmail inbox scanning failed:");
            e.printStackTrace();

            return ResponseEntity.internalServerError().body(
                    Map.of(
                            "status", "error",
                            "message", "Gmail scanning failed. Check backend logs."
                    )
            );
        }
    }

    @PostMapping("/disconnect")
    public ResponseEntity<Map<String, String>> disconnect() {

        try {
            gmailOAuthService.disconnect();

            return ResponseEntity.ok(
                    Map.of(
                            "status", "disconnected",
                            "message", "Gmail disconnected successfully."
                    )
            );

        } catch (Exception e) {
            System.err.println("Gmail disconnect failed:");
            e.printStackTrace();

            return ResponseEntity.internalServerError().body(
                    Map.of(
                            "status", "error",
                            "message", "Could not disconnect Gmail."
                    )
            );
        }
    }
}
