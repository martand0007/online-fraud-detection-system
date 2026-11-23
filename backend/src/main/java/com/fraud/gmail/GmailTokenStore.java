
package com.fraud.gmail;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermission;
import java.util.Map;
import java.util.Set;

@Component
public class GmailTokenStore {

    private final ObjectMapper objectMapper;
    private final Path tokenPath;

    public GmailTokenStore(
            ObjectMapper objectMapper,
            @Value("${gmail.token-file}") String tokenFile) {

        this.objectMapper = objectMapper;
        this.tokenPath = Path.of(tokenFile);
    }

    public synchronized void save(Map<String, Object> tokens)
            throws IOException {

        Path directory = tokenPath.getParent();

        if (directory != null) {
            Files.createDirectories(directory);
            setPermissions(
                    directory,
                    Set.of(
                            PosixFilePermission.OWNER_READ,
                            PosixFilePermission.OWNER_WRITE,
                            PosixFilePermission.OWNER_EXECUTE
                    )
            );
        }

        objectMapper.writeValue(tokenPath.toFile(), tokens);

        setPermissions(
                tokenPath,
                Set.of(
                        PosixFilePermission.OWNER_READ,
                        PosixFilePermission.OWNER_WRITE
                )
        );
    }

    public synchronized Map<String, Object> load()
            throws IOException {

        if (!Files.exists(tokenPath)) {
            return Map.of();
        }

        return objectMapper.readValue(
                tokenPath.toFile(),
                new TypeReference<Map<String, Object>>() {}
        );
    }

    public synchronized boolean exists() {
        return Files.exists(tokenPath);
    }

    public synchronized void clear() throws IOException {
        Files.deleteIfExists(tokenPath);
    }

    private void setPermissions(
            Path path,
            Set<PosixFilePermission> permissions) throws IOException {

        try {
            Files.setPosixFilePermissions(path, permissions);
        } catch (UnsupportedOperationException ignored) {
            // POSIX permissions are not supported on every operating system.
        }
    }
}

