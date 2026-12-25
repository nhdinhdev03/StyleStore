package com.shopethethao.service;

import java.io.ByteArrayOutputStream;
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
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.shopethethao.auth.security.AuthRateLimitService;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/upload")
public class UploadImageController {

    private static final Logger logger = LoggerFactory.getLogger(UploadImageController.class);
    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024L * 1024L; // 5MB
    private static final int MAX_URL_REDIRECTS = 3;
    private static final Duration URL_FETCH_TIMEOUT = Duration.ofSeconds(8);
    private static final long URL_READ_DEADLINE_MS = 8_000L;
    private static final Pattern SAFE_FILENAME_PATTERN = Pattern.compile("^[a-zA-Z0-9._-]{1,180}$");
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif");

    private final HttpClient urlFetchClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    private static final int MAX_IMAGE_RAM_CACHE_ENTRIES = 128;
    private static final long MAX_CACHED_IMAGE_BYTES = 350L * 1024L;
    private static final CacheControl IMAGE_CACHE_CONTROL = CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic();

    private record CachedImage(byte[] bytes, MediaType mediaType, String etag, long lastModifiedMs) {
    }

    private final ConcurrentHashMap<String, CachedImage> hotImageCache = new ConcurrentHashMap<>();

    @Value("${app.upload.dir:}")
    private String configuredUploadDir;

    @Autowired(required = false)
    private AuthRateLimitService rateLimitService;

