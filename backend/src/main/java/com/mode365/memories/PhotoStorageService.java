package com.mode365.memories;

import org.springframework.web.multipart.MultipartFile;
import java.util.UUID;

public interface PhotoStorageService {
    record StoredPhoto(
            String provider,
            String storageKey,
            String contentType,
            String originalFilename,
            long fileSizeBytes
    ) {}

    StoredPhoto store(UUID userId, UUID photoId, MultipartFile file);

    byte[] loadBytes(String provider, String storageKey);

    void delete(String provider, String storageKey);

    void moveToTrash(String provider, String storageKey);

    void restoreFromTrash(String provider, String storageKey);

    void deleteFromTrash(String provider, String storageKey);

    void deleteAllForUser(UUID userId);
}
