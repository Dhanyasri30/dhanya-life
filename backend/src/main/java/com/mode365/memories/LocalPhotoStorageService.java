package com.mode365.memories;

import com.mode365.common.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@Service
public class LocalPhotoStorageService implements PhotoStorageService {
    private static final Logger log = LoggerFactory.getLogger(LocalPhotoStorageService.class);
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");
    private static final Map<String, String> MIME_TO_EXT = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp"
    );

    private final Path rootDir;
    private final long maxPhotoBytes;
    private final String configuredProvider;

    public LocalPhotoStorageService(
            @Value("${app.memories.storage-dir:./data/memory-photos}") String storageDir,
            @Value("${app.memories.max-photo-bytes:10485760}") long maxPhotoBytes,
            @Value("${app.memories.provider:local}") String configuredProvider
    ) {
        this.rootDir = Paths.get(storageDir).toAbsolutePath().normalize();
        this.maxPhotoBytes = maxPhotoBytes;
        this.configuredProvider = configuredProvider == null ? "local" : configuredProvider.trim().toLowerCase();
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException e) {
            throw new IllegalStateException("Could not initialize private memory photo storage directory.", e);
        }
    }

    @Override
    public StoredPhoto store(UUID userId, UUID photoId, MultipartFile file) {
        if ("cloudinary".equals(configuredProvider)) {
            log.warn("Cloudinary provider selected without active SDK credentials; falling back to private local disk storage.");
        }
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Uploaded photo file is empty.");
        }
        if (file.getSize() > maxPhotoBytes) {
            throw ApiException.badRequest("Photo exceeds the maximum allowed size (" + (maxPhotoBytes / (1024 * 1024)) + " MB).");
        }

        String rawName = sanitizeFilename(file.getOriginalFilename());
        String extFromName = extractExtension(rawName);
        if (!ALLOWED_EXTENSIONS.contains(extFromName)) {
            throw ApiException.badRequest("Unsupported file type. Please upload JPG, JPEG, PNG, or WEBP images.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw ApiException.badRequest("Could not read uploaded photo bytes.");
        }

        String detectedMime = detectImageMime(bytes);
        if (detectedMime == null) {
            throw ApiException.badRequest("Invalid image file. Only genuine JPG, JPEG, PNG, and WEBP images are accepted.");
        }

        String canonicalExt = MIME_TO_EXT.get(detectedMime);
        String storageKey = userId + "/" + photoId + "." + canonicalExt;
        Path target = resolveSafe(storageKey);

        try {
            Files.createDirectories(target.getParent());
            Files.write(target, bytes, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
        } catch (IOException e) {
            log.error("Failed to store memory photo {}", storageKey, e);
            throw new IllegalStateException("Could not save uploaded photograph securely.", e);
        }

        return new StoredPhoto("LOCAL", storageKey, detectedMime, rawName, bytes.length);
    }

    @Override
    public byte[] loadBytes(String provider, String storageKey) {
        if (!"LOCAL".equalsIgnoreCase(provider)) {
            throw ApiException.notFound("Unsupported storage provider for direct download.");
        }
        Path target = resolveSafe(storageKey);
        if (!Files.exists(target) || !Files.isRegularFile(target)) {
            throw ApiException.notFound("Photograph file not found.");
        }
        try {
            return Files.readAllBytes(target);
        } catch (IOException e) {
            log.error("Failed reading memory photo {}", storageKey, e);
            throw new IllegalStateException("Could not load photograph.", e);
        }
    }

    @Override
    public void delete(String provider, String storageKey) {
        if (!"LOCAL".equalsIgnoreCase(provider) || storageKey == null || storageKey.isBlank()) {
            return;
        }
        try {
            Path target = resolveSafe(storageKey);
            Files.deleteIfExists(target);
        } catch (Exception e) {
            log.warn("Could not remove photo file {}: {}", storageKey, e.getMessage());
        }
    }

    @Override
    public void moveToTrash(String provider, String storageKey) {
        if (!"LOCAL".equalsIgnoreCase(provider) || storageKey == null || storageKey.isBlank()) return;
        try {
            Path src = resolveSafe(storageKey);
            if (!Files.exists(src)) return;
            Path trashRoot = rootDir.resolve(".trash").normalize();
            Path dst = trashRoot.resolve(storageKey).normalize();
            if (!dst.startsWith(trashRoot)) return;
            Files.createDirectories(dst.getParent());
            Files.move(src, dst, StandardCopyOption.REPLACE_EXISTING);
        } catch (Exception e) {
            log.warn("Could not move photo {} to trash: {}", storageKey, e.getMessage());
        }
    }

    @Override
    public void restoreFromTrash(String provider, String storageKey) {
        if (!"LOCAL".equalsIgnoreCase(provider) || storageKey == null || storageKey.isBlank()) return;
        try {
            Path trashRoot = rootDir.resolve(".trash").normalize();
            Path src = trashRoot.resolve(storageKey).normalize();
            if (!src.startsWith(trashRoot) || !Files.exists(src)) return;
            Path dst = resolveSafe(storageKey);
            Files.createDirectories(dst.getParent());
            Files.move(src, dst, StandardCopyOption.REPLACE_EXISTING);
        } catch (Exception e) {
            log.warn("Could not restore photo {} from trash: {}", storageKey, e.getMessage());
        }
    }

    @Override
    public void deleteFromTrash(String provider, String storageKey) {
        if (!"LOCAL".equalsIgnoreCase(provider) || storageKey == null || storageKey.isBlank()) return;
        try {
            Path trashRoot = rootDir.resolve(".trash").normalize();
            Path target = trashRoot.resolve(storageKey).normalize();
            if (target.startsWith(trashRoot)) Files.deleteIfExists(target);
        } catch (Exception e) {
            log.warn("Could not purge trashed photo {}: {}", storageKey, e.getMessage());
        }
    }

    @Override
    public void deleteAllForUser(UUID userId) {
        if (userId == null) return;
        deleteDirectoryTree(rootDir, rootDir.resolve(userId.toString()).normalize());
        Path trashRoot = rootDir.resolve(".trash").normalize();
        deleteDirectoryTree(trashRoot, trashRoot.resolve(userId.toString()).normalize());
    }

    private void deleteDirectoryTree(Path base, Path target) {
        if (!target.startsWith(base) || !Files.exists(target)) {
            return;
        }
        try (var stream = Files.walk(target)) {
            stream.sorted(Comparator.reverseOrder()).forEach(path -> {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ex) {
                    log.warn("Failed cleaning up photo path {}: {}", path, ex.getMessage());
                }
            });
        } catch (IOException e) {
            log.warn("Failed walking user photo directory {}: {}", target, e.getMessage());
        }
    }

    private Path resolveSafe(String storageKey) {
        if (storageKey == null || storageKey.contains("..") || storageKey.startsWith("/") || storageKey.startsWith("\\")) {
            throw ApiException.badRequest("Invalid photo storage reference.");
        }
        Path resolved = rootDir.resolve(storageKey).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw ApiException.badRequest("Invalid photo storage path.");
        }
        return resolved;
    }

    private String sanitizeFilename(String name) {
        if (name == null || name.isBlank()) return "memory-photo.jpg";
        String base = Paths.get(name.replace('\\', '/')).getFileName().toString();
        String cleaned = base.replaceAll("[^a-zA-Z0-9._-]", "_");
        return cleaned.length() > 200 ? cleaned.substring(cleaned.length() - 200) : cleaned;
    }

    private String extractExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        if (idx < 0 || idx == filename.length() - 1) return "";
        return filename.substring(idx + 1).toLowerCase(Locale.ROOT);
    }

    private String detectImageMime(byte[] bytes) {
        if (bytes == null || bytes.length < 12) return null;
        // JPEG: FF D8 FF
        if ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if ((bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47
                && bytes[4] == 0x0D && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A) {
            return "image/png";
        }
        // WEBP: "RIFF" .... "WEBP"
        if (bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}
