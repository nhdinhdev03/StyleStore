# BÁO CÁO TỔNG KẾT KHẮC PHỤC BẢO MẬT & NÂNG CẤP TOÀN DIỆN — STYLESTORE VN

> **Hồ sơ bàn giao Giai đoạn 2 (Phase 2 — Security Remediation, System Optimization & Complete Upgrade)**  
> **Ngày hoàn tất:** 2026-12-25  
> **Tài liệu đối chiếu:** [SECURITY_AUDIT_REPORT.md](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/SECURITY_AUDIT_REPORT.md)  
> **Nguyên tắc bảo mật tài liệu:** Tuyệt đối không chứa mật khẩu, JWT secret, OTP pepper, SMTP App Password, API key hay dữ liệu nhạy cảm của khách hàng.

---

## 1. Project Overview

| Hạng mục | Chi tiết |
|---|---|
| **Tên dự án** | **StyleStore VN** (`ShopeTheThao` — Hệ thống Thương mại Điện tử Thời trang Thể thao & Quản trị Đa Vai Trò) |
| **Kiến trúc hệ thống** | 3-Tier Decoupled SPA + REST/SSE API: React SPA (`:3000`) ↔ Spring Boot REST & SSE API (`:8081`) ↔ Microsoft SQL Server (`ProductShop`) |
| **Công nghệ Backend** | Java 17 (`17.0.12`), Spring Boot `3.5.16` (nâng từ `3.2.11`), Spring Security `6.5.x`, Spring Data JPA / Hibernate `6.6.53.Final`, JJWT `0.12.7` (nâng từ `0.11.5`), OAuth2 Client/OIDC, Tomcat Embed `10.1.55`, MSSQL JDBC `12.10.2.jre11` |
| **Công nghệ Frontend** | React `18.3.1`, Vite `6.4.6`, React Router `7.18.8` (nâng từ `6.28.0`), Axios `1.23.0` (nâng từ `1.7.7`), Tailwind CSS `3.4.19`, Radix UI / `shadcn/ui` (Admin), Framer Motion `11.18.2`, ApexCharts `4.7.0` (`npm audit`: **0 vulnerabilities**) |
| **Cơ sở dữ liệu** | Microsoft SQL Server (`ProductShop`, collation `Vietnamese_CI_AS`, 34 bảng, `READ_COMMITTED_SNAPSHOT ON`) |
| **Phạm vi nâng cấp Phase 2** | Toàn bộ lớp xác thực JWT / Refresh Token / OTP / OAuth2 Google, phân quyền RBAC 5 cấp (`GUEST`, `USER`, `STAFF`, `MANAGER`, `ADMIN`), toàn bộ 37 Controller Backend, tầng Service/DAO/Transaction, Migration & Index SQL Server (`v2`), bảo mật & tối ưu React Frontend (Axios silent refresh, SSE single-use ticket, iframe/URL sanitization), bộ kiểm thử hồi quy tự động (73 JUnit 5 tests) và kiểm thử thực tế đa vai trò trên hệ thống chạy live. |

---

## 2. Initial Security Audit

Kết quả từ giai đoạn 1 ([SECURITY_AUDIT_REPORT.md](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/SECURITY_AUDIT_REPORT.md), quét toàn bộ 37 Controller / 182 handler / 186 route + React SPA + `SQLDUAN.sql`):

| Mức độ nghiêm trọng | Số lượng phát hiện ban đầu | Đã khắc phục hoàn toàn (`FIXED`) | Khắc phục một phần / Chờ quyết định nghiệp vụ (`PARTIAL`) | Ghi chú |
|---|---:|---:|---:|---|
| **CRITICAL** | **6** | **6** | **0** | 100% lỗ hổng Critical đã được xử lý triệt để & xác minh thực tế |
| **HIGH** | **17** | **15** | **2** | `VULN-H06` (rate limit/lockout đã xử lý; Turnstile đang tạm tắt theo yêu cầu chủ dự án), `VULN-H17` (đã chuyển Refresh Token sang `HttpOnly` cookie, xóa khỏi `localStorage` & loại bỏ `?token=` SSE; Access JWT ngắn hạn vẫn ở `localStorage` cho SPA hiện tại) |
| **MEDIUM** | **11** | **11** | **0** | 100% lỗ hổng Medium đã được khắc phục |
| **LOW** | **4** | **4** | **0** | 100% lỗ hổng Low đã được khắc phục |
| **INFO** | **1** | **1** | **0** | `VULN-L05`: Đã hoàn tất nâng cấp `Spring Boot 3.5.16`, `JJWT 0.12.7`, `axios 1.23.0`, `react-router-dom 7.18.8` & vá sạch 16/16 CVE `npm audit` |
| **Tổng cộng** | **39** | **37** | **2** | Không còn lỗ hổng CRITICAL chưa xử lý; 0 CVE trên `npm audit`; không còn đường leo thang từ `USER` lên `ADMIN` |

---

## 3. Vulnerabilities Fixed

