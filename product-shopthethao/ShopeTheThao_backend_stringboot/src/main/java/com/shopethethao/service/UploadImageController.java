package com.shopethethao.service;

import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.MalformedURLException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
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
import org.springframework.web.bind.annotation.RequestBody;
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
    private static final int MAX_URL_REDIRECTS = 3;
    private static final Duration URL_FETCH_TIMEOUT = Duration.ofSeconds(10);
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif");

    private final HttpClient urlFetchClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    @Value("${app.upload.dir:}")
    private String configuredUploadDir;

    /**
     * Collects candidate legacy image folders regardless of the JVM working directory
     * (backend root, repo root, or IDE launcher cwd).
     */
    private List<Path> getLegacyCandidateDirs() {
        String userDir = System.getProperty("user.dir");
        Set<Path> candidates = new LinkedHashSet<>();
        candidates.add(Paths.get(userDir, "src", "main", "resources", "static", "images").toAbsolutePath().normalize());
        candidates.add(Paths.get(userDir, "product-shopthethao", "ShopeTheThao_backend_stringboot", "src", "main", "resources", "static", "images").toAbsolutePath().normalize());
        candidates.add(Paths.get(userDir, "ShopeTheThao_backend_stringboot", "src", "main", "resources", "static", "images").toAbsolutePath().normalize());
        return new ArrayList<>(candidates);
    }

    /**
     * Primary directory for saving newly uploaded files:
     * 1) Explicit UPLOAD_DIR / app.upload.dir if configured (recommended for production)
     * 2) Existing backend static/images folder detected relative to user.dir
     * 3) External ./uploads folder (safe fallback when running from a standalone JAR)
     */
    private Path getBaseImagesDir() {
        if (configuredUploadDir != null && !configuredUploadDir.isBlank()) {
            return Paths.get(configuredUploadDir.trim()).toAbsolutePath().normalize();
        }
        for (Path candidate : getLegacyCandidateDirs()) {
            if (Files.isDirectory(candidate)) {
                return candidate;
            }
        }
        return Paths.get(System.getProperty("user.dir"), "uploads").toAbsolutePath().normalize();
    }

    private boolean isValidFileName(String fileName) {
        return fileName != null
                && !fileName.isBlank()
                && !fileName.contains("..")
                && !fileName.contains("/")
                && !fileName.contains("\\")
                && !fileName.contains("\0");
    }

    private Path resolveSafePath(Path baseDir, String fileName) {
        if (!isValidFileName(fileName)) {
            return null;
        }
        Path resolved = baseDir.resolve(fileName).normalize();
        return resolved.startsWith(baseDir) ? resolved : null;
    }

    private Path resolveSafePath(String fileName) {
        return resolveSafePath(getBaseImagesDir(), fileName);
    }

    private Path findExistingImagePath(String fileName) {
        if (!isValidFileName(fileName)) {
            return null;
        }
        Path primary = resolveSafePath(getBaseImagesDir(), fileName);
        if (primary != null && Files.isRegularFile(primary)) {
            return primary;
        }
        for (Path candidateDir : getLegacyCandidateDirs()) {
            Path p = resolveSafePath(candidateDir, fileName);
            if (p != null && Files.isRegularFile(p)) {
                return p;
            }
        }
        return null;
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
        if (!isValidFileName(id)) {
            return ResponseEntity.badRequest().build();
        }
        Path imagePath = findExistingImagePath(id);
        if (imagePath != null) {
            try {
                Resource resource = new UrlResource(imagePath.toUri());
                if (resource.exists() && resource.isReadable()) {
                    return ResponseEntity.ok()
                            .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                            .contentType(resolveMediaType(imagePath))
                            .body(resource);
                }
            } catch (MalformedURLException e) {
                logger.warn("Malformed image URL for {}: {}", id, e.getMessage());
            }
        }
        // Fallback to packaged classpath static/images when running from a standalone JAR
        Resource cpResource = new ClassPathResource("static/images/" + id);
        if (cpResource.exists() && cpResource.isReadable()) {
            MediaType mediaType = resolveMediaType(Paths.get(id));
            return ResponseEntity.ok()
                    .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                    .contentType(mediaType)
                    .body(cpResource);
        }
        return ResponseEntity.notFound().build();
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

    private URI validatePublicHttpUri(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            throw new IllegalArgumentException("Vui lòng nhập đường dẫn hình ảnh hợp lệ.");
        }
        URI uri;
        try {
            uri = URI.create(rawUrl.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Đường dẫn hình ảnh không đúng định dạng URL.");
        }
        String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase(Locale.ROOT) : "";
        if (!"http".equals(scheme) && !"https".equals(scheme)) {
            throw new IllegalArgumentException("Chỉ hỗ trợ tải ảnh từ đường dẫn http:// hoặc https://.");
        }
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new IllegalArgumentException("URL không chứa tên miền hợp lệ.");
        }
        try {
            InetAddress[] addresses = InetAddress.getAllByName(host);
            for (InetAddress addr : addresses) {
                byte[] raw = addr.getAddress();
                boolean isIpv6UniqueLocal = raw.length == 16 && (raw[0] & (byte) 0xFE) == (byte) 0xFC;
                if (addr.isAnyLocalAddress()
                        || addr.isLoopbackAddress()
                        || addr.isLinkLocalAddress()
                        || addr.isSiteLocalAddress()
                        || addr.isMulticastAddress()
                        || isIpv6UniqueLocal) {
                    throw new IllegalArgumentException("Không được phép tải ảnh từ địa chỉ mạng nội bộ.");
                }
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("Không thể phân giải tên miền của đường dẫn ảnh.");
        }
        return uri;
    }

    private String resolveExtensionFromMimeOrUrl(String contentType, URI uri) {
        if (contentType != null) {
            String baseMime = contentType.split(";")[0].trim().toLowerCase(Locale.ROOT);
            if ("image/png".equals(baseMime)) return ".png";
            if ("image/webp".equals(baseMime)) return ".webp";
            if ("image/gif".equals(baseMime)) return ".gif";
            if ("image/jpeg".equals(baseMime) || "image/jpg".equals(baseMime)) return ".jpg";
        }
        String path = uri.getPath() != null ? uri.getPath().toLowerCase(Locale.ROOT) : "";
        for (String ext : ALLOWED_EXTENSIONS) {
            if (path.endsWith(ext)) {
                return ext;
            }
        }
        return null;
    }

    private byte[] readBoundedBytes(InputStream in, long maxBytes) throws IOException {
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        long total = 0;
        int n;
        while ((n = in.read(buffer)) != -1) {
            total += n;
            if (total > maxBytes) {
                throw new IllegalArgumentException("Ảnh tải về vượt quá giới hạn 5MB.");
            }
            out.write(buffer, 0, n);
        }
        return out.toByteArray();
    }

    @PostMapping("/from-url")
    public ResponseEntity<?> uploadImageFromUrl(@RequestBody(required = false) Map<String, String> body) {
        Map<String, String> response = new HashMap<>();
        try {
            String rawUrl = body != null ? body.get("url") : null;
            URI currentUri = validatePublicHttpUri(rawUrl);

            HttpResponse<InputStream> resp = null;
            for (int hop = 0; hop <= MAX_URL_REDIRECTS; hop++) {
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(currentUri)
                        .timeout(URL_FETCH_TIMEOUT)
                        .header("User-Agent", "Mozilla/5.0 (compatible; StyleStoreImageFetcher/1.0)")
                        .header("Accept", "image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.8")
                        .GET()
                        .build();
                resp = urlFetchClient.send(req, HttpResponse.BodyHandlers.ofInputStream());
                int status = resp.statusCode();
                if (status >= 300 && status < 400) {
                    resp.body().close();
                    String location = resp.headers().firstValue("Location").orElse("");
                    if (location.isBlank()) {
                        throw new IllegalArgumentException("Đường dẫn ảnh chuyển hướng không hợp lệ.");
                    }
                    currentUri = validatePublicHttpUri(currentUri.resolve(location).toString());
                    resp = null;
                    continue;
                }
                break;
            }

            if (resp == null || resp.statusCode() < 200 || resp.statusCode() >= 300) {
                if (resp != null) resp.body().close();
                response.put("error", "Không thể tải ảnh từ đường dẫn đã nhập (máy chủ gốc từ chối hoặc không tồn tại).");
                return ResponseEntity.badRequest().body(response);
            }

            String contentType = resp.headers().firstValue("Content-Type").orElse("");
            String baseMime = contentType.split(";")[0].trim().toLowerCase(Locale.ROOT);
            if (!baseMime.isEmpty() && !ALLOWED_MIME_TYPES.contains(baseMime)) {
                resp.body().close();
                response.put("error", "Đường dẫn không phải là tệp ảnh JPG, PNG, WEBP hoặc GIF hợp lệ.");
                return ResponseEntity.badRequest().body(response);
            }

            String ext = resolveExtensionFromMimeOrUrl(contentType, currentUri);
            if (ext == null) {
                resp.body().close();
                response.put("error", "Không xác định được định dạng ảnh (chỉ hỗ trợ JPG, PNG, WEBP, GIF).");
                return ResponseEntity.badRequest().body(response);
            }

            byte[] imageBytes;
            try (InputStream is = resp.body()) {
                imageBytes = readBoundedBytes(is, MAX_FILE_SIZE_BYTES);
            }
            if (imageBytes.length == 0) {
                response.put("error", "Tệp ảnh tải về bị trống.");
                return ResponseEntity.badRequest().body(response);
            }

            Path baseDir = getBaseImagesDir();
            Files.createDirectories(baseDir);
            String uniqueFileName = UUID.randomUUID() + ext;
            Path targetPath = baseDir.resolve(uniqueFileName).normalize();
            if (!targetPath.startsWith(baseDir)) {
                response.put("error", "Đường dẫn lưu tệp không hợp lệ.");
                return ResponseEntity.badRequest().body(response);
            }
            Files.write(targetPath, imageBytes);

            response.put("fieldName", uniqueFileName);
            response.put("filename", uniqueFileName);
            response.put("mimetype", baseMime.isEmpty() ? "image/" + ext.substring(1) : baseMime);
            response.put("path", "/api/upload/" + uniqueFileName);
            response.put("size", Integer.toString(imageBytes.length));
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            response.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(response);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            response.put("error", "Quá trình tải ảnh bị gián đoạn.");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        } catch (Exception e) {
            logger.warn("Fetch image from URL failed: {}", e.getClass().getSimpleName());
            response.put("error", "Không thể tải ảnh từ đường dẫn này. Vui lòng lưu ảnh về máy rồi tải lên.");
            return ResponseEntity.badRequest().body(response);
        }
    }

    @PutMapping("/{imageName}")
    public ResponseEntity<?> updateImage(
            @PathVariable String imageName,
            @RequestParam("file_to_upload") MultipartFile file) {
        if (!isValidFileName(imageName)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Tên tệp không hợp lệ."));
        }
        Path existingPath = findExistingImagePath(imageName);
        ResponseEntity<?> uploadResult = uploadImageA(file);
        if (uploadResult.getStatusCode().is2xxSuccessful() && existingPath != null && Files.exists(existingPath)) {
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
        if (!isValidFileName(id)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Tên tệp không hợp lệ."));
        }
        Path imagePath = findExistingImagePath(id);
        if (imagePath == null) {
            return ResponseEntity.ok(Map.of("message", "Xóa thành công"));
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
