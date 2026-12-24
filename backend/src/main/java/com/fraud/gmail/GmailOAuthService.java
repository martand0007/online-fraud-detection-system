
package com.fraud.gmail;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GmailOAuthService {

    private final GmailTokenStore tokenStore;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final String scope;

    private final Map<String, Instant> pendingStates =
            new ConcurrentHashMap<>();

    public GmailOAuthService(
            GmailTokenStore tokenStore,
            ObjectMapper objectMapper,
            @Value("${gmail.client-id}") String clientId,
            @Value("${gmail.client-secret}") String clientSecret,
            @Value("${gmail.redirect-uri}") String redirectUri,
            @Value("${gmail.scope}") String scope) {

        this.tokenStore = tokenStore;
        this.objectMapper = objectMapper;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
        this.scope = scope;
        this.httpClient = HttpClient.newHttpClient();
    }

    public String createAuthorizationUrl() {

        cleanupStates();

        byte[] randomBytes = new byte[32];
        new java.security.SecureRandom().nextBytes(randomBytes);

        String state = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        pendingStates.put(state, Instant.now().plusSeconds(300));

        return "https://accounts.google.com/o/oauth2/v2/auth"
                + "?client_id=" + encode(clientId)
                + "&redirect_uri=" + encode(redirectUri)
                + "&response_type=code"
                + "&scope=" + encode(scope)
                + "&access_type=offline"
                + "&prompt=consent"
                + "&state=" + encode(state);
    }

    public void exchangeAuthorizationCode(
            String code,
            String state) throws Exception {

        Instant expiry = pendingStates.remove(state);

        if (expiry == null || expiry.isBefore(Instant.now())) {
            throw new IllegalArgumentException(
                    "Invalid or expired OAuth state. Please reconnect."
            );
        }

        Map<String, String> form = Map.of(
                "code", code,
                "client_id", clientId,
                "client_secret", clientSecret,
                "redirect_uri", redirectUri,
                "grant_type", "authorization_code"
        );

        Map<String, Object> response = postTokenRequest(form);

        if (!response.containsKey("access_token")) {
            throw new IllegalStateException(
                    "Google did not return an access token."
            );
        }

        response.put(
                "expires_at",
                Instant.now().plusSeconds(
                        ((Number) response.getOrDefault(
                                "expires_in", 3600
                        )).longValue()
                ).toEpochMilli()
        );

        tokenStore.save(response);
    }

    public synchronized String getAccessToken() throws Exception {

        Map<String, Object> tokens = tokenStore.load();

        if (tokens.isEmpty()) {
            throw new IllegalStateException(
                    "Gmail is not connected. Connect your Google account first."
            );
        }

        long expiresAt = ((Number) tokens.getOrDefault(
                "expires_at", 0
        )).longValue();

        if (Instant.now().toEpochMilli() < expiresAt - 60_000) {
            return tokens.get("access_token").toString();
        }

        Object refreshToken = tokens.get("refresh_token");

        if (refreshToken == null) {
            throw new IllegalStateException(
                    "Refresh token missing. Please reconnect Gmail."
            );
        }

        Map<String, String> form = Map.of(
                "client_id", clientId,
                "client_secret", clientSecret,
                "refresh_token", refreshToken.toString(),
                "grant_type", "refresh_token"
        );

        Map<String, Object> response = postTokenRequest(form);

        if (!response.containsKey("access_token")) {
            throw new IllegalStateException(
                    "Could not refresh Gmail access token."
            );
        }

        response.put(
                "refresh_token", refreshToken.toString()
        );

        response.put(
                "expires_at",
                Instant.now().plusSeconds(
                        ((Number) response.getOrDefault(
                                "expires_in", 3600
                        )).longValue()
                ).toEpochMilli()
        );

        tokenStore.save(response);

        return response.get("access_token").toString();
    }

    public boolean isConnected() {
        return tokenStore.exists();
    }

    public void disconnect() throws Exception {
        tokenStore.clear();
    }

    private Map<String, Object> postTokenRequest(
            Map<String, String> form) throws Exception {

        StringBuilder body = new StringBuilder();

        for (Map.Entry<String, String> entry : form.entrySet()) {
            if (!body.isEmpty()) {
                body.append("&");
            }

            body.append(encode(entry.getKey()))
                    .append("=")
                    .append(encode(entry.getValue()));
        }

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(
                        "https://oauth2.googleapis.com/token"
                ))
                .header(
                        "Content-Type",
                        "application/x-www-form-urlencoded"
                )
                .POST(HttpRequest.BodyPublishers.ofString(
                        body.toString()
                ))
                .build();

        HttpResponse<String> response = httpClient.send(
                request,
                HttpResponse.BodyHandlers.ofString()
        );

        if (response.statusCode() < 200
                || response.statusCode() >= 300) {

            String errorCode = "unknown";
            String errorDescription = "No description";

            try {
                Map<String, Object> errorResponse = objectMapper.readValue(
                        response.body(),
                        new TypeReference<Map<String, Object>>() {}
                );

                errorCode = String.valueOf(
                        errorResponse.getOrDefault("error", "unknown")
                );

                errorDescription = String.valueOf(
                        errorResponse.getOrDefault(
                                "error_description", "No description"
                        )
                );
            } catch (Exception ignored) {
                // Do not log the raw response body.
            }

            throw new IllegalStateException(
                    "Google OAuth request failed with HTTP "
                            + response.statusCode()
                            + " (" + errorCode + "): "
                            + errorDescription
            );
        }

        return objectMapper.readValue(
                response.body(),
                new TypeReference<Map<String, Object>>() {}
        );
    }

    private String encode(String value) {
        return URLEncoder.encode(
                value,
                StandardCharsets.UTF_8
        );
    }

    private void cleanupStates() {
        Instant now = Instant.now();
        pendingStates.entrySet().removeIf(
                entry -> entry.getValue().isBefore(now)
        );
    }
}