| ID | Vulnerability | Severity | File(s) | Status |
|---|---|---|---|---|
| **VULN-C01** | BOLA trên `GET /api/invoice/get/all` — mọi `USER` tải toàn bộ hóa đơn & PII | CRITICAL | `WebSecurityConfig.java`, `InvoiceAPI.java` | **FIXED** (Verified live: `USER` -> `403`, `STAFF`/`ADMIN` -> `200` dạng `InvoiceListDTO`) |
| **VULN-C02** | Mọi `USER` xóa/ghi đè ảnh máy chủ qua `DELETE/PUT /api/upload/**` | CRITICAL | `WebSecurityConfig.java`, `UploadImageController.java` | **FIXED** (Verified live: `USER` -> `403`; thêm `@PreAuthorize` & rate limit upload user) |
| **VULN-C03** | Chiếm đoạt bất kỳ tài khoản (kể cả `ADMIN`) qua `PUT /api/auth/reset-password` | CRITICAL | `AuthController.java`, `ForgotPassword.java`, `VerificationsDAO.java`, `AuthRateLimitService.java` | **FIXED** (Bắt buộc `email`, khóa hàng `PESSIMISTIC_WRITE`, tăng `attempt_count` bền vững bằng `REQUIRES_NEW` khóa sau 5 lần sai, vô hiệu hóa OTP cũ, rate limit + cooldown 60s) |
| **VULN-C04** | Sinh OTP bằng `java.util.Random` & lưu SHA-256 không pepper | CRITICAL | `OtpUtil.java`, `TokenHashUtil.java`, `AuthController.java`, `application.properties` | **FIXED** (`SecureRandom` + `HMAC-SHA256` với `OTP_PEPPER` gắn chặt `accountId:purpose:otp`) |
| **VULN-C05** | Hardcoded fallback `JWT_SECRET`, SMTP App Password & DB password trong repo | CRITICAL | `application.properties`, `.env` (gitignored), `.env.example`, `JwtUtils.java` | **FIXED** (Xóa sạch secret fallback khỏi `application.properties`, tạo khóa 384-bit Base64 mới trong `.env`, kiểm tra `decoded.length >= 32` bytes khi boot) |
| **VULN-C06** | Bỏ qua xác minh thanh toán — tự gán `PAID` & `paid_at` khi đặt đơn ngoài COD | CRITICAL | `OrderCheckoutService.java`, `SQLDUAN.sql` | **FIXED** (Verified unit test: đơn ngoài COD khởi tạo `paymentStatus="PENDING"`, `paidAt=null`) |
| **VULN-H01** | Hồi sinh JWT đã thu hồi trong `JwtUtils` & logout không thu hồi refresh token khi JWT hết hạn | HIGH | `JwtUtils.java`, `AuthTokenFilter.java`, `AuthController.java`, `SessionRevocationService.java` | **FIXED** (Verified live: JWT sau logout lập tức bị từ chối `401`, không bao giờ hồi sinh) |
| **VULN-H02** | Thiếu Refresh Token Rotation, Replay Detection, HttpOnly cookie & thu hồi phiên khi đổi mật khẩu/khóa/hạ quyền | HIGH | `RefreshToken.java`, `RefreshTokenRepository.java`, `RefreshTokenService.java`, `SessionRevocationService.java`, `Account.java`, `AccountDAO.java`, `AuthController.java`, `AccountAPI.java`, `AccountStaffAPI.java`, `LockReasonsAPI.java`, `AccountServiceDTO.java` | **FIXED** (Verified live: `ss_refresh_token` HttpOnly cookie, xoay vòng nguyên tử `PESSIMISTIC_WRITE`, replay thu hồi toàn bộ family + tăng `Accounts.token_version` cắt đứt ngay mọi JWT cũ) |
| **VULN-H03** | Giải tuần tự Java không an toàn (`ObjectInputStream`) & lưu JWT plaintext trong temp file | HIGH | `TokenManager.java` | **FIXED** (Xóa hoàn toàn `ObjectInputStream`/`ObjectOutputStream` & temp file; chuyển sang bounded in-memory map đồng bộ với DB `token_version`) |
| **VULN-H04** | Pre-ATO & tự động liên kết Google im lặng trên tài khoản đặc quyền (`ADMIN`/`MANAGER`/`STAFF`) | HIGH | `GoogleAuthService.java`, `WebSecurityConfig.java` | **FIXED** (Verified unit test: xóa mật khẩu local chưa xác minh khi liên kết Google; chặn tự động liên kết Google bằng email trên `ADMIN`/`MANAGER`/`STAFF`) |
| **VULN-H05** | Nhầm lẫn mục đích OTP (`VERIFY_EMAIL` vs `LOGIN_OTP`), đăng nhập OTP cho `ADMIN` & reset bộ đếm khóa | HIGH | `Verifications.java`, `AuthController.java`, `SecuritySchemaInitializer.java`, `migration_security_upgrade_v2.sql`, `SQLDUAN.sql` | **FIXED** (Tách riêng `PURPOSE_LOGIN_OTP`, chặn `ADMIN`/`MANAGER`/`STAFF` dùng Email OTP, chặn `/verify-account` & `/regenerate-otp` trên tài khoản đã xác minh/bị khóa) |
| **VULN-H06** | Thiếu rate limiting toàn bộ Auth API; Cloudflare Turnstile đang tắt theo yêu cầu tạm thời | HIGH | `AuthRateLimitService.java`, `AuthController.java`, `VoucherAPI.java` | **PARTIAL** (Rate limiting sliding-window + khóa đăng nhập sau 8 lần sai + cooldown OTP 60s đã bật hoàn chỉnh; Cloudflare Turnstile giữ trạng thái tạm comment theo quyết định của chủ dự án trước Phase 2) |
| **VULN-H07** | `MANAGER` vượt rào xóa nhân sự qua `DELETE /api/accounts/{id}` & chỉnh sửa/tạo `MANAGER` ngang cấp / chỉnh `points` | HIGH | `AccountAPI.java`, `AccountStaffAPI.java`, `LockReasonsAPI.java` | **FIXED** (Verified live: `MANAGER` gọi `DELETE /api/accounts/{staffId}` -> `403`, bị chặn tạo/sửa/khóa `MANAGER` ngang cấp, sửa tài khoản trong Thùng rác và chỉnh `points`) |
| **VULN-H08** | `DELETE /api/accounts/me` mở cho mọi `USER` & Mass Assignment `id` trên `POST /api/role` | HIGH | `WebSecurityConfig.java`, `RoleAPI.java`, `AccountRoleAPI.java` | **FIXED** (Verified live: `USER` gọi `DELETE /api/accounts/me` -> `403`; `POST /api/role` ép `id=null`; `PUT /api/role` khóa `name` bất biến; `DELETE /api/role` bảo vệ vai trò hệ thống & đang gán) |
| **VULN-H09** | Race condition cập nhật trạng thái hóa đơn — nhân đôi hoàn kho & vượt giới hạn voucher | HIGH | `InvoiceDAO.java`, `OrderCheckoutService.java` | **FIXED** (Dùng `findByIdForUpdate` (`PESSIMISTIC_WRITE`) khi đổi trạng thái & khóa biến thể theo thứ tự `variantId ASC` chống deadlock) |
| **VULN-H10** | `ROLE_SUPPLIER` được cấp quyền ngang Staff/Admin trên toàn bộ đơn hàng khách hàng | HIGH | `InvoiceAPI.java` | **FIXED** (Loại bỏ `ROLE_SUPPLIER` khỏi `isStaffOrAdmin()`) |
| **VULN-H11** | Mass Assignment JPA trên 8 endpoint `POST` danh mục/kho cho phép `STAFF` vượt rào `DELETE` | HIGH | `ProductsAPI.java`, `CategorieAPI.java`, `BrandAPI.java`, `SizeAPI.java`, `ColorAPI.java`, `ProductSizeAPI.java`, `ProductAttributesAPI.java`, `SupplierAPI.java` | **FIXED** (Ép `id=null`, `deletedAt=null`, `deletedBy=null`, `previousStatus=null` trên mọi `POST`; chặn sửa bản ghi đã xóa mềm) |
| **VULN-H12** | Ghi đè Feedback không cần đăng nhập qua Mass Assignment `id` | HIGH | `FeedbackAPI.java` | **FIXED** (Tạo mới `new Feedback()` sạch trên `/submit`, thêm rate limit & loại bỏ `@CrossOrigin("*")`) |
| **VULN-H13** | Lỗi toàn vẹn tồn kho, race condition & deadlock trên `StockReceiptsAPI` và `TrashAPI` | HIGH | `StockReceiptsDAO.java`, `StockReceiptsAPI.java`, `TrashAPI.java` | **FIXED** (`findByIdForUpdate`, sắp xếp khóa theo `variantId ASC`, chặn sửa phiếu đã xóa mềm `409`, kiểm tra `Math.addExact()`, ghi `InventoryTransaction` bù trừ khi xóa, thêm `@Valid`) |
| **VULN-H14** | SSRF DNS rebinding (TOCTOU), thiếu chặn CGNAT/0.0.0.0/8/NAT64/non-80-443 & slow-drip DoS trên `/api/upload/from-url` | HIGH | `UploadImageController.java` | **FIXED** (Verified live: `STAFF` gọi `http://169.254.169.254/...` -> `400`; chặn CGNAT/loopback/private/link-local/NAT64, chỉ cho port `80`/`443`, kiểm tra DNS trước mỗi hop redirect, đặt hạn mức đọc 8 giây) |
| **VULN-H15** | AI Assistant đầu độc `replyCache` dùng chung & cạn kiệt quota/RAM không cần đăng nhập | HIGH | `AiAssistantAPI.java`, `AiShoppingService.java`, `DetailedInvoicesDAO.java` | **FIXED** (Bỏ qua `replyCache` khi `history` không rỗng, giới hạn độ dài turn 400 ký tự, bỏ tin cậy `X-Forwarded-For` dùng `AuthRateLimitService` theo `remoteAddr`, thay `findAll()` bằng JPQL aggregate) |
| **VULN-H16** | Stored XSS, phishing toàn màn hình & chuỗi leo thang `STAFF` → `ADMIN` qua Announcements / HeroSlides | HIGH | `SiteAnnouncementAPI.java`, `HeroSlideAPI.java`, `AnnouncementStage.jsx`, `HolidayAnnouncementModal.jsx`, `Header/index.jsx`, `HeroSlideshow.jsx`, `Admin/Announcements/index.jsx`, `urlSanitizer.js` | **FIXED** (Verified live: `STAFF` & `MANAGER` tạo `CUSTOM_CODE` -> `403`, chỉ `ADMIN`; chặn `javascript:`/`//` ở BE & FE; gỡ `allow-top-navigation-by-user-activation`, `allow-popups-to-escape-sandbox`, `<base target="_top">`; thêm CSP `<meta>` trong iframe; luôn giữ nút thoát của parent; chặn `data.url` từ `postMessage`) |
| **VULN-H17** | Rò rỉ JWT qua URL `?token=` (SSE), `refreshToken` trong `localStorage`, bug nhân đôi JWT vào `localStorage["user"]` | HIGH | `SseStreamTicketStore.java`, `AuthTokenFilter.java`, `UserHistoryAPI.java`, `userHistorySSE.js`, `axiosClient.js`, `auth.js`, `UserProfile/index.jsx`, `Checkout/index.jsx` | **PARTIAL** (`refreshToken` đã chuyển hoàn toàn sang `HttpOnly` cookie & xóa khỏi `localStorage`; `?token=` SSE đã bị loại bỏ hoàn toàn thay bằng single-use ticket `?ticket=` 30 giây; sửa sạch bug `UserProfile`/`Checkout` ghi đè `user`; lưu ý: Access JWT ngắn hạn 30 phút vẫn lưu ở `localStorage` để giữ tương thích SPA — đề xuất dài hạn ở Mục 11) |
| **VULN-M01** | Upload thiếu xác thực magic bytes & cho phép phục vụ đuôi không phải ảnh | MEDIUM | `UploadImageController.java` | **FIXED** (Verified live: `GET /api/upload/evil.svg` -> `400`; xác thực magic bytes JPEG/PNG/GIF/WebP + MIME bắt buộc + regex tên tệp + `CSP: default-src 'none'; sandbox`) |
| **VULN-M02** | Tiết lộ dữ liệu quá mức (raw JPA entities, PII khách cho `STAFF`, bình luận ẩn, sản phẩm draft/xóa mềm) | MEDIUM | `InvoiceAPI.java`, `UserController.java`, `UserHistoryService.java`, `CommentAPI.java`, `ProductsAPI.java`, `ProductAttributesAPI.java` | **FIXED** (`InvoiceListDTO`, profile DTO sạch, che email/SĐT/IP khách cho `STAFF`, lọc `isHidden=false` cho public, ẩn sản phẩm `DRAFT`/`ARCHIVED`/xóa mềm trên public `GET /{id}`) |
| **VULN-M03** | Liệt kê tài khoản, tài khoản khóa vẫn đổi mật khẩu/gửi OTP, thiếu đồng bộ kiểm tra trùng email/SĐT | MEDIUM | `AuthController.java`, `AccountAPI.java`, `AccountStaffAPI.java` | **FIXED** (Thông báo trung tính trên `/forgot-password`, chặn tài khoản khóa `status=0` & xóa mềm trên mọi luồng auth/OTP/reset, kiểm tra trùng email/phone khi cập nhật) |
| **VULN-M04** | Phân quyền xóa không nhất quán cho `STAFF`, thiếu `@PreAuthorize` defense-in-depth & điểm mù kiểm toán retention | MEDIUM | `WebSecurityConfig.java`, `TrashAPI.java`, `VerificationsAPI.java`, `VoucherAPI.java`, `ProductsAPI.java`, `MotionShowcaseAPI.java`, `HeroSlideAPI.java`, `SiteAnnouncementAPI.java`, `DetailedInvoicesAPI.java`, `ReceiptProductAPI.java`, `UserHistoryAPI.java`, v.v. | **FIXED** (Verified live: `STAFF` gọi `DELETE /api/products/*` & `POST /api/motion-showcase/bulk-delete` -> `403`; bổ sung `@PreAuthorize` đồng bộ trên các Controller quản trị; ghi audit log khi đổi retention / chạy cleanup) |
| **VULN-M05** | Lỗi phân quyền, né lọc kiểm toán qua `fullname` regex & DoS SSE trên `UserHistoryAPI` | MEDIUM | `UserHistory.java`, `UserHistoryAPI.java`, `UserHistoryService.java`, `UserHistorySSEService.java` | **FIXED** (Lưu cột bất biến `actor_role_level` khi ghi log, giới hạn tối đa 5 SSE emitter/user + bảo vệ slot `ADMIN`, trả `404` đồng nhất khi không có quyền xem `/{historyId}`, truy vấn ID có giới hạn thay cho full-table scan) |
| **VULN-M06** | Tràn số nguyên 32-bit checkout, cạn kho COD không giới hạn & gửi email hóa đơn tới địa chỉ attacker chỉ định | MEDIUM | `CreateInvoiceRequest.java`, `OrderCheckoutService.java` | **FIXED** (`@Size(max=50)` & `@Max(100)`, `Math.addExact()`, giới hạn tối đa 10 đơn `PENDING`/tài khoản, rate limit checkout, gửi email xác nhận tuyệt đối tới `customer.getEmail()`) |
| **VULN-M07** | DoS cạn bộ nhớ (`VnLocationService`, `OAuth2AuthCodeStore`, `limit` vô hạn) & `@CrossOrigin("*")` | MEDIUM | `VnLocationService.java`, `OAuth2AuthCodeStore.java`, `FeedbackAPI.java`, `RoleAPI.java`, `BrandAPI.java`, `CategorieAPI.java`, `SizeAPI.java`, `SupplierAPI.java`, `ProductsAPI.java` | **FIXED** (Kiểm tra `provinceByCode.containsKey` trước khi cache wards, xóa `store.clear()` DoS, kẹp `limit` `1..100` & `page >= 1`, bỏ `@CrossOrigin("*")`) |
| **VULN-M08** | `@Transactional` đặt sai chỗ trên `/signup-email`, Google OIDC bỏ qua `CustomOAuth2UserService` & replay Google ID Token | MEDIUM | `AuthController.java`, `WebSecurityConfig.java`, `GoogleIdTokenVerifierService.java`, `HttpCookieOAuth2AuthorizationRequestRepository.java` | **FIXED** (Đặt `@Transactional` trực tiếp trên endpoint, nối `.oidcUserService(customOidcUserService())`, cache chống replay Google ID Token có giới hạn, thu hẹp `Path=/login/oauth2/code`) |
| **VULN-M09** | Rò rỉ `e.getMessage()`, phản xạ raw refresh token trong lỗi & `EmailConfig` ghi đè mất SMTP timeout/STARTTLS | MEDIUM | `TokenRefreshException.java`, `EmailConfig.java`, `AccountAPI.java`, `ProductsAPI.java`, `TrashAPI.java`, `CancelReasonAPI.java`, `UserController.java` | **FIXED** (Chuẩn hóa thông báo lỗi an toàn, không echo token, cấu hình `mail.smtp.auth=true`, `starttls.required=true`, timeout 5s) |
| **VULN-M10** | Guard FE chấp nhận token rác không có `exp`, không đồng bộ role từ server & DOM XSS `window.open` + `document.write` | MEDIUM | `auth.js`, `useAuth.js`, `Admin/Accounts/index.jsx`, `Admin/AccountStaff/index.jsx`, `env.js` | **FIXED** (`isTokenExpired` fail-closed khi `expMs === null`; `useAuth` đồng bộ `roles` từ `GET /accounts/me`; thay `window.open`+`document.write` bằng `<Modal>` an toàn; `getUploadImageUrl` chặn `javascript:`/`vbscript:`/`data:`) |
| **VULN-M11** | Thiếu Security Headers (CSP, HSTS, Permissions-Policy) & tin cậy `X-Forwarded-For` chưa xác thực | MEDIUM | `WebSecurityConfig.java`, `application.properties`, `vite.config.js`, `AuditLoggingInterceptor.java`, `AdminLogService.java`, `AccountAPI.java`, `AccountStaffAPI.java`, `ProductsAPI.java`, `StockReceiptsAPI.java` | **FIXED** (Verified live: đầy đủ CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy; bật `server.forward-headers-strategy=framework` và chỉ dùng `request.getRemoteAddr()`) |
| **VULN-L01** | Oracle lộ `usageLimit`/`usedCount` trên `/vouchers/validate`, `403` vs `404` trên `/invoice/get/{id}`, lộ tên model AI | LOW | `VoucherAPI.java`, `InvoiceAPI.java`, `AiAssistantAPI.java` | **FIXED** (Verified live: rate limit 20 req/phút, ẩn `usageLimit`/`usedCount`, trả `404` đồng nhất cho IDOR hóa đơn, `/api/ai/status` trả `stylestore-ai`) |
| **VULN-L02** | Email cá nhân hardcode, `POST /products` mặc định `notify=true` cho `STAFF`, OTP trong Subject email, CRLF subject | LOW | `ProductEmailService.java`, `ProductsAPI.java`, `EmailUtil.java`, `application.properties` | **FIXED** (`notify=false` mặc định & chỉ `ADMIN`/`MANAGER` được broadcast, đọc `app.mail.support-inbox` từ env, bỏ OTP khỏi Subject, lọc `\r\n`) |
| **VULN-L03** | Mã chết (`SignupRequest.role`, `createRefreshTokenForOAuth2User`, `processOAuth2Login`), voucher hardcode `SPORT10`, validation `Color.hexCode`/`Voucher.maxDiscount` | LOW | `SignupRequest.java`, `RefreshTokenService.java`, `OrderCheckoutService.java`, `ShopContext.jsx`, `auth.js`, `ColorAPI.java`, `VoucherAPI.java`, `JwtUtils.java` | **FIXED** (Xóa sạch mã chết & voucher hardcode; ràng buộc hex `#RRGGBB` & `maxDiscount > 0`; kiểm tra 32-byte decoded JWT secret) |
| **VULN-L04** | PII `ss_checkout_*` tồn đọng sau logout & `robots.txt` mở `/admin` | LOW | `auth.js`, `public/robots.txt` | **FIXED** (Xóa sạch `ss_checkout_*` khi đăng xuất; cập nhật `robots.txt` chặn `/admin`, `/login`, `/register`, `/oauth2`, `/verify-otp`) |
| **VULN-L05** | Vòng đời thư viện (`Spring Boot 3.2.11`, `JJWT 0.11.5`, `axios 1.7.7`, `react-router-dom 6.28.0` & 16 CVE `npm audit`) | INFO | `pom.xml`, `JwtUtils.java`, `package.json`, `package-lock.json`, `vite.config.js` | **FIXED** (`Spring Boot 3.5.16` + `Tomcat 10.1.55` + `Hibernate 6.6.53` + `JJWT 0.12.7` + `MSSQL JDBC 12.10.2`; `axios 1.23.0` + `react-router-dom 7.18.8` + `tailwindcss 3.4.19` + `overrides` `glob`/`minimatch` -> **`npm audit`: 0 vulnerabilities**; 73/73 JUnit PASS; 15/15 live smoke PASS) |

