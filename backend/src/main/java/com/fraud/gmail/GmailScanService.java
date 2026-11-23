
package com.fraud.gmail;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fraud.entity.FraudAnalysis;
import com.fraud.entity.GmailScannedMessage;
import com.fraud.repository.GmailScannedMessageRepository;
import com.fraud.service.FraudAnalysisHistoryService;
import com.fraud.service.FraudService;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class GmailScanService {

    private final GmailOAuthService oauthService;
    private final GmailScannedMessageRepository scannedRepository;
    private final FraudService fraudService;
    private final FraudAnalysisHistoryService historyService;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public GmailScanService(
            GmailOAuthService oauthService,
            GmailScannedMessageRepository scannedRepository,
            FraudService fraudService,
            FraudAnalysisHistoryService historyService,
            ObjectMapper objectMapper) {

        this.oauthService = oauthService;
        this.scannedRepository = scannedRepository;
        this.fraudService = fraudService;
        this.historyService = historyService;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newHttpClient();
    }

    public Map<String, Object> scanInbox(int maxResults)
            throws Exception {

        if (maxResults < 1 || maxResults > 20) {
            throw new IllegalArgumentException(
                    "maxResults must be between 1 and 20."
            );
        }

        String accessToken = oauthService.getAccessToken();

        String listUrl =
                "https://gmail.googleapis.com/gmail/v1/users/me/messages"
                + "?maxResults=" + maxResults
                + "&q=" + encode("in:inbox newer_than:7d");

        HttpRequest listRequest = HttpRequest.newBuilder()
                .uri(URI.create(listUrl))
                .header("Authorization", "Bearer " + accessToken)
                .GET()
                .build();

        HttpResponse<String> listResponse = httpClient.send(
                listRequest,
                HttpResponse.BodyHandlers.ofString()
        );

        if (listResponse.statusCode() != 200) {
            throw new IllegalStateException(
                    "Gmail message listing failed. HTTP "
                            + listResponse.statusCode()
            );
        }

        JsonNode messagesJson =
                objectMapper.readTree(listResponse.body())
                        .path("messages");

        int fetched = 0;
        int analyzed = 0;
        int skipped = 0;

        List<Map<String, Object>> results = new ArrayList<>();

        if (!messagesJson.isArray()) {
            return summary(fetched, analyzed, skipped, results);
        }

        for (JsonNode messageNode : messagesJson) {

            String messageId = messageNode.path("id").asText("");

            if (messageId.isBlank()) {
                continue;
            }

            if (scannedRepository.existsByMessageId(messageId)) {
                skipped++;
                continue;
            }

            JsonNode message = fetchMessage(
                    messageId, accessToken
            );

            fetched++;

            JsonNode payload = message.path("payload");

            String sender = getHeader(payload, "From");
            String subject = getHeader(payload, "Subject");

            String senderEmail = extractEmail(sender);
            String senderName = extractName(sender);

            String body = extractBody(payload);

            String content = subject + "\n" + body;

            if (content.isBlank()) {
                content = "(Email has no readable text content)";
            }

            Map<String, Object> prediction =
                    fraudService.analyzeText(content);

            FraudAnalysis saved = historyService.saveAnalysis(
                    "EMAIL",
                    content,
                    null,
                    senderEmail,
                    senderName,
                    subject,
                    null,
                    null,
                    prediction
            );

            GmailScannedMessage scanned =
                    new GmailScannedMessage();

            scanned.setMessageId(messageId);
            scannedRepository.save(scanned);

            Map<String, Object> item = new LinkedHashMap<>();

            item.put("analysisId", saved.getId());
            item.put("sender", senderEmail);
            item.put("subject", subject);
            item.put("riskScore", prediction.get("riskScore"));
            item.put("classification",
                    prediction.get("classification"));

            results.add(item);
            analyzed++;
        }

        return summary(fetched, analyzed, skipped, results);
    }

    private JsonNode fetchMessage(
            String messageId,
            String accessToken) throws Exception {

        String url =
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/"
                + encode(messageId)
                + "?format=full";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Authorization", "Bearer " + accessToken)
                .GET()
                .build();

        HttpResponse<String> response = httpClient.send(
                request,
                HttpResponse.BodyHandlers.ofString()
        );

        if (response.statusCode() != 200) {
            throw new IllegalStateException(
                    "Could not fetch Gmail message. HTTP "
                            + response.statusCode()
            );
        }

        return objectMapper.readTree(response.body());
    }

    private String getHeader(JsonNode payload, String name) {

        for (JsonNode header : payload.path("headers")) {
            if (header.path("name").asText()
                    .equalsIgnoreCase(name)) {
                return header.path("value").asText("");
            }
        }

        return "";
    }

    private String extractBody(JsonNode payload) {

        String plainText = findMimePart(payload, "text/plain");

        if (!plainText.isBlank()) {
            return plainText;
        }

        String html = findMimePart(payload, "text/html");

        return html
                .replaceAll("(?is)<script[^>]*>.*?</script>", " ")
                .replaceAll("(?is)<style[^>]*>.*?</style>", " ")
                .replaceAll("(?i)<br\\s*/?>", "\n")
                .replaceAll("(?i)</p\\s*>", "\n")
                .replaceAll("<[^>]+>", " ")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private String findMimePart(
            JsonNode part,
            String mimeType) {

        if (part.path("mimeType").asText()
                .equalsIgnoreCase(mimeType)) {

            String data = part.path("body")
                    .path("data").asText("");

            if (!data.isBlank()) {
                try {
                    return new String(
                            Base64.getUrlDecoder().decode(data),
                            StandardCharsets.UTF_8
                    );
                } catch (IllegalArgumentException ignored) {
                    return "";
                }
            }
        }

        for (JsonNode child : part.path("parts")) {
            String result = findMimePart(child, mimeType);

            if (!result.isBlank()) {
                return result;
            }
        }

        return "";
    }

    private String extractEmail(String sender) {

        Matcher matcher = Pattern.compile(
                "<([^<>]+@[^<>]+)>"
        ).matcher(sender);

        if (matcher.find()) {
            return matcher.group(1).trim();
        }

        return sender.contains("@") ? sender.trim() : "";
    }

    private String extractName(String sender) {

        int start = sender.indexOf('<');

        if (start > 0) {
            return sender.substring(0, start)
                    .replace("\"", "")
                    .trim();
        }

        return "";
    }

    private String encode(String value) {
        return java.net.URLEncoder.encode(
                value,
                StandardCharsets.UTF_8
        );
    }

    private Map<String, Object> summary(
            int fetched,
            int analyzed,
            int skipped,
            List<Map<String, Object>> results) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("status", "success");
        response.put("fetched", fetched);
        response.put("analyzed", analyzed);
        response.put("skipped", skipped);
        response.put("results", results);

        return response;
    }
}

