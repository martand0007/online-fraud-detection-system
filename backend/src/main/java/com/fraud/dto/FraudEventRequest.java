
package com.fraud.dto;

import jakarta.validation.constraints.NotBlank;

public record FraudEventRequest(

        @NotBlank(message = "Source is required")
        String source,

        @NotBlank(message = "Content is required")
        String content,

        String phoneNumber,
        String senderEmail,
        String senderName,
        String subject,
        Integer durationSeconds,
        String direction

) {}
