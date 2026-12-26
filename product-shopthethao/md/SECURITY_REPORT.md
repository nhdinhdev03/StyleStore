# SECURITY_REPORT.md — StyleStore VN

> Ngày lập: 2026-12-26 | Thực hiện bởi: `security` (kiểm toán + duyệt chéo mã nguồn thực tế), `backend` (vá lỗi)
> **Cam kết:** Không đọc/ghi/in bất kỳ giá trị `.env` thật, mật khẩu, JWT secret hay token nào.

## 1. Ma trận xác minh bảo mật hiện tại

| Hạng mục | File:Line | Trạng thái | Ghi chú xác minh |
|---|---|---|---|
| Spring Security / RBAC / Security Headers | `WebSecurityConfig.java:141-247`, `InvoiceAPI.java:133-179,436-447`, `AccountAPI.java:602-621` | `VERIFIED` | `X-Frame-Options: DENY`, `nosniff`, HSTS, CSP `default-src 'none'; frame-ancestors 'none'`, Referrer/Permissions/COOP. `/api/invoice/get/all` (`ADMIN`/`MANAGER`/`STAFF`) đặt trước `get/{id:[0-9]+}`; không còn `ROLE_SUPPLIER`; chặn `DELETE /api/accounts/me`; `MANAGER` không xóa được staff/manager; `/actuator/**` khóa `ADMIN`. |
| JWT & chống hồi sinh token | `JwtUtils.java:141,172-183,255-261`, `AuthTokenFilter.java:53-96` | `VERIFIED` | Fail-fast nếu secret Base64 <32B; kiểm tra `iss`/`aud`/`jti`/`tv` với `token_version` trong DB ở mọi request; SSE dùng `?ticket=` dùng 1 lần (không truyền JWT qua URL). |
| Refresh Token & Rotation | `RefreshTokenService.java:68-132`, `AccountDAO.java:42-45`, `SessionRevocationService.java:49` | `VERIFIED` | Khóa `PESSIMISTIC_WRITE` khi xoay vòng; replay thu hồi cả family + mọi token + tăng `token_version`. `clearAutomatically = true` an toàn trên cả 2 nơi gọi. |
| OAuth2 Google / Pre-ATO | `OAuth2AuthenticationSuccessHandler.java:132-133`, `GoogleAuthService.java:68-86`, `OAuth2AuthCodeStore.java:18-59` | `VERIFIED` | Mã đổi phiên 256-bit dùng 1 lần (TTL 60s, trần 2000, qua `#code=`). Chặn tự động liên kết tài khoản `ADMIN`/`MANAGER`/`STAFF`; xóa mật khẩu local chưa xác minh. |
| OTP CSPRNG, Pepper & Chống brute-force | `OtpUtil.java:10-15`, `TokenHashUtil.java:55-60`, `AuthController.java:973-1018,1173` | `VERIFIED` | `SecureRandom` 6 số, `HMAC-SHA256(pepper, account:purpose:otp)`, vô hiệu OTP cũ khi gửi mới, đếm sai trong cùng transaction với `findByIdForUpdate` (400×4, 429 lần thứ 5 — không tự deadlock). |
| Webhook Fail-Closed & Gỡ MoMo | `PaymentController.java:116-143`, `SePayPaymentProvider.java:127-149`, `SePayPgPaymentProvider.java:177-187` | `VERIFIED` | Chỉ tồn tại `POST /api/payments/webhook/sepay-pg/ipn` và `/sepay`. Endpoint & logic MoMo đã bị gỡ hoàn toàn. `SEPAY` fail-closed HMAC+timestamp/API key; `SEPAY_PG` fail-closed `X-Secret-Key` constant-time. |
| Checkout & Cổng Sandbox | `OrderCheckoutService.java:311-312`, `PaymentService.java:592-595`, `application.properties:91`, `.env.example:50` | `VERIFIED` | `COD -> UNPAID`, online -> `PENDING`, `paidAt = null`. `PAYMENT_MOCK_ENABLED` mặc định `false` ở cả `application.properties` và `.env.example`; `simulateSandbox` ném `AccessDeniedException` khi tắt. |
| Forwarded Headers | `application.properties:12`, `.env.example:15` | `VERIFIED` | Mặc định `server.forward-headers-strategy=${FORWARD_HEADERS_STRATEGY:none}`. Rate limiter đọc `request.getRemoteAddr()`. *(Lưu ý: `SECURITY_UPGRADE_SUMMARY.md` cũ từng ghi nhầm là `framework`.)* |
| Upload / SSRF / SQLi / XSS | `UploadImageController.java:155-182,337-468`, `TrashAPI.java:738`, `SiteAnnouncementAPI.java:173-281`, `AnnouncementStage.jsx:362,433,447` | `VERIFIED` | Kiểm tra magic bytes + MIME + tên file an toàn; SSRF chặn IP private/loopback/CGNAT/NAT64/port lạ/redirect DNS rebinding; `CUSTOM_CODE` chỉ `ADMIN`; iframe `sandbox="allow-scripts allow-popups"`. 0 `@CrossOrigin("*")`, 0 `ObjectInputStream`/`eval`/`dangerouslySetInnerHTML`/`document.write`. |
| FE `localStorage` Role Trust | `authSessionStore.js:1-292`, `useAuth.js:55-63` | `VERIFIED` | Role chỉ giữ trong bộ nhớ (hydrate từ `GET /api/accounts/me`); xóa khóa cũ `roles`/`user`/`refreshToken` nếu tồn tại. |