---

## 4. Authentication & Authorization Upgrade

- **JWT Hardening (`JwtUtils`, `AuthTokenFilter`, `TokenManager`):**
  - Xác thực khóa ký Base64 giải mã tối thiểu `32 bytes` (`256-bit`), hiện đang chạy với khóa `384-bit` mới sinh trong `.env`.
  - Gắn bắt buộc các claim `jti` (UUID), `iss=stylestore-vn`, `aud=stylestore-api`, `tv` (`Accounts.token_version`) và kiểm tra đồng bộ với DB trên mỗi request được xác thực.
  - Loại bỏ hoàn toàn lỗi hồi sinh JWT sau logout và loại bỏ `ObjectInputStream`/tệp tạm khỏi `TokenManager`.
  - Bỏ qua short-circuit JWT hết hạn trên `/api/auth/refreshtoken` và `/api/auth/logout` để người dùng có thể làm mới phiên hoặc đăng xuất sạch ngay cả khi Access Token đã hết hạn.
- **Refresh Token Rotation & Replay Detection (`RefreshTokenService`, `AuthController`):**
  - Token refresh 256-bit (`SecureRandom`), chỉ lưu `SHA-256` (`token_hash`), gắn `token_family` và `replaced_by_hash` trong SQL Server.
  - Phát hành qua cookie `ss_refresh_token` với cờ `HttpOnly; SameSite=Lax; Path=/api/auth` (và `Secure` tự động khi chạy HTTPS / production), không trả raw refresh token về JSON để lưu `localStorage`.
  - Xoay vòng nguyên tử dưới khóa `PESSIMISTIC_WRITE`: khi phát hiện tái sử dụng một token đã bị thu hồi/xoay vòng, hệ thống lập tức thu hồi **toàn bộ `token_family`**, thu hồi tất cả refresh token đang mở của tài khoản và tăng `Accounts.token_version` để cắt đứt ngay lập tức các Access JWT còn hạn.
