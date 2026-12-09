package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.exception.BusinessException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.util.UUID;

/**
 * Centralized file storage service for supplier documents.
 * Stores files on the local filesystem under ${app.file.storage.path}.
 * Only the relative path is stored in the database, not file content.
 *
 * NOTE: For production, this should be replaced with cloud storage (S3, Azure Blob, etc.)
 */
@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);

    private final Path storageRoot;

    public FileStorageService(@Value("${app.file.storage.path}") String storagePath) {
        this.storageRoot = Paths.get(storagePath).toAbsolutePath().normalize();
        try {
            Files.createDirectories(storageRoot);
            log.info("File storage initialized at: {}", storageRoot);
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize file storage at: " + storagePath, e);
        }
    }

    /**
     * Stores an uploaded file for a supplier.
     * @return the stored relative file path (to be persisted in the database)
     */
    public String store(MultipartFile file, Long supplierId) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("FILE_EMPTY", "Cannot store an empty file.");
        }

        String originalFilename = file.getOriginalFilename();
        String extension = getExtension(originalFilename);
        String storedFileName = UUID.randomUUID() + extension;

        Path supplierDir = storageRoot.resolve("suppliers/" + supplierId);
        try {
            Files.createDirectories(supplierDir);
            Path targetPath = supplierDir.resolve(storedFileName);
            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, targetPath, StandardCopyOption.REPLACE_EXISTING);
            }
            String relativePath = "suppliers/" + supplierId + "/" + storedFileName;
            log.debug("Stored file for supplier {}: {}", supplierId, relativePath);
            return relativePath;
        } catch (IOException e) {
            throw new BusinessException("FILE_STORAGE_ERROR", "Failed to store file: " + e.getMessage());
        }
    }

    /**
     * Retrieves a stored file as a byte array.
     */
    public byte[] retrieve(String storedRelativePath) {
        Path filePath = storageRoot.resolve(storedRelativePath).normalize();
        if (!filePath.startsWith(storageRoot)) {
            throw new BusinessException("FILE_ACCESS_DENIED", "Invalid file path.");
        }
        try {
            return Files.readAllBytes(filePath);
        } catch (IOException e) {
            throw new BusinessException("FILE_NOT_FOUND", "File not found: " + storedRelativePath);
        }
    }

    /**
     * Deletes a stored file.
     */
    public void delete(String storedRelativePath) {
        Path filePath = storageRoot.resolve(storedRelativePath).normalize();
        if (!filePath.startsWith(storageRoot)) {
            throw new BusinessException("FILE_ACCESS_DENIED", "Invalid file path.");
        }
        try {
            Files.deleteIfExists(filePath);
        } catch (IOException e) {
            log.warn("Could not delete file: {}", storedRelativePath, e);
        }
    }

    private String getExtension(String filename) {
        if (filename == null || !filename.contains(".")) return "";
        return filename.substring(filename.lastIndexOf("."));
    }
}