## 2. Lỗ hổng phát hiện & khắc phục trong đợt này

| ID | Mức độ / CVSS | File:Line | Trạng thái | Chi tiết & Biện pháp |
|---|---|---|---|---|
| **SEC-01** | MEDIUM (`5.4`) | `ProductsAPI.java:403,536,813-827` | **`FIXED` & `VERIFIED`** | Trước đây `ProductImages.imageUrl` chưa kiểm tra scheme/path ở BE (cho phép lưu `javascript:`/`data:`/`vbscript:`/`//`). Đã bổ sung `isSafeProductImageUrl` chặn URL không hợp lệ (`400 Bad Request`), đồng thời giữ tương thích ngược với tên file upload thuần (`^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$`) từ `DULIEU.sql`. |
| **SEC-02** | MEDIUM (`5.3`) | `ProductsDAO.java:46` | **`FIXED` & `VERIFIED`** | API công khai `GET /api/products/details/{productId}` thiếu điều kiện `AND p.deletedAt IS NULL AND p.productStatus = 'ACTIVE'`. Đã bổ sung; xác nhận FE không có caller nào phụ thuộc endpoint này. |
| **SEC-03** | LOW (`3.5`) | `ProductsAPI.java:406,480-483` | **`FIXED` & `VERIFIED`** | `PUT /api/products/{id}` chưa chặn sửa sản phẩm đã xóa mềm trong thùng rác (nay trả `409 Conflict`), và `createProductWithSizes` chưa ép `img.setId(null)` cho ảnh con (nay đã ép). |

*Toàn bộ 3 bản vá trên đã có unit test hồi quy trong `SecurityRemediationRegressionTest.java` (17/17 PASS) và được `security` duyệt chéo qua `git diff` (`#24`).*

## 3. Rủi ro còn lại (`RISK` — khuyến nghị cho đợt vận hành / Production)

| ID | Mức độ / CVSS | File:Line | Khuyến nghị |
|---|---|---|---|
| **SEC-04** | LOW (`3.7`) | `SePayPgPaymentProvider.java:177-244` | `SEPAY_PG` IPN xác thực `X-Secret-Key` constant-time nhưng không có chữ ký timestamp drift (replay đã được chặn bởi DB unique `eventId` + state machine). Đổi secret ngay nếu nghi ngờ lộ. |
| **SEC-05** | LOW (`3.1`) | `AuthController.java:154-159,172-178,1363-1376`, `WebSecurityConfig.java:142` | (a) Đặt `OTP_PEPPER` riêng biệt thay vì fallback dẫn xuất từ `JWT_SECRET`; (b) cân nhắc kiểm tra `Origin`/`Referer` trên `/refreshtoken` & tắt body fallback ở prod; (c) access JWT 30m vẫn lưu ở `localStorage`. |
| **SEC-06** | LOW / OPS | `application.properties:8,23,36,44`, `App.jsx` | Trên production bắt buộc: `trustServerCertificate=false`, ghi đè `APP_CORS_ALLOWED_ORIGINS` (bỏ LAN/`capacitor://`/`ionic://`), giữ `PAYMENT_MOCK_ENABLED=false`, cấu hình `FORWARD_HEADERS_STRATEGY=framework` **chỉ** sau proxy tin cậy, và bật lại `<SecurityGate>` (Turnstile) nếu cần chống bot. |

## 4. Duyệt chéo thay đổi của các agent
- `devops` (`#12`): **PASS** — không lộ bí mật, giữ mặc định an toàn.
- `database` (`#13`): **PASS** — bổ sung `QUOTED_IDENTIFIER ON`, guard rollback chống mất dữ liệu.
- `backend` (`#17`, `#22`): **PASS** — giữ nguyên lock order `Invoice -> Payment -> variantId ASC`, đóng SEC-01/02/03.
- `frontend` (`#18`): **PASS** — không tạo sink HTML/URL nguy hiểm, không mở lại thanh toán MoMo.

## 5. Giới hạn kiểm thử
- Chưa chạy tấn công HTTP/E2E trực tiếp trên môi trường live (cổng `8081` tắt trong đợt kiểm toán này).
- Chưa quét hồi tố các dòng `Product_Images.image_url` cũ đã tồn tại sẵn trong SQL Server live; tên file cũ có khoảng trắng hoặc dấu tiếng Việt sẽ bị yêu cầu đổi tên khi chỉnh sửa sản phẩm tiếp theo.
