package com.fraud;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FraudBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(FraudBackendApplication.class, args);
    }
}
