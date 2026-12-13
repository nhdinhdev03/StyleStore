package com.shopethethao.service;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/upload")
public class UploadImageController {

    private static final Logger logger = LoggerFactory.getLogger(UploadImageController.class);
    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024L * 1024L; // 5MB
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif");

    private Path getBaseImagesDir() {
        return Paths.get(System.getProperty("user.dir"), "src", "main", "resources", "static", "images")
                .toAbsolutePath()
                .normalize();
    }

    private Path resolveSafePath(String fileName) {
        if (fileName == null || fileName.isBlank()
                || fileName.contains("..")
                || fileName.contains("/")
                || fileName.contains("\\")) {
            return null;
        }
        Path baseDir = getBaseImagesDir();
        Path resolved = baseDir.resolve(fileName).normalize();
        return resolved.startsWith(baseDir) ? resolved : null;
    }

    private String validateAndExtractExtension(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn tệp hình ảnh để tải lên.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("Kích thước tệp vượt quá giới hạn 5MB.");
        }
        String originalName = file.getOriginalFilename();
        if (originalName == null || !originalName.contains(".")) {
            throw new IllegalArgumentException("Tệp không có phần mở rộng hợp lệ.");
        }
        String ext = originalName.substring(originalName.lastIndexOf('.')).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new IllegalArgumentException("Chỉ chấp nhận định dạng ảnh JPG, JPEG, PNG, WEBP hoặc GIF.");
        }
        String contentType = file.getContentType();
        if (contentType != null && !ALLOWED_MIME_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Loại MIME của tệp hình ảnh không được hỗ trợ.");
        }
        return ext;
    }

    private MediaType resolveMediaType(Path imagePath) {
        try {
            String probed = Files.probeContentType(imagePath);
            if (probed != null) {
                return MediaType.parseMediaType(probed);
            }
        } catch (Exception ignored) {
            // fallback to extension check below
        }
        String name = imagePath.getFileName().toString().toLowerCase(Locale.ROOT);
        if (name.endsWith(".png")) return MediaType.IMAGE_PNG;
        if (name.endsWith(".gif")) return MediaType.IMAGE_GIF;
        if (name.endsWith(".webp")) return MediaType.parseMediaType("image/webp");
        return MediaType.IMAGE_JPEG;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Resource> readImage(@PathVariable String id) {
        Path imagePath = resolveSafePath(id);
        if (imagePath == null || !Files.exists(imagePath) || !Files.isRegularFile(imagePath)) {
            return ResponseEntity.notFound().build();
        }
        try {
            Resource resource = new UrlResource(imagePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return ResponseEntity.ok()
                        .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                        .contentType(resolveMediaType(imagePath))
                        .body(resource);
            }
            return ResponseEntity.notFound().build();
        } catch (MalformedURLException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping
    public ResponseEntity<?> uploadImageA(@RequestParam("file_to_upload") MultipartFile file) {
        Map<String, String> response = new HashMap<>();
        try {
            String ext = validateAndExtractExtension(file);
            Path baseDir = getBaseImagesDir();
            Files.createDirectories(baseDir);

            String uniqueFileName = UUID.randomUUID() + ext;
            Path targetPath = baseDir.resolve(uniqueFileName).normalize();
            if (!targetPath.startsWith(baseDir)) {
                return ResponseEntity.badRequest().body(Map.of("error", "Đường dẫn tệp không hợp lệ."));
            }

            file.transferTo(targetPath.toFile());

            response.put("fieldName", uniqueFileName);
            response.put("filename", uniqueFileName);
            response.put("mimetype", file.getContentType());
            response.put("originalName", Paths.get(file.getOriginalFilename()).getFileName().toString());
            response.put("path", "/api/upload/" + uniqueFileName);
            response.put("size", Long.toString(file.getSize()));

            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            response.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(response);
        } catch (IOException e) {
            logger.error("Upload failed: {}", e.getMessage());
            response.put("error", "Không thể lưu tệp hình ảnh.");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PutMapping("/{imageName}")
    public ResponseEntity<?> updateImage(
            @PathVariable String imageName,
            @RequestParam("file_to_upload") MultipartFile file) {
        Path existingPath = resolveSafePath(imageName);
        if (existingPath == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Tên tệp không hợp lệ."));
        }
        ResponseEntity<?> uploadResult = uploadImageA(file);
        if (uploadResult.getStatusCode().is2xxSuccessful() && Files.exists(existingPath)) {
            try {
                Files.deleteIfExists(existingPath);
            } catch (IOException e) {
                logger.warn("Could not delete old image {}: {}", imageName, e.getMessage());
            }
        }
        return uploadResult;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteImage(@PathVariable String id) {
        Path imagePath = resolveSafePath(id);
        if (imagePath == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Tên tệp không hợp lệ."));
        }
        try {
            Files.deleteIfExists(imagePath);
            return ResponseEntity.ok(Map.of("message", "Xóa thành công"));
        } catch (IOException e) {
            logger.error("Failed to delete image {}: {}", id, e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Không thể xóa hình ảnh."));
        }
    }
}