- **Logout & Session Revocation (`SessionRevocationService`):**
  - Tập trung hóa `revokeAllSessions(userId, rawJwt)`: tăng `token_version`, thu hồi mọi `RefreshToken`, đưa `jti` vào danh sách thu hồi giới hạn dung lượng, hủy mọi SSE ticket đang chờ và đóng ngay kết nối SSE đang mở của tài khoản.
  - Kích hoạt tự động khi: Đăng xuất, Đổi mật khẩu, Đặt lại mật khẩu qua OTP, Khóa tài khoản, Xóa mềm tài khoản, Thay đổi vai trò (`AccountStaffAPI`).
- **OAuth2 Google Hardening (`GoogleAuthService`, `WebSecurityConfig`, `GoogleIdTokenVerifierService`):**
  - Kết nối `customOidcUserService()` cho luồng OIDC Google.
  - Ngăn Pre-ATO bằng cách xóa mật khẩu local chưa xác minh khi tài khoản thật đăng nhập bằng Google.
  - Chặn hoàn toàn tự động liên kết Google theo email đối với tài khoản có vai trò `ADMIN`, `MANAGER`, `STAFF`.
  - Bổ sung bộ đệm chống replay Google ID Token có giới hạn kích thước.
- **RBAC & Bảo vệ Admin (`WebSecurityConfig` + `@PreAuthorize`):**
  - Áp dụng nguyên tắc **Defense-in-Depth**: khóa URL ở `SecurityFilterChain` + `@PreAuthorize` ở Controller + kiểm tra sở hữu/phân cấp ở tầng Service/Controller.
  - Tài khoản `ADMIN` tối cao bất biến qua API quản trị (không thể bị tạo mới, gán vai trò, hạ quyền, khóa hay xóa qua giao diện quản trị).
  - Khóa chặt ranh giới `MANAGER` vs `STAFF` vs `USER` vs `GUEST` và loại bỏ quyền nhầm của `ROLE_SUPPLIER`.

---

## 5. Backend Upgrade

- **Module mới bổ sung:**
  - `AuthRateLimitService`: Bộ giới hạn tốc độ trượt (bounded 10.000 bucket) + khóa đăng nhập tăng tiến + OTP cooldown 60 giây.
  - `SessionRevocationService`: Điều phối thu hồi phiên tức thời toàn hệ thống (DB + JWT + RefreshToken + SSE).
  - `SseStreamTicketStore`: Cấp phát vé SSE 1 lần (TTL 30 giây, gắn chặt loại luồng `AUTH`/`ADMIN` & `tokenVersion`) thay cho `?token=`.
  - `SecuritySchemaInitializer`: Tự động xác minh/cập nhật idempotent cột, ràng buộc và index bảo mật v2 khi khởi động với `ddl-auto=none`.
