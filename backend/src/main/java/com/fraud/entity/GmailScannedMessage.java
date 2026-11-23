
package com.fraud.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "gmail_scanned_messages",
    uniqueConstraints = {
        @UniqueConstraint(columnNames = "message_id")
    }
)
public class GmailScannedMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "message_id", nullable = false, unique = true)
    private String messageId;

    private LocalDateTime scannedAt;

    @PrePersist
    public void prePersist() {
        scannedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getMessageId() {
        return messageId;
    }

    public void setMessageId(String messageId) {
        this.messageId = messageId;
    }

    public LocalDateTime getScannedAt() {
        return scannedAt;
    }
}

