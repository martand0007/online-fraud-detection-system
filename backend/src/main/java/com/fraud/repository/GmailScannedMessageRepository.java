
package com.fraud.repository;

import com.fraud.entity.GmailScannedMessage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GmailScannedMessageRepository
        extends JpaRepository<GmailScannedMessage, Long> {

    boolean existsByMessageId(String messageId);
}