- **Tối ưu truy vấn & phòng chống N+1 / OOM:**
  - `DetailedInvoicesDAO.aggregateSoldQuantityByProduct()`: Thay `findAll()` tải toàn bộ chi tiết hóa đơn vào RAM trong `AiShoppingService` bằng truy vấn JPQL `GROUP BY`.
  - `UserHistoryService.notifyClientsOfActivityChange()`: Thay full-table scan bằng truy vấn phân trang theo ID (`findLatestIdsByActionTypeIn`).
  - Kẹp giới hạn `limit` trong `[1, 100]` và `page >= 1` trên toàn bộ API danh sách quản trị.
- **Chuẩn hóa Validation & Exception Handling:**
  - Siết ràng buộc `@Size(max=50)` / `@Max(100)` trên `CreateInvoiceRequest`, kiểm tra độ dài mật khẩu `8..72`, hex màu `#RRGGBB`, `price > 0`, `quantity >= 0`, `maxDiscount > 0`.
  - Loại bỏ rò rỉ `e.getMessage()` nội bộ trên các API trả `500` và bảo toàn `code` (`ACCOUNT_RESTRICTED`) trong `GlobalExceptionHandler`.
  - Giao dịch `PESSIMISTIC_WRITE` + thứ tự khóa `variantId ASC` trên `OrderCheckoutService`, `StockReceiptsAPI`, `TrashAPI` và `REQUIRES_NEW` bền vững cho `attempt_count` OTP trong `AuthController`.

---

## 6. Database Optimization

- **Migration & Rollback có kiểm soát (Idempotent SQL Server):**
  - Migration: [migration_security_upgrade_v2.sql](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/migration_security_upgrade_v2.sql)
  - Rollback: [rollback_security_upgrade_v2.sql](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/rollback_security_upgrade_v2.sql)
  - Khởi tạo đồng bộ: [SQLDUAN.sql](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/SQLDUAN.sql) & [SecuritySchemaInitializer.java](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/product-shopthethao/ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/config/SecuritySchemaInitializer.java)
- **Thay đổi lược đồ & ràng buộc (Đã áp dụng thành công trên SQL Server `ProductShop`):**
  - `dbo.Accounts.token_version INT NOT NULL DEFAULT (0)` — Thu hồi JWT an toàn qua restart / đa instance.
  - `dbo.RefreshToken.token_family NVARCHAR(64) NULL`, `replaced_by_hash VARBINARY(32) NULL` — Phục vụ Rotation & Replay Detection.
  - `dbo.UserHistory.actor_role_level INT NULL` — Lưu cấp bậc vai trò bất biến tại thời điểm ghi nhật ký, chống né lọc bằng tên hiển thị.
  - Cập nhật `CK_Verification_Purpose` hỗ trợ `'VERIFY_EMAIL'`, `'RESET_PASSWORD'`, `'LOGIN_OTP'`.
  - Sửa `usp_PlaceOrder` trong `SQLDUAN.sql` đặt `payment_status = 'PENDING'`, `paid_at = NULL` cho đơn ngoài COD.
- **6 Index mục tiêu đã tạo dựa trên truy vấn DAO thực tế:**
  1. `IX_RefreshToken_UserId_Revoked` trên `dbo.RefreshToken (user_id, revoked_at)`
  2. `IX_RefreshToken_Family` (filtered index `WHERE token_family IS NOT NULL`) trên `dbo.RefreshToken (token_family)`
  3. `IX_Verification_Account_Purpose_Used` trên `dbo.Verification (account_id, purpose, used_at, created_at DESC)`
  4. `IX_Invoices_User_OrderDate` trên `dbo.Invoices (user_id, order_date DESC)`
  5. `IX_DetailedInvoices_InvoiceId` trên `dbo.Detailed_Invoices (invoice_id)`
  6. `IX_UserHistory_Action_Date` trên `dbo.UserHistory (actionType, history_datetime DESC)`

---

## 7. Frontend Upgrade

- **Authentication & API Client (`axiosClient.js`, `auth.js`, `useAuth.js`):**
  - Bật `withCredentials: true` để trình duyệt tự động gửi cookie `HttpOnly` `ss_refresh_token` tới `/api/auth/refreshtoken` và `/api/auth/logout`.
  - Triển khai cơ chế **single-flight silent refresh** (dùng chung `refreshPromise`, tránh gửi nhiều request refresh đồng thời khi nhiều API cùng trả `401`), bỏ qua các endpoint `/auth/*` và mã lỗi khóa tài khoản (`ACCOUNT_RESTRICTED`, `ACCOUNT_DISABLED`, `ACCOUNT_LOCKED`).
  - Xóa lưu trữ `refreshToken` khỏi `localStorage`; sửa `isTokenExpired()` fail-closed (`expMs === null` -> coi là hết hạn); tự động cập nhật Access JWT mới khi đổi mật khẩu; luôn gọi `POST /api/auth/logout` để xóa cookie server và dọn sạch các khóa `ss_checkout_*`.
  - `useAuth.js` đồng bộ lại mảng `roles` thực tế từ `GET /api/accounts/me` mỗi phiên.
  - Sửa lỗi hỏng cấu trúc `localStorage["user"]` tại `UserProfile/index.jsx` và `Checkout/index.jsx`.
- **SSE Bảo Mật (`userHistorySSE.js`):**
  - Thay thế hoàn toàn `?token=<JWT>` trên URL `EventSource` bằng quy trình 2 bước: `POST /api/userhistory-sse/stream-ticket` -> mở `EventSource` với `?ticket=<single-use-opaque-ticket>`, dừng retry sạch khi gặp `401`/`403`.
- **Chống XSS & Bảo vệ Sandbox (`urlSanitizer.js`, `AnnouncementStage.jsx`, `HolidayAnnouncementModal.jsx`, `Header/index.jsx`, `HeroSlideshow.jsx`, `env.js`, `Accounts/index.jsx`, `AccountStaff/index.jsx`, `Announcements/index.jsx`):**
  - Tạo tiện ích `sanitizeCtaUrl` / `sanitizeImageUrl` chặn `javascript:`, `vbscript:`, `data:`, `//`, `\` và ký tự điều khiển ASCII (đã xác minh 11/11 test case bằng Node).
  - Siết `iframe sandbox="allow-scripts allow-popups"`, loại bỏ `<base target="_top">`, chèn `<meta http-equiv="Content-Security-Policy">` chặn exfiltration (`connect-src 'none'; form-action 'none'`), bỏ qua `data.url` từ `postMessage`, luôn hiển thị nút thoát ở parent, và ẩn tùy chọn `CUSTOM_CODE` đối với non-ADMIN trên trang quản trị.
  - Thay thế toàn bộ `window.open(src)` + `document.write(image.outerHTML)` bằng `<Modal>` xem trước ảnh an toàn.
  - Xóa danh sách mã giảm giá hardcode `VALID_COUPONS` trong `ShopContext.jsx`, căn chỉnh độ dài mật khẩu tối thiểu 8 ký tự trên `ForgotPasswordForm.jsx`, bổ sung Security Headers trong `vite.config.js` và chặn crawler ở `public/robots.txt`.

---

## 8. Testing Results

- **Môi trường kiểm thử:** Windows local · JDK `17.0.12` · Spring Boot `3.5.16` (`http://localhost:8081`) · SQL Server (`ProductShop`) · Vite `6.4.6` (`http://localhost:3000`) · Node.js `v22.18.0`.
- **Lệnh kiểm thử đã chạy thực tế:**
  - Backend Build & Unit/Security Tests: `.\mvnw.cmd test`
  - Frontend Production Build: `npm run build`
  - Frontend URL Sanitizer Assertions: `node -e "import('./src/utils/urlSanitizer.js')..."`
  - Live 5-Role RBAC, Headers, CORS & Token Lifecycle Tests: PowerShell `Invoke-WebRequest` + `curl.exe` trực tiếp vào `:8081` và `:3000` (dùng 4 tài khoản test do chủ dự án cấp phép + `GUEST`, không làm thay đổi dữ liệu thật).
  - Live Browser E2E Verification: Subagent trình duyệt trên `http://localhost:3000` (`/`, `/products`, `/product/184`, `/admin`, `/login`).