    private List<Path> getLegacyCandidateDirs() {
        String userDir = System.getProperty("user.dir");
        Set<Path> candidates = new LinkedHashSet<>();
        candidates.add(Paths.get(userDir, "src", "main", "resources", "static", "images").toAbsolutePath().normalize());
        candidates.add(Paths.get(userDir, "product-shopthethao", "ShopeTheThao_backend_stringboot", "src", "main", "resources", "static", "images").toAbsolutePath().normalize());
        candidates.add(Paths.get(userDir, "ShopeTheThao_backend_stringboot", "src", "main", "resources", "static", "images").toAbsolutePath().normalize());
        return new ArrayList<>(candidates);
    }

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
                && SAFE_FILENAME_PATTERN.matcher(fileName).matches()
                && !fileName.contains("..")
                && !fileName.startsWith(".");
    }

    private boolean hasAllowedImageExtension(String fileName) {
        if (fileName == null) return false;
        String lower = fileName.toLowerCase(Locale.ROOT);
        for (String ext : ALLOWED_EXTENSIONS) {
            if (lower.endsWith(ext)) {
                return true;
            }
        }
        return false;
    }

    private Path resolveSafePath(Path baseDir, String fileName) {
        if (!isValidFileName(fileName)) {
            return null;
        }
        Path resolved = baseDir.resolve(fileName).normalize();
        return resolved.startsWith(baseDir) ? resolved : null;
    }

    private Path findExistingImagePath(String fileName) {
        if (!isValidFileName(fileName) || !hasAllowedImageExtension(fileName)) {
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

    /**
     * Verifies true binary raster image magic bytes to block disguised HTML/SVG/script polyglots.
     */
    private String detectMagicImageExtension(byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            return null;
        }
        // JPEG: FF D8 FF
        if ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return ".jpg";
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if ((bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47
                && bytes[4] == 0x0D && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A) {
            return ".png";
        }
        // GIF87a / GIF89a
        if (bytes[0] == 'G' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == '8'
                && (bytes[4] == '7' || bytes[4] == '9') && bytes[5] == 'a') {
            return ".gif";
        }
        // WebP: RIFF....WEBP
        if (bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return ".webp";
        }
        return null;
    }

    private String validateAndExtractExtension(MultipartFile file, byte[] fileBytes) {
        if (file == null || file.isEmpty() || fileBytes == null || fileBytes.length == 0) {
            throw new IllegalArgumentException("Vui lòng chọn tệp hình ảnh để tải lên.");
        }
        if (fileBytes.length > MAX_FILE_SIZE_BYTES) {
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
        if (contentType == null || contentType.isBlank()) {
            throw new IllegalArgumentException("Thiếu loại nội dung (Content-Type) hợp lệ của ảnh.");
        }
        String baseMime = contentType.split(";")[0].trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_MIME_TYPES.contains(baseMime)) {
            throw new IllegalArgumentException("Loại MIME của tệp hình ảnh không được hỗ trợ.");
        }
        String detectedExt = detectMagicImageExtension(fileBytes);
        if (detectedExt == null) {
            throw new IllegalArgumentException("Nội dung tệp không phải hình ảnh JPG, PNG, WEBP hoặc GIF hợp lệ.");
        }
        return detectedExt;
    }

    private MediaType resolveMediaTypeByExtension(String fileName) {
        String name = fileName.toLowerCase(Locale.ROOT);
        if (name.endsWith(".png")) return MediaType.IMAGE_PNG;
        if (name.endsWith(".gif")) return MediaType.IMAGE_GIF;
        if (name.endsWith(".webp")) return MediaType.parseMediaType("image/webp");
        return MediaType.IMAGE_JPEG;
    }

    public ResponseEntity<?> readImage(String id) {
        return readImage(id, null);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> readImage(
            @PathVariable String id,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        if (!isValidFileName(id) || !hasAllowedImageExtension(id)) {
            return ResponseEntity.badRequest().build();
        }

        CachedImage cached = hotImageCache.get(id);
        if (cached != null) {
            if (StorefrontCacheService.matchesEtag(ifNoneMatch, cached.etag())) {
                return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
                        .cacheControl(IMAGE_CACHE_CONTROL)
                        .eTag(cached.etag())
                        .header("Content-Security-Policy", "default-src 'none'; sandbox")
                        .build();
            }
            return ResponseEntity.ok()
                    .cacheControl(IMAGE_CACHE_CONTROL)
                    .eTag(cached.etag())
                    .lastModified(cached.lastModifiedMs())
                    .header("Content-Security-Policy", "default-src 'none'; sandbox")
                    .contentType(cached.mediaType())
                    .contentLength(cached.bytes().length)
                    .body(cached.bytes());
        }

        MediaType mediaType = resolveMediaTypeByExtension(id);
        Path imagePath = findExistingImagePath(id);
        if (imagePath != null) {
            try {
                long size = Files.size(imagePath);
                long lastMod = Files.getLastModifiedTime(imagePath).toMillis();
                String etag = Long.toHexString(size) + "-" + Long.toHexString(lastMod);
                if (StorefrontCacheService.matchesEtag(ifNoneMatch, etag)) {
                    return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
                            .cacheControl(IMAGE_CACHE_CONTROL)
                            .eTag(etag)
                            .header("Content-Security-Policy", "default-src 'none'; sandbox")
                            .build();
                }
                if (size > 0 && size <= MAX_CACHED_IMAGE_BYTES) {
                    byte[] bytes = Files.readAllBytes(imagePath);
                    if (hotImageCache.size() >= MAX_IMAGE_RAM_CACHE_ENTRIES) {
                        hotImageCache.clear();
                    }
                    hotImageCache.putIfAbsent(id, new CachedImage(bytes, mediaType, etag, lastMod));
                    return ResponseEntity.ok()
                            .cacheControl(IMAGE_CACHE_CONTROL)
                            .eTag(etag)
                            .lastModified(lastMod)
                            .header("Content-Security-Policy", "default-src 'none'; sandbox")
                            .contentType(mediaType)
                            .contentLength(bytes.length)
                            .body(bytes);
                }
                Resource resource = new UrlResource(imagePath.toUri());
                if (resource.exists() && resource.isReadable()) {
                    return ResponseEntity.ok()
                            .cacheControl(IMAGE_CACHE_CONTROL)
                            .eTag(etag)
                            .lastModified(lastMod)
                            .header("Content-Security-Policy", "default-src 'none'; sandbox")
                            .contentType(mediaType)
                            .body(resource);
                }
            } catch (IOException e) {
                logger.warn("Failed reading image {}: {}", id, e.getMessage());
            }
        }
        Resource cpResource = new ClassPathResource("static/images/" + id);
        if (cpResource.exists() && cpResource.isReadable()) {
            return ResponseEntity.ok()
                    .cacheControl(IMAGE_CACHE_CONTROL)
                    .header("Content-Security-Policy", "default-src 'none'; sandbox")
                    .contentType(mediaType)
                    .body(cpResource);
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> uploadImageA(
            @RequestParam("file_to_upload") MultipartFile file,
            Authentication authentication,
            HttpServletRequest request) {
        Map<String, String> response = new HashMap<>();
        String actorKey = authentication != null && authentication.getName() != null
                ? authentication.getName()
                : (request != null ? request.getRemoteAddr() : "anon");
        boolean isStaffOrAbove = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority())
                        || "ROLE_MANAGER".equals(a.getAuthority())
                        || "ROLE_STAFF".equals(a.getAuthority()));
        if (rateLimitService != null && !isStaffOrAbove) {
            if (!rateLimitService.allowRequest("upload-user", actorKey, 15, 10 * 60_000L)) {
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(Map.of("error", "Bạn đã tải ảnh lên quá nhiều lần. Vui lòng thử lại sau ít phút."));
            }
        }
        try {
            byte[] fileBytes = file != null ? file.getBytes() : null;
            String ext = validateAndExtractExtension(file, fileBytes);
            Path baseDir = getBaseImagesDir();
            Files.createDirectories(baseDir);

            String uniqueFileName = UUID.randomUUID() + ext;
            Path targetPath = baseDir.resolve(uniqueFileName).normalize();
            if (!targetPath.startsWith(baseDir)) {
                return ResponseEntity.badRequest().body(Map.of("error", "Đường dẫn tệp không hợp lệ."));
            }

            Files.write(targetPath, fileBytes);

            String safeOriginal = file.getOriginalFilename() != null
                    ? file.getOriginalFilename().replaceAll("[^a-zA-Z0-9._-]", "_")
                    : uniqueFileName;

            response.put("fieldName", uniqueFileName);
            response.put("filename", uniqueFileName);
            response.put("mimetype", resolveMediaTypeByExtension(uniqueFileName).toString());
            response.put("originalName", safeOriginal);
            response.put("path", "/api/upload/" + uniqueFileName);
            response.put("size", Integer.toString(fileBytes.length));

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

    static boolean isForbiddenIpAddress(InetAddress addr) {
        if (addr == null) return true;
        if (addr.isAnyLocalAddress()
                || addr.isLoopbackAddress()
                || addr.isLinkLocalAddress()
                || addr.isSiteLocalAddress()
                || addr.isMulticastAddress()) {
            return true;
        }
        byte[] raw = addr.getAddress();
        if (raw.length == 4) {
            int b0 = raw[0] & 0xFF;
            int b1 = raw[1] & 0xFF;
            // 0.0.0.0/8 (this network)
            if (b0 == 0) return true;
            // 100.64.0.0/10 (CGNAT / Alibaba metadata 100.100.100.200 / Tailscale)
            if (b0 == 100 && (b1 >= 64 && b1 <= 127)) return true;
            // 169.254.0.0/16 (link-local / cloud metadata)
            if (b0 == 169 && b1 == 254) return true;
            // 198.18.0.0/15 (benchmarking)
            if (b0 == 198 && (b1 == 18 || b1 == 19)) return true;
            // 240.0.0.0/4 (reserved & broadcast)
            if (b0 >= 240) return true;
        } else if (raw.length == 16) {
            // IPv6 ULA fc00::/7
            if ((raw[0] & (byte) 0xFE) == (byte) 0xFC) return true;
            // IPv6 NAT64 well-known prefix 64:ff9b::/96
            if ((raw[0] & 0xFF) == 0x00 && (raw[1] & 0xFF) == 0x64
                    && (raw[2] & 0xFF) == 0xFF && (raw[3] & 0xFF) == 0x9B) {
                return true;
            }
        }
        return false;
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
        int port = uri.getPort();
        if (port != -1 && port != 80 && port != 443) {
            throw new IllegalArgumentException("Chỉ hỗ trợ cổng HTTP/HTTPS tiêu chuẩn (80/443).");
        }
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new IllegalArgumentException("URL không chứa tên miền hợp lệ.");
        }
        try {
            InetAddress[] addresses = InetAddress.getAllByName(host);
            if (addresses.length == 0) {
                throw new IllegalArgumentException("Không thể phân giải tên miền của đường dẫn ảnh.");
            }
            for (InetAddress addr : addresses) {
                if (isForbiddenIpAddress(addr)) {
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

    private byte[] readBoundedBytesWithDeadline(InputStream in, long maxBytes, long deadlineMs) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        long total = 0;
        int n;
        while ((n = in.read(buffer)) != -1) {
            if (System.currentTimeMillis() > deadlineMs) {
                throw new IllegalArgumentException("Quá thời gian tải dữ liệu ảnh từ URL.");
            }
            total += n;
            if (total > maxBytes) {
                throw new IllegalArgumentException("Ảnh tải về vượt quá giới hạn 5MB.");
            }
            out.write(buffer, 0, n);
        }
        return out.toByteArray();
    }

    @PostMapping("/from-url")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> uploadImageFromUrl(@RequestBody(required = false) Map<String, String> body) {
        Map<String, String> response = new HashMap<>();
        try {
            String rawUrl = body != null ? body.get("url") : null;
            URI currentUri = validatePublicHttpUri(rawUrl);

            HttpResponse<InputStream> resp = null;
            for (int hop = 0; hop <= MAX_URL_REDIRECTS; hop++) {
                // Re-verify DNS right before dispatch to narrow DNS-rebinding window
                validatePublicHttpUri(currentUri.toString());
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(currentUri)
                        .timeout(URL_FETCH_TIMEOUT)
                        .header("User-Agent", "Mozilla/5.0 (compatible; StyleStoreImageFetcher/1.0)")
                        .header("Accept", "image/webp,image/png,image/jpeg,image/gif,*/*;q=0.8")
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
            if (baseMime.isEmpty() || !ALLOWED_MIME_TYPES.contains(baseMime)) {
                resp.body().close();
                response.put("error", "Đường dẫn không phải là tệp ảnh JPG, PNG, WEBP hoặc GIF hợp lệ.");
                return ResponseEntity.badRequest().body(response);
            }

            byte[] imageBytes;
            long deadline = System.currentTimeMillis() + URL_READ_DEADLINE_MS;
            try (InputStream is = resp.body()) {
                imageBytes = readBoundedBytesWithDeadline(is, MAX_FILE_SIZE_BYTES, deadline);
            }
            String detectedExt = detectMagicImageExtension(imageBytes);
            if (detectedExt == null) {
                response.put("error", "Dữ liệu tải về không phải hình ảnh JPG, PNG, WEBP hoặc GIF hợp lệ.");
                return ResponseEntity.badRequest().body(response);
            }

            Path baseDir = getBaseImagesDir();
            Files.createDirectories(baseDir);
            String uniqueFileName = UUID.randomUUID() + detectedExt;
            Path targetPath = baseDir.resolve(uniqueFileName).normalize();
            if (!targetPath.startsWith(baseDir)) {
                response.put("error", "Đường dẫn lưu tệp không hợp lệ.");
                return ResponseEntity.badRequest().body(response);
            }
            Files.write(targetPath, imageBytes);

            response.put("fieldName", uniqueFileName);
            response.put("filename", uniqueFileName);
            response.put("mimetype", resolveMediaTypeByExtension(uniqueFileName).toString());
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
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> updateImage(
            @PathVariable String imageName,
            @RequestParam("file_to_upload") MultipartFile file,
            Authentication authentication,
            HttpServletRequest request) {
        if (!isValidFileName(imageName) || !hasAllowedImageExtension(imageName)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Tên tệp không hợp lệ."));
        }
        // Only allow deleting from the primary managed upload directory
        Path existingPath = resolveSafePath(getBaseImagesDir(), imageName);
        ResponseEntity<?> uploadResult = uploadImageA(file, authentication, request);
        if (uploadResult.getStatusCode().is2xxSuccessful() && existingPath != null && Files.isRegularFile(existingPath)) {
            try {
                Files.deleteIfExists(existingPath);
                hotImageCache.remove(imageName);
            } catch (IOException e) {
                logger.warn("Could not delete old image {}: {}", imageName, e.getMessage());
            }
        }
        return uploadResult;
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> deleteImage(@PathVariable String id) {
        if (!isValidFileName(id) || !hasAllowedImageExtension(id)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Tên tệp không hợp lệ."));
        }
        Path imagePath = resolveSafePath(getBaseImagesDir(), id);
        if (imagePath == null || !Files.isRegularFile(imagePath)) {
            return ResponseEntity.notFound().build();
        }
        try {
            Files.deleteIfExists(imagePath);
            hotImageCache.remove(id);
            return ResponseEntity.ok(Map.of("message", "Xóa hình ảnh thành công."));
        } catch (IOException e) {
            logger.error("Failed to delete image {}: {}", id, e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Không thể xóa hình ảnh lúc này."));
        }
    }
}
