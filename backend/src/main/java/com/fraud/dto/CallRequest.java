package com.fraud.dto;
public record CallRequest(String transcript, String phoneNumber, Integer durationSeconds, String direction) {}