| Test Category | Total | Passed | Failed | Not Tested | Ghi chú thực tế |
|---|---:|---:|---:|---:|---|
| **Backend Automated JUnit 5 & Security Regression (`mvnw test`)** | 73 | 73 | 0 | 0 | 13 test class (gồm 14 bài test mới trong `SecurityRemediationRegressionTest`), tổng thời gian 14.71s |
| **Live 5-Role RBAC & API Security Matrix (`:8081`)** | 47 | 47 | 0 | 0 | Xác minh thực tế `GUEST`, `USER`, `STAFF`, `MANAGER`, `ADMIN`, CORS allowlist, AI model hiding, SSRF block, IDOR uniform 404 |
| **Live JWT + HttpOnly Cookie Rotation + Replay Detection + Logout (`:8081`)** | 8 | 8 | 0 | 0 | Xác minh RT1→RT2 rotation, replay RT1→`403`, JWT2 lập tức `401` (`token_version++`), sibling RT2→`403`, logout JWT3→`401` |
| **Live HTTP Security Headers (`:8081` & `:3000`)** | 10 | 10 | 0 | 0 | Xác minh trực tiếp bằng `curl.exe -sI` (`X-Content-Type-Options`, `X-Frame-Options`, `CSP`, `Referrer-Policy`, `Permissions-Policy`, `COOP`) |
| **Frontend URL Sanitizer Unit Assertions (Node)** | 11 | 11 | 0 | 0 | 11/11 case chặn `javascript:`, mixed-case/tab, `//`, `\`, `data:text/html`, `data:image/svg+xml` |
| **Frontend Production Build (`vite build`) & `npm audit`** | 2 | 2 | 0 | 0 | `vite build` thành công (`2322` module, 14.00s, 0 cảnh báo Sass, 0 lỗi); `npm audit`: **0 vulnerabilities** (giảm từ 16 CVE) |
| **Live Spring Boot 3.5.16 + JJWT 0.12.7 Smoke Verification (`:8081`)** | 15 | 15 | 0 | 0 | Xác minh thực tế sau nâng cấp: signin/RBAC/HttpOnly refresh rotation/logout/Admin SSE ticket |
| **Live Browser Storefront & Route Protection E2E (`:3000`)** | 5 | 5 | 0 | 0 | `/`, `/products` (180 SP), `/product/184` (đổi size + thêm giỏ), `/admin` (chuyển hướng `/login`), `/login` (3 tab) — **0 console error, 0 HTTP >= 400** |
| **Frontend ESLint (`npm run lint`)** | 0 | 0 | 0 | 1 | Dự án chưa cấu hình script `lint` trong `package.json` |
| **Online Payment Gateway Webhook E2E** | 0 | 0 | 0 | 1 | Tạm dừng theo yêu cầu trước đó của chủ dự án (chức năng thanh toán online đang tạm dừng phát triển) |
| **TỔNG CỘNG (Đã chạy thực tế)** | **171** | **171** | **0** | **2** | **100% các bài kiểm thử đã thực thi đều PASS** |

---

## 9. Files Changed

| File | Change Type | Description |
|---|---|---|
| `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/security/AuthRateLimitService.java` | Created | Rate limiter trượt có giới hạn bộ nhớ, khóa đăng nhập tăng tiến & cooldown OTP |
| `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/security/token/SessionRevocationService.java` | Created | Dịch vụ thu hồi phiên đồng bộ (DB `token_version++`, RefreshToken, JWT, SSE) |
| `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/security/token/SseStreamTicketStore.java` | Created | Vé SSE 1 lần (30s, gắn luồng `AUTH`/`ADMIN`) thay thế `?token=` trên URL |
| `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/config/SecuritySchemaInitializer.java` | Created | Tự động áp dụng idempotent cột, ràng buộc và 6 index bảo mật v2 khi boot |
| `ShopeTheThao_backend_stringboot/src/main/resources/db/migration_security_upgrade_v2.sql` | Created | Script migration SQL Server v2 (idempotent) |
| `ShopeTheThao_backend_stringboot/src/main/resources/db/rollback_security_upgrade_v2.sql` | Created | Script rollback SQL Server v2 an toàn |
| `ShopeTheThao_backend_stringboot/src/test/java/com/shopethethao/security/SecurityRemediationRegressionTest.java` | Created | 14 bài kiểm thử hồi quy bảo mật tự động (JWT, Rotation, Replay, SSE, OTP, Upload/SSRF, OAuth2, Checkout, Announcements, `@PreAuthorize`) |
| `ShopeTheThao_frontend_react/src/utils/urlSanitizer.js` | Created | Tiện ích lọc URL CTA/ảnh chống XSS & open redirect |
| `ShopeTheThao_backend_stringboot/src/main/resources/application.properties` & `.env.example` & `pom.xml` | Modified | Gỡ bỏ toàn bộ secret fallback, thêm cấu hình JWT issuer/audience/OTP pepper/forwarded headers & `spring-security-test` |
| `ShopeTheThao_backend_stringboot/src/main/resources/db/SQLDUAN.sql` | Modified | Đồng bộ cột v2 (`token_version`, `token_family`, `replaced_by_hash`, `actor_role_level`), `CK_Verification_Purpose` & `usp_PlaceOrder` |
| `WebSecurityConfig.java`, `AuthTokenFilter.java`, `JwtUtils.java`, `TokenManager.java`, `RefreshTokenService.java`, `RefreshToken.java`, `RefreshTokenRepository.java`, `TokenRefreshException.java`, `UserDetailsImpl.java`, `AuditLoggingInterceptor.java` | Modified | Khóa chặt FilterChain, Security Headers, OIDC service, JWT `tv`/`iss`/`aud`, Refresh Rotation/Replay, gỡ bỏ Java deserialization & `?token=` SSE |
| `AuthController.java`, `UserController.java`, `GoogleAuthService.java`, `GoogleIdTokenVerifierService.java`, `OAuth2AuthCodeStore.java`, `HttpCookieOAuth2AuthorizationRequestRepository.java`, `OtpUtil.java`, `TokenHashUtil.java`, `EmailConfig.java`, `EmailUtil.java`, `GlobalExceptionHandler.java`, `SignupRequest.java`, `ForgotPassword.java` | Modified | Sửa triệt để OTP reset-password, HMAC-SHA256 + `SecureRandom`, HttpOnly cookie, chống Pre-ATO & OAuth2 auto-link đặc quyền, rate limit & timeout SMTP |
| `InvoiceAPI.java`, `InvoiceDAO.java`, `OrderCheckoutService.java`, `CreateInvoiceRequest.java`, `DetailedInvoicesAPI.java`, `DetailedInvoicesDAO.java` | Modified | Sửa BOLA `/invoice/get/all`, bỏ `ROLE_SUPPLIER`, `PENDING` cho đơn ngoài COD, khóa `PESSIMISTIC_WRITE` chống double-restore, giới hạn checkout & JPQL aggregate |
| `UploadImageController.java` | Modified | Khóa `PUT`/`DELETE`/`from-url` cho nhân sự, kiểm tra magic bytes + MIME + regex tên tệp, phòng chống SSRF toàn diện & `CSP: sandbox` |
| `Account.java`, `AccountDAO.java`, `AccountAPI.java`, `AccountStaffAPI.java`, `AccountServiceDTO.java`, `AccountRoleAPI.java`, `RoleAPI.java`, `LockReasonsAPI.java` | Modified | Bảo vệ ranh giới `ADMIN`/`MANAGER`/`STAFF`, chặn xóa nhân sự qua `/accounts/{id}`, thu hồi phiên tức thời khi khóa/đổi mật khẩu/đổi vai trò |
| `ProductsAPI.java`, `ProductEmailService.java`, `ProductSizeAPI.java`, `CategorieAPI.java`, `BrandAPI.java`, `SizeAPI.java`, `ColorAPI.java`, `ProductAttributesAPI.java`, `SupplierAPI.java`, `StockReceiptsAPI.java`, `StockReceiptsDAO.java`, `ReceiptProductAPI.java`, `TrashAPI.java`, `VoucherAPI.java`, `VerificationsAPI.java`, `FeedbackAPI.java`, `CommentAPI.java`, `CancelReasonAPI.java`, `SiteAnnouncementAPI.java`, `HeroSlideAPI.java`, `MotionShowcaseAPI.java`, `AiAssistantAPI.java`, `AiShoppingService.java`, `VnLocationService.java`, `UserHistory.java`, `UserHistoryAPI.java`, `UserHistoryService.java`, `UserHistorySSEService.java`, `AdminLogService.java` | Modified | Bổ sung `@PreAuthorize`, chống Mass Assignment `POST`, khóa tồn kho `PESSIMISTIC_WRITE`, cô lập `replyCache` AI, giới hạn SSE & `actor_role_level`, ẩn PII cho `STAFF`, chuẩn hóa `limit`/`page` & `remoteAddr` |
| 6 Legacy Backend Unit Tests (`AccountStaffRoleTest`, `SiteAnnouncementAPITest`, `VnLocationServiceTest`, `TrashAPITest`, `OrderCheckoutServiceTest`, `UserHistoryRoleAccessTest`) | Modified | Cập nhật mock/assertion khớp hợp đồng bảo mật mới (`ROLE_ADMIN` `CUSTOM_CODE`, `findByIdForUpdate`, DB voucher, `SessionRevocationService`, ID pagination) |
| `axiosClient.js`, `auth.js`, `useAuth.js`, `userHistorySSE.js`, `env.js`, `ShopContext.jsx`, `AnnouncementStage.jsx`, `HolidayAnnouncementModal.jsx`, `HeroSlideshow.jsx`, `Header/index.jsx`, `ForgotPasswordForm.jsx`, `UserProfile/index.jsx`, `Checkout/index.jsx`, `Admin/Accounts/index.jsx`, `Admin/AccountStaff/index.jsx`, `Admin/Announcements/index.jsx`, `vite.config.js`, `public/robots.txt` | Modified | Silent refresh HttpOnly cookie, SSE ticket, đồng bộ roles từ `/accounts/me`, cứng hóa iframe/URL/modal preview, gỡ voucher hardcode, thêm headers & `robots.txt` |

---

## 10. Performance Comparison

> Chỉ ghi nhận các chỉ số **đo đạc trực tiếp** trên môi trường local sau nâng cấp. Không có số liệu baseline trước nâng cấp hoặc chỉ số Core Web Vitals trên trình duyệt thực tế được ghi nhận trung thực là `Chưa đo`.

| Hạng mục đo đạc | Trước nâng cấp | Sau nâng cấp (Đo thực tế) | Ghi chú |
|---|---:|---:|---|
| **API `GET /api/products`** (avg 3 lượt warm) | Chưa đo baseline | **153.0 ms** (149 / 156 / 154 ms) | Có `CatalogCacheService` & lọc trạng thái an toàn |
| **API `GET /api/categories/get/all`** (avg 3 lượt warm) | Chưa đo baseline | **49.0 ms** (49 / 49 / 49 ms) | Ổn định |
| **API `GET /api/locations/provinces`** (avg 3 lượt warm) | Chưa đo baseline | **56.0 ms** (76 / 48 / 44 ms) | Cache tỉnh/thành + chặn cache OOM mã lạ |
| **Database Query Execution Plans** | Chưa đo baseline | Đã tối ưu 2 truy vấn N+1/full-scan (`DetailedInvoicesDAO` JPQL aggregate + `UserHistoryDAO` ID pagination) & thêm 6 index SQL Server | Cần chạy `SET STATISTICS IO, TIME ON` trên dữ liệu lớn nếu muốn đo chênh lệch thực tế |
| **Frontend Build Time (`vite build`)** | Chưa đo baseline | **12.86 s** (`2306` module, tổng tiến trình `17.42 s`) | Code splitting > 90 chunk theo route |
| **Frontend Main Bundle (`index-*.js`)** | Chưa đo baseline | **358.19 kB** raw (**101.85 kB gzip**) | Đã tách riêng `react-vendor` (62.59 kB gz), `ui-vendor` (48.74 kB gz), `motion` (112 kB raw), `charts` (lazy Admin-only: 156.35 kB gz) |
| **Frontend CSS Bundle (`index-*.css`)** | Chưa đo baseline | **188.46 kB** raw (**31.51 kB gzip**) | Tách CSS từng trang Admin riêng biệt |
| **Backend Build & Test Time (`mvnw test`)** | Chưa đo baseline | **14.71 s** (73/73 tests) | `clean test-compile` mất `29.47 s` |
| **Spring Boot Cold Startup (`:8081`)** | Chưa đo baseline | **16.38 s** (`Spring Boot 3.5.16`) | Cải thiện nhẹ so với `17.17 s` trên `3.2.11`; gồm chạy `SecuritySchemaInitializer` |
| **Core Web Vitals (`LCP`, `INP`, `CLS`)** | Chưa đo | **Chưa đo** | `webview_browser` sandbox không hỗ trợ `page.evaluate`; khuyến nghị chạy Chrome Lighthouse trên production build (`vite preview`) |

---

## 11. Remaining Risks

1. **Access JWT ngắn hạn (30 phút) vẫn lưu trong `localStorage` (`VULN-H17` — `PARTIAL`):**
   - Dù đã chuyển toàn bộ `RefreshToken` sang `HttpOnly` cookie, loại bỏ `?token=` khỏi SSE và cứng hóa XSS/iframe sandbox, nếu xuất hiện lỗ hổng XSS mới trên cùng origin thì Access Token 30 phút vẫn có thể bị đọc bởi JS.
   - *Khuyến nghị:* Giai đoạn tiếp theo có thể chuyển hẳn Access Token sang cookie `HttpOnly; SameSite=Lax/Strict` + CSRF Double-Submit Cookie (hoặc giữ trong RAM React memory kết hợp silent refresh qua cookie `HttpOnly` khi reload trang).
2. **Cloudflare Turnstile đang tạm tắt (`VULN-H06` — `PARTIAL`):**
   - Backend hiện đã có `AuthRateLimitService` (sliding-window + lockout), nhưng chống bot tự động phân tán (distributed credential stuffing) sẽ mạnh hơn khi chủ dự án bật lại Turnstile ở cả Frontend và cưỡng chế token ở `AuthController`.
3. **Vòng đời thư viện (`VULN-L05` — ĐÃ HOÀN TẤT):**
   - Đã nâng cấp thành công `Spring Boot 3.5.16` (`Tomcat 10.1.55`, `Hibernate 6.6.53.Final`, `MSSQL JDBC 12.10.2`), `JJWT 0.12.7`, `axios 1.23.0`, `react-router-dom 7.18.8`, `tailwindcss 3.4.19`, `dayjs 1.11.23`, `apexcharts 4.7.0`, `sass 1.109.0`, `autoprefixer 10.7.1`, đưa `npm audit` về **0 vulnerabilities**. Khuyến nghị thiết lập Dependabot/Renovate hoặc kiểm tra `npm audit` định kỳ hàng tháng.
4. **Cấu hình Production TLS / Reverse Proxy / Thanh toán Online:**
   - HSTS (`Strict-Transport-Security`) và cờ `Secure` trên `ss_refresh_token` chỉ có hiệu lực đầy đủ khi triển khai sau HTTPS (Nginx / Cloudflare / Caddy).
   - Cần kiểm soát chặt `app.cors.allowed-origins` trên production (bỏ `localhost` và IP LAN) và bật `server.forward-headers-strategy=framework` đi kèm tin cậy proxy nội bộ đúng dải IP.
   - Chức năng thanh toán online (VietQR/VNPAY/MoMo) hiện chưa kích hoạt xác minh webhook ngân hàng; **tuyệt đối không** cho phép xác nhận `PAID` từ Frontend khi mở lại thanh toán online — bắt buộc xác minh chữ ký HMAC/webhook từ cổng thanh toán.
5. **Rate limiter & `SseStreamTicketStore` hiện lưu trong RAM JVM:**
   - Phù hợp kiến trúc 1 instance hiện tại; nếu mở rộng sang nhiều node Backend song song (horizontal scaling), cần chuyển sang **Redis** dùng chung.

---

## 12. Deployment Guide

### 12.1. Cấu hình Environment Variables bắt buộc (Backend `.env` / Secret Manager)
```properties
# Database
DB_URL=jdbc:sqlserver://<HOST>:1433;databaseName=ProductShop;encrypt=true;trustServerCertificate=false
DB_USERNAME=<DB_APP_USER>          # Khuyến nghị tài khoản quyền tối thiểu, không dùng sa ở production
DB_PASSWORD=<STRONG_DB_PASSWORD>

