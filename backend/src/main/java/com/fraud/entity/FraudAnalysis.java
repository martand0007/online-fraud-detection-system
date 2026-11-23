
package com.fraud.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "fraud_analyses")
public class FraudAnalysis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String channel;

    private String phoneNumber;

    private String senderEmail;

    private String senderName;

    @Column(length = 500)
    private String subject;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String inputText;

    private Integer durationSeconds;

    private String direction;

    private Double messageRisk;

    private Double urlRisk;

    private Double riskScore;

    private String classification;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String urlsJson;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String reasonsJson;

    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getChannel() {
        return channel;
    }

    public void setChannel(String channel) {
        this.channel = channel;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getSenderEmail() {
        return senderEmail;
    }

    public void setSenderEmail(String senderEmail) {
        this.senderEmail = senderEmail;
    }

    public String getSenderName() {
        return senderName;
    }

    public void setSenderName(String senderName) {
        this.senderName = senderName;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getInputText() {
        return inputText;
    }

    public void setInputText(String inputText) {
        this.inputText = inputText;
    }

    public Integer getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(Integer durationSeconds) {
        this.durationSeconds = durationSeconds;
    }

    public String getDirection() {
        return direction;
    }

    public void setDirection(String direction) {
        this.direction = direction;
    }

    public Double getMessageRisk() {
        return messageRisk;
    }

    public void setMessageRisk(Double messageRisk) {
        this.messageRisk = messageRisk;
    }

    public Double getUrlRisk() {
        return urlRisk;
    }

    public void setUrlRisk(Double urlRisk) {
        this.urlRisk = urlRisk;
    }

    public Double getRiskScore() {
        return riskScore;
    }

    public void setRiskScore(Double riskScore) {
        this.riskScore = riskScore;
    }

    public String getClassification() {
        return classification;
    }

    public void setClassification(String classification) {
        this.classification = classification;
    }

    public String getUrlsJson() {
        return urlsJson;
    }

    public void setUrlsJson(String urlsJson) {
        this.urlsJson = urlsJson;
    }

    public String getReasonsJson() {
        return reasonsJson;
    }

    public void setReasonsJson(String reasonsJson) {
        this.reasonsJson = reasonsJson;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