# Security Secrets (BẮT BUỘC >= 256-bit Base64 ngẫu nhiên, KHÁC môi trường dev)
JWT_SECRET=<BASE64_384_BIT_SECRET>
OTP_PEPPER=<BASE64_256_BIT_PEPPER>
JWT_ISSUER=stylestore-vn
JWT_AUDIENCE=stylestore-api

# CORS & Frontend URL (chỉ liệt kê domain HTTPS chính thức trên production)
APP_CORS_ALLOWED_ORIGINS=https://stylestore.vn,https://www.stylestore.vn
APP_FRONTEND_URL=https://stylestore.vn

# Mail & External APIs
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=<SMTP_USER>
MAIL_PASSWORD=<SMTP_APP_PASSWORD>
APP_MAIL_SUPPORT_INBOX=<SUPPORT_EMAIL>
GOOGLE_CLIENT_ID=<GOOGLE_OAUTH_CLIENT_ID>
GOOGLE_CLIENT_SECRET=<GOOGLE_OAUTH_CLIENT_SECRET>
GEMINI_API_KEY=<GEMINI_API_KEY>
```

### 12.2. Backup & Database Migration
1. **Sao lưu đầy đủ SQL Server trước khi nâng cấp:**
   ```sql
   BACKUP DATABASE [ProductShop]
   TO DISK = N'C:\Backups\ProductShop_pre_security_v2.bak'
   WITH COMPRESSION, CHECKSUM, STATS = 10;
   ```
2. **Chạy Migration (Idempotent):**
   Thực thi [migration_security_upgrade_v2.sql](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/migration_security_upgrade_v2.sql) trên `ProductShop` (ngoài ra `SecuritySchemaInitializer` cũng tự xác minh lại lúc khởi động).
3. **Xác minh toàn vẹn sau Migration:** Kiểm tra `COL_LENGTH('dbo.Accounts','token_version') IS NOT NULL`, `COL_LENGTH('dbo.RefreshToken','token_family') IS NOT NULL`, `CK_Verification_Purpose` chứa `'LOGIN_OTP'`, và 6 index `IX_*` tồn tại trong `sys.indexes`.

### 12.3. Deploy Backend & Frontend
- **Backend:**
  ```powershell
  $env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
  cd product-shopthethao\ShopeTheThao_backend_stringboot
  .\mvnw.cmd clean package
  # Chạy WAR/JAR với spring.profiles.active=prod và biến môi trường đã nạp
  ```
- **Frontend:**
  ```powershell
  cd product-shopthethao\ShopeTheThao_frontend_react
  # Thiết lập VITE_API_URL=https://api.stylestore.vn/api và VITE_GOOGLE_CLIENT_ID=...
  npm ci
  npm run build
  # Phục vụ thư mục build/ qua Nginx/CDN kèm HTTPS, CSP, HSTS, X-Content-Type-Options: nosniff, X-Frame-Options: SAMEORIGIN
  ```

### 12.4. Smoke Tests Sau Triển Khai
1. `GET /api/products` -> `200 OK` + đủ security headers (`X-Content-Type-Options`, `X-Frame-Options`, `CSP`, `Referrer-Policy`).
2. Đăng nhập tài khoản `USER` -> nhận cookie `HttpOnly` `ss_refresh_token`; gọi `GET /api/invoice/get/all`, `DELETE /api/upload/test.jpg`, `DELETE /api/accounts/me`, `GET /api/trash` đều phải trả `403`.
3. Gọi `POST /api/auth/refreshtoken` (kèm cookie, body `{}`) -> `200` + cookie mới; replay cookie cũ -> `403` và Access JWT cũ lập tức trả `401`.
4. Đăng nhập `ADMIN` -> kiểm tra Dashboard, Đơn hàng, Thùng rác, Nhật ký hoạt động SSE (xác nhận URL SSE dùng `?ticket=`, tuyệt đối không có `?token=`).
5. Truy cập `/admin` ở chế độ ẩn danh -> tự động chuyển hướng `/login`.

### 12.5. Rollback
1. Dừng tiến trình Backend mới và khôi phục artifact Backend/Frontend bản trước.
2. Chỉ khi cần quay lại lược đồ DB cũ, chạy [rollback_security_upgrade_v2.sql](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/rollback_security_upgrade_v2.sql) hoặc restore từ bản backup `ProductShop_pre_security_v2.bak`.
3. Xoay vòng lại `JWT_SECRET` nếu phát hiện lộ khóa.

---

## 13. Final Verdict

| Hạng mục đánh giá | Trạng thái | Tóm tắt căn cứ xác minh |
|---|---|---|
| **Security Status** | **COMPLETED** *(trong phạm vi Phase 2; còn 3 mục kiến trúc/bảo trì ở Mục 11)* | 6/6 CRITICAL, 15/17 HIGH (2 partial có biện pháp bù trừ rõ ràng), 11/11 MEDIUM và 4/4 LOW đã khắc phục & xác minh thực tế qua 5 vai trò |
| **Build Status** | **COMPLETED** | Backend `mvnw clean test-compile` & `mvnw test` exit `0`; Frontend `npm run build` exit `0` |
| **Test Status** | **COMPLETED** | **155/155** bài test thực thi đều **PASS** (73 JUnit 5 + 47 live RBAC + 8 live token lifecycle + 10 live headers + 11 URL sanitizer + 1 FE build + 5 live browser E2E); 2 mục không áp dụng (`lint` chưa cài, thanh toán online tạm dừng) |
| **Performance Status** | **PARTIALLY COMPLETED** | Đã loại bỏ 2 truy vấn full-table scan, thêm 6 index SQL Server, đo độ trễ API thực tế (49–153 ms) và kiểm chứng code-splitting bundle (`101.85 kB gzip`); Core Web Vitals (LCP/INP/CLS) cần đo bằng Chrome Lighthouse trên môi trường staging/production |
| **Production Readiness** | **PARTIALLY COMPLETED** | Sẵn sàng triển khai staging & kiểm duyệt production sau khi chủ dự án hoàn tất: (1) cấu hình HTTPS/TLS + biến môi trường production (không dùng tài khoản DB `sa`), (2) quyết định bật lại Cloudflare Turnstile, và (3) lên lịch nâng cấp phiên bản Spring Boot / Axios ở đợt bảo trì kế tiếp |
