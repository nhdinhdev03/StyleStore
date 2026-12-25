# BÁO CÁO KIỂM TOÁN BẢO MẬT TOÀN DIỆN — STYLESTORE VN (`SECURITY_AUDIT_REPORT.md`)

- **Ngày thực hiện:** 2026-12-25
- **Đối tượng kiểm toán:** StyleStore VN (`ShopeTheThao_backend_stringboot` + `ShopeTheThao_frontend_react` + SQL Server schema `SQLDUAN.sql`)
- **Kiến trúc kỹ thuật:** Java 17 · Spring Boot `3.2.11` (Spring Security `6.2.x`, JJWT `0.11.5`, OAuth2 Client, JPA/Hibernate) · SQL Server · React `18.3.1` · Vite `6.4.6` · React Router `6.28.0` · Axios `1.7.7`
- **Phạm vi quét mã nguồn:** Toàn bộ `37` Controller Backend (`182` handler / `186` tuyến HTTP+URI), toàn bộ `Service`, `DAO`, `Entity`, `DTO`, `Filter`, `WebSecurityConfig`, `application.properties`, `pom.xml`, `SQLDUAN.sql`, và toàn bộ mã nguồn React Frontend (Router, Guards, API Client, SSE, Auth, Checkout, Announcements, HeroSlides, Admin Pages).
- **Quy ước phân loại bằng chứng:**
  - `CODE-VERIFIED`: Xác nhận chắc chắn từ mã nguồn thực tế (truy vết đầy đủ `Frontend -> API -> Filter -> Controller -> Service -> DAO -> DB`).
  - `OBSERVED (Passive)`: Quan sát trực tiếp qua kiểm tra thụ động HTTP response headers trên môi trường local (`localhost:8081` & `localhost:3000`), không gửi payload tấn công.
  - `POTENTIAL`: Có dấu hiệu yếu kém cần xác nhận thêm trong cấu hình hạ tầng/triển khai thực tế.
  - `NOT VULNERABLE`: Đã kiểm tra mã nguồn và xác nhận có cơ chế phòng vệ hiệu quả trong phạm vi rà soát.
  - `NOT TESTED`: Chưa thực hiện kiểm thử khai thác chủ động trực tiếp (để tuân thủ nguyên tắc không làm thay đổi dữ liệu, không tạo/nâng quyền tài khoản và không chạy tấn công phá hoại).
- **Lưu ý bảo mật báo cáo:** Mọi mật khẩu, khóa bí mật, App Password, Client ID và email cá nhân phát hiện trong cấu hình đều đã được ẩn (`<REDACTED>`). Báo cáo **không sửa mã nguồn** và **không thay đổi dữ liệu database** trong giai đoạn audit.

---

## PHẦN 1: EXECUTIVE SUMMARY (TÓM TẮT ĐIỀU HÀNH)

### 1.1. Tổng quan tình trạng bảo mật

Hệ thống StyleStore VN đã xây dựng một số lớp phòng vệ nền tảng tốt: mã hóa mật khẩu bằng `BCrypt`, dùng truy vấn tham số hóa trên toàn bộ DAO (**không phát hiện SQL/JPQL Injection**), tính giá sản phẩm/phí vận chuyển/giảm giá hoàn toàn phía server khi checkout, dùng `PESSIMISTIC_WRITE` khi trừ kho lúc đặt hàng, dùng PKCE + cookie ký HMAC + mã đổi 1 lần (`OAuth2AuthCodeStore`) cho Google OAuth2, tránh `dangerouslySetInnerHTML`/`eval` trong React, và tách `Account.password`/`Verifications.codeHash`/`RefreshToken.tokenHash` khỏi JSON trả về.

Tuy nhiên, quá trình kiểm toán chuyên sâu toàn bộ mã nguồn đã phát hiện **nhiều lỗ hổng nghiêm trọng (CRITICAL và HIGH)** về kiểm soát truy cập (Broken Access Control / BOLA / Mass Assignment), xác thực & đặt lại mật khẩu (OTP/JWT/OAuth2 Pre-ATO), logic nghiệp vụ thanh toán, tranh chấp đồng thời (Race Condition), SSRF, đầu độc bộ đệm AI và chuỗi XSS/Phishing từ quyền `STAFF`.

| Mức độ nghiêm trọng | Số lượng phát hiện | Trạng thái xác minh |
|---|---:|---|
| **CRITICAL** | **6** | `CODE-VERIFIED` (6/6) |
| **HIGH** | **17** | `CODE-VERIFIED` (17/17) |
| **MEDIUM** | **11** | `CODE-VERIFIED` (10) + `OBSERVED (Passive)` (1) |
| **LOW / INFO** | **5** (+ 1 mục Verified Controls) | `CODE-VERIFIED` (5/5) |

---

### 1.2. Trả lời trực tiếp các câu hỏi ưu tiên hàng đầu

#### 1) Người không có quyền có thể truy cập Admin trái phép không?
- **Về giao diện Admin (Frontend):** **CÓ thể mở khung giao diện.** `PrivateRoute` chỉ dựa vào `localStorage["token"]` và `localStorage["roles"]`, đồng thời `authApi.isAuthenticated()` (`auth.js:36-40`) coi mọi chuỗi không giải mã được thành JWT (`exp === null`) là **chưa hết hạn**. Người dùng chưa đăng nhập hoặc tài khoản `USER` chỉ cần chỉnh `localStorage` trên trình duyệt là mở được toàn bộ 24 route giao diện Admin (tuy nhiên dữ liệu thực tế vẫn phụ thuộc hoàn toàn vào kiểm soát của Backend).
- **Về API & thao tác quản trị trên Backend:**
  - Phần lớn endpoint quản trị lõi (`/api/trash/**`, `/api/accounts/**`, `/api/accountStaff/**`, `/api/vouchers/**`, `/api/role/**`, `/api/verifications/**`, `/api/userhistory-sse/**`) được `WebSecurityConfig` chặn `USER`/`GUEST` ở lớp filter.
  - **TUY NHIÊN, có 4 điểm gãy nghiêm trọng cho phép gọi trái phép API quản trị / phá vỡ ranh giới vai trò:**
    1. **Bất kỳ `USER` nào** đều gọi được `GET /api/invoice/get/all` (API xuất toàn bộ đơn hàng vốn dành cho Admin/Staff) do rule `/api/invoice/get/**` (`WebSecurityConfig.java:156`) khớp trước rule `/api/invoice/**` (`L217`) (**VULN-C01**).
    2. **Bất kỳ `USER` nào** đều xóa hoặc ghi đè được mọi ảnh trên máy chủ (ảnh sản phẩm, hero banner, ảnh người dùng khác) qua `DELETE /api/upload/{id}` và `PUT /api/upload/{imageName}` (**VULN-C02**).
    3. **Tài khoản `MANAGER`** vượt rào hạn chế `DELETE /api/accountStaff/**` (chỉ Admin) bằng cách gọi `DELETE /api/accounts/{staffOrManagerId}`, đồng thời có thể tạo/sửa/đổi mật khẩu/khóa/mở khóa/chỉnh điểm cho `MANAGER` ngang cấp và tài khoản đang nằm trong Thùng rác (**VULN-H07**).
    4. **Tài khoản `STAFF`** vượt rào hạn chế `DELETE` (chỉ Admin/Manager) trên sản phẩm, danh mục, thương hiệu, kích thước, biến thể, thuộc tính và nhà cung cấp thông qua Mass Assignment thực thể JPA (`id`, `deletedAt`) trên các endpoint `POST` (**VULN-H11**).

#### 2) User thường có thể tự nâng quyền thành Admin không?
- **Qua con đường nâng quyền trực tiếp (Signup / Profile / Role API):** **KHÔNG (`NOT VULNERABLE` ở nhánh trực tiếp).** `AuthController.registerUser` bỏ qua trường `role` trong `SignupRequest`, `PUT /api/accounts/me` chỉ cho phép sửa 6 trường thông tin cá nhân, `PUT /api/accountStaff/{id}/roles` khóa chặt `ROLE_ADMIN` và chặn gán `ERole.ADMIN`.
- **Qua con đường chiếm quyền Admin gián tiếp (Account Takeover / Token Forgery / XSS Chain):** **CÓ (`CODE-VERIFIED` — CRITICAL):**
  1. **Chiếm đoạt trực tiếp tài khoản `ADMIN` qua quên mật khẩu (`VULN-C03` + `VULN-C04`):** `PUT /api/auth/reset-password` tìm OTP 6 số toàn cục theo `SHA-256(code)` mà **không ràng buộc email**, dòng kiểm tra khóa sau 5 lần sai (`attempts >= 5`) là **dead code** vì không bao giờ tăng `attemptCount`, `PUT /api/auth/forgot-password` không giới hạn tốc độ và không hủy OTP cũ (cho phép cộng dồn nhiều OTP hợp lệ đồng thời), cộng thêm `OtpUtil` dùng `java.util.Random`. Kẻ tấn công chưa đăng nhập có thể đặt lại mật khẩu của bất kỳ tài khoản nào, kể cả `ADMIN`.
  2. **Giả mạo JWT `ADMIN` toàn hệ thống (`VULN-C05`):** Nếu môi trường chạy không đặt biến môi trường `JWT_SECRET`, ứng dụng dùng khóa mặc định hardcoded trong `application.properties:40` (đã lộ trong mã nguồn). Bất kỳ ai biết khóa này đều có thể ký JWT hợp lệ với `sub` là ID tài khoản `ADMIN`.
  3. **Chuỗi leo thang `STAFF` → `ADMIN` (`VULN-H16` + `VULN-H17`):** `STAFF` được tạo thông báo toàn trang `CUSTOM_CODE` (HTML/CSS/JS) và thanh đầu trang có `ctaUrl` (kiểm tra `startsWith("javascript:")` ở backend chưa lọc ký tự điều khiển/protocol-relative, FE `<Link>` render thẳng `<a href>`, iframe sandbox còn cho điều hướng top-level & ẩn nút đóng). Nếu Admin mở trang chủ hoặc preview thông báo, mã độc hoặc liên kết độc hại có thể đánh cắp JWT `ADMIN` đang lưu trong `localStorage` hoặc chuyển hướng phishing.

#### 3) Có thể truy cập dữ liệu riêng tư của người khác không?
- **CÓ (`CODE-VERIFIED` — CRITICAL):**
  - Mọi `USER` đã đăng nhập có thể tải **toàn bộ hóa đơn và toàn bộ PII khách hàng** (`id`, `email`, `phone`, `fullname`, `birthday`, `gender`, `googleId`, danh sách `AccountAddress`, `roles`, `lockReasons`, `shippingAddress`, `recipientPhone`, `idempotencyKey`) thông qua `GET /api/invoice/get/all` (**VULN-C01**).
  - Tài khoản mang vai trò `ROLE_SUPPLIER` có thể đọc chi tiết và thay đổi trạng thái mọi đơn hàng của mọi khách hàng qua `GET /api/invoice/get/{id}` và `PUT /api/invoice/{id}/status` (**VULN-H10**).
  - Tài khoản `STAFF` xem được `email`, `phone`, `ipAddress`, `deviceInfo` của khách hàng qua `/api/userhistory-sse/**` dù bị cấm truy cập `/api/accounts/**` (**VULN-M02**).
  - Khách chưa đăng nhập (Guest) xem được bình luận đã bị ẩn bởi quản trị viên qua `GET /api/comment/get/all` và sản phẩm `DRAFT`/`ARCHIVED`/đã xóa mềm qua `GET /api/products/{id}` (**VULN-M02**).
  - Khách chưa đăng nhập có thể ghi đè bản ghi phản hồi (Feedback) của người khác qua `POST /api/feedback/submit` kèm `id` có sẵn (**VULN-H12**).

#### 4) 6 Rủi ro nghiêm trọng nhất (CRITICAL) cần xử lý ngay (P0)
1. **VULN-C03 (`CVSS 9.8`)**: Account Takeover (kể cả `ADMIN`) qua `PUT /api/auth/reset-password` (OTP không gắn tài khoản, dead lockout, không rate limit, cộng dồn OTP).
2. **VULN-C05 (`CVSS 9.8`)**: Hardcoded fallback `JWT_SECRET`, Gmail App Password & DB `sa` password trong `application.properties`.
3. **VULN-C01 (`CVSS 9.1`)**: BOLA diện rộng `GET /api/invoice/get/all` — mọi `USER` tải toàn bộ hóa đơn & PII khách hàng.
4. **VULN-C02 (`CVSS 9.1`)**: Broken Access Control / IDOR trên `DELETE /api/upload/{id}` & `PUT /api/upload/{imageName}` — mọi `USER` xóa/ghi đè ảnh hệ thống.
5. **VULN-C06 (`CVSS 9.1`)**: Payment Verification Bypass — đặt hàng phương thức ngoài COD tự gán ngay `paymentStatus = "PAID"` không cần xác minh cổng thanh toán.
6. **VULN-C04 (`CVSS 9.1`)**: OTP dùng `java.util.Random` (không an toàn mật mã) + băm `SHA-256` không salt/pepper.

---

## PHẦN 2: ATTACK SURFACE (BẢN ĐỒ BỀ MẶT TẤN CÔNG)

### 2.1. Tổng quan bề mặt ứng dụng
- **Backend REST API:** `37` Controller (`182` handler methods, `186` tuyến HTTP+URI do `ProductSizeAPI` ánh xạ đồng thời `/api/productsizes` và `/api/product-variants`), cấu hình tại `WebSecurityConfig.java` (first-match-wins, stateless, CSRF disabled, `@EnableMethodSecurity` bật ở `L40` nhưng **36/37 controller không gắn `@PreAuthorize`** — duy nhất `UserHistoryAPI` dùng `@PreAuthorize` trên 8/15 method).
- **Spring Security OAuth2 & Actuator:** `/oauth2/authorization/google`, `/login/oauth2/code/google` (`permitAll`), `/actuator/**` (phụ thuộc `anyRequest().authenticated()`, mặc định chỉ mở `/actuator/health`).
- **Realtime SSE:** `/api/userhistory-sse/stream/auth-activities` (`ADMIN`/`MANAGER`/`STAFF`) và `/api/userhistory-sse/stream/admin-activities` (`ADMIN`), nhận JWT trực tiếp qua URL query `?token=`.
- **Frontend SPA:** React Router SPA (`http://localhost:3000`), `24` trang Admin sau `PrivateRoute`, Storefront công khai + Chatbot AI + Popup/Top-bar Announcements (có chế độ `CUSTOM_CODE` nhúng HTML/CSS/JS trong `<iframe srcDoc>`).

### 2.2. Danh sách phân nhóm toàn bộ API Backend (`182` handler / `37` Controller)

#### A. Endpoint Public (`permitAll`) — Không yêu cầu đăng nhập (`59` handler / `61` tuyến)

| Nhóm | Controller | HTTP & Endpoint | Ghi chú bảo mật |
|---|---|---|---|
| **Auth** | `AuthController` | `POST /api/auth/signin`, `POST /api/auth/signup`, `POST /api/auth/signup-email`, `POST /api/auth/google`, `GET /api/auth/google/config`, `POST /api/auth/oauth2/exchange`, `POST /api/auth/login-otp/request`, `POST /api/auth/login-otp/verify`, `POST /api/auth/verify-account`, `PUT /api/auth/regenerate-otp`, `PUT /api/auth/forgot-password`, `PUT /api/auth/reset-password`, `POST /api/auth/refreshtoken`, `POST /api/auth/logout` | Không rate limit, không Turnstile; `reset-password` CRITICAL (**C03**); `signup-email` thiếu `@Transactional`; `refreshtoken` không rotation (**H02**), **FE hiện không gọi** `/refreshtoken`! |
| **OAuth2 / Error / Bot** | Spring OAuth2, `CustomErrorController`, `TurnstileController` | `/oauth2/**`, `/login/oauth2/**`, `ALL /error`, `GET /api/security/turnstile/config`, `GET /api/security/turnstile/status`, `POST /api/security/turnstile/verify` | Turnstile chỉ mang tính thông tin, không cưỡng chế ở BE (**H06**) |
| **Catalog (Read)** | `ProductsAPI`, `ProductSizeAPI`, `ProductImagesAPI`, `ProductAttributesAPI`, `ProductAttributeMappingsAPI`, `CategorieAPI`, `BrandAPI`, `ColorAPI`, `SizeAPI` | `GET /api/products`, `/get/all`, `/{id}`, `/details/{productId}`; `GET /api/productsizes` & `/api/product-variants` (+ `/get/all`); `GET /api/productimages/get/all`; `GET /api/productattributes`, `/get/all`, `/{id}`; `GET /api/productattributemappings/get/all`; `GET /api/categories`, `/get/all`; `GET /api/brands`, `/get/all`; `GET /api/colors`, `/get/all`; `GET /api/size`, `/get/all` | `GET /api/products/{id}` & `/details/{productId}` lộ SP xóa mềm/`DRAFT`/`ARCHIVED` (**M02**); nhiều endpoint không giới hạn `limit` (**M07**) |
| **Storefront Content & Locations** | `SiteAnnouncementAPI`, `HeroSlideAPI`, `MotionShowcaseAPI`, `VnLocationAPI`, `CancelReasonAPI`, `VoucherAPI`, `CommentAPI`, `UploadImageController` | `GET /api/announcements/active`, `/top-bar/active`; `GET /api/hero-slides/active`; `GET /api/motion-showcase/active`; `GET /api/locations/provinces`, `/provinces/{provinceCode}/wards`, `/wards/search`, `/metadata`; `GET /api/cancel-reason/list`, `/get/all`; `GET /api/vouchers/validate`; `GET /api/comment/product/{productId}`, `/get/all`; `GET /api/upload/{id}` | `GET /api/comment/get/all` lộ bình luận ẩn (**M02**); `VnLocation` cache OOM DoS (**M07**); `GET /api/upload/{id}` không kiểm tra đuôi ảnh (**M01**); `vouchers/validate` không rate limit (**L01**) |
| **Feedback & AI** | `FeedbackAPI`, `AiAssistantAPI` | `POST /api/feedback/submit`; `GET /api/ai/status`, `POST /api/ai/chat` | `POST /api/feedback/submit` cho ghi đè bản ghi cũ (**H12**) & spam SMTP (**M07**); `POST /api/ai/chat` bị đầu độc cache & lách rate limit bằng `X-Forwarded-For` (**H15**) |

#### B. Endpoint Authenticated (Mọi tài khoản đăng nhập kể cả `USER` / `CUSTOMER` / `SUPPLIER`) — `19` handler

| Controller | HTTP & Endpoint | Rule `WebSecurityConfig` | Kiểm tra sở hữu / Lỗ hổng |
|---|---|---|---|
| `AuthController` | `PUT /api/auth/change-password` | `L127`: `authenticated()` | Cho tự đổi hoặc `ADMIN` đổi giúp; **không thu hồi JWT/RefreshToken** (**H02**) |
| `UserController` | `GET /users/me` | `L153`: `authenticated()` | Trả trực tiếp `UserDetailsImpl` nội bộ & lộ `e.getMessage()` (**M09**) |
| `AccountAPI` | `GET /api/accounts/me`, `PUT /api/accounts/me`, **`DELETE /api/accounts/me` (LỖ HỔNG)** | `L153`: `authenticated()` (thiếu HTTP method!) | `GET`/`PUT` an toàn theo sở hữu; **`DELETE /api/accounts/me` lọt vào `deleteAccountById("me")`** (**H08**) |
| `AccountAddressAPI` | `GET /me`, `POST /me`, `PUT /me/{id}`, `PUT /me/{id}/default`, `DELETE /me/{id}` | `L153`: `authenticated()` | Kiểm tra `findByIdAndAccount_Id` chặt chẽ (`NOT VULNERABLE` IDOR) |
| `InvoiceAPI` | `POST /api/invoice`, `GET /api/invoice/my-orders`, `GET /api/invoice/get/{id}`, **`GET /api/invoice/get/all` (LỖ HỔNG CRITICAL)**, `PUT /api/invoice/{id}/status` | `L156-158`: `authenticated()` | **`GET /api/invoice/get/all` lộ toàn bộ hóa đơn & PII** (**C01**); `POST /api/invoice` tự gán `PAID` (**C06**); `PUT /{id}/status` có race condition (**H09**); `ROLE_SUPPLIER` vượt quyền trên `get/{id}` & `/{id}/status` (**H10**) |
| `CommentAPI` | `POST /api/comment`, `DELETE /api/comment/{id}` | `L156, 159`: `authenticated()` | Chủ sở hữu được kiểm tra đúng bằng `auth.getName()` |
| `UploadImageController` | `POST /api/upload`, **`PUT /api/upload/{imageName}` (CRITICAL)**, **`DELETE /api/upload/{id}` (CRITICAL)** | `L156, 158, 159`: `authenticated()` | **KHÔNG kiểm tra quyền sở hữu hay vai trò** — mọi `USER` xóa/ghi đè được mọi ảnh máy chủ (**C02**) |

#### C. Endpoint `STAFF` / `MANAGER` / `ADMIN` (`68` handler / `70` tuyến)

| Nhóm | Controller | HTTP & Endpoint | Ghi chú rủi ro |
|---|---|---|---|
| **Đơn hàng & Kho** | `InvoiceAPI`, `DetailedInvoicesAPI`, `StockReceiptsAPI`, `ReceiptProductAPI`, `SupplierAPI` | `GET /api/invoice`, `/counts`, `/pending`, `/confirmed`, `/shipping`, `/delivered`, `/cancelled`, `/returned`; `GET /api/detailedInvoices`, `/get/all`, `/{id}`; `GET /api/stockReceipts`, `/get/all`, `POST /api/stockReceipts`; `GET /api/receiptproduct/get/all`; `GET/POST/PUT /api/suppliers` (+ `/get/all`) | `POST /api/suppliers` Mass Assignment cho `STAFF` xóa mềm (**H11**); `StockReceipts` race/deadlock (**H13**); lộ raw entity (**M02**) |
| **Danh mục (Create/Update)** | `ProductsAPI`, `ProductSizeAPI`, `ProductAttributesAPI`, `ProductAttributeMappingsAPI`, `CategorieAPI`, `BrandAPI`, `ColorAPI`, `SizeAPI`, `UploadImageController` | `POST`/`PUT` trên `/api/products`, `/api/categories`, `/api/brands`, `/api/size`, `/api/colors` (POST), `/api/productsizes` & `/api/product-variants` (POST), `/api/productattributes`, `/api/productattributemappings/add`; `POST /api/upload/from-url` | Mass Assignment `id`/`deletedAt` trên các `POST` cho `STAFF` ghi đè/xóa mềm (**H11**); `from-url` SSRF DNS rebinding (**H14**); `POST /api/products` mặc định `notify=true` gửi email hàng loạt (**L02**) |
| **Nội dung & Phản hồi** | `SiteAnnouncementAPI`, `HeroSlideAPI`, `MotionShowcaseAPI`, `FeedbackAPI` | `GET /get/all`, `POST`, `PUT /{id}`, `PATCH /{id}/toggle`, `PATCH /reorder`, **`DELETE /{id}`**, **`POST /bulk-delete`** trên Announcements, HeroSlides, MotionShowcase; `GET /api/feedback/get/all`, `PUT /update-status/{id}/{status}`, `POST /respond/{id}` | `STAFF` được tạo `CUSTOM_CODE` HTML/CSS/JS toàn trang (**H16**) và **xóa / `bulk-delete all`** không nhất quán với các module khác (**M04**) |
| **Lịch sử & SSE** | `UserHistoryAPI` | `GET /get/all`, `GET /{historyId}`, `GET /stream/auth-activities`, `GET /auth-activities`, `POST /{historyId}/mark-as-read`, `POST /mark-all-auth-as-read`, `GET /unread-count` | JWT qua `?token=` (**H17**); lộ PII khách cho `STAFF` (**M02**); full-table scan & FIFO eviction DoS (**M05**) |

#### D. Endpoint `MANAGER` / `ADMIN` (`25` handler / `26` tuyến)

| Controller | HTTP & Endpoint | Ghi chú rủi ro |
|---|---|---|
| `AccountAPI` | `GET /summary`, `GET /get/all`, `GET /api/accounts`, `POST /api/accounts`, `PUT /api/accounts/{id}`, `DELETE /api/accounts/{id}` | **`MANAGER` vượt rào xóa nhân sự (`ADMIN`-only) qua `DELETE /api/accounts/{id}`**, tạo/chiếm/đổi mật khẩu/chỉnh điểm `MANAGER` ngang cấp và tài khoản ở Trash (**H07**) |
| `AccountStaffAPI` | `GET /api/accountStaff`, `POST /api/accountStaff`, `PUT /api/accountStaff/{id}` | `MANAGER` tạo/sửa/đổi mật khẩu `MANAGER` ngang cấp (**H07**) |
| `LockReasonsAPI` | `GET /api/lockreasons`, `PUT /lock/{accountId}`, `PUT /unlock/{accountId}` | `MANAGER` khóa/mở khóa `MANAGER` ngang cấp & tài khoản ở Trash; không thu hồi token/SSE (**H02**, **H07**) |
| `RoleAPI` | `GET /api/role`, `GET /api/role/get/all` | `limit` không giới hạn trên `/api/role` (**M07**) |
| `CommentAPI` | `POST /api/comment/{parentId}/reply`, `PUT /api/comment/{id}`, `PUT /api/comment/{id}/toggle-visibility` | `toggle-visibility` thiếu kiểm tra trong controller |
| **Xóa danh mục / Sửa-Xóa phiếu nhập** | `DELETE` trên `/api/products/{id}`, `/api/categories/{id}`, `/api/brands/{id}`, `/api/size/{id}`, `/api/colors/{id}`, `/api/productsizes/{id}` & `/api/product-variants/{id}`, `/api/productattributes/{id}`, `/api/productattributemappings/delete`, `/api/suppliers/{id}`, `/api/stockReceipts/{id}`; `PUT /api/stockReceipts/{id}` | `PUT/DELETE /api/stockReceipts/{id}` bị race condition & cho sửa phiếu đã xóa mềm (**H13**); bị `STAFF` lách `DELETE` qua Mass Assignment ở `POST` (**H11**) |

#### E. Endpoint `ADMIN`-Only (`21` handler) & Endpoint Chưa Đồng Bộ / Nội Bộ

| Controller | HTTP & Endpoint | Quyền hiệu lực | Bất đồng bộ / Chưa dùng trên FE |
|---|---|---|---|
| `AccountStaffAPI` | `PUT /api/accountStaff/{id}/roles`, `DELETE /api/accountStaff/{id}` | `ADMIN` | `PUT /roles` không thu hồi token/SSE (**H02**); `DELETE` bị lách qua `DELETE /api/accounts/{id}` (**H07**) |
| `AccountRoleAPI` | `GET /api/accountRole/get/all` | `ADMIN` | **Nội bộ / không thấy trên FE**; dump toàn bộ bảng kèm `Account` EAGER và lộ tài khoản `ADMIN` có role phụ (**M02**) |
| `RoleAPI` | `POST /api/role`, `PUT /api/role/{id}`, `DELETE /api/role/{id}` | `ADMIN` | **`POST /api/role` Mass Assignment `id` ghi đè được dòng vai trò `ADMIN`** (**H08**); `DELETE` cascade xóa `Accounts_Roles` |
| `TrashAPI` | `GET /api/trash`, `POST /api/trash/{module}/{id}/restore`, `DELETE /api/trash/{module}/{id}/permanent` | `ADMIN` | Khôi phục phiếu nhập thiếu lock & thiếu `InventoryTransaction` (**H13**); khôi phục account hồi sinh JWT cũ (**H01**) |
| `VoucherAPI` | `GET /api/vouchers/active`, `GET /api/vouchers/get/all`, `POST /api/vouchers`, `PUT /api/vouchers/{id}`, `DELETE /api/vouchers/{id}` | `ADMIN` | `GET /api/vouchers/active` hiện nằm trong rule `ADMIN` (chưa dùng công khai) |
| `VerificationsAPI` | `GET /api/verifications`, `GET /api/verifications/get/all` | `ADMIN` (chỉ qua matcher `/api/verifications/**`, thiếu explicit `/api/verifications` & `@PreAuthorize`) | Dump toàn bảng + full `Account` PII (**M02**) |
| `UserHistoryAPI` | `GET /admin-activities`, `GET /stream/admin-activities`, `POST /mark-all-admin-as-read`, `GET /status`, `GET/PUT /retention`, `POST /retention/preview`, `POST /retention/cleanup-now` | `ADMIN` | **4 endpoint `/retention/**` bị bỏ sót khỏi block `hasRole("ADMIN")` ở `WebSecurityConfig`** (hiện chỉ dựa vào `@PreAuthorize`, **M04**); `cleanup-now` không ghi audit log (**M04**); `stream/admin-activities` nhận JWT qua `?token=` (**H17**) |
| **Khác (Nội bộ / Actuator)** | `/actuator/**` (`spring-boot-starter-actuator` có trong `pom.xml:21-24`), `GET /api/detailedInvoices/get/all`, `GET /api/receiptproduct/get/all`, `GET /api/accounts/get/all`, `POST /api/auth/refreshtoken` | `/actuator/**` rơi vào `anyRequest().authenticated()` (bất kỳ `USER` nào truy cập được `/actuator/health`!) | Các endpoint `/get/all` không phân trang gây rủi ro OOM & lộ PII; `/actuator/**` nên khóa riêng cho `ADMIN` hoặc tách management port |

---

## PHẦN 3: VULNERABILITY REPORT (CHI TIẾT LỖ HỔNG BẢO MẬT)

---

### NHÓM 1: CRITICAL (6 LỖ HỔNG — CVSS 9.1 – 9.8)

#### [VULN-C01] BOLA Diện Rộng Trên `GET /api/invoice/get/all` — Mọi `USER` Tải Toàn Bộ Đơn Hàng & PII Khách Hàng
1. **Tên lỗ hổng:** Broken Object/Function Level Authorization & Mass PII Exposure trên `GET /api/invoice/get/all` (`CWE-863`, `CWE-639`, `CWE-359`)
2. **Mức độ nghiêm trọng & Trạng thái:** **CRITICAL** (`CVSS 9.1` — `AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:H`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/security/WebSecurityConfig.java` (dòng `156` và `217`)
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/modules/invoices/InvoiceAPI.java` (dòng `113-117`)
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/modules/invoices/Invoice.java` (dòng `114-119`), `Account.java` (dòng `53-163`), `application.properties` (dòng `32`: `spring.jpa.open-in-view=true`)
4. **Endpoint bị ảnh hưởng:** `GET /api/invoice/get/all`
5. **Điều kiện cần thiết:** Sở hữu bất kỳ tài khoản khách hàng thông thường (`ROLE_USER`) nào đã đăng nhập.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - Trong `WebSecurityConfig.java`, quy tắc bảo mật được duyệt theo thứ tự từ trên xuống (first-match-wins).
   - Dòng `156` khai báo `auth.requestMatchers(HttpMethod.GET, "/api/invoice/my-orders", "/api/invoice/get/**").authenticated();` với ý định cho khách xem đơn hàng của mình qua `/api/invoice/get/{id}`.
   - Mẫu wildcard `/api/invoice/get/**` khớp trực tiếp với `/api/invoice/get/all` **trước khi** hệ thống chạy tới dòng `217` (`"/api/invoice/**"` yêu cầu `ADMIN`/`MANAGER`/`STAFF`).
   - Phương thức `InvoiceAPI.findAll()` (`@GetMapping("/get/all")`, dòng `113-117`) **không có `@PreAuthorize`** và **không kiểm tra vai trò**, trả thẳng `List<Invoice>` từ `invoiceDAO.findAll(...)`.
7. **Kết quả mong đợi:** Tài khoản `USER` nhận `HTTP 403 Forbidden`; chỉ `ADMIN`/`MANAGER`/`STAFF` mới truy cập được danh sách hóa đơn toàn hệ thống (dạng DTO phân trang).
8. **Kết quả thực tế (theo mã nguồn):** Mọi tài khoản `USER` được Spring Security cấp phép đi thẳng vào `InvoiceAPI.findAll()` và nhận `HTTP 200 OK` chứa toàn bộ bảng `Invoices`.
9. **Tác động đến hệ thống:** Rò rỉ dữ liệu cá nhân diện rộng của toàn bộ khách hàng từng đặt hàng: `Account.id`, `email`, `phone`, `fullname`, `birthday`, `gender`, `googleId`, `authProvider`, `lastLogin`, `points`, toàn bộ danh sách `AccountAddress` (tải EAGER + `open-in-view=true`), `roles`, `lockReasons`, `deletedBy`, địa chỉ giao hàng, SĐT người nhận, `idempotencyKey`, chi tiết đơn hàng và doanh thu toàn cửa hàng. Đồng thời cho phép gây cạn kiệt RAM/CPU khi gọi liên tục do không phân trang.
10. **Cách khắc phục cụ thể:**
    - Đặt rule `auth.requestMatchers(HttpMethod.GET, "/api/invoice/get/all").hasAnyRole("ADMIN", "MANAGER", "STAFF");` **trước** dòng `156` và thu hẹp đường dẫn khách hàng thành `"/api/invoice/get/{id:[0-9]+}"` (hoặc đổi sang `/api/invoice/my-orders/{id}`).
    - Thêm `@PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF')")` trực tiếp lên `InvoiceAPI.findAll()` và mọi endpoint quản trị trong `InvoiceAPI`.
    - Loại bỏ việc trả trực tiếp `@Entity Invoice` (chuyển sang `InvoiceListDTO`) và tắt hoặc phân trang bắt buộc `/get/all`.
11. **Test case xác nhận sau khi sửa:** MockMvc test với `@WithMockUser(roles = "USER")` gọi `GET /api/invoice/get/all` phải trả `403 Forbidden`; với `@WithMockUser(roles = "STAFF")` phải trả `200 OK` dạng DTO không chứa trường `googleId`/`lockReasons`/`addresses`.

---

#### [VULN-C02] Bất Kỳ Tài Khoản `USER` Nào Đều Có Thể Xóa Hoặc Ghi Đè Mọi Ảnh Trên Máy Chủ
1. **Tên lỗ hổng:** Broken Access Control / IDOR trên quản lý tệp ảnh (`CWE-284`, `CWE-639`)
2. **Mức độ nghiêm trọng & Trạng thái:** **CRITICAL** (`CVSS 9.1` — `AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:H/A:H`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/security/WebSecurityConfig.java` (dòng `156, 158, 159`)
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/service/UploadImageController.java` (dòng `402-439`)
4. **Endpoint bị ảnh hưởng:** `DELETE /api/upload/{id}` và `PUT /api/upload/{imageName}` (kèm `POST /api/upload` không giới hạn dung lượng tổng/tốc độ cho `USER`)
5. **Điều kiện cần thiết:** Sở hữu bất kỳ tài khoản `ROLE_USER` đã đăng nhập nào và biết tên tệp ảnh (vốn công khai trong JSON sản phẩm/banner/avatar).
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `WebSecurityConfig.java:158-159` cho phép mọi người dùng `.authenticated()` gọi `PUT /api/upload/**` và `DELETE /api/upload/**`.
   - Cả `UploadImageController.updateImage()` (`L402-419`) và `deleteImage()` (`L421-439`) chỉ kiểm tra `isValidFileName(...)`, **không hề kiểm tra vai trò hay quyền sở hữu tệp**, sau đó gọi `findExistingImagePath(...)` (tìm cả trong thư mục upload chính lẫn thư mục legacy `src/main/resources/static/images`) và gọi `Files.deleteIfExists(existingPath)`.
7. **Kết quả mong đợi:** Tài khoản `USER` không được xóa/ghi đè ảnh sản phẩm, ảnh hero banner hoặc ảnh đại diện của người dùng khác (`HTTP 403 Forbidden`).
8. **Kết quả thực tế (theo mã nguồn):** Bất kỳ khách hàng nào cũng xóa sạch được toàn bộ ảnh sản phẩm/banner đang hiển thị trên cửa hàng và ảnh đại diện của tài khoản khác (bao gồm cả ảnh tĩnh legacy).
9. **Tác động đến hệ thống:** Phá hoại toàn bộ hình ảnh cửa hàng (Website Defacement / Availability Loss), xóa dữ liệu không thể khôi phục từ ổ đĩa máy chủ và làm hỏng toàn vẹn dữ liệu media.
10. **Cách khắc phục cụ thể:**
    - Giới hạn `PUT /api/upload/**` và `DELETE /api/upload/**` (và `POST /api/upload` cho danh mục) chỉ dành cho `hasAnyRole("ADMIN", "MANAGER", "STAFF")` kèm `@PreAuthorize`.
    - Tách riêng endpoint `POST /api/upload/avatar` cho người dùng đã đăng nhập: gắn quyền sở hữu trực tiếp với cột `Account.image` của `auth.getName()`, chỉ xóa ảnh đại diện cũ thuộc chính user đó (không cho truyền tên ảnh tùy ý từ client để xóa).
    - Không cho phép thao tác xóa trên thư mục `src/main/resources/static/images`.
11. **Test case xác nhận sau khi sửa:** MockMvc test với `@WithMockUser(roles = "USER")` gọi `DELETE /api/upload/{existingProductImage}` và `PUT /api/upload/{existingProductImage}` đều phải trả `403 Forbidden` và tệp trên đĩa vẫn tồn tại.

---

#### [VULN-C03] Chiếm Đoạt Bất Kỳ Tài Khoản Nào (Gồm `ADMIN`) Qua `PUT /api/auth/reset-password`
1. **Tên lỗ hổng:** Unthrottled, Account-Unbound Password Reset OTP Brute-Force & Unreachable Attempt Lockout (`CWE-307`, `CWE-640`, `CWE-287`)
2. **Mức độ nghiêm trọng & Trạng thái:** **CRITICAL** (`CVSS 9.8` — `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/controllers/AuthController.java` (dòng `996-1091`)
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/payload/password/request/ForgotPassword.java` (dòng `6-9`)
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/modules/verification/VerificationsDAO.java` (dòng `17-19`)
4. **Endpoint bị ảnh hưởng:** `PUT /api/auth/forgot-password` và `PUT /api/auth/reset-password`
5. **Điều kiện cần thiết:** Không cần đăng nhập (`permitAll`); chỉ cần biết email của mục tiêu (hoặc thậm chí đoán chéo bất kỳ OTP reset nào đang mở trên hệ thống).
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `ForgotPassword` chỉ nhận `{code, newPassword}`, **không yêu cầu `email` hay `accountId`**.
   - Tại `AuthController.java:1048-1052`, hệ thống truy vấn toàn bộ bảng `Verification` chỉ bằng `SHA-256(code)` và `purpose = RESET_PASSWORD`, `usedAt IS NULL`.
   - Kiểm tra `if (attempts >= 5)` tại dòng `1054-1058` là **mã chết (dead code)**: khi gửi mã sai, truy vấn `findFirstByCodeHash...` không tìm thấy dòng nào và ném `400 BAD_REQUEST` ngay lập tức, `attemptCount` không bao giờ được tăng lên từ `0`.
   - Tại `PUT /api/auth/forgot-password` (`L996-1034`), hệ thống **không có rate limit/cooldown** và **không vô hiệu hóa các OTP `RESET_PASSWORD` cũ** khi phát hành mã mới. Việc yêu cầu liên tiếp $N$ mã OTP cho tài khoản mục tiêu tạo ra $N$ mã 6 chữ số cùng có hiệu lực trong 10 phút, thu hẹp không gian tìm kiếm xuống $999{,}999 / N$ mà không có bất kỳ giới hạn tốc độ hay khóa thử sai nào.
   - Ngoài ra, `resetPassword` còn thiếu `@Transactional` (rủi ro race condition) và không chặn tài khoản đang bị khóa (`status == 0`).
7. **Kết quả mong đợi:** Yêu cầu gửi OTP bị giới hạn tốc độ & hủy mọi OTP cũ; đặt lại mật khẩu phải ràng buộc chặt với `email`/token có entropy cao ($\ge 256$ bit), tăng `attemptCount` nguyên tử sau mỗi lần sai và khóa cứng sau 5 lần sai.
8. **Kết quả thực tế (theo mã nguồn):** Không giới hạn số lần đoán, không khóa khi đoán sai, không ràng buộc tài khoản và cho phép cộng dồn vô hạn OTP hoạt động cùng lúc.
9. **Tác động đến hệ thống:** Chiếm đoạt hoàn toàn bất kỳ tài khoản nào có email hợp lệ, **bao gồm cả tài khoản `ADMIN` cấp cao nhất**, mà không cần truy cập hộp thư của nạn nhân.
10. **Cách khắc phục cụ thể:**
    - Chuyển luồng quên mật khẩu sang **reset token ngẫu nhiên 256-bit** (`SecureRandom`) gửi qua liên kết email (hoặc nếu giữ OTP 6 số, bắt buộc truyền kèm `email`, chỉ kiểm tra duy nhất bản ghi mới nhất của tài khoản đó).
    - Khi phát hành mã mới trong `forgot-password`, đánh dấu hết hiệu lực toàn bộ mã `RESET_PASSWORD` chưa dùng trước đó của tài khoản.
    - Cập nhật `attempt_count = attempt_count + 1` nguyên tử trong DB cho mỗi lần xác thực sai, bọc trong `@Transactional`, chặn tài khoản `status == 0`, và áp dụng rate limiting chặt theo IP + email (kèm cooldown 60 giây).
11. **Test case xác nhận sau khi sửa:** Gửi 5 yêu cầu sai OTP trên cùng 1 email tới `PUT /api/auth/reset-password` phải tăng `attemptCount` lên 5 và lần thứ 6 trả `429 Too Many Requests`; gửi OTP không khớp email phải bị từ chối; gọi `forgot-password` lần 2 phải làm vô hiệu mã OTP lần 1.

---

#### [VULN-C04] Sinh OTP Bằng `java.util.Random` (PRNG Không An Toàn) & Lưu Hash SHA-256 Không Salt/Pepper
1. **Tên lỗ hổng:** Use of Cryptographically Weak PRNG for OTP & Unsalted Fast Hash Storage (`CWE-338`, `CWE-916`)
2. **Mức độ nghiêm trọng & Trạng thái:** **CRITICAL** (`CVSS 9.1` — `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/otp/util/OtpUtil.java` (dòng `10-18`)
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/utils/TokenHashUtil.java` (dòng `13-22`)
4. **Endpoint bị ảnh hưởng:** Tất cả endpoint sinh/xác thực OTP (`/signup`, `/signup-email`, `/login-otp/request`, `/regenerate-otp`, `/forgot-password`)
5. **Điều kiện cần thiết:** Quan sát được thời điểm sinh mã hoặc thu được 1–2 đầu ra OTP liên tiếp (để khôi phục seed LCG 48-bit), hoặc có quyền đọc DB/backup.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `OtpUtil.generateOtp()` khởi tạo `new java.util.Random()` (bộ sinh tuyến tính đồng dư 48-bit không an toàn mật mã, khởi tạo từ thời gian hệ thống `System.nanoTime()`), và gọi `random.nextInt(999999)` (lệch cận trên — không bao giờ sinh `999999`).
   - `TokenHashUtil.sha256(code)` băm trực tiếp chuỗi 6 chữ số không kèm salt hay khóa HMAC phía server. Với chỉ $10^6$ giá trị khả dĩ, bảng băm có thể bị tra ngược tức thì nếu rò rỉ dữ liệu DB.
7. **Kết quả mong đợi:** OTP phải sinh bằng `java.security.SecureRandom` và băm bằng `HMAC-SHA256(serverPepper, accountId + ":" + purpose + ":" + perRecordSalt + ":" + otp)`.
8. **Kết quả thực tế (theo mã nguồn):** Dùng `java.util.Random` kết hợp `SHA-256` trần không salt/pepper.
9. **Tác động đến hệ thống:** Dự đoán được mã OTP xác minh tài khoản, đăng nhập không mật khẩu (`login-otp`) và đặt lại mật khẩu (`reset-password`), khuếch đại trực tiếp rủi ro chiếm đoạt tài khoản (`VULN-C03`, `VULN-H05`).
10. **Cách khắc phục cụ thể:**
    - Khai báo `private static final SecureRandom SECURE_RANDOM = new SecureRandom();` và dùng `String.format("%06d", SECURE_RANDOM.nextInt(1_000_000))`.
    - Thay `TokenHashUtil.sha256(otp)` bằng `HMAC-SHA256` có khóa bí mật riêng (pepper từ env) và salt ngẫu nhiên gắn với `accountId` + `purpose`.
11. **Test case xác nhận sau khi sửa:** Unit test xác nhận `OtpUtil` sử dụng `SecureRandom`, phân bố đều trong `[000000..999999]`, và hai tài khoản khác nhau có cùng chuỗi OTP sinh ra 2 `codeHash` khác nhau hoàn toàn.

---

#### [VULN-C05] Hardcoded Fallback Secrets (`JWT_SECRET`, SMTP App Password, DB Password) Trong Mã Nguồn
1. **Tên lỗ hổng:** Use of Hard-coded Cryptographic Keys & Credentials (`CWE-798`, `CWE-321`)
2. **Mức độ nghiêm trọng & Trạng thái:** **CRITICAL** (`CVSS 9.8` khi triển khai thiếu biến môi trường — `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `ShopeTheThao_backend_stringboot/src/main/resources/application.properties` (dòng `7-9`, `40`, `60`)
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/security/oauth2google/HttpCookieOAuth2AuthorizationRequestRepository.java` (dòng `49-56`)
4. **Endpoint bị ảnh hưởng:** Toàn bộ cơ chế ký/xác thực JWT trên mọi API bảo vệ, cookie trạng thái OAuth2, kết nối SMTP và kết nối SQL Server.
5. **Điều kiện cần thiết:** Có quyền đọc mã nguồn/repository và hệ thống triển khai không ghi đè biến môi trường `JWT_SECRET` / `MAIL_PASSWORD` / `DB_PASSWORD`.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `application.properties:40` đặt giá trị mặc định cho `bezkoder.app.jwtSecret=${JWT_SECRET:<REDACTED>}`. Khóa này vừa dùng ký mọi Access JWT (`JwtUtils.java`) vừa dùng làm khóa HMAC ký cookie trạng thái OAuth2 (`HttpCookieOAuth2AuthorizationRequestRepository.java:49-56`).
   - `application.properties:60` lưu trực tiếp Gmail App Password mặc định (`${MAIL_PASSWORD:<REDACTED>}`).
   - `application.properties:7-9` lưu tài khoản quản trị SQL Server `sa` với mật khẩu mặc định yếu (`${DB_PASSWORD:<REDACTED>}`) kèm `trustServerCertificate=true` (dễ bị MITM trên kết nối DB).
7. **Kết quả mong đợi:** Không có bất kỳ secret/credential mặc định nào trong mã nguồn; ứng dụng phải fail-fast khi thiếu biến môi trường ở profile production.
8. **Kết quả thực tế (theo mã nguồn):** Khóa ký JWT, App Password SMTP và mật khẩu `sa` DB đều có giá trị mặc định nằm trực tiếp trong `application.properties`.
9. **Tác động đến hệ thống:** Nếu chạy với giá trị mặc định, bất kỳ ai có quyền xem repo đều có thể tự ký JWT hợp lệ dưới danh nghĩa `ADMIN` (chiếm toàn bộ hệ thống), giả mạo cookie OAuth2, hoặc chiếm quyền hộp thư hỗ trợ `stylestore.support@gmail.com` để gửi email giả mạo/đọc OTP.
10. **Cách khắc phục cụ thể:**
    - Xóa sạch toàn bộ giá trị fallback secret khỏi `application.properties` (chỉ giữ `${JWT_SECRET}`, `${MAIL_PASSWORD}`, `${DB_PASSWORD}` hoặc tách riêng sang `application-local.properties` nằm trong `.gitignore`).
    - **Xoay vòng (rotate) ngay lập tức** Gmail App Password đã xuất hiện trong `application.properties`, tạo `JWT_SECRET` ngẫu nhiên tối thiểu 256-bit mới cho production và dùng tài khoản SQL least-privilege thay cho `sa`.
    - Bổ sung kiểm tra `@PostConstruct` từ chối khởi động nếu `JWT_SECRET` thuộc danh sách giá trị mẫu/dev khi chạy profile `prod`.
11. **Test case xác nhận sau khi sửa:** Integration test chạy profile `prod` không truyền `JWT_SECRET` phải thất bại khi khởi động context (`BeanCreationException` / `IllegalStateException`).

---

#### [VULN-C06] Bỏ Qua Xác Minh Thanh Toán — Tự Gán Trạng Thái `PAID` Khi Đặt Hàng Ngoài COD
1. **Tên lỗ hổng:** Business Logic Flaw — Client-Controlled Payment Status Bypass (`CWE-840`, `CWE-602`)
2. **Mức độ nghiêm trọng & Trạng thái:** **CRITICAL** (`CVSS 9.1` — `AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:H/A:H`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/service/OrderCheckoutService.java` (dòng `265`, `282-286`, `387-390`, `615-633`, `695-706`)
   - `ShopeTheThao_backend_stringboot/src/main/resources/db/SQLDUAN.sql` (dòng `1018-1019`, stored procedure `usp_PlaceOrder` lặp lại lỗi tương tự)
4. **Endpoint bị ảnh hưởng:** `POST /api/invoice`
5. **Điều kiện cần thiết:** Tài khoản khách hàng đã đăng nhập (`ROLE_USER`).
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - Trong `OrderCheckoutService.java:265`, phương thức `normalizePaymentMethod(request.getPaymentMethod())` chấp nhận chuỗi phương thức thanh toán từ client (`VNPAY`, `MOMO`, `CARD`, `VISA`, `ZALO`, `BANK`).
   - Ngay tại dòng `283-286`, hệ thống gán cứng:
     `invoice.setPaymentStatus("COD".equals(canonicalPaymentMethod) ? "UNPAID" : "PAID");`
     và gán `invoice.setPaidAt(LocalDateTime.now());` **mà không có bất kỳ tích hợp cổng thanh toán, mã giao dịch hay xác thực webhook/IPN nào**.
7. **Kết quả mong đợi:** Mọi đơn hàng mới tạo phải mang `paymentStatus = "PENDING"` (hoặc `"UNPAID"`) và `paidAt = null`; chỉ chuyển sang `"PAID"` sau khi nhận IPN/webhook có chữ ký mật mã hợp lệ từ cổng thanh toán (khớp số tiền + mã đơn) hoặc xác nhận thủ công có đối soát từ kế toán/Admin.
8. **Kết quả thực tế (theo mã nguồn):** Mọi yêu cầu `POST /api/invoice` chọn phương thức ngoài `COD` đều được lưu ngay là `"PAID"` kèm thời điểm thanh toán `paidAt`.
9. **Tác động đến hệ thống:** Khách hàng đặt được đơn hàng giá trị lớn ở trạng thái "Đã thanh toán" mà không trả tiền thật, dẫn đến rủi ro giao hàng miễn phí (`0₫` thu hộ); khi hủy/hoàn đơn còn kích hoạt email thông báo hoàn tiền và ghi nhận trạng thái `REFUNDED` cho khoản tiền chưa từng thu.
10. **Cách khắc phục cụ thể:**
    - Luôn gán `paymentStatus = "PENDING"` (hoặc `"UNPAID"`) và `paidAt = null` cho mọi phương thức thanh toán khi tạo đơn trong `OrderCheckoutService.java` và `usp_PlaceOrder` trong `SQLDUAN.sql`.
    - Chỉ cho phép chuyển sang `"PAID"` thông qua endpoint callback/webhook server-to-server đã xác minh chữ ký HMAC + kiểm tra số tiền + trạng thái đơn, hoặc hành động xác nhận đối soát của nhân sự được ủy quyền.
11. **Test case xác nhận sau khi sửa:** Test `POST /api/invoice` với `paymentMethod = "VNPAY"` hoặc `"BANK"` phải trả về `paymentStatus = "PENDING"` (hoặc `"UNPAID"`) và `paidAt = null`.

---

### NHÓM 2: HIGH (17 LỖ HỔNG — CVSS 7.1 – 8.8)

#### [VULN-H01] Lỗi Hồi Sinh JWT Đã Thu Hồi Trong `JwtUtils` & Logout Bỏ Qua Xóa Refresh Token Khi JWT Hết Hạn
1. **Tên lỗ hổng:** Improper Session Revocation / JWT Resurrection Bug (`CWE-613`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 8.1`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `auth/security/jwt/util/JwtUtils.java` (`L53, 62-66, 189-198, 241-245`)
   - `auth/controllers/AuthController.java` (`L1080, 1097-1159`)
4. **Endpoint bị ảnh hưởng:** Mọi API xác thực bằng JWT, `POST /api/auth/logout`, `PUT /api/auth/reset-password`
5. **Điều kiện cần thiết:** Kẻ tấn công có bản sao JWT chưa hết hạn (30 phút) của nạn nhân khi nạn nhân đặt lại mật khẩu, bị xóa mềm rồi khôi phục, hoặc bị thu hồi phiên bằng `invalidateToken(userId)`; hoặc nạn nhân bấm đăng xuất sau khi Access JWT đã hết hạn.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - Trong `JwtUtils.validateJwtTokenWithDetails` (`L189-198`): khi `storedToken == null`, hàm thực thi `tokenManager.saveToken(userId, authToken, expiration.getTime())` và trả `valid = true`. Vì `reset-password` (`AuthController:1080`) và `AccountServiceDTO.deleteAccount` chỉ xóa `tokenManager` (`storedToken` thành `null`) mà không đưa chuỗi JWT cũ vào `revokedTokens`, lần gửi lại JWT cũ kế tiếp sẽ **tự động đăng ký lại JWT đã bị thu hồi thành phiên hợp lệ**.
   - Trong `POST /api/auth/logout` (`AuthController:1104-1149`): nếu Access JWT đã hết hạn (rất phổ biến sau 30 phút), `jwtUtils.getUserNameFromJwtToken(jwt)` ném `ExpiredJwtException`, rơi vào khối `catch` và **bỏ qua hoàn toàn `cleanupUserTokens(userId)`** (`refreshTokenService.deleteByAccountId`), trong khi vẫn trả `200 OK` ("Đăng xuất thành công").
   - Ngoài ra, `JwtUtils.revokedTokens` (`L53`) là `ConcurrentHashMap.newKeySet()` chỉ nằm trong RAM (mất khi restart, không đồng bộ đa instance, và không bao giờ dọn token hết hạn -> rò rỉ bộ nhớ).
7. **Kết quả mong đợi:** JWT bị thu hồi không bao giờ được chấp nhận lại; Logout luôn thu hồi Refresh Token trong DB kể cả khi Access JWT hết hạn.
8. **Kết quả thực tế (theo mã nguồn):** JWT bị `invalidateToken` tự hồi sinh ngay lần gọi sau; Logout với JWT hết hạn giữ nguyên Refresh Token sống trong DB.
9. **Tác động đến hệ thống:** Phiên bị đánh cắp tiếp tục hoạt động sau khi người dùng đổi/đặt lại mật khẩu hoặc đăng xuất.
10. **Cách khắc phục cụ thể:**
    - Thêm cột `token_version` (integer) vào bảng `Accounts`, gắn claim `tv` vào JWT; mỗi khi logout, đổi/đặt lại mật khẩu, khóa, hạ quyền hoặc xóa mềm thì tăng `token_version = token_version + 1` và từ chối mọi JWT có `tv != account.tokenVersion` trong `AuthTokenFilter`.
    - Xóa bỏ đoạn `if (storedToken == null) tokenManager.saveToken(...)` trong `JwtUtils.java:195-197`.
    - Trong `/logout`, cho phép thu hồi bằng Refresh Token (hoặc cookie HttpOnly) kể cả khi Access JWT hết hạn.
11. **Test case xác nhận sau khi sửa:** Sau khi gọi `PUT /api/auth/reset-password` hoặc `POST /api/auth/logout` (kể cả với JWT hết hạn), dùng lại JWT cũ phải nhận `401 Unauthorized` và dùng Refresh Token cũ trên `/api/auth/refreshtoken` phải nhận `403`.

---

#### [VULN-H02] Thiếu Refresh Token Rotation, Replay Detection, HttpOnly Cookie & Thiếu Thu Hồi Phiên Khi Đổi Mật Khẩu / Khóa / Hạ Quyền
1. **Tên lỗ hổng:** Insufficient Session Management & Incomplete Revocation Lifecycle (`CWE-613`, `CWE-384`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 8.0`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `auth/controllers/AuthController.java` (`L701-814` `change-password`, `L1188-1212` `refreshtoken`)
   - `auth/security/token/RefreshTokenService.java` (`L35-104`), `modules/refreshToken/RefreshToken.java`
   - `modules/lock_reasons/LockReasonsAPI.java` (`L185-245`), `modules/account/AccountAPI.java` (`L438-530`), `modules/accountStaff/AccountStaffAPI.java` (`L346-580`), `dto/AccountServiceDTO.java` (`L45-48`)
   - `service/UserHistorySSEService.java` (`L39, 338-355`)
4. **Endpoint bị ảnh hưởng:** `POST /api/auth/refreshtoken`, `PUT /api/auth/change-password`, `PUT /api/lockreasons/lock/{id}`, `PUT /api/accountStaff/{id}/roles`, `PUT /api/accounts/{id}`, `PUT /api/accountStaff/{id}`, `/api/userhistory-sse/stream/**`
5. **Điều kiện cần thiết:** Đánh cắp được Refresh Token hoặc đang giữ phiên/SSE khi quản trị viên khóa tài khoản, đổi mật khẩu hoặc hạ quyền.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `POST /api/auth/refreshtoken` (`AuthController:1203-1207`) trả lại **chính Refresh Token cũ** không xoay vòng (`setRevokedAt` chưa từng được gọi ở bất kỳ đâu trong toàn bộ codebase), không theo dõi `token_family`, không có replay detection, và gửi Refresh Token trong JSON body thay vì `HttpOnly` cookie.
   - `PUT /api/auth/change-password`, `PUT /api/accounts/{id}` (đổi mật khẩu/khóa), `PUT /api/accountStaff/{id}` (đổi mật khẩu/khóa), `PUT /api/accountStaff/{id}/roles` (hạ quyền), và `PUT /api/lockreasons/lock/{id}` đều **không xóa Refresh Token, không thu hồi JWT và không đóng kết nối SSE** (nếu tài khoản bị khóa rồi mở lại, toàn bộ Refresh Token trước khi khóa tự sống lại; kết nối SSE giữ nguyên snapshot `viewerRoleLevel` cũ tới 2 phút).
   - `UserHistorySSEService.adminEmitters` không lưu `userId`, nên ngay cả khi `ADMIN` đăng xuất, luồng `/stream/admin-activities` vẫn không bị đóng.
7. **Kết quả mong đợi:** Refresh Token xoay vòng 1 lần dùng kèm phát hiện tái sử dụng (replay detection thu hồi toàn bộ chuỗi), truyền qua cookie `HttpOnly; Secure; SameSite=Lax`; mọi sự kiện đổi mật khẩu/khóa/hạ quyền/xóa mềm đều thu hồi tức thì JWT + Refresh Token + đóng SSE.
8. **Kết quả thực tế (theo mã nguồn):** Refresh Token tĩnh tái sử dụng nhiều lần, gửi qua JSON; đổi mật khẩu/khóa/hạ quyền không thu hồi phiên và không đóng SSE.
9. **Tác động đến hệ thống:** Kẻ tấn công giữ được quyền truy cập bền bỉ sau khi tài khoản đổi mật khẩu, bị hạ quyền hoặc tạm khóa.
10. **Cách khắc phục cụ thể:**
    - Áp dụng Refresh Token Rotation + Token Family Replay Detection (nếu token đã `revokedAt != null` bị gửi lại, thu hồi toàn bộ family của tài khoản đó) và lưu trong cookie `HttpOnly; Secure; SameSite=Lax; Path=/api/auth`.
    - Tạo dịch vụ dùng chung `SessionRevocationService.revokeAllSessions(userId)` (tăng `token_version`, revoke toàn bộ Refresh Token DB, đóng cả `authEmitters` và `adminEmitters` theo `userId`) và gọi tại tất cả 6 điểm thay đổi trạng thái bảo mật.
11. **Test case xác nhận sau khi sửa:** Dùng lại Refresh Token sau khi đã refresh 1 lần phải trả `403` và hủy cả token mới cấp; sau khi gọi `PUT /api/auth/change-password` hoặc `PUT /api/accountStaff/{id}/roles`, Refresh Token cũ phải bị từ chối và SSE emitter bị ngắt.

---

#### [VULN-H03] Giải Tuần Tự Java Không An Toàn (`ObjectInputStream`) & Lưu JWT Dạng Plaintext Trong Thư Mục Tạm (`TokenManager`)
1. **Tên lỗ hổng:** Insecure Java Deserialization & Cleartext Storage of Session Tokens in Temp Directory (`CWE-502`, `CWE-312`, `CWE-377`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.8` — `AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:** `auth/security/token/TokenManager.java` (dòng `28-74`)
4. **Endpoint bị ảnh hưởng:** Vòng đời khởi động/tắt ứng dụng Spring Boot (`@PostConstruct` / `@PreDestroy`)
5. **Điều kiện cần thiết:** Có quyền ghi cục bộ vào `${java.io.tmpdir}/stylestore/token_store.dat` (thư mục tạm dùng chung của hệ điều hành) hoặc kết hợp lỗ hổng ghi tệp cục bộ.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - Khi ứng dụng dừng (`L59-74`), `TokenManager` ghi toàn bộ `HashMap<String, TokenInfo>` chứa **raw Access JWT của mọi tài khoản đang hoạt động (gồm `ADMIN`)** bằng `ObjectOutputStream` xuống `${java.io.tmpdir}/stylestore/token_store.dat` với quyền tệp mặc định.
   - Khi ứng dụng khởi động (`L43-49`), `TokenManager` gọi trực tiếp `new ObjectInputStream(new FileInputStream(file)).readObject()` **không thiết lập `ObjectInputFilter`**.
7. **Kết quả mong đợi:** Không bao giờ dùng Java native serialization (`ObjectInputStream`) và không lưu plaintext JWT ra thư mục tạm hệ điều hành.
8. **Kết quả thực tế (theo mã nguồn):** Lưu plaintext JWT ra temp dir và giải tuần tự không lọc lớp khi khởi động.
9. **Tác động đến hệ thống:** Nguy cơ thực thi mã tùy ý cục bộ (Deserialization Gadget Chain / RCE) khi khởi động lại dịch vụ và rò rỉ toàn bộ JWT đang hoạt động cho bất kỳ tiến trình/người dùng hệ thống nào đọc được thư mục tạm.
10. **Cách khắc phục cụ thể:** Loại bỏ hoàn toàn `ObjectInputStream`/`ObjectOutputStream` và tệp `token_store.dat`; chuyển quản lý phiên/thu hồi sang Redis hoặc bảng SQL Server (lưu `token_version` hoặc băm SHA-256 của `jti`).
11. **Test case xác nhận sau khi sửa:** Kiểm tra tĩnh không còn `ObjectInputStream` trong codebase và xác minh không tạo tệp trong `java.io.tmpdir` khi khởi động/tắt ứng dụng.

---

#### [VULN-H04] Pre-Account Takeover (Pre-ATO) & Tự Động Liên Kết Google Im Lặng Trên Tài Khoản Đặc Quyền
1. **Tên lỗ hổng:** OAuth2 Pre-Account Takeover & Unconfirmed Privileged Account Auto-Linking (`CWE-287`, `CWE-306`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 8.1`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:** `auth/security/oauth2google/GoogleAuthService.java` (dòng `58-96`)
4. **Endpoint bị ảnh hưởng:** `POST /api/auth/google`, `/oauth2/authorization/google` (`/login/oauth2/code/google`)
5. **Điều kiện cần thiết:** Kẻ tấn công đăng ký trước bằng email Gmail của nạn nhân qua `POST /api/auth/signup` với mật khẩu tự chọn (chưa xác minh email); sau đó nạn nhân đăng nhập bằng Google.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - Kẻ tấn công tạo tài khoản chưa xác minh (`verified = false`, `hasPassword = true`) với mật khẩu của kẻ tấn công.
   - Khi nạn nhân bấm "Đăng nhập bằng Google", `GoogleAuthService.authenticateOrRegister` (`L58-77`) tìm thấy tài khoản chưa xác minh trùng email, gắn `googleId`, chuyển `verified = true` và `authProvider = "LOCAL_GOOGLE"` — **nhưng giữ nguyên mật khẩu kẻ tấn công đã đặt trước đó**.
   - Ngoài ra, nếu tài khoản `ADMIN`/`MANAGER`/`STAFF` chưa gắn `googleId`, đăng nhập Google trùng email sẽ tự động liên kết mà không yêu cầu xác nhận mật khẩu cục bộ. Khối `catch (DataIntegrityViolationException)` (`L86-96`) khi rơi sang `findByEmailWithRoles` cũng không kiểm tra lại xung đột `googleId`.
7. **Kết quả mong đợi:** Khi Google OAuth khớp với một tài khoản cục bộ **chưa xác minh**, phải xóa trắng/vô hiệu hóa mật khẩu cục bộ cũ (`OAUTH_ONLY:<uuid>`) và đặt lại thông tin hồ sơ chưa xác minh; với tài khoản đặc quyền (`ADMIN`/`MANAGER`/`STAFF`), không tự động liên kết Google nếu chưa xác thực mật khẩu.
8. **Kết quả thực tế (theo mã nguồn):** Tài khoản cục bộ bị kẻ tấn công đăng ký trước được Google xác minh giùm trong khi mật khẩu của kẻ tấn công vẫn còn hiệu lực vĩnh viễn.
9. **Tác động đến hệ thống:** Kẻ tấn công âm thầm giữ quyền đăng nhập song song bằng mật khẩu vào tài khoản Google của khách hàng (đọc đơn hàng, địa chỉ, thông tin cá nhân, mua hàng).
10. **Cách khắc phục cụ thể:**
    - Trong `GoogleAuthService.java:58-77`, nếu `!Boolean.TRUE.equals(existing.getVerified())`, bắt buộc ghi đè `existing.setPassword("OAUTH_ONLY:" + UUID.randomUUID())`, đặt lại `fullname`/`phone` theo hồ sơ Google (hoặc xóa bản ghi stub chưa xác minh để tạo mới).
    - Chặn tự động liên kết Google cho tài khoản đã xác minh có vai trò `ADMIN`/`MANAGER`/`STAFF` (yêu cầu đăng nhập cục bộ rồi chủ động liên kết).
    - Bổ sung kiểm tra khớp `googleId` trong nhánh `DataIntegrityViolationException`.
11. **Test case xác nhận sau khi sửa:** Kịch bản test: tạo tài khoản local chưa xác minh với mật khẩu `PassA`, sau đó đăng nhập Google cùng email -> thử đăng nhập lại bằng `POST /api/auth/signin` với `PassA` phải bị từ chối (`401`).

---

#### [VULN-H05] Nhầm Lẫn Mục Đích OTP Giữa Các Luồng & Đăng Nhập Không Mật Khẩu Tài Khoản `ADMIN` + Reset Bộ Đếm Khóa
1. **Tên lỗ hổng:** OTP Purpose Confusion, Unintended Passwordless Admin Login & Lockout Reset (`CWE-287`, `CWE-307`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.5`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:** `auth/controllers/AuthController.java` (`L438, 464-553, 642, 818-898, 958-994`)
4. **Endpoint bị ảnh hưởng:** `POST /api/auth/login-otp/request`, `POST /api/auth/login-otp/verify`, `POST /api/auth/verify-account`, `PUT /api/auth/regenerate-otp`
5. **Điều kiện cần thiết:** Biết email của tài khoản mục tiêu (bao gồm `ADMIN`/`MANAGER`).
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - Cả 4 endpoint `signup`, `signup-email`, `login-otp/request`, `regenerate-otp` đều dùng chung 1 `purpose = PURPOSE_VERIFY_EMAIL`.
   - `POST /api/auth/verify-account` (`L818-862`) không kiểm tra `verified == false`, và `PUT /api/auth/regenerate-otp` (`L958-994`) không kiểm tra `verified == false` hay `status == 1`. Cả `/verify-account` lẫn `/login-otp/verify` đều cấp ngay phiên JWT (`issueJwtSession`), cho phép **đăng nhập không mật khẩu vào cả tài khoản `ADMIN`/`MANAGER`** nếu truy cập được email hoặc đoán được OTP.
   - Dù `validateAndConsumeEmailOtp` khóa sau 5 lần sai trên bản ghi mới nhất, việc gọi lại `/regenerate-otp` hoặc `/login-otp/request` không có cooldown sẽ tạo bản ghi mới có `attemptCount = 0`, vô hiệu hóa giới hạn 5 lần thử. Đồng thời bảng `Verification` thiếu `@Version` / khóa dòng nên yêu cầu đồng thời có thể vượt qua giới hạn 5 lần.
7. **Kết quả mong đợi:** Tách bạch mục đích OTP (`SIGNUP_VERIFY`, `EMAIL_LOGIN`, `RESET_PASSWORD`); chặn `/verify-account` và `/regenerate-otp` với tài khoản đã xác minh; cấm đăng nhập chỉ bằng email OTP đối với `ADMIN`/`MANAGER`/`STAFF`; áp đặt cooldown + giới hạn số lần cấp lại OTP theo giờ.
8. **Kết quả thực tế (theo mã nguồn):** Dùng chung `PURPOSE_VERIFY_EMAIL`, cho phép login-OTP trên tài khoản `ADMIN`, và có thể reset bộ đếm khóa sai vô hạn.
9. **Tác động đến hệ thống:** Hạ thấp hàng rào bảo mật tài khoản quản trị xuống ngang bảo mật hộp thư đơn lớp và làm suy yếu cơ chế chống đoán OTP.
10. **Cách khắc phục cụ thể:** Tách enum `OtpPurpose`, kiểm tra `!Boolean.TRUE.equals(account.getVerified())` ở `/verify-account` & `/regenerate-otp`, chặn `login-otp` cho các tài khoản có vai trò `ADMIN`/`MANAGER`/`STAFF`, thêm khóa lạc quan/cập nhật nguyên tử `attemptCount`, và đặt cooldown 60s + tối đa 5 mã/giờ.
11. **Test case xác nhận sau khi sửa:** `POST /api/auth/login-otp/request` với email `ADMIN` trả `403`; `POST /api/auth/verify-account` với tài khoản đã xác minh trả `400`; gọi `regenerate-otp` lần 2 trong vòng 60s trả `429`.

---

#### [VULN-H06] Cloudflare Turnstile Bị Tắt Ở Frontend, Hoàn Toàn Không Cưỡng Chế Ở Backend & Thiếu Rate Limiting Toàn Bộ Auth API
1. **Tên lỗ hổng:** Missing Bot Protection Enforcement & Missing Rate Limiting on Authentication (`CWE-307`, `CWE-799`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.5`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `ShopeTheThao_frontend_react/src/App.jsx` (`L18-19, 223-224, 336`), `src/components/SecurityGate.jsx` (`L222, 241, 269, 277`)
   - `ShopeTheThao_backend_stringboot/src/main/resources/application.properties` (`L73-74`)
   - `auth/security/turnstile/TurnstileService.java` (`L88-108, 167-216`), `TurnstileController.java` (`L19-94`), `AuthController.java` (toàn bộ 15 endpoint)
4. **Endpoint bị ảnh hưởng:** Toàn bộ `/api/auth/**`, `/api/feedback/submit`, `/api/invoice`
5. **Điều kiện cần thiết:** Kết nối mạng tới API Backend.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `<SecurityGate>` đã bị comment out hoàn toàn trong `src/App.jsx`.
   - Quan trọng hơn, trên toàn bộ Backend, `TurnstileService` **chỉ được gọi duy nhất bên trong `TurnstileController`** — không có bất kỳ filter, interceptor hay endpoint nào trong `AuthController` kiểm tra header `X-Human-Verification` hoặc token Turnstile. Khi `TURNSTILE_SITE_KEY`/`SECRET` trống, dịch vụ còn fail-open (`valid = true`).
   - Toàn bộ `AuthController` không có bất kỳ cơ chế rate limiting hay khóa tài khoản tạm thời sau nhiều lần đăng nhập sai (đồng thời `/signin` chạy BCrypt 2 lần/request gây tăng tải CPU).
7. **Kết quả mong đợi:** Các endpoint nhạy cảm (`/signin`, `/signup*`, `/forgot-password`, `/login-otp/request`, `/regenerate-otp`) được bảo vệ bởi rate limit phía server (theo IP + tài khoản) và xác minh Turnstile trực tiếp ở Backend.
8. **Kết quả thực tế (theo mã nguồn):** Không có rate limit và không có kiểm tra Turnstile phía Backend (dù FE có bật lại `SecurityGate`, client gọi thẳng API vẫn bỏ qua hoàn toàn).
9. **Tác động đến hệ thống:** Cho phép tấn công credential stuffing, brute-force mật khẩu/OTP tốc độ cao và spam hộp thư SMTP (email bombing).
10. **Cách khắc phục cụ thể:**
    - Tích hợp rate limiter (Bucket4j/Redis hoặc lớp gateway) cho mọi endpoint `/api/auth/**` + khóa tạm thời tăng dần theo số lần đăng nhập sai.
    - Xác minh token Turnstile dùng 1 lần trực tiếp ở Backend trên các endpoint đăng nhập/đăng ký/gửi OTP; loại bỏ cơ chế clearance token dùng lại 30 phút không ràng buộc IP/phiên và fail-closed ở production.
11. **Test case xác nhận sau khi sửa:** Gửi vượt ngưỡng request/phút tới `POST /api/auth/signin` phải trả `429 Too Many Requests`; gửi request đăng ký/quên mật khẩu thiếu token Turnstile hợp lệ (khi bật ở prod) phải trả `403`.

---

#### [VULN-H07] `MANAGER` Vượt Rào Xóa Nhân Sự (`ADMIN`-Only) Qua `DELETE /api/accounts/{id}` & Phá Vỡ Phân Cấp Quyền Ngang Hàng
1. **Tên lỗ hổng:** Broken Function Level Authorization & Horizontal Privilege Abuse (`MANAGER` vs `ADMIN`/`MANAGER`) (`CWE-285`, `CWE-863`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 8.1`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `auth/security/WebSecurityConfig.java` (`L170` vs `L177`)
   - `modules/account/AccountAPI.java` (`L332-375, 438-585`)
   - `modules/accountStaff/AccountStaffAPI.java` (`L217-290, 346-444, 595-635`)
   - `modules/lock_reasons/LockReasonsAPI.java` (`L185-285`)
4. **Endpoint bị ảnh hưởng:** `DELETE /api/accounts/{id}`, `POST/PUT /api/accounts`, `POST/PUT /api/accountStaff`, `PUT /api/lockreasons/lock/{id}`, `PUT /api/lockreasons/unlock/{id}`
5. **Điều kiện cần thiết:** Sở hữu tài khoản `ROLE_MANAGER`.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `WebSecurityConfig.java:170` hạn chế `DELETE /api/accountStaff/**` chỉ dành cho `ADMIN`. Tuy nhiên `WebSecurityConfig.java:177` mở mọi HTTP method trên `/api/accounts/**` cho cả `MANAGER`, và `AccountAPI.deleteAccountById` (`L534-585`) chỉ kiểm tra `!isAdminAccount` và `!self` mà không kiểm tra đối tượng có phải `STAFF`/`MANAGER` hay không -> `MANAGER` chỉ cần gọi `DELETE /api/accounts/{staffOrManagerId}` để xóa mềm bất kỳ nhân sự hay `MANAGER` ngang cấp nào.
   - Tương tự, `POST/PUT /api/accounts`, `POST/PUT /api/accountStaff`, `PUT /api/lockreasons/lock|unlock` chỉ chặn `ERole.ADMIN`, cho phép một `MANAGER`: (1) tự tạo thêm tài khoản `MANAGER` mới (cả trên endpoint khách hàng `/api/accounts`), (2) đổi mật khẩu/email/SĐT (không kiểm tra trùng SĐT -> có thể làm hỏng đăng nhập bằng SĐT của `ADMIN`), khóa/mở khóa `MANAGER` ngang cấp, (3) tự cộng điểm `points` không giới hạn cho chính mình qua `PUT /api/accounts/{myId}`, (4) sửa dữ liệu hoặc đặt lại `status = 1` cho tài khoản đang ở Thùng rác (`deletedAt != null`), (5) đặt `status = 2` tạo tài khoản bị hạn chế ảo không nằm trong Trash.
   - Ngoài ra các controller này còn ghi cứng `"ADMIN: %s"` vào ghi chú `UserHistory` ngay cả khi người thao tác là `MANAGER`, làm sai lệch log kiểm toán.
7. **Kết quả mong đợi:** `MANAGER` chỉ được quản lý vai trò thấp hơn mình (khách hàng trên `/api/accounts`, nhân sự dưới cấp trên `/api/accountStaff` theo đúng chính sách), không được xóa nhân sự, không được tạo/sửa/khóa `MANAGER` ngang cấp, không được tự sửa `points` và không được chạm tài khoản đã xóa mềm.
8. **Kết quả thực tế (theo mã nguồn):** `MANAGER` lách hoàn toàn ranh giới `ADMIN`-only trên nhân sự và chiếm quyền kiểm soát mọi `MANAGER` khác.
9. **Tác động đến hệ thống:** Một tài khoản `MANAGER` bị lộ có thể khóa/xóa/chiếm đoạt toàn bộ các `MANAGER` và `STAFF` khác, tạo tài khoản `MANAGER` backdoor, thao túng điểm thưởng và làm sai lệch nhật ký kiểm toán.
10. **Cách khắc phục cụ thể:**
    - Xây dựng `AccountAuthorizationService.canManageTarget(actor, target, requestedRoles)` kiểm tra cấp bậc vai trò chặt chẽ: chỉ `ADMIN` mới được tạo/sửa/xóa/khóa `MANAGER` và xóa `STAFF`.
    - Cấm sửa/khóa/mở khóa tài khoản có `deletedAt != null`; tách DTO cập nhật (loại bỏ `points`, giới hạn `status` chỉ nhận `{0, 1}`); cấm tự gọi `PUT /api/accounts/{myId}` quản trị; ghi đúng vai trò thực tế của actor vào log.
11. **Test case xác nhận sau khi sửa:** MockMvc với `@WithMockUser(roles = "MANAGER")` gọi `DELETE /api/accounts/{staffId}`, `POST /api/accountStaff` (role `MANAGER`), `PUT /api/accountStaff/{otherManagerId}`, `PUT /api/lockreasons/lock/{otherManagerId}` đều phải trả `403 Forbidden`.

---

#### [VULN-H08] Lỗi Quy Tắc `DELETE /api/accounts/me` Cho Mọi `USER` & Mass Assignment `id` Trên `POST /api/role` Ghi Đè Vai Trò `ADMIN`
1. **Tên lỗ hổng:** HTTP-Method-Unrestricted Matcher & JPA Entity `id` Merge Overwrite (`CWE-863`, `CWE-915`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.5`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `auth/security/WebSecurityConfig.java` (`L153`) & `modules/account/AccountAPI.java` (`L534`)
   - `modules/role/RoleAPI.java` (`L93-105`, `L136-195`) & `modules/role/Role.java` (`L32-48`)
4. **Endpoint bị ảnh hưởng:** `DELETE /api/accounts/me`, `POST /api/role`, `PUT /api/role/{id}`, `DELETE /api/role/{id}`
5. **Điều kiện cần thiết:** (a) Mọi `USER` đã đăng nhập cho `DELETE /api/accounts/me`; (b) Tài khoản `ADMIN` (hoặc token `ADMIN` bị lộ) cho `POST /api/role`.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `WebSecurityConfig.java:153` cho phép `.requestMatchers("/api/accounts/me", ...).authenticated()` **không ràng buộc HTTP method**. Khi gửi `DELETE /api/accounts/me`, yêu cầu vượt qua rule `hasAnyRole("ADMIN","MANAGER")` ở `L177` và khớp thẳng vào `@DeleteMapping("/{id}")` với `id = "me"`.
   - `RoleAPI.java:93` (`POST /api/role`) nhận trực tiếp `@RequestBody Role` và gọi `roleDAO.save(role)` **không gọi `role.setId(null)`**. Nếu gửi kèm `id` của dòng vai trò `ADMIN` hiện có với một `ERole` chưa tồn tại (ví dụ `GUEST`), kiểm tra `role.getName() != ADMIN` và `existsByName(GUEST)` đều qua, khiến JPA `merge()` **ghi đè trực tiếp dòng `ADMIN` được bảo vệ** (và `CascadeType.ALL, orphanRemoval = true` trên `Role.accountRoles` có thể xóa trắng phân quyền `ADMIN` toàn hệ thống).
7. **Kết quả mong đợi:** `/api/accounts/me` chỉ chấp nhận `GET` và `PUT`; `POST /api/role` dùng DTO không nhận `id` và không cho ghi đè hay xóa vai trò hệ thống cốt lõi.
8. **Kết quả thực tế (theo mã nguồn):** `USER` chạm được hàm xóa tài khoản với `id="me"`; `POST /api/role` phá vỡ bất biến bảo vệ vai trò `ADMIN`.
9. **Tác động đến hệ thống:** Phá vỡ nguyên tắc bảo vệ `DELETE /api/accounts/**` và nguy cơ tự khóa toàn bộ quản trị viên (`ADMIN` lockout) hoặc thay đổi hàng loạt quyền tài khoản khi đổi tên/xóa role.
10. **Cách khắc phục cụ thể:**
    - Sửa `WebSecurityConfig.java:153` chỉ định rõ `HttpMethod.GET`/`HttpMethod.PUT` cho `/api/accounts/me` và `HttpMethod.GET` cho `/users/me`; gắn `@PreAuthorize("hasAnyRole('ADMIN','MANAGER')")` cho `AccountAPI.deleteAccountById` và cấm đăng ký username thuộc danh sách từ khóa (`me`, `summary`, `get`, `all`).
    - Dùng `RoleRequestDTO` cho `RoleAPI`, luôn đặt `id = null` khi `POST`, khóa bất biến `Role.name` khi `PUT` (chỉ sửa `description`), và cấm `DELETE` vai trò lõi hoặc vai trò đang có tài khoản sử dụng.
11. **Test case xác nhận sau khi sửa:** `@WithMockUser(roles = "USER")` gọi `DELETE /api/accounts/me` trả `403` (hoặc `405`); `POST /api/role` truyền kèm `id` của `ADMIN` phải bỏ qua `id` (tạo dòng mới) và không làm thay đổi dòng `ADMIN`.

---

#### [VULN-H09] Race Condition Khi Cập Nhật Trạng Thái Hóa Đơn — Nhân Đôi Hoàn Kho & Phá Vỡ Giới Hạn Voucher
1. **Tên lỗ hổng:** Time-of-Check Time-of-Use (TOCTOU) Race Condition on Order Cancellation/Return (`CWE-362`, `CWE-840`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.7`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `service/OrderCheckoutService.java` (`L332-406`, `L587-613`)
   - `modules/invoices/Invoice.java` (`L97-99`: có cột `row_version` nhưng **thiếu `@Version`**)
   - `src/main/resources/db/SQLDUAN.sql` (`L15`: `READ_COMMITTED_SNAPSHOT ON`)
4. **Endpoint bị ảnh hưởng:** `PUT /api/invoice/{id}/status`
5. **Điều kiện cần thiết:** Khách hàng (chủ đơn `PENDING`/`CONFIRMED`) hoặc nhân viên gửi đồng thời nhiều yêu cầu chuyển trạng thái hủy (`CANCELLED`) hoặc hoàn trả (`RETURNED`) cho cùng 1 đơn hàng.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `OrderCheckoutService.updateInvoiceStatus()` đọc đơn hàng bằng `invoiceDAO.findById(invoiceId)` **không khóa ghi (`PESSIMISTIC_WRITE`)**, và thực thể `Invoice` không gắn `@Version`.
   - Dưới chế độ `READ_COMMITTED_SNAPSHOT ON` của SQL Server, 2 giao dịch hủy đồng thời đều thấy trạng thái trước commit là `PENDING`, đều vượt qua `isValidStatusTransition`, và **cả hai đều chạy `restoreStockAndVoucherForReversedInvoice()`**.
7. **Kết quả mong đợi:** Chỉ duy nhất 1 giao dịch chuyển trạng thái thành công và hoàn kho/hoàn lượt voucher đúng 1 lần; giao dịch song song bị chặn (`409 Conflict` / `400 Bad Request`).
8. **Kết quả thực tế (theo mã nguồn):** Không có khóa ở mức hàng `Invoice`, cho phép hoàn kho nhiều lần và trừ `voucher.usedCount` nhiều lần trên cùng 1 đơn hàng, đồng thời có thể xung đột với thao tác chuyển `SHIPPING` của nhân viên.
9. **Tác động đến hệ thống:** Bơm ảo tồn kho sản phẩm, đẩy `voucher.usedCount` giảm về `0` để vượt giới hạn `usageLimit` của mã giảm giá, và làm lệch trạng thái giao hàng so với tồn kho thực tế.
10. **Cách khắc phục cụ thể:**
    - Thêm `@Lock(LockModeType.PESSIMISTIC_WRITE)` trên `InvoiceDAO.findByIdForUpdate(Integer id)` và gọi ngay đầu `updateInvoiceStatus()` (hoặc dùng câu `UPDATE Invoices SET status = :next WHERE id = :id AND status = :current` kiểm tra `rows == 1` trước khi hoàn kho/voucher).
    - Khóa các `ProductSize` theo thứ tự `variantId ASC` trong `restoreStockAndVoucherForReversedInvoice()` để tránh deadlock.
11. **Test case xác nhận sau khi sửa:** Integration test bắn 5 luồng đồng thời `PUT /api/invoice/{id}/status` (`CANCELLED`) phải chỉ có đúng 1 luồng thành công (`200`), 4 luồng trả lỗi (`400`/`409`), tồn kho tăng đúng 1 lần và `voucher.usedCount` giảm đúng 1 lần.

---

#### [VULN-H10] `ROLE_SUPPLIER` Được Cấp Quyền Ngang Staff/Admin Trên Toàn Bộ Đơn Hàng Khách Hàng
1. **Tên lỗ hổng:** Improper Role Check in Controller Helper (`CWE-863`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 8.1`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `modules/invoices/InvoiceAPI.java` (`L146, 360, 387-397`)
   - `auth/security/WebSecurityConfig.java` (`L156-157, 217`)
4. **Endpoint bị ảnh hưởng:** `GET /api/invoice/get/{id}`, `PUT /api/invoice/{id}/status`
5. **Điều kiện cần thiết:** Sở hữu tài khoản được gán vai trò `ROLE_SUPPLIER` (một vai trò có trong `ERole` và có thể gán qua `AccountStaffAPI`).
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `WebSecurityConfig` không cấp bất kỳ quyền vận hành nào cho `ROLE_SUPPLIER`, nhưng hai endpoint `/api/invoice/get/{id}` và `/api/invoice/{id}/status` mở ở mức `.authenticated()` và ủy quyền kiểm tra cho `InvoiceAPI.isStaffOrAdmin()`.
   - Tại `InvoiceAPI.java:395`, hàm này ghi nhận cả `"ROLE_SUPPLIER"` là nhân viên/quản trị viên (`"ROLE_ADMIN" || "ROLE_MANAGER" || "ROLE_STAFF" || "ROLE_SUPPLIER"`).
7. **Kết quả mong đợi:** `ROLE_SUPPLIER` không thể xem hoặc đổi trạng thái đơn hàng của khách hàng khác (`403 Forbidden`).
8. **Kết quả thực tế (theo mã nguồn):** `ROLE_SUPPLIER` đọc được chi tiết mọi đơn hàng theo ID (địa chỉ, SĐT, mặt hàng) và thay đổi tùy ý trạng thái mọi đơn hàng (`CONFIRMED`, `SHIPPING`, `DELIVERED`, `RETURNED`, `CANCELLED`).
9. **Tác động đến hệ thống:** Lộ PII đơn hàng khách hàng và thao túng trạng thái vận hành/tồn kho/email thông báo bởi vai trò đối tác ngoài phạm vi vận hành đơn.
10. **Cách khắc phục cụ thể:** Xóa `"ROLE_SUPPLIER"` khỏi `InvoiceAPI.isStaffOrAdmin()` để đồng bộ 100% với `WebSecurityConfig` (`ROLE_ADMIN`, `ROLE_MANAGER`, `ROLE_STAFF`).
11. **Test case xác nhận sau khi sửa:** MockMvc với `@WithMockUser(roles = "SUPPLIER")` gọi `GET /api/invoice/get/{otherOrderId}` và `PUT /api/invoice/{otherOrderId}/status` đều phải trả `403 Forbidden`.

---

#### [VULN-H11] Mass Assignment Thực Thể JPA Trên 8 Endpoint `POST` Danh Mục/Kho — `STAFF` Vượt Rào `DELETE` (`ADMIN`/`MANAGER`-Only)
1. **Tên lỗ hổng:** Mass Assignment via Direct JPA Entity Binding & Authorization Bypass (`CWE-915`, `CWE-863`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.6`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `modules/products/ProductsAPI.java` (`L262-367`), `modules/productSizes/ProductSizeAPI.java` (`L70-92`), `modules/categories/CategorieAPI.java` (`L96-130`), `modules/brands/BrandAPI.java` (`L99-131`), `modules/size/SizeAPI.java` (`L90-111`), `modules/colors/ColorAPI.java` (`L34-44`), `modules/product_Attributes/ProductAttributesAPI.java` (`L98-135`), `modules/suppliers/SupplierAPI.java` (`L100-130`)
   - `auth/security/WebSecurityConfig.java` (`L181-214`)
4. **Endpoint bị ảnh hưởng:** `POST` trên `/api/products`, `/api/productsizes`, `/api/product-variants`, `/api/categories`, `/api/brands`, `/api/size`, `/api/colors`, `/api/productattributes`, `/api/suppliers`
5. **Điều kiện cần thiết:** Sở hữu tài khoản `ROLE_STAFF`.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `WebSecurityConfig` cho phép `STAFF` gọi `POST`/`PUT` nhưng **cấm `STAFF` gọi `DELETE`** (chỉ `ADMIN`/`MANAGER`).
   - Toàn bộ 8 controller trên gắn trực tiếp `@RequestBody <JpaEntity>` và gọi `dao.save(entity)` **mà không xóa trắng `id`, `deletedAt`, `deletedBy`, `previousStatus`**. Trong Spring Data JPA, khi `id != null`, `save()` gọi `EntityManager.merge()` cập nhật bản ghi có sẵn và lưu luôn `deletedAt`/`deletedBy` giả mạo do client gửi lên. Riêng `ProductSizeAPI.addProductSize` còn thiếu kiểm tra `price > 0` và `quantity >= 0`.
7. **Kết quả mong đợi:** Mọi `POST` chỉ tạo bản ghi mới (`id = null`, `deletedAt = null`, `deletedBy = null`) thông qua Request DTO; `STAFF` không thể xóa mềm hay làm sai lệch `deletedBy`.
8. **Kết quả thực tế (theo mã nguồn):** `STAFF` có thể ghi đè bản ghi hiện hữu, đưa sản phẩm/nhà cung cấp/danh mục vào Thùng rác (vượt rào `DELETE`), và giả mạo trường `deletedBy`.
9. **Tác động đến hệ thống:** Phá vỡ phân quyền `STAFF` vs `MANAGER`/`ADMIN`, xóa ẩn dữ liệu kinh doanh và giả mạo dấu vết kiểm toán.
10. **Cách khắc phục cụ thể:** Tạo Request DTO riêng cho từng module (không bind `@Entity` trong `@RequestBody`); trước khi `save()` ở mọi endpoint `POST`, bắt buộc khởi tạo entity mới với `id = null`, `deletedAt = null`, `deletedBy = null`, `previousStatus = null`; kiểm tra `price > 0` và `quantity >= 0` trong `ProductSizeAPI`.
11. **Test case xác nhận sau khi sửa:** MockMvc với `@WithMockUser(roles = "STAFF")` gọi `POST /api/suppliers` hoặc `POST /api/products` có chèn `id` đang tồn tại và `deletedAt` phải không làm thay đổi/xóa mềm bản ghi cũ.

---

#### [VULN-H12] Ghi Đè Dữ Liệu Phản Hồi (Feedback) Không Cần Đăng Nhập Qua Mass Assignment `id`
1. **Tên lỗ hổng:** Unauthenticated Record Overwrite via JPA Entity Binding (`CWE-915`, `CWE-639`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.5`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `modules/feedback/FeedbackAPI.java` (`L58-97`)
   - `auth/security/WebSecurityConfig.java` (`L149`)
4. **Endpoint bị ảnh hưởng:** `POST /api/feedback/submit` (`permitAll`)
5. **Điều kiện cần thiết:** Không cần đăng nhập (`GUEST`).
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):** `POST /api/feedback/submit` bind trực tiếp `@RequestBody Feedback feedbackModal` và gọi `feedbackDAO.save(feedbackModal)` mà **không đặt `feedbackModal.setId(null)`**. Gửi kèm một số nguyên `id` hiện hữu sẽ khiến JPA `merge()` ghi đè email, nội dung, thời gian và trạng thái xử lý của phản hồi cũ trong DB.
7. **Kết quả mong đợi:** Chỉ cho phép chèn phản hồi mới, không thể chỉnh sửa bản ghi cũ.
8. **Kết quả thực tế (theo mã nguồn):** Người dùng ẩn danh ghi đè được toàn bộ lịch sử phản hồi khách hàng theo ID tuần tự.
9. **Tác động đến hệ thống:** Phá hoại toàn vẹn dữ liệu chăm sóc khách hàng, chèn email giả vào bản ghi cũ để lừa nhân viên gửi phản hồi sai địa chỉ.
10. **Cách khắc phục cụ thể:** Dùng `FeedbackSubmitRequest` DTO chỉ gồm `email` và `message`, khởi tạo đối tượng `new Feedback()` với `id = null`, `status = 0`.
11. **Test case xác nhận sau khi sửa:** Gọi `POST /api/feedback/submit` ẩn danh có kèm `id = 1` phải tạo bản ghi mới (`id != 1`) và giữ nguyên bản ghi `#1`.

---

#### [VULN-H13] Lỗi Toàn Vẹn Tồn Kho, Race Condition & Deadlock Trên `StockReceiptsAPI` Và `TrashAPI`
1. **Tên lỗ hổng:** Inventory Corruption, Concurrency Races & Missing Ledger Trail (`CWE-362`, `CWE-840`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.4`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `modules/stock_receipts/StockReceiptsAPI.java` (`L304-592`)
   - `modules/trash/TrashAPI.java` (`L441-462`)
4. **Endpoint bị ảnh hưởng:** `POST/PUT/DELETE /api/stockReceipts`, `POST /api/trash/STOCK_RECEIPTS/{id}/restore`
5. **Điều kiện cần thiết:** Tài khoản `STAFF`/`MANAGER`/`ADMIN` thao tác nhập kho, sửa/xóa phiếu nhập hoặc khôi phục phiếu nhập.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - `PUT /api/stockReceipts/{id}` không kiểm tra `existingReceipt.getDeletedAt() != null`: khi sửa phiếu đã ở Thùng rác, hệ thống áp lại `netDelta` lên tồn kho thật; sau đó `TrashAPI.restore` cộng thêm `newQty` một lần nữa làm sai lệch tồn kho vĩnh viễn.
   - `DELETE /api/stockReceipts/{id}` và `TrashAPI.restore("STOCK_RECEIPTS", ...)` đều đọc phiếu nhập không khóa `PESSIMISTIC_WRITE` -> gửi đồng thời 2 yêu cầu xóa hoặc khôi phục sẽ cộng/trừ tồn kho 2 lần.
   - `createStockReceipt` và `updateStockReceipt` khóa biến thể theo thứ tự JSON/`HashMap` (không sắp xếp `variantId ASC` như `OrderCheckoutService`) -> nguy cơ deadlock với luồng checkout; chấp nhận nhà cung cấp/biến thể đã xóa mềm; và xóa/khôi phục phiếu nhập không ghi bản ghi bù trừ vào `InventoryTransaction`.
7. **Kết quả mong đợi:** Khóa ghi phiếu nhập trước khi sửa/xóa/khôi phục, cấm sửa phiếu đã xóa mềm, khóa biến thể theo `variantId ASC`, ghi sổ cái `InventoryTransaction` đầy đủ.
8. **Kết quả thực tế (theo mã nguồn):** Sai lệch tồn kho nghiêm trọng dưới tương tranh hoặc khi sửa phiếu đã xóa mềm.
9. **Tác động đến hệ thống:** Sai số tồn kho thực tế so với sổ cái, bán khống hoặc kẹt khóa giao dịch database.
10. **Cách khắc phục cụ thể:** Thêm `StockReceiptsDAO.findByIdForUpdate`, từ chối `PUT` nếu `deletedAt != null` (`409`), sắp xếp `variantId ASC` trước khi khóa, kiểm tra `deletedAt == null` cho supplier & variant, và ghi `InventoryTransaction` bù trừ khi xóa mềm/khôi phục.
11. **Test case xác nhận sau khi sửa:** Test `PUT /api/stockReceipts/{deletedId}` trả `409 Conflict`; test 2 luồng `DELETE` đồng thời chỉ trừ kho đúng 1 lần.

---

#### [VULN-H14] SSRF DNS Rebinding (TOCTOU), Thiếu Chặn Dải IP Nội Bộ Đặc Biệt & Slow-Drip Thread DoS Trên `/api/upload/from-url`
1. **Tên lỗ hổng:** Server-Side Request Forgery (DNS Rebinding / Partial IP Blocklist) & Slow-Read DoS (`CWE-918`, `CWE-400`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.2`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:** `service/UploadImageController.java` (`L56, 228-371`)
4. **Endpoint bị ảnh hưởng:** `POST /api/upload/from-url` (`ADMIN`, `MANAGER`, `STAFF`)
5. **Điều kiện cần thiết:** Tài khoản `STAFF`/`MANAGER`/`ADMIN` (hoặc tài khoản `STAFF` bị chiếm quyền) gửi URL từ một domain kiểm soát được bản ghi DNS hoặc một máy chủ phản hồi chậm.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - Dù controller đã kiểm tra scheme `http`/`https`, tắt auto-redirect (`Redirect.NEVER`) và gọi `InetAddress.getAllByName(host)` trước khi tải, `urlFetchClient.send(...)` thực hiện một lượt phân giải DNS **tách biệt lần hai** -> tồn tại cửa sổ TOCTOU cho **DNS Rebinding** trỏ vào `127.0.0.1`, RFC1918 hoặc metadata cloud.
   - Bộ lọc IP thiếu các dải đặc biệt: CGNAT `100.64.0.0/10` (chứa metadata Alibaba `100.100.100.200`, Tailscale/VPC overlay), `0.0.0.0/8` khác `0.0.0.0`, `198.18.0.0/15`, `240.0.0.0/4`, IPv6 NAT64 `64:ff9b::/96`; không giới hạn cổng TCP về `80`/`443`; và dùng `BodyHandlers.ofInputStream()` không đặt timeout đọc thân phản hồi nên máy chủ đích nhỏ giọt dữ liệu có thể treo vô hạn luồng Tomcat.
7. **Kết quả mong đợi:** Chỉ kết nối trực tiếp tới IP công cộng đã xác thực (ghim IP ở tầng DNS resolver/socket), chặn toàn bộ dải IP không công cộng, chỉ cho cổng `80`/`443` và đặt deadline tổng cho toàn bộ quá trình tải.
8. **Kết quả thực tế (theo mã nguồn):** Dễ bị vượt lọc bằng DNS rebinding, quét cổng/dải CGNAT nội bộ và khóa luồng xử lý bằng phản hồi chậm.
9. **Tác động đến hệ thống:** Truy cập dịch vụ nội bộ trong mạng máy chủ/cloud hoặc làm cạn kiệt Tomcat thread pool.
10. **Cách khắc phục cụ thể:** Dùng HTTP client hỗ trợ custom `DnsResolver` kiểm tra IP ngay trong bước kết nối socket (chặn `100.64.0.0/10`, `0.0.0.0/8`, `198.18.0.0/15`, `240.0.0.0/4`, `64:ff9b::/96` cùng loopback/link-local/RFC1918/ULA), khóa port `{80, 443, -1}` và áp timeout tổng (ví dụ 8 giây) cho cả đọc body.
11. **Test case xác nhận sau khi sửa:** Unit test xác minh `validatePublicIp` từ chối mọi dải IP đặc biệt và cổng không phải `80`/`443`; mock server trả dữ liệu chậm bị ngắt sau deadline.

---

#### [VULN-H15] AI Assistant — Đầu Độc Bộ Nhớ Đệm Phản Hồi Dùng Chung (`replyCache`) & Cạn Kiệt Quota/RAM Không Cần Đăng Nhập
1. **Tên lỗ hổng:** Shared AI Cache Poisoning via Unkeyed Prompt History & Rate-Limit Bypass / Token Amplification (`CWE-444`, `CWE-770`, `CWE-290`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.5`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - `modules/ai/AiAssistantAPI.java` (`L34-78`)
   - `modules/ai/AiShoppingService.java` (`L255-258, 309-339, 946-963, 1190-1208`)
   - `auth/security/WebSecurityConfig.java` (`L149`)
4. **Endpoint bị ảnh hưởng:** `POST /api/ai/chat` (`permitAll`)
5. **Điều kiện cần thiết:** Không cần đăng nhập (`GUEST`).
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - **Cache Poisoning:** `buildCacheKey()` (`AiShoppingService.java:1190-1208`) chỉ băm `normQuery` và các bộ lọc, **bỏ qua hoàn toàn `request.getHistory()`**. Tuy nhiên `callGeminiWithFallbackChain()` gửi nguyên văn `history` do client cung cấp (kể cả các lượt vai trò `"assistant"` giả mạo) vào prompt Gemini và lưu kết quả vào `replyCache` **dùng chung toàn hệ thống trong 3 phút** (`L337`). Câu trả lời bị dẫn hướng (ví dụ chèn số hotline/STK lừa đảo) sẽ được phục vụ lại cho các khách hàng vô tội hỏi cùng câu hỏi phổ biến.
   - **Rate-Limit Bypass & Quota/RAM Exhaustion:** `AiAssistantAPI.resolveClientIp()` (`L63-68`) tin cậy mù quáng header `X-Forwarded-For` do client tự đặt -> dễ dàng vượt qua giới hạn `25 req/phút` và làm phình to `ConcurrentHashMap rateWindows` trong bộ nhớ. Đồng thời, trong khi `message` bị cắt ở 600 ký tự, **`turn.getContent()` trong `history` không có bất kỳ giới hạn độ dài nào** (`L954-961`), cho phép đẩy hàng MB văn bản vào mỗi lời gọi API Gemini.
7. **Kết quả mong đợi:** Không bao giờ dùng chung cache phản hồi khi có `history`; giới hạn độ dài chặt từng lượt `history`; không tin cậy `X-Forwarded-For` chưa qua proxy tin cậy và chặn kích thước tối đa map rate limit.
8. **Kết quả thực tế (theo mã nguồn):** Người dùng ẩn danh đầu độc được câu trả lời AI của khách hàng khác và đốt sạch hạn mức Gemini API / RAM.
9. **Tác động đến hệ thống:** Lừa đảo khách hàng thông qua chatbot chính thức của cửa hàng (social engineering), cạn kiệt hạn mức/chi phí Gemini API và suy giảm hiệu năng máy chủ.
10. **Cách khắc phục cụ thể:**
    - Chỉ đọc/ghi `replyCache` khi `history` rỗng (bỏ cache cho hội thoại nhiều lượt).
    - Giới hạn `history` tối đa 6 lượt và mỗi `content` tối đa 400 ký tự (chỉ chấp nhận role `"user"`/`"assistant"`, không ghép chuỗi thô vào prompt hệ thống).
    - Dùng `request.getRemoteAddr()` (với Spring `ForwardedHeaderFilter` chỉ khi có reverse proxy tin cậy), dùng Caffeine cache có `maximumSize` thay cho `ConcurrentHashMap` tự quản, và yêu cầu Turnstile / giảm ngưỡng rate limit cho khách ẩn danh.
11. **Test case xác nhận sau khi sửa:** Gọi `POST /api/ai/chat` với `history` không rỗng không ghi đè cache cho yêu cầu không có `history`; thay đổi `X-Forwarded-For` từ cùng 1 socket vẫn bị chặn `429` sau ngưỡng; `history` vượt độ dài tối đa bị cắt hoặc trả `400`.

---

#### [VULN-H16] Rủi Ro Stored XSS, Phishing Toàn Màn Hình & Chuỗi Leo Thang `STAFF` → `ADMIN` Qua Announcements / HeroSlides
1. **Tên lỗ hổng:** Weak URL Scheme Validation, Overly Permissive Custom HTML/JS Iframe Sandbox & Privilege Boundary Gap (`CWE-79`, `CWE-1021`, `CWE-601`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 8.0`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - Backend: `modules/announcements/SiteAnnouncementAPI.java` (`L299-345, 474-508`), `modules/heroslides/HeroSlideAPI.java` (`L262-274`), `auth/security/WebSecurityConfig.java` (`L222-226`)
   - Frontend: `src/layouts/User/Header/index.jsx` (`L421-483`), `src/components/common/HeroSlideshow.jsx` (`L289-302`), `src/components/common/AnnouncementStage.jsx` (`L41-75, 198-219, 344-453`), `src/components/User/HolidayAnnouncementModal.jsx` (`L192-246, 308-319`), `src/hooks/roles.js` (`L122-123`)
4. **Endpoint bị ảnh hưởng:** `POST/PUT /api/announcements`, `POST/PUT /api/hero-slides`, hiển thị trên Storefront & màn hình xem trước `/admin/announcements`
5. **Điều kiện cần thiết:** Sở hữu tài khoản `ROLE_STAFF` (hoặc `MANAGER`) có quyền quản trị thông báo/banner.
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - **Lỗ hổng URL CTA (`Header/index.jsx` & `SiteAnnouncementAPI.java`):** Backend `SiteAnnouncementAPI.java:307-314` chỉ dùng `lowerUrl.startsWith("javascript:")` mà **không kiểm tra allowlist (`/` hoặc `http(s)://`) và không loại bỏ ký tự điều khiển ASCII (`\t`, `\n`, `\r`)** hay URL protocol-relative (`//...`). Ở Frontend (`Header/index.jsx:421-483` và `HeroSlideshow.jsx:289-302`), mọi `ctaUrl` không khớp `/^https?:\/\//i` đều được truyền thẳng vào `<Link to={url}>` của `react-router-dom@6.28.0` — sinh ra thẻ `<a href={url}>` trực tiếp trên top-level origin mà không có bộ lọc scheme phía client. (Riêng `HeroSlideAPI.java:267-274` đã chặn scheme bằng `startsWith("/") || http(s)://`, nhưng vẫn để lọt protocol-relative `//external`.)
   - **Iframe `CUSTOM_CODE` (`AnnouncementStage.jsx` & `HolidayAnnouncementModal.jsx`):** Dù iframe đã bỏ `allow-same-origin` (tách origin `null` khỏi `localStorage`), `STAFF` vẫn được lưu mã `customHtml`/`customCss`/`customJs` chạy trên toàn bộ Storefront (`ALL_STOREFRONT`, `FULLSCREEN`) và trên trang preview của `ADMIN` với 4 điểm yếu: (1) sandbox mở `allow-top-navigation-by-user-activation`, `allow-popups-to-escape-sandbox` kèm `<base target="_top" />` (chiếm điều hướng tab chính kể cả tab `/admin/announcements`), (2) thiếu CSP trong `srcDoc` (cho phép gửi dữ liệu form/fetch ra ngoài), (3) `postMessage` (`SEASONAL_CTA`/`ss-announcement-cta`) chấp nhận `data.url` tùy ý mà không cần thao tác người dùng, và (4) `hasBuiltInCloseControl()` ẩn nút đóng của modal cha nếu `customHtml` chứa chuỗi khớp `close-btn` -> tạo lớp phủ phishing toàn màn hình không thể tắt.
   - `SiteAnnouncementAPI.sanitizeCustomCss` (`L490`) dùng `.replace("</style", ...)` phân biệt hoa/thường (`</STYLE>` vượt qua), và `imageUrl` không kiểm tra scheme.
7. **Kết quả mong đợi:** Chỉ `ADMIN` (hoặc tuyệt đối không cho chạy JS tùy ý) mới được cấu hình mã tùy chỉnh; mọi URL CTA phải qua allowlist nghiêm ngặt ở cả BE & FE; iframe có CSP chặt, không cho top-navigation/escape-sandbox, không nhận URL tự do từ `postMessage`, và luôn giữ nút đóng của lớp cha.
8. **Kết quả thực tế (theo mã nguồn):** `STAFF` có thể dựng overlay phishing toàn màn hình hoặc chèn liên kết điều hướng/scheme độc hại hiển thị cho toàn bộ khách hàng và `ADMIN`.
9. **Tác động đến hệ thống:** Đánh cắp phiên/tài khoản khách hàng hoặc leo thang `STAFF` → `ADMIN` (nếu thực thi được JS trên top-level origin và đọc `localStorage.token`, hoặc qua trang giả mạo đăng nhập).
10. **Cách khắc phục cụ thể:**
    - BE & FE áp dụng hàm allowlist duy nhất: chỉ chấp nhận đường dẫn nội bộ bắt đầu bằng `/` (không phải `//`, không chứa ký tự điều khiển `[\x00-\x1F\x7F]`) hoặc URL `https://`/`http://` hợp lệ sau khi strip control chars.
    - Giới hạn chế độ `CUSTOM_CODE` (hoặc toàn bộ quyền ghi `/api/announcements/**`) chỉ cho `ROLE_ADMIN`, cân nhắc bỏ hoàn toàn `customJs`.
    - Trên `AnnouncementStage.jsx`: gỡ `allow-top-navigation-by-user-activation`, `allow-popups-to-escape-sandbox`, `<base target="_top" />`; thêm `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https: data:; connect-src 'none'; form-action 'none';">`; bỏ qua `data.url` từ `postMessage` (chỉ dùng `announcement.ctaUrl` đã kiểm duyệt); luôn hiển thị nút đóng không thể bị ẩn.
11. **Test case xác nhận sau khi sửa:** Unit test BE/FE xác nhận `ctaUrl` chứa ký tự điều khiển, `javascript:`, `data:`, `vbscript:`, `//evil.com` đều bị từ chối; MockMvc xác nhận `STAFF` không thể tạo `CUSTOM_CODE`.

---

#### [VULN-H17] Lưu JWT & `refreshToken` Trong `localStorage`, Bug Nhân Đôi JWT Vào `localStorage["user"]` & Rò Rỉ JWT Admin Qua URL Query `?token=` (SSE)
1. **Tên lỗ hổng:** Insecure Client Token Storage, Token Leakage Bug & Sensitive Credential in URL Query String (`CWE-522`, `CWE-598`, `CWE-922`)
2. **Mức độ nghiêm trọng & Trạng thái:** **HIGH** (`CVSS 7.4`) · **`CODE-VERIFIED`**
3. **File và dòng code liên quan:**
   - Frontend: `src/api/Admin/Auth/auth.js` (`L4, 93-98, 285-325`), `src/pages/User/UserProfile/index.jsx` (`L226-232`), `src/pages/User/Checkout/index.jsx` (`L272, 380`), `src/api/Admin/UserHistory/userHistorySSE.js` (`L122-135, 147-149, 190-192`)
   - Backend: `auth/security/jwt/filter/AuthTokenFilter.java` (`L124-136`)
4. **Endpoint bị ảnh hưởng:** `GET /api/userhistory-sse/stream/auth-activities`, `GET /api/userhistory-sse/stream/admin-activities`, và toàn bộ phiên trình duyệt Frontend
5. **Điều kiện cần thiết:** Bất kỳ người dùng đăng nhập nào (hoặc quản trị viên mở bất kỳ trang `/admin/*` nào có gắn `NotificationDropdown`).
6. **Kịch bản tái hiện an toàn (Phân tích luồng mã nguồn):**
   - **JWT trên URL query (`AuthTokenFilter.java:124-136` & `userHistorySSE.js:122-135`):** Vì `EventSource` không hỗ trợ header tùy chỉnh, Frontend gắn thẳng Access JWT (hiệu lực 30 phút, gồm cả JWT `ADMIN`) vào URL `?token=<JWT>` mỗi khi mở trang Admin hoặc tự kết nối lại.
   - **Bug nhân đôi JWT vào `localStorage["user"]` (`UserProfile/index.jsx:226-231`):** Khi khách lưu hồ sơ, code trải `...(authApi.getUserData() || {})` (trả về `{ token, user, roles }`) thay vì `authApi.getUser()`, ghi nguyên chuỗi Bearer JWT vào key `localStorage["user"]`. `Checkout/index.jsx:272, 380` mắc cùng lỗi fallback.
   - **`refreshToken` thừa trong `localStorage`:** FE ghi `refreshToken` vào `localStorage` lúc đăng nhập nhưng **không bao giờ đọc hoặc gọi `/api/auth/refreshtoken`** trong toàn bộ mã nguồn -> tăng diện tích bị đánh cắp nếu xảy ra XSS mà không mang lại chức năng gì.
7. **Kết quả mong đợi:** Không bao giờ truyền session JWT qua URL query string; Refresh Token nằm trong cookie `HttpOnly; Secure; SameSite=Lax`; không sao chép token vào key profile người dùng.
8. **Kết quả thực tế (theo mã nguồn):** JWT `ADMIN`/`MANAGER`/`STAFF` xuất hiện công khai trong URL request SSE (lộ qua access log proxy/CDN/lịch sử mạng) và cả `token` lẫn `refreshToken` đều nằm trong `localStorage` (và bị nhân bản thêm trong `localStorage["user"]`).
9. **Tác động đến hệ thống:** Lộ JWT quản trị qua log hạ tầng mạng/reverse proxy và mở rộng tối đa mức độ thiệt hại nếu xảy ra XSS.
10. **Cách khắc phục cụ thể:**
    - Cho SSE: chuyển sang `fetch`-based SSE gửi header `Authorization: Bearer ...` (ví dụ `@microsoft/fetch-event-source`), HOẶC tạo endpoint `POST /api/userhistory-sse/stream-ticket` cấp mã ticket opaque dùng 1 lần sống 15–30 giây và gỡ bỏ đọc `?token=` JWT khỏi `AuthTokenFilter.java`.
    - Chuyển Refresh Token sang cookie `HttpOnly` (hoặc xóa khỏi `localStorage` khi chưa dùng).
    - Sửa `UserProfile/index.jsx:226-232` dùng `authApi.updateStoredUser(...)` và sửa `Checkout/index.jsx:272, 380` dùng `authApi.getUser()`.
11. **Test case xác nhận sau khi sửa:** Request SSE không còn chứa `?token=` trên URL; sau khi lưu hồ sơ trong `UserProfile`, `JSON.parse(localStorage.getItem("user"))` không chứa khóa `token`.

---

### NHÓM 3: MEDIUM (11 LỖ HỔNG — CVSS 4.3 – 6.8)

#### [VULN-M01] Kiểm Tra Tệp Upload Thiếu Magic-Byte / Giải Mã Ảnh & Cho Phép Phục Vụ Đuôi Không Phải Ảnh
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 6.5` — `CWE-434`) · **`CODE-VERIFIED`**
- **File & dòng:** `service/UploadImageController.java` (`L94-224, 340-360`)
- **Endpoint:** `POST /api/upload`, `POST /api/upload/from-url`, `GET /api/upload/{id}`
- **Điều kiện & Cơ chế:** Cả 2 endpoint upload chỉ kiểm tra đuôi tệp và `Content-Type` (nếu `Content-Type` rỗng/null thì bỏ qua luôn kiểm tra MIME ở `L142` và `L341`), **không kiểm tra magic bytes hay giải mã raster bằng `ImageIO`** -> tệp không phải ảnh (hoặc polyglot) đội đuôi `.jpg` vẫn được lưu. `isValidFileName()` chưa dùng allowlist ký tự nghiêm ngặt (lọt ký tự `:` trên Windows) và `Paths.get(originalFilename)` có thể ném `InvalidPathException`. Ở đầu ra `GET /api/upload/{id}`, hàm dùng `Files.probeContentType()` mà không ràng buộc đuôi ảnh hợp lệ (nếu thư mục chứa sẵn `.svg`/`.html` sẽ trả active MIME; may mắn là Spring Security giữ `X-Content-Type-Options: nosniff`). Ngoài ra `POST /api/upload` không giới hạn tốc độ/hạn mức tổng dung lượng cho `USER`.
- **Tác động:** Lưu trữ tệp giả mạo ảnh, tiêu thụ dung lượng ổ đĩa không giới hạn, nguy cơ Stored XSS nếu có tệp `.svg`/`.html` tồn dư trong thư mục ảnh.
- **Khắc phục:** Bắt buộc `Content-Type` khác rỗng và thuộc danh sách cho phép; xác thực magic bytes & giải mã/nén lại ảnh qua `ImageIO` (cùng plugin WebP); áp regex tên tệp `^[a-zA-Z0-9._-]+$` và kiểm tra đuôi ảnh trong `GET /api/upload/{id}`; trả thêm header `Content-Security-Policy: default-src 'none'; sandbox` cho `/api/upload/{id}`.
- **Test xác nhận:** Tải lên tệp văn bản đổi tên `.jpg` phải bị từ chối `400`; tải lên thiếu `Content-Type` bị từ chối `400`; `GET /api/upload/test.svg` bị từ chối `400`/`404`.

#### [VULN-M02] Tiết Lộ Dữ Liệu Quá Mức (Raw JPA Entities, PII Khách Hàng Cho `STAFF`, Bình Luận Ẩn & Sản Phẩm Draft/Xóa Mềm)
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 6.5` — `CWE-200`, `CWE-213`) · **`CODE-VERIFIED`**
- **File & dòng:**
  - `modules/invoices/InvoiceAPI.java` (`L119-139`), `modules/detailed_invoices/DetailedInvoicesAPI.java` (`L33-141`), `modules/receipt_Products/ReceiptProductAPI.java` (`L23-26`)
  - `modules/account/AccountAPI.java` (`L87, 220`), `modules/accountRole/AccountRoleAPI.java` (`L20-26`), `modules/verification/VerificationsAPI.java` (`L33-127`)
  - `modules/userHistory/UserHistoryAPI.java` (`L69-156`) & `service/UserHistoryService.java` (`L580-615`)
  - `modules/comments/CommentAPI.java` (`L43-47`), `modules/products/ProductsAPI.java` (`L103-190, 628`), `modules/product_Attributes/ProductAttributesAPI.java` (`L91`), `modules/brands/BrandAPI.java` (`L50-94`)
  - `application.properties` (`L32`: `spring.jpa.open-in-view=true`)
- **Endpoint:** `GET /api/invoice`, `GET /api/detailedInvoices/**`, `GET /api/receiptproduct/get/all`, `GET /api/accounts/get/all`, `GET /api/accountRole/get/all`, `GET /api/verifications/**`, `GET /api/userhistory-sse/**`, `GET /api/comment/get/all`, `GET /api/products/{id}`, `GET /api/products/details/{id}`, `GET /api/products/get/all`, `GET /api/brands`
- **Cơ chế & Tác động:**
  1. Các endpoint trả thẳng `@Entity` kết hợp `open-in-view=true` làm rò rỉ toàn bộ `Account` (gồm `googleId`, `lockReasons`, toàn bộ `AccountAddress` EAGER, `deletedBy`, `previousStatus`) và `idempotencyKey`. `AccountRoleAPI` lọc `ar.role != ADMIN` nhưng vẫn làm lộ tài khoản `ADMIN` nếu tài khoản đó có thêm vai trò thứ hai (ví dụ `USER`).
  2. Dù `STAFF` bị chặn `/api/accounts/**`, `STAFF` vẫn đọc được `userEmail`, `userPhone`, `ipAddress`, `deviceInfo` của khách hàng qua `GET /api/userhistory-sse/get/all` và `/auth-activities` (và qua raw `Invoice.user` ở `GET /api/invoice`).
  3. `GET /api/comment/get/all` (`permitAll`) không lọc `isHidden = false`, để lộ công khai các bình luận đã bị ẩn kiểm duyệt.
  4. `GET /api/products/{id}` & `/details/{productId}` không lọc `deletedAt IS NULL` và `ACTIVE`; `/products` & `/products/get/all` để lộ công khai sản phẩm `DRAFT`/`ARCHIVED`; `GET /api/productattributes/{id}` lộ thuộc tính đã xóa mềm; `GET /api/brands` công khai `phoneNumber`/`email`/`address` thương hiệu.
- **Khắc phục:** Chuyển toàn bộ response sang DTO chuyên biệt (tắt `spring.jpa.open-in-view=false`), ẩn/che bớt PII trên `UserHistoryDTO` với `STAFF`, thu hẹp `GET /api/comment/get/all` sang `ADMIN`/`MANAGER` (hoặc lọc `isHidden = false`), và lọc `deletedAt IS NULL` + `status = ACTIVE` trên mọi endpoint storefront công khai.
- **Test xác nhận:** `GET /api/comment/get/all` không trả bình luận `isHidden=true`; `GET /api/products/{deletedOrDraftId}` trả `404` cho Guest/User; `GET /api/invoice` không chứa `googleId`/`addresses`.

#### [VULN-M03] Liệt Kê Tài Khoản & Internal ID Enumeration + Tài Khoản Bị Khóa (`status=0`) Vẫn Đổi Được Mật Khẩu/Gửi OTP
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 5.8` — `CWE-204`, `CWE-287`) · **`CODE-VERIFIED`**
- **File & dòng:** `auth/controllers/AuthController.java` (`L178-199, 386-452, 472-507, 587-609, 958-1091, 1188-1212`), `auth/otp/util/AccountValidationUtil.java` (`L28-72`), `auth/security/user/entity/UserDetailsImpl.java` (`L91-106`)
- **Endpoint:** `/api/auth/signin`, `/signup`, `/signup-email`, `/login-otp/request`, `/regenerate-otp`, `/forgot-password`, `/reset-password`, `/refreshtoken`
- **Cơ chế & Tác động:** Phản hồi phân biệt rõ mã HTTP (`404`/`403`/`409`/`401`/`200`) và phản xạ lại `account.getId()` nội bộ ở `signup-email` (`L450`) và `login-otp/request` (`L506`), giúp kẻ tấn công liệt kê chính xác email/SĐT/ID tồn tại và trạng thái khóa/xóa. Ngoài ra, `regenerate-otp`, `forgot-password` và `reset-password` chỉ kiểm tra `isAccountRestricted` mà **bỏ sót `status == 0` (đang bị khóa)**; `UserDetailsImpl` kiểm tra `status != 0 && status != 2` (fail-open với `null` thay vì `Integer.valueOf(1).equals(status)`).
- **Khắc phục:** Chuẩn hóa thông báo & mã trạng thái đồng nhất cho đăng nhập/quên mật khẩu/gửi OTP (kèm dummy BCrypt check), gỡ `account.getId()` khỏi response chưa xác thực, chặn `status != 1` trên `regenerate-otp`/`forgot-password`/`reset-password`, và đổi `UserDetailsImpl` sang kiểm tra fail-closed `Integer.valueOf(1).equals(status)`.
- **Test xác nhận:** Gửi `forgot-password` cho email tồn tại vs không tồn tại trả cùng mã `200` và cùng thông điệp chung; tài khoản `status=0` gọi `forgot-password`/`reset-password` bị từ chối.

#### [VULN-M04] Phân Quyền Xóa Không Đồng Nhất Cho `STAFF`, Thiếu `@PreAuthorize` Trên 36/37 Controller & Điểm Mù Kiểm Toán Khi Xóa Lịch Sử (`retention/cleanup-now`)
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 6.3` — `CWE-862`, `CWE-778`) · **`CODE-VERIFIED`**
- **File & dòng:**
  - `auth/security/WebSecurityConfig.java` (`L40, 160-175, 222-227`)
  - `auth/security/AuditLoggingInterceptor.java` (`L47`)
  - `modules/userHistory/UserHistoryAPI.java` (`L236-285`), `service/UserHistoryCleanupService.java` (`L36, 169-181, 225-272`)
  - `modules/motionshowcase/MotionShowcaseAPI.java` (`L170-235`), `modules/heroslides/HeroSlideAPI.java` (`L142`), `modules/announcements/SiteAnnouncementAPI.java` (`L168`)
- **Cơ chế & Tác động:**
  1. `STAFF` bị chặn `DELETE` ở toàn bộ danh mục nhưng lại có toàn quyền `DELETE` (và `POST /api/motion-showcase/bulk-delete` với `{"all": true}`) trên Announcements, HeroSlides và MotionShowcase.
  2. Dù `@EnableMethodSecurity` đã bật, **36/37 controller không có `@PreAuthorize`** (nếu có gắn `@PreAuthorize`, lỗi CRITICAL `VULN-C01` và `VULN-H08` đã không thể xảy ra). Ngược lại, 4 endpoint `/api/userhistory-sse/retention/**` bị bỏ sót khỏi khối `hasRole("ADMIN")` của `WebSecurityConfig` (chỉ dựa vào `@PreAuthorize`).
  3. `AuditLoggingInterceptor.java:47` bỏ qua toàn bộ `/api/userhistory-sse/`, và `UserHistoryAPI` không ghi nhận audit log khi `PUT /retention` hoặc `POST /retention/cleanup-now` (có thể xóa tối đa `1.000.000` dòng log mỗi lần gọi) được thực thi -> kẻ chiếm quyền `ADMIN` có thể xóa sạch dấu vết mà không để lại bản ghi kiểm toán.
- **Khắc phục:** Thu hồi quyền `DELETE`/`bulk-delete` của `STAFF` trên Announcements/HeroSlides/MotionShowcase (chỉ `ADMIN`/`MANAGER`); bổ sung `/api/userhistory-sse/retention/**` vào `hasRole("ADMIN")` của `WebSecurityConfig` và gắn `@PreAuthorize` tường minh cho toàn bộ 37 controller; ghi sự kiện kiểm toán bất biến (DB + log file/SIEM ngoài) mỗi khi thay đổi chính sách retention hoặc chạy `cleanup-now`.
- **Test xác nhận:** `STAFF` gọi `POST /api/motion-showcase/bulk-delete` trả `403`; gọi `POST /api/userhistory-sse/retention/cleanup-now` phải sinh bản ghi audit `ADMIN_LOG_PURGE`.

#### [VULN-M05] Lỗi Phân Quyền, Tránh Lọc Kiểm Toán & DoS Trên SSE / `UserHistoryAPI`
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 6.1` — `CWE-400`, `CWE-639`, `CWE-117`) · **`CODE-VERIFIED`**
- **File & dòng:** `service/UserHistoryService.java` (`L46-47, 121-198, 327-339, 506-541`), `service/UserHistorySSEService.java` (`L48, 74-86`), `modules/userHistory/UserHistoryAPI.java` (`L79-93, 174-197`)
- **Cơ chế & Tác động:**
  1. **Full-table scan theo từng sự kiện đăng nhập (`UserHistoryService.java:327`):** `notifyClientsOfActivityChange()` gọi `findByActionTypeInWithAccountOrderByDateDesc(...)` **không giới hạn số dòng** mỗi khi có `LOGIN`, `LOGOUT`, `SIGNUP` hoặc **`LOGIN_FAILED` (ẩn danh)** -> tải toàn bộ lịch sử auth + account + roles vào heap.
  2. **Đẩy `ADMIN` khỏi luồng giám sát SSE (`UserHistorySSEService.java:48, 74-86`):** Pool `authEmitters` dùng chung giới hạn `MAX_EMITTERS = 100` theo FIFO và không giới hạn số kết nối mỗi user -> một `STAFF` mở 100 kết nối SSE sẽ đẩy toàn bộ `ADMIN`/`MANAGER` ra khỏi luồng theo dõi realtime.
  3. **Lách bộ lọc vai trò bằng `fullname` (`UserHistoryService.java:46-47, 121-167`):** `resolveRecordRoleLevel()` phân tích chuỗi tự do trong `note` bằng regex `NOTE_ROLE_PATTERN` (`vai trò: ...`). Do `fullname` do user tự sửa (`PUT /api/accounts/me`) được chèn vào `note` lúc đăng nhập, user chứa cụm `"Vai trò: ADMIN"` trong tên có thể khiến nhật ký đăng nhập của mình bị xếp vào mức `ADMIN (4)` và ẩn khỏi `STAFF`/`MANAGER`.
  4. **`readStatus` toàn cục & 403/404 Oracle:** `STAFF`/`MANAGER` bấm `mark-as-read` hoặc `mark-all-auth-as-read` xóa luôn trạng thái chưa đọc của `ADMIN`; `GET /{historyId}` trả `403` cho log đặc quyền tồn tại vs `404` cho ID không tồn tại.
- **Khắc phục:** Thay truy vấn full-table bằng `Pageable` giới hạn top 100 hoặc đẩy delta sự kiện mới; đặt giới hạn tối đa 3–5 SSE emitter/user và tách riêng pool `ADMIN`; lưu cột số nguyên `actor_role_level` cố định lúc ghi log thay vì parse regex trên `note`; trả đồng nhất `404` khi `!canViewerSee()`; giới hạn hoặc tách `readStatus` theo từng người dùng.
- **Test xác nhận:** User đổi `fullname` chứa chuỗi vai trò đặc quyền không làm thay đổi `actorRoleLevel` của log; `STAFF` không thể mở quá 5 kết nối SSE đồng thời.

#### [VULN-M06] Tràn Số Nguyên 32-Bit Khi Gộp Sản Phẩm Checkout, Cạn Kho COD Không Giới Hạn & Lạm Dụng Gửi Email Bên Thứ Ba
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 5.9` — `CWE-190`, `CWE-770`, `CWE-284`) · **`CODE-VERIFIED`**
- **File & dòng:** `dto/CreateInvoiceRequest.java` (`L21, 28-46`), `service/OrderCheckoutService.java` (`L199-250, 635-667, 753-779`), `modules/stock_receipts/StockReceiptsAPI.java` (`L304, 325, 428-437`)
- **Cơ chế & Tác động:**
  1. `OrderItemRequest.quantity` thiếu `@Max` và `items` thiếu `@Size(max=...)`; phép cộng gộp dòng trùng lặp `existing.getQuantity() + incoming.getQuantity()` (`OrderCheckoutService.java:211`) dùng phép `+` 32-bit thường (không `Math.addExact`) có thể tràn sang số âm (lọt qua so sánh tồn kho trước khi bị ràng buộc `CHECK (quantity > 0)` của SQL Server đẩy thành lỗi 500).
  2. Không có giới hạn số lượng/SKU hay số đơn `PENDING` COD/tài khoản và không rate limit `POST /api/invoice` -> 1 tài khoản `USER` có thể đặt COD vét cạn tồn kho toàn bộ cửa hàng miễn phí.
  3. `OrderCheckoutService.java:753-779` ưu tiên gửi email xác nhận đơn hàng mang thương hiệu StyleStore tới `request.getRecipientEmail()` do client tự nhập (chỉ kiểm tra `.contains("@")`) thay vì email đã xác minh của tài khoản -> cho phép lợi dụng SMTP của cửa hàng để spam/quấy rối bất kỳ email bên thứ ba nào.
  4. Ngoài ra, gộp khóa sản phẩm hỗn hợp (`variantId` vs `productId+sizeId`) có thể gây lỗi trùng `UQ_Detail` (`500`), và `resolveAndLockVariant` bỏ qua `colorId` rồi âm thầm fallback sang biến thể khác nếu không tìm thấy.
- **Khắc phục:** Gắn `@Size(min=1, max=50)` trên `items`, `@Max(100)` trên `quantity`, dùng `Math.addExact`, bổ sung `@Valid` cho `POST /api/stockReceipts`, giới hạn tối đa đơn `PENDING` COD/user + rate limit checkout, chỉ gửi email xác nhận tới `customer.getEmail()` đã xác minh, và chuẩn hóa theo `variantId` trước khi gộp/khóa (bỏ fallback âm thầm).
- **Test xác nhận:** Đặt hàng với `quantity > 100` trả `400`; truyền `recipientEmail` khác email tài khoản không gửi thư tới bên thứ ba.

#### [VULN-M07] Cạn Kiệt Tài Nguyên / DoS Bộ Nhớ & CORS Override (`@CrossOrigin("*")`)
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 5.8` — `CWE-400`, `CWE-942`) · **`CODE-VERIFIED`**
- **File & dòng:**
  - `modules/locations/VnLocationService.java` (`L63, 81-96`)
  - `auth/security/oauth2google/OAuth2AuthCodeStore.java` (`L18-56`)
  - `modules/feedback/FeedbackAPI.java` (`L29, 58-112`)
  - `modules/suppliers/SupplierAPI.java` (`L69, 74`), `modules/categories/CategorieAPI.java` (`L64`), `modules/brands/BrandAPI.java` (`L64`), `modules/size/SizeAPI.java` (`L62`), `modules/productSizes/ProductSizeAPI.java` (`L55`), `modules/product_Attributes/ProductAttributesAPI.java` (`L63`), `modules/role/RoleAPI.java` (`L65`), `modules/invoices/InvoiceAPI.java` (`L253`), `modules/detailed_invoices/DetailedInvoicesAPI.java` (`L70`)
- **Cơ chế & Tác động:**
  1. `VnLocationService.getWardsByProvince()` cache **mọi `provinceCode` bất kỳ** (kể cả mã không tồn tại) vào `ConcurrentHashMap` không giới hạn trên endpoint công khai `GET /api/locations/provinces/{provinceCode}/wards` -> spam DB và gây `OutOfMemoryError`.
  2. `OAuth2AuthCodeStore.issue()` gọi **`store.clear()`** khi đạt 2.000 mã chờ -> chỉ cần tạo 2.000 phiên OAuth2 sẽ xóa sạch toàn bộ mã đổi đang chờ của mọi người dùng thật (DoS đăng nhập Google).
  3. `FeedbackAPI` đặt `@CrossOrigin(origins = "*", maxAge = 3600)` ghi đè danh sách origin nghiêm ngặt trong `WebSecurityConfig`, đồng thời `POST /api/feedback/submit` không có rate limit / Turnstile và bắn email bằng `CompletableFuture.runAsync` trên `ForkJoinPool.commonPool()` -> dễ bị spam hộp thư Admin và nghẽn pool chung.
  4. 7 endpoint phân trang (`Suppliers`, `Categories`, `Brands`, `Sizes`, `ProductSizes`, `ProductAttributes`, `Roles`) không giới hạn trần `limit` (và lỗi `500` nếu `page <= 0`); nhiều endpoint đọc toàn bảng (hoặc tới `50.000` hóa đơn) vào RAM để lọc Java, và `AiShoppingService.buildSnapshot()` chạy `detailedInvoicesDAO.findAll()` mỗi 60 giây.
- **Khắc phục:** Kiểm tra `provinceByCode.containsKey(cleanCode)` trước khi query/cache ở `VnLocationService`; thay `store.clear()` bằng cache LRU có giới hạn hoặc HTTP `429`/`503`; xóa `@CrossOrigin(origins = "*")` trên `FeedbackAPI`, dùng `@Async("asyncExecutor")` có giới hạn + rate limit/Turnstile; giới hạn `limit` trong `[1, 100]` và `page >= 1` trên toàn bộ controller; dùng truy vấn SQL `GROUP BY` cho thống kê bán chạy trong `AiShoppingService`.
- **Test xác nhận:** Gọi `GET /api/locations/provinces/INVALID_999/wards` không thêm entry mới vào `wardsByProvinceCache`; gọi `GET /api/categories?limit=999999` bị giới hạn tối đa `100`.

#### [VULN-M08] Lỗi Giao Dịch (`@Transactional`) Đặt Nhầm Chỗ, Google OIDC Bỏ Qua `CustomOAuth2UserService` & Replay Google ID Token
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 5.4` — `CWE-287`, `CWE-362`) · **`CODE-VERIFIED`**
- **File & dòng:**
  - `auth/controllers/AuthController.java` (`L284-290, 380-465, 1036-1091`)
  - `auth/security/WebSecurityConfig.java` (`L259-260`)
  - `auth/security/oauth2google/GoogleIdTokenVerifierService.java` (`L58-115`), `HttpCookieOAuth2AuthorizationRequestRepository.java` (`L49-56, 82, 113-122`)
- **Cơ chế & Tác động:**
  1. `@Transactional` bị đặt nhầm lên `@GetMapping("/google/config")` thay vì `@PostMapping("/signup-email")`, khiến lỗi gửi email trong `signup-email` để lại tài khoản mồ côi chưa xác minh (và mở đường cho email squatting trước khi đăng ký `/signup`). `resetPassword` cũng thiếu `@Transactional`.
  2. `WebSecurityConfig` chỉ cấu hình `.userService(customOAuth2UserService)` mà thiếu `.oidcUserService(...)`, nên đăng nhập Google mặc định (`openid` scope) chạy qua `OidcUserService` và bỏ qua `CustomOAuth2UserService`.
  3. `POST /api/auth/google` không kiểm tra `nonce` hoặc cache `jti`/hash của ID token đã tiêu thụ -> Google ID token bị chặn thu có thể bị phát lại nhiều lần trong ~1 giờ hiệu lực.
  4. Cookie OAuth2 đặt `Path=/` thay vì `/login/oauth2/code` và `isSecureRequest` tin cậy `X-Forwarded-Proto` chưa qua proxy tin cậy.
- **Khắc phục:** Chuyển `@Transactional` sang `registerByEmail` và thêm `@Transactional` cho `resetPassword`; cấu hình `.oidcUserService(...)` ủy quyền về `GoogleAuthService`; lưu ngắn hạn (TTL theo `exp`) mã băm Google ID token đã dùng để chống phát lại; thu hẹp cookie OAuth2 `Path=/login/oauth2/code`.
- **Test xác nhận:** Gửi cùng 1 Google ID token hai lần tới `POST /api/auth/google` phải bị từ chối ở lần thứ 2; lỗi SMTP trong `signup-email` phải rollback tài khoản vừa tạo.

#### [VULN-M09] Rò Rỉ Thông Báo Ngoại Lệ Thô (`e.getMessage()`), Phản Xạ Refresh Token Trong Lỗi & Cấu Hình `EmailConfig` Ghi Đè Mất Timeout/Auth
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 5.3` — `CWE-209`, `CWE-16`) · **`CODE-VERIFIED`**
- **File & dòng:**
  - `auth/otp/util/GlobalExceptionHandler.java` (`L30-96`), `auth/security/token/TokenRefreshException.java` (`L12`), `auth/otp/config/EmailConfig.java`
  - `AuthController.java` (`L457, 683, 812`), `UserController.java` (`L55`), `AccountAPI.java`, `AccountStaffAPI.java`, `LockReasonsAPI.java`, `TrashAPI.java`, `ProductsAPI.java`, `CategorieAPI.java`, `BrandAPI.java`, `SizeAPI.java`, `ProductAttributesAPI.java`, `FeedbackAPI.java`, `CancelReasonAPI.java` (`L28`), `StockReceiptsAPI.java`, `SupplierAPI.java`
- **Cơ chế & Tác động:**
  1. `TokenRefreshException` định dạng `"Failed for [%s]: %s"` chứa **chính raw refresh token** và `GlobalExceptionHandler` trả nguyên chuỗi này về HTTP 403 JSON (có thể bị ghi vào log client/APM).
  2. Hơn 15 controller tự bắt `Exception` và nối trực tiếp `e.getMessage()` vào body HTTP 400/500 (kể cả endpoint công khai `GET /api/cancel-reason/list`), có nguy cơ lộ chi tiết bảng/cột SQL Server, JDBC hoặc tên lớp Java. `GlobalExceptionHandler.handleAccountLocked` còn bỏ rơi `ex.getCode()`.
  3. `EmailConfig` tự tạo bean `JavaMailSenderImpl`, ghi đè auto-configuration của Spring Boot và đánh rơi các thuộc tính `mail.smtp.auth`, `starttls.required` và timeout 5 giây đã khai báo trong `application.properties` (khiến luồng gửi mail có thể treo vô hạn nếu SMTP chậm).
- **Khắc phục:** Bỏ raw token khỏi `TokenRefreshException`; không bao giờ trả `e.getMessage()` trong HTTP 500 (trả thông điệp tiếng Việt chung và chỉ log `logger.error` phía server); bảo toàn `ex.getCode()` trong `GlobalExceptionHandler`; xóa bean `EmailConfig` trùng lặp hoặc truyền đầy đủ `mail.smtp.auth=true`, `mail.smtp.starttls.required=true` và các timeout.
- **Test xác nhận:** Gửi refresh token không hợp lệ trả `403` không chứa lại chuỗi token trong JSON; lỗi nội bộ giả lập chỉ trả thông báo tổng quát.

#### [VULN-M10] Guard Frontend Chấp Nhận Token Rác Không Phải JWT, Không Đồng Bộ Vai Trò & Sink `window.open` + `document.write` Ở Admin Preview
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 5.3` — `CWE-602`, `CWE-79`) · **`CODE-VERIFIED`**
- **File & dòng:**
  - `ShopeTheThao_frontend_react/src/api/Admin/Auth/auth.js` (`L11-40`), `src/components/User/Auth/PrivateRoute/PrivateRoute.jsx` (`L16-55`), `src/hooks/useAuth.js` (`L55-71`)
  - `src/pages/Admin/Accounts/index.jsx` (`L167-180, 502`), `src/pages/Admin/AccountStaff/index.jsx` (`L242-255, 607`), `src/config/env.js` (`L36-45`)
- **Cơ chế & Tác động:**
  1. `auth.js:36-40`: `isTokenExpired(rawToken)` trả về `false` khi `getTokenExpiryMs(rawToken) === null` -> bất kỳ chuỗi rác nào đặt trong `localStorage["token"]` cùng `localStorage["roles"] = '["ADMIN"]'` đều vượt qua `PrivateRoute` để mount toàn bộ 24 giao diện Admin. Đồng thời `useAuth.js` đồng bộ hồ sơ từ `GET /accounts/me` nhưng không cập nhật lại `roles` nên giao diện quản trị vẫn mở sau khi bị hạ quyền cho đến lần đăng nhập lại.
  2. `Accounts/index.jsx` và `AccountStaff/index.jsx` mở xem trước ảnh đại diện bằng `window.open(src)` (thiếu `"noopener,noreferrer"` -> rủi ro reverse tabnabbing) rồi ghi thẳng `imgWindow?.document.write(image.outerHTML)`, trong khi `getUploadImageUrl` (`config/env.js:36-45`) cho phép truyền qua cả `data:` URI từ DB.
- **Khắc phục:** Trong `auth.js:36-40`, coi token không giải mã được payload hoặc thiếu `exp` là hết hạn/không hợp lệ (`return true`); đồng bộ `roles` thực tế từ `GET /accounts/me` trong `useAuth.js`; thay `window.open` + `document.write` bằng `<Modal>` React hiển thị `<img src={...} />` và cấm `data:` URI cho chuỗi ảnh lấy từ DB trong `getUploadImageUrl`.
- **Test xác nhận:** Unit test `authApi.isAuthenticated()` trả `false` khi `localStorage.token = "arbitrary-string"`; Admin avatar preview mở modal trong trang thay vì `window.open`/`document.write`.

#### [VULN-M11] Thiếu Security Headers Thiết Yếu (CSP, HSTS, Permissions-Policy), `vite.config.js` Mở LAN & Tin Cậy `X-Forwarded-For` Trong Audit Log
- **Mức độ & Trạng thái:** **MEDIUM** (`CVSS 5.0` — `CWE-693`, `CWE-290`) · **`OBSERVED (Passive)` & `CODE-VERIFIED`**
- **File & dòng:**
  - `auth/security/WebSecurityConfig.java` (`L99-103`), `index.html`, `vite.config.js` (`L40-52`)
  - `modules/products/ProductsAPI.java` (`L683`), `modules/stock_receipts/StockReceiptsAPI.java` (`L644-650`), `modules/account/AccountAPI.java` (`L598-604`), `modules/accountStaff/AccountStaffAPI.java` (`L657-663`), `service/AdminLogService.java` (`L59-65`), `auth/security/AuditLoggingInterceptor.java` (`L222-228`)
- **Bằng chứng quan sát thụ động trực tiếp trên local server (2026-12-25):**
  - **Backend `http://localhost:8081/api/products/get/all`:** Có `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Cache-Control: no-cache, no-store...`. **Thiếu:** `Content-Security-Policy`, `Permissions-Policy`, `Strict-Transport-Security` (cần bật ở reverse proxy/HTTPS prod).
  - **Frontend `http://localhost:3000/`:** Chỉ có `Cross-Origin-Opener-Policy: same-origin-allow-popups`. **Thiếu hoàn toàn:** `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` / `frame-ancestors 'none'`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`.
  - Ngoài ra `vite.config.js:41` (`host: true`) mở dev server & proxy `/api` ra toàn mạng LAN (`0.0.0.0`), và 7 lớp Backend đọc trực tiếp header `X-Forwarded-For` từ client làm IP ghi nhật ký kiểm toán (`UserHistory`), cho phép giả mạo IP nguồn trong log.
- **Khắc phục:** Cấu hình đầy đủ CSP, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'` ở Reverse Proxy/Nginx/Cloudflare và trong `WebSecurityConfig`; dùng `request.getRemoteAddr()` kết hợp `server.forward-headers-strategy=framework` chỉ khi đứng sau proxy tin cậy.
- **Test xác nhận:** Kiểm tra response header trên Frontend & Backend xác nhận đủ bộ security headers; gửi header `X-Forwarded-For` giả không làm thay đổi IP được ghi trong `UserHistory`.

---

### NHÓM 4: LOW & INFO (5 MỤC) + CÁC KIỂM SOÁT ĐÃ XÁC MINH AN TOÀN

| ID | Mức độ | Trạng thái | Tóm tắt & Vị trí | Khuyến nghị khắc phục |
|---|---|---|---|---|
| **VULN-L01** | **LOW** | `CODE-VERIFIED` | **Lộ thông tin kinh doanh & oracle tồn tại:** `GET /api/vouchers/validate` (`permitAll`, không rate limit) lộ `usageLimit`, `usedCount`, `startsAt`, `minOrderAmount` (`VoucherAPI.java:61-116`); `GET /api/invoice/get/{id}` (`L143-148`) phân biệt `404` vs `403` cho phép dò ID đơn; `GET /api/ai/status` lộ tên model nội bộ (`gemini-3.5-flash-lite`) và dữ liệu sản phẩm test (`#109`). | Rate limit `/vouchers/validate`, ẩn `usageLimit`/`usedCount`; trả đồng nhất `404` khi đơn không thuộc về user; bỏ tên model khỏi `/ai/status` và lọc dữ liệu test. |
| **VULN-L02** | **LOW** | `CODE-VERIFIED` | **Lạm dụng email thông báo & vệ sinh tiêu đề email:** `ProductEmailService.java:46` hardcode email cá nhân (`<REDACTED>`) và `POST /api/products` mặc định `notify=true` cho phép `STAFF` bắn email hàng loạt tới toàn bộ khách hàng đã xác minh mỗi khi tạo sản phẩm; `EmailUtil.java:37-57` đưa mã OTP plaintext lên **Subject** email; `EmailUtil.parseFeedbackTopic()` (`L165-177`) chưa lọc `\r\n` trước khi đưa vào tiêu đề; `EmailUtil.java:92` hardcode email mặc định (`<REDACTED>`). | Đổi mặc định `notify=false` và chỉ cho `ADMIN`/`MANAGER` kích hoạt gửi thư hàng loạt; đưa email cấu hình ra env; bỏ OTP khỏi tiêu đề email; lọc bỏ `\r`/`\n` khỏi subject. |
| **VULN-L03** | **LOW** | `CODE-VERIFIED` | **Mã thừa tiềm ẩn rủi ro hồi quy & vệ sinh validation:** `SignupRequest.role` (`L29`, hiện đang bị bỏ qua); hàm chết `RefreshTokenService.createRefreshTokenForOAuth2User` (`L70-89`, lưu UUID thô làm password và không gán role); hàm `public calculateServerVoucherDiscount` (`OrderCheckoutService.java:511-548`) & `ShopContext.VALID_COUPONS` hardcode mã `SPORT10`/`STYLESTORE15`/`RUN20`; hàm chết `auth.js:processOAuth2Login`; `JwtUtils.validateSecretKey` (`L105-118`) đo độ dài chuỗi Base64 (`>=32` ký tự = 24 byte) thay vì độ dài byte sau giải mã (`>=32` byte); `Color.hexCode` thiếu regex `#RRGGBB`; `Voucher.maxDiscount=0` bị xử lý thành không giới hạn. | Xóa toàn bộ mã/hàm chết và mã giảm giá hardcode; kiểm tra `decoded.length >= 32` trong `JwtUtils`; ràng buộc `maxDiscount > 0` và regex mã màu. |
| **VULN-L04** | **LOW** | `CODE-VERIFIED` | **PII lưu tồn đọng sau đăng xuất & `robots.txt`:** `Checkout/index.jsx:75-95` (`ss_checkout_shipping_v2_${userId}`) và `ShopContext.jsx` giữ địa chỉ giao hàng/giỏ hàng trong `localStorage` sau khi đăng xuất (`auth.js:4-9` không dọn sạch các key này); `public/robots.txt` để trống `Disallow:`. | Xóa các key `ss_checkout_*` và cache giỏ hàng riêng tư khi logout; thêm `Disallow: /admin`, `/login`, `/oauth2` vào `public/robots.txt`. |
| **VULN-L05** | **INFO** | `CODE-VERIFIED` | **Vòng đời phiên bản thư viện (`pom.xml`, `package-lock.json`):** `Spring Boot 3.2.11` (nhánh 3.2 đã hết hỗ trợ OSS miễn phí từ tháng 2/2025); `axios@1.7.7` (có khuyến cáo bảo mật sau 1.7.7 như CVE-2025-27152); `react-router-dom@6.28.0`. | Nâng cấp Spring Boot lên nhánh được hỗ trợ hiện hành (3.4.x / 3.5.x), cập nhật `axios` lên `>=1.8.x`/`1.12.x` và `react-router-dom` lên bản vá mới nhất nhánh 6.x; bổ sung `spring-security-test` (scope `test`). |

#### Các Biện Pháp Kiểm Soát Đã Xác Minh An Toàn (`NOT VULNERABLE` trong phạm vi rà soát mã nguồn)
- **SQL Injection & JPQL Injection:** **`NOT VULNERABLE`** — Đã kiểm toán toàn bộ 28+ DAO, `TrashAPI`, `UserHistoryCleanupService`, `VnLocationService` và 3 `SchemaInitializer`. Mọi truy vấn JPQL/native/JDBC đều dùng tham số ràng buộc (`:param`/`?1`) hoặc câu lệnh tĩnh không chèn input người dùng.
- **Classic Path Traversal (`../`):** **`NOT VULNERABLE`** — `UploadImageController` kiểm tra `isValidFileName` + `resolve().normalize().startsWith(baseDir)` và lưu tên tệp theo `UUID`; `UserHistoryCleanupService` dùng hằng đường dẫn tĩnh.
- **Lộ Password Hash / OTP Hash / Refresh Token Hash qua JSON:** **`NOT VULNERABLE`** — `Account.password` (`WRITE_ONLY`), `UserDetailsImpl.password` (`@JsonIgnore`), `Verifications.codeHash` (`@JsonIgnore`), `RefreshToken.tokenHash` (`@JsonIgnore`).
- **IDOR trên Địa Chỉ (`AccountAddressAPI`) & Bình Luận (`CommentAPI`):** **`NOT VULNERABLE`** — Mọi thao tác `/api/account-addresses/me/**` lọc chặt theo `findByIdAndAccount_Id`; `POST /api/comment` và `DELETE /api/comment/{id}` lấy danh tính từ `SecurityContextHolder` (không thể giả mạo `userId` hoặc xóa bình luận người khác).
- **Sửa Giá / Tổng Tiền / Phí Ship Phía Client Khi Checkout:** **`NOT VULNERABLE`** — `CreateInvoiceRequest` không nhận giá/tổng tiền/giảm giá/`userId`/`status`; toàn bộ tính toán lấy từ DB và khóa `PESSIMISTIC_WRITE` theo thứ tự chuẩn trên `ProductSize` & `Voucher` lúc tạo đơn.
- **Open Redirect Trên OAuth2 Login & Auth Flows:** **`NOT VULNERABLE`** — `OAuth2AuthenticationSuccessHandler`/`FailureHandler` chỉ redirect về `${app.frontend.url}`; Frontend `sanitizeRedirectPath` chặn external URL, `//`, `\`, và scheme độc hại; OAuth2 dùng mã đổi 1 lần 60s qua `#hash` và xóa ngay khỏi URL history.
- **React Direct DOM/Eval XSS Sinks & Email HTML Escaping:** **`NOT VULNERABLE`** — Zero lệnh `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, `new Function` trong `src/`; `EmailUtil.java` thoát HTML bằng `escapeHtml()` cho toàn bộ dữ liệu khách hàng trong email.
- **Nâng Quyền Trực Tiếp Qua Signup / `/api/accounts/me` / `TrashAPI`:** **`NOT VULNERABLE`** — `SignupRequest.role` bị bỏ qua; `PUT /api/accounts/me` dùng allowlist; `TrashAPI` khóa chặt `ROLE_ADMIN` ở cả `WebSecurityConfig` lẫn controller (`isStrictAdmin()`).

---

## PHẦN 4: ROLE PERMISSION MATRIX (MA TRẬN PHÂN QUYỀN THỰC TẾ VS DỰ KIẾN)

> Ký hiệu: `✅` Cho phép đúng thiết kế · `⛔` Bị chặn đúng thiết kế · `⚠️ LỖ HỔNG` **Lệch quyền thực tế so với thiết kế (cần vá)** · `🔹` Chỉ dữ liệu của chính mình.

| Chức năng / Nhóm API | GUEST | USER / CUSTOMER | SUPPLIER | STAFF | MANAGER | ADMIN |
|---|---|---|---|---|---|---|
| **Storefront Catalog & Locations (`GET`)** | ✅ *(⚠️ lộ DRAFT/xóa mềm theo ID)* | ✅ *(⚠️ lộ DRAFT/xóa mềm)* | ✅ | ✅ | ✅ | ✅ |
| **Gửi Feedback (`POST /api/feedback/submit`)** | ✅ *(⚠️ **H12**: ghi đè ID cũ)* | ✅ *(⚠️ **H12**)* | ✅ | ✅ | ✅ | ✅ |
| **AI Shopping Chat (`POST /api/ai/chat`)** | ✅ *(⚠️ **H15**: đầu độc cache / lách rate limit)* | ✅ *(⚠️ **H15**)* | ✅ | ✅ | ✅ | ✅ |
| **Quên & Đặt lại mật khẩu (`reset-password`)** | ⚠️ **C03+C04**: Brute-force chiếm cả ADMIN | ⚠️ **C03+C04** | ⚠️ **C03+C04** | ⚠️ **C03+C04** | ⚠️ **C03+C04** | ⚠️ **C03+C04** |
| **Hồ sơ cá nhân (`/api/accounts/me`)** | ⛔ | 🔹 *(⚠️ **H08**: gọi được `DELETE /me`)* | 🔹 *(⚠️ **H08**)* | 🔹 *(⚠️ **H08**)* | 🔹 | 🔹 |
| **Địa chỉ cá nhân (`/api/account-addresses/me`)** | ⛔ | 🔹 ✅ | 🔹 ✅ | 🔹 ✅ | 🔹 ✅ | 🔹 ✅ |
| **Tạo đơn hàng (`POST /api/invoice`)** | ⛔ | ✅ *(⚠️ **C06**: tự gán `PAID`)* | ✅ *(⚠️ **C06**)* | ✅ *(⚠️ **C06**)* | ✅ *(⚠️ **C06**)* | ✅ *(⚠️ **C06**)* |
| **Xem đơn hàng của mình (`my-orders`, `get/{id}`)** | ⛔ | 🔹 ✅ | ⚠️ **H10**: xem MỌI đơn | ✅ | ✅ | ✅ |
| **Xuất TẤT CẢ hóa đơn (`GET /api/invoice/get/all`)** | ⛔ | ⚠️ **C01 (CRITICAL): ĐỌC MỌI ĐƠN & PII** | ⚠️ **C01 (CRITICAL)** | ✅ *(⚠️ raw PII)* | ✅ *(⚠️ raw PII)* | ✅ |
| **Đổi trạng thái đơn (`PUT /api/invoice/{id}/status`)** | ⛔ | 🔹 Hủy *(⚠️ **H09**: race hoàn kho)* | ⚠️ **H10**: sửa MỌI trạng thái | ✅ *(⚠️ **H09**)* | ✅ *(⚠️ **H09**)* | ✅ *(⚠️ **H09**)* |
| **Upload / Sửa / Xóa ảnh (`/api/upload/**`)** | ⛔ (`GET` ✅) | ⚠️ **C02 (CRITICAL): XÓA/GHI ĐÈ MỌI ẢNH** | ⚠️ **C02 (CRITICAL)** | ✅ *(⚠️ **H14**: SSRF)* | ✅ *(⚠️ **H14**)* | ✅ *(⚠️ **H14**)* |
| **Tạo/Sửa Sản phẩm, Danh mục, NCC (`POST`/`PUT`)** | ⛔ | ⛔ | ⛔ | ✅ *(⚠️ **H11**: lách `DELETE` bằng `POST`)* | ✅ | ✅ |
| **Xóa Sản phẩm, Danh mục, NCC (`DELETE`)** | ⛔ | ⛔ | ⛔ | ⛔ *(⚠️ lách qua **H11**)* | ✅ | ✅ |
| **Announcements / HeroSlides / Showcase (`POST/PUT/DEL`)** | ⛔ | ⛔ | ⛔ | ⚠️ **H16+M04**: tạo JS `CUSTOM_CODE` & `DELETE all` | ✅ *(⚠️ **H16**)* | ✅ |
| **Phiếu nhập kho (`POST` / `PUT` / `DELETE`)** | ⛔ | ⛔ | ⛔ | `POST` ✅ / `PUT,DEL` ⛔ | ✅ *(⚠️ **H13**: race/sửa phiếu xóa)* | ✅ *(⚠️ **H13**)* |
| **Quản lý Tài khoản KH (`/api/accounts/**`)** | ⛔ | ⛔ *(trừ `DELETE /me` **H08**)* | ⛔ | ⛔ | ✅ *(⚠️ **H07**: xóa được `STAFF`/`MANAGER`, tự cộng điểm)* | ✅ |
| **Quản lý Nhân sự (`/api/accountStaff/**`)** | ⛔ | ⛔ | ⛔ | ⛔ | `GET/POST/PUT` ✅ *(⚠️ **H07**: tạo/chiếm peer `MANAGER`)*; `DEL` ⛔ *(lách qua `/accounts/{id}`)* | ✅ |
| **Phân quyền Nhân sự (`PUT /accountStaff/{id}/roles`)** | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ✅ *(⚠️ **H02**: không revoke phiên)* |
| **Khóa / Mở khóa tài khoản (`/api/lockreasons/**`)** | ⛔ | ⛔ | ⛔ | ⛔ | ✅ *(⚠️ **H07**: khóa peer `MANAGER`, sửa TK ở Trash)* | ✅ *(⚠️ **H02**)* |
| **Quản lý Vai trò (`POST/PUT/DELETE /api/role`)** | ⛔ | ⛔ | ⛔ | ⛔ | `GET` ✅ / `Write` ⛔ | ✅ *(⚠️ **H08**: `POST` ghi đè dòng `ADMIN`)* |
| **Quản lý Voucher (`CRUD /api/vouchers`)** | ⛔ (`validate` ✅) | ⛔ (`validate` ✅) | ⛔ | ⛔ | ⛔ | ✅ |
| **Thùng rác (`/api/trash/**`)** | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ✅ *(⚠️ **H13**, **H01**)* |
| **Lịch sử xác minh OTP (`/api/verifications/**`)** | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ✅ *(⚠️ **M02**: raw Account)* |
| **Lịch sử & SSE Auth (`/api/userhistory-sse/**`)** | ⛔ | ⛔ | ⛔ | ✅ *(⚠️ **M02**: PII khách; **M05**: đẩy Admin; **H17**: `?token=`)* | ✅ *(⚠️ **M05**, **H17**)* | ✅ *(⚠️ **H17**)* |
| **Lịch sử Admin, SSE Admin & Retention Purge** | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ✅ *(⚠️ **M04**: thiếu audit log purge; **H17**: `?token=`)* |
| **Giao diện Admin SPA (`/admin/*` trên Frontend)** | ⚠️ **M10**: mở được khung UI bằng sửa `localStorage` | ⚠️ **M10**: mở được khung UI | ⚠️ **M10** | ✅ (theo menu) | ✅ (theo menu) | ✅ |

---

## PHẦN 5: VERIFICATION & AUDIT TEST RESULTS (KẾT QUẢ KIỂM CHỨNG CÓ KIỂM SOÁT)

> **Minh bạch phương pháp kiểm chứng:** Theo nguyên tắc kiểm toán an toàn (không sửa mã nguồn, không thay đổi/xóa dữ liệu thật, không nâng quyền tài khoản, không thực thi payload tấn công chủ động), toàn bộ 182 endpoint và luồng FE/BE đã được kiểm chứng bằng **phân tích truy vết đường thực thi tĩnh đầy đủ (`CODE-VERIFIED`)** kết hợp **kiểm tra thụ động HTTP response headers (`OBSERVED (Passive)`)** trên server local đang chạy (`localhost:8081` & `localhost:3000`). Mọi kiểm thử khai thác chủ động trực tiếp (live exploitation) được ghi nhận rõ là **`NOT TESTED (Live Exploitation Omitted)`** và cung cấp bộ **Security Regression Tests** ở Phần 7 để chủ sở hữu chạy tự động trong môi trường test cô lập sau khi vá.

| # | Kịch bản kiểm tra (Theo Mục 4) | Request mẫu đã làm sạch (Conceptual Flow) | Kết quả mong đợi | Kết quả thực tế xác minh | Trạng thái |
|---|---|---|---|---|---|
| **T-01** | Khách / `USER` mở trực tiếp URL Admin trên Frontend | Truy cập `/admin/dashboard` với `localStorage.token="<non-jwt>"`, `roles='["ADMIN"]'` | Chuyển hướng `/unauthorized` hoặc `/login` | `PrivateRoute` + `auth.js:36-40` trả `isAuthenticated()=true` và mount toàn bộ 24 Admin routes (**M10**); dữ liệu phụ thuộc BE | `CODE-VERIFIED` |
| **T-02** | `USER` gọi trực tiếp API Admin xuất toàn bộ đơn hàng | `GET /api/invoice/get/all` với `Authorization: Bearer <USER_JWT>` | `403 Forbidden` | Khớp `WebSecurityConfig:156` (`/api/invoice/get/**` -> `authenticated()`), vào thẳng `InvoiceAPI.findAll()` trả `200 OK` toàn bộ hóa đơn + PII (**C01**) | `CODE-VERIFIED` |
| **T-03** | `USER` gọi xóa/thay thế ảnh sản phẩm máy chủ | `DELETE /api/upload/<productImage>` hoặc `PUT /api/upload/<productImage>` với `<USER_JWT>` | `403 Forbidden` | Khớp `WebSecurityConfig:158-159` (`authenticated()`), không kiểm tra role/chủ sở hữu -> xóa tệp vật lý và trả `200 OK` (**C02**) | `CODE-VERIFIED` |
| **T-04** | `USER` gọi các API Admin lõi (`/api/trash`, `/api/vouchers`, `/api/accountStaff/*/roles`, `/api/verifications`) | `GET/POST/DELETE` với `<USER_JWT>` | `403 Forbidden` | Chặn đúng tại `WebSecurityConfig:161-175` (`hasRole("ADMIN")`) -> `403 Forbidden` | `NOT VULNERABLE` *(Code-Verified)* |
| **T-05** | `USER` tự nâng quyền qua đăng ký / cập nhật hồ sơ | `POST /api/auth/signup` kèm `role: ["ADMIN"]`; `PUT /api/accounts/me` kèm `roles/status/points` | Bỏ qua trường nhạy cảm, giữ `ROLE_USER` | `AuthController:622-627` luôn gán `ERole.USER`; `AccountAPI:102-180` dùng allowlist 6 trường hồ sơ | `NOT VULNERABLE` *(Code-Verified)* |
| **T-06** | `USER` gọi `DELETE /api/accounts/me` | `DELETE /api/accounts/me` với `<USER_JWT>` | `403 Forbidden` / `405` | `WebSecurityConfig:153` thiếu HTTP method -> lọt vào `AccountAPI.deleteAccountById("me")` (**H08**) | `CODE-VERIFIED` |
| **T-07** | `MANAGER` vượt rào xóa nhân sự / chiếm `MANAGER` khác | `DELETE /api/accounts/<staffId>`; `POST /api/accountStaff` (`role: ["MANAGER"]`); `PUT /api/accountStaff/<peerManagerId>` | `403 Forbidden` | `WebSecurityConfig:177` + kiểm tra chỉ chặn `ADMIN` -> `MANAGER` xóa được `STAFF`/`MANAGER`, tạo/đổi mật khẩu/khóa `MANAGER` ngang cấp (**H07**) | `CODE-VERIFIED` |
| **T-08** | `STAFF` vượt rào `DELETE` bằng Mass Assignment `POST` | `POST /api/suppliers` (hoặc `/api/products`, `/api/categories`) kèm `id` hiện hữu + `deletedAt` | Bỏ qua `id`/`deletedAt` hoặc `400` | Bind trực tiếp `@Entity` không reset `id`/`deletedAt` -> JPA `merge()` ghi đè & xóa mềm bản ghi (**H11**) | `CODE-VERIFIED` |
| **T-09** | `ROLE_SUPPLIER` đọc/sửa đơn hàng khách hàng khác | `GET /api/invoice/get/<otherId>`, `PUT /api/invoice/<otherId>/status` với `<SUPPLIER_JWT>` | `403 Forbidden` | `InvoiceAPI.isStaffOrAdmin()` (`L395`) cho phép `ROLE_SUPPLIER` -> trả `200 OK` (**H10**) | `CODE-VERIFIED` |
| **T-10** | Quên mật khẩu & thử đoán OTP trên `reset-password` | `PUT /api/auth/forgot-password` (nhiều lần) + `PUT /api/auth/reset-password` (`{code, newPassword}`) | Yêu cầu email, hủy OTP cũ, khóa sau 5 lần sai (`429`), rate limit | Không gắn email, `attemptCount` không bao giờ tăng (dead code), cộng dồn OTP cũ, PRNG `java.util.Random`, không rate limit (**C03+C04**) | `CODE-VERIFIED` |
| **T-11** | Kiểm tra Refresh / Logout / Thu hồi JWT sau đổi mật khẩu & khóa | `POST /api/auth/logout` (với JWT hết hạn); `PUT /api/auth/change-password`; tái dùng JWT sau `invalidateToken` | Thu hồi toàn bộ JWT + RefreshToken + SSE; rotation refresh token | Logout với JWT hết hạn bỏ qua xóa RefreshToken; `JwtUtils:195` hồi sinh JWT khi `storedToken==null`; đổi mật khẩu/khóa/hạ quyền không xóa RefreshToken/SSE; không rotation (**H01+H02**) | `CODE-VERIFIED` |
| **T-12** | Đặt hàng phương thức ngoài COD (`VNPAY`/`BANK`/`MOMO`) | `POST /api/invoice` với `paymentMethod: "VNPAY"` (chưa qua cổng thanh toán) | `paymentStatus: "PENDING"` / `"UNPAID"`, `paidAt: null` | `OrderCheckoutService:283-286` gán ngay `paymentStatus: "PAID"` và `paidAt: now()` (**C06**) | `CODE-VERIFIED` |
| **T-13** | Sửa giá sản phẩm / tổng tiền khi Checkout & IDOR Địa chỉ | `POST /api/invoice` kèm giá giả; `PUT /api/account-addresses/me/<otherId>` | Giá tính từ DB; địa chỉ trả `404`/`403` | `CreateInvoiceRequest` không nhận giá/tổng tiền; `AccountAddressAPI` kiểm tra `findByIdAndAccount_Id` | `NOT VULNERABLE` *(Code-Verified)* |
| **T-14** | Khách ẩn danh gửi `POST /api/feedback/submit` kèm `id` cũ | `POST /api/feedback/submit` có `id: <existingId>` | Tạo bản ghi mới, không sửa bản ghi cũ | Không gọi `setId(null)` -> JPA `merge()` ghi đè bản ghi cũ (**H12**) | `CODE-VERIFIED` |
| **T-15** | Kiểm tra thụ động Security Headers trên Server Local | `GET http://localhost:8081/api/products/get/all` & `GET http://localhost:3000/` (benign header read) | Đủ `CSP`, `HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` | **BE (`8081`):** `200 OK`, có `nosniff`, `DENY`, `Referrer-Policy`, `COOP`; **thiếu `CSP`, `Permissions-Policy`, `HSTS`**. **FE (`3000`):** `200 OK`, chỉ có `COOP`; **thiếu toàn bộ `CSP`, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`** (**M11**) | `OBSERVED (Passive)` |
| **T-16** | Khai thác chủ động (Live Brute-Force, Race Condition, SSRF DNS Rebinding, XSS Execution) | Không thực thi live attack trên DB/server thật | Chỉ kiểm thử trên môi trường staging/unit-test cô lập | Chưa chạy khai thác trực tiếp để bảo toàn dữ liệu và tuân thủ nguyên tắc audit an toàn | `NOT TESTED` *(Live Exploitation Omitted)* |

---

## PHẦN 6: REMEDIATION PLAN (LỘ TRÌNH KHẮC PHỤC THEO ĐỘ ƯU TIÊN)

### Giai đoạn P0 — Khẩn Cấp (Ưu tiên tuyệt đối: 24–48 giờ)
1. **Vá ngay BOLA `GET /api/invoice/get/all` (`VULN-C01`):** Chặn `GET /api/invoice/get/all` chỉ cho `ADMIN`/`MANAGER`/`STAFF` trước dòng `156` trong `WebSecurityConfig.java`, đổi matcher khách hàng thành `/api/invoice/get/{id:[0-9]+}`, gắn `@PreAuthorize`, và trả `InvoiceListDTO`.
2. **Khóa quyền `PUT/DELETE /api/upload/**` (`VULN-C02`):** Đưa `PUT`/`DELETE /api/upload/**` về `hasAnyRole("ADMIN","MANAGER","STAFF")` + `@PreAuthorize`; tách riêng `/api/upload/avatar` gắn sở hữu theo `auth.getName()`; không cho xóa trong thư mục static legacy.
3. **Viết lại luồng `forgot-password` / `reset-password` & `OtpUtil` (`VULN-C03`, `VULN-C04`):** Đổi `java.util.Random` -> `SecureRandom` + `HMAC-SHA256` kèm pepper/salt; bắt buộc `email` (hoặc token 256-bit) khi reset mật khẩu, hủy OTP cũ khi cấp mới, tăng `attemptCount` nguyên tử trên mỗi lần sai, thêm `@Transactional` và rate limiting.
4. **Gỡ bỏ & Xoay vòng Hardcoded Secrets (`VULN-C05`):** Xóa giá trị fallback của `JWT_SECRET`, `MAIL_PASSWORD`, `DB_PASSWORD` khỏi `application.properties`; **đổi ngay Gmail App Password** đang lộ; tạo `JWT_SECRET` 256-bit ngẫu nhiên mới và kiểm tra fail-fast ở production.
5. **Tắt tự gán `paymentStatus = "PAID"` (`VULN-C06`):** Đặt mặc định `"PENDING"` / `"UNPAID"` và `paidAt = null` cho mọi phương thức thanh toán trong `OrderCheckoutService.java` và `SQLDUAN.sql`.
6. **Vá hồi sinh JWT & gỡ `ObjectInputStream` (`VULN-H01`, `VULN-H03`):** Bỏ `if (storedToken == null) tokenManager.saveToken(...)` trong `JwtUtils`, thêm `token_version` trên bảng `Accounts`, và loại bỏ hoàn toàn `TokenManager` lưu file serialization trong thư mục tạm.

### Giai đoạn P1 — Mức Cao (Trong 3–7 ngày)
7. **Hoàn thiện vòng đời phiên & Refresh Token (`VULN-H02`):** Bật Refresh Token Rotation + Replay Detection qua cookie `HttpOnly; Secure; SameSite=Lax`; gọi `revokeAllSessions(userId)` (tăng `token_version`, xóa RefreshToken, đóng cả `authEmitters` & `adminEmitters`) trên logout, đổi/reset mật khẩu, khóa tài khoản, hạ quyền và xóa mềm.
8. **Chống Pre-ATO Google & tách mục đích OTP (`VULN-H04`, `VULN-H05`):** Xóa mật khẩu cục bộ khi Google liên kết tài khoản chưa xác minh; không auto-link Google với `ADMIN`/`MANAGER`/`STAFF`; tách `OtpPurpose`; cấm `login-otp` cho tài khoản quản trị; áp dụng cooldown & rate limiting toàn bộ `/api/auth/**` + cưỡng chế Turnstile trực tiếp ở Backend (`VULN-H06`).
9. **Siết chặt phân cấp `MANAGER`/`STAFF`/`SUPPLIER` & Role API (`VULN-H07`, `VULN-H08`, `VULN-H10`):** Chặn `MANAGER` xóa `STAFF`/`MANAGER` qua `DELETE /api/accounts/{id}` và cấm quản lý `MANAGER` ngang cấp/tài khoản trong Trash; ràng buộc `GET`/`PUT` trên `/api/accounts/me`; bỏ `ROLE_SUPPLIER` khỏi `InvoiceAPI.isStaffOrAdmin()`; chuyển `RoleAPI` sang DTO và cấm sửa `Role.name` hay ghi đè `ADMIN`.
10. **Loại bỏ Mass Assignment trên toàn bộ `POST` (`VULN-H11`, `VULN-H12`):** Chuyển `Products`, `ProductSizes`, `Categories`, `Brands`, `Sizes`, `Colors`, `ProductAttributes`, `Suppliers` và `Feedback` sang Request DTO (bắt buộc `id = null`, `deletedAt = null`, `deletedBy = null`).
11. **Khóa đồng thời cho Đơn hàng & Phiếu nhập kho (`VULN-H09`, `VULN-H13`):** Dùng `PESSIMISTIC_WRITE` (`findByIdForUpdate`) cho `Invoice` và `StockReceipt`, cấm sửa phiếu đã xóa mềm, sắp xếp `variantId ASC`, ghi đủ `InventoryTransaction`.
12. **Vá SSRF, AI Assistant, Announcements/XSS & SSE Token (`VULN-H14`, `VULN-H15`, `VULN-H16`, `VULN-H17`):**
    - Pin DNS/IP khi tải ảnh từ URL, chặn thêm `100.64.0.0/10`, `0.0.0.0/8`, `198.18.0.0/15`, `240.0.0.0/4`, `64:ff9b::/96`, khóa cổng `80`/`443` và đặt read timeout.
    - Không cache AI reply khi có `history`, giới hạn độ dài `history`, bỏ tin cậy `X-Forwarded-For` thô.
    - Chỉ cho `ADMIN` chỉnh `CUSTOM_CODE` (hoặc bỏ `customJs`), siết sandbox iframe + thêm CSP trong `srcDoc` + luôn giữ nút đóng + allowlist `ctaUrl` ở cả BE & FE (`Header`, `HeroSlideshow`).
    - Gỡ `?token=` JWT khỏi SSE (dùng `fetch`-SSE hoặc single-use 30s ticket), xóa `refreshToken` thừa khỏi `localStorage`, sửa bug lưu JWT vào `localStorage["user"]` ở `UserProfile` & `Checkout`.

### Giai đoạn P2 — Mức Trung Bình (Trong 2 tuần)
13. Kiểm tra magic-byte & `ImageIO` cho file upload (`VULN-M01`); tắt `open-in-view=false` và chuyển toàn bộ API trả raw Entity sang DTO, lọc `isHidden=false` trên `GET /api/comment/get/all` và `ACTIVE` + `deletedAt IS NULL` trên storefront (`VULN-M02`).
14. Gắn `@PreAuthorize` đồng bộ trên cả 37 controller, thu hồi quyền `DELETE`/`bulk-delete` của `STAFF` trên nội dung, ghi audit log bất biến cho `retention/cleanup-now` (`VULN-M04`).
15. Tối ưu SSE/`UserHistory` (bỏ full-table scan, giới hạn emitter/user, lưu `actor_role_level` cố định thay vì regex `note`, thống nhất 404 oracle — `VULN-M05`).
16. Khống chế số lượng checkout/`Math.addExact`, bỏ gửi email cho `recipientEmail` bên thứ ba (`VULN-M06`); vá DoS bộ nhớ ở `VnLocationService`, `OAuth2AuthCodeStore`, `FeedbackAPI` (bỏ `@CrossOrigin("*")`) và trần `limit` phân trang (`VULN-M07`).
17. Sửa `@Transactional` trên `signup-email`/`reset-password`, thêm `.oidcUserService`, chống replay Google ID token (`VULN-M08`); chuẩn hóa xử lý ngoại lệ không lộ `e.getMessage()` / refresh token và sửa `EmailConfig` (`VULN-M09`).
18. Vá `auth.js:isTokenExpired` & `useAuth.js`, bỏ `window.open` + `document.write` ở Admin preview (`VULN-M10`); triển khai đầy đủ CSP/HSTS/Security Headers & chuẩn hóa IP audit qua `server.forward-headers-strategy` (`VULN-M11`).

### Giai đoạn P3 — Hardening & Bảo Trì
19. Xử lý `VULN-L01` đến `VULN-L05` (ẩn `usedCount`/`usageLimit` ở `/vouchers/validate`, mặc định `notify=false` ở tạo sản phẩm, xóa mã/hàm chết, dọn `localStorage` PII khi logout, thêm `Disallow: /admin` trong `robots.txt`, nâng cấp Spring Boot 3.4+/3.5+, `axios`, `react-router-dom`).

---

## PHẦN 7: SECURITY REGRESSION TESTS (KIỂM THỬ HỒI QUY PHÒNG THỦ TỰ ĐỘNG)

> Thêm dependency `org.springframework.security:spring-security-test` (`<scope>test</scope>`) vào `pom.xml`, sau đó đặt bộ kiểm thử phòng thủ dưới `src/test/java/com/shopethethao/security/` để chạy tự động trong CI/CD trước mọi lần phát hành.

### 7.1. Backend RBAC, BOLA & Mass Assignment Regression Tests (JUnit 5 + Spring Security MockMvc)

```java
package com.shopethethao.security;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AccessControlRegressionTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @DisplayName("VULN-C01: USER khong duoc goi GET /api/invoice/get/all")
    void userCannotDumpAllInvoices() throws Exception {
        mockMvc.perform(get("/api/invoice/get/all")
                        .with(user("customer1").roles("USER")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("VULN-C02: USER khong duoc xoa anh he thong tren /api/upload/{id}")
    void userCannotDeleteServerImages() throws Exception {
        mockMvc.perform(delete("/api/upload/sample-product.webp")
                        .with(user("customer1").roles("USER")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("VULN-H08: USER khong duoc goi DELETE /api/accounts/me")
    void userCannotInvokeDeleteAccountsMe() throws Exception {
        mockMvc.perform(delete("/api/accounts/me")
                        .with(user("customer1").roles("USER")))
                .andExpect(status().is4xxClientError()); // Expect 403 or 405
    }

    @Test
    @DisplayName("VULN-H07: MANAGER khong duoc xoa tai khoan STAFF qua DELETE /api/accounts/{id}")
    void managerCannotBypassStaffDeleteViaAccountsEndpoint() throws Exception {
        mockMvc.perform(delete("/api/accounts/staff_test_id")
                        .with(user("manager1").roles("MANAGER")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("VULN-H07: MANAGER khong duoc tao tai khoan MANAGER ngang cap")
    void managerCannotCreatePeerManager() throws Exception {
        String body = """
            {"id":"mgr_new","fullname":"Peer","email":"peer@example.com","phone":"0912345678","password":"Password123!","role":["MANAGER"]}
            """;
        mockMvc.perform(post("/api/accountStaff")
                        .with(user("manager1").roles("MANAGER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("VULN-H10: ROLE_SUPPLIER khong duoc xem hoac doi trang thai don hang cua khach khac")
    void supplierCannotReadOrModifyCustomerInvoice() throws Exception {
        mockMvc.perform(get("/api/invoice/get/1")
                        .with(user("supplier1").roles("SUPPLIER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/invoice/1/status")
                        .with(user("supplier1").roles("SUPPLIER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DELIVERED\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("VULN-H16/M04: STAFF khong duoc tao CUSTOM_CODE hoac xoa hang loat Showcase")
    void staffCannotPublishCustomCodeOrBulkDeleteShowcase() throws Exception {
        mockMvc.perform(post("/api/motion-showcase/bulk-delete")
                        .with(user("staff1").roles("STAFF"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"all\":true}"))
                .andExpect(status().isForbidden());
    }
}
```

### 7.2. Auth, OTP, Checkout & Mass Assignment Defensive Unit/Integration Tests

```java
package com.shopethethao.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.shopethethao.auth.security.jwt.util.JwtUtils;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndBusinessLogicRegressionTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtUtils jwtUtils;

    @Test
    @DisplayName("VULN-C03: reset-password bat buoc email va khoa sau 5 lan sai")
    void resetPasswordRequiresEmailAndLocksAfterFiveFailedAttempts() throws Exception {
        // Thieu email -> 400
        mockMvc.perform(put("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"000000\",\"newPassword\":\"NewStrongPass1!\"}"))
                .andExpect(status().isBadRequest());

        // 5 lan sai phai tang attemptCount va lan thu 6 tra 429
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(put("/api/auth/reset-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"testuser@example.com\",\"code\":\"000000\",\"newPassword\":\"NewStrongPass1!\"}"))
                    .andExpect(status().isBadRequest());
        }
        mockMvc.perform(put("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"testuser@example.com\",\"code\":\"000000\",\"newPassword\":\"NewStrongPass1!\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    @DisplayName("VULN-H01: JWT sau khi invalidateToken khong duoc tu hoi sinh")
    void invalidatedJwtMustNotResurrect() {
        String token = jwtUtils.generateTokenFromUsername("testuser");
        jwtUtils.invalidateToken("testuser");
        assertThat(jwtUtils.validateJwtToken(token)).isFalse();
    }

    @Test
    @DisplayName("VULN-C06: Don hang non-COD khong duoc tu gan paymentStatus=PAID")
    void nonCodOrderMustNotStartAsPaid() throws Exception {
        String orderBody = """
            {"paymentMethod":"VNPAY","recipientName":"Test","recipientPhone":"0909123456","shippingAddress":"123 Le Loi, HCM","items":[{"variantId":1,"quantity":1}]}
            """;
        mockMvc.perform(post("/api/invoice")
                        .with(user("customer1").roles("USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"))
                .andExpect(jsonPath("$.paidAt").doesNotExist());
    }

    @Test
    @DisplayName("VULN-H12: POST /api/feedback/submit an danh khong duoc ghi de ID cu")
    void anonymousFeedbackMustIgnoreClientSuppliedId() throws Exception {
        String body = "{\"id\":1,\"email\":\"guest@example.com\",\"message\":\"Noi dung phan hoi hop le\"}";
        mockMvc.perform(post("/api/feedback/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk());
        // Xac minh trong repository: ban ghi id=1 khong bi thay doi noi dung/email
    }

    @Test
    @DisplayName("VULN-M02: GET /api/comment/get/all khong duoc lo binh luan isHidden=true")
    void publicCommentListMustNotExposeHiddenComments() throws Exception {
        mockMvc.perform(get("/api/comment/get/all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.isHidden == true)]").isEmpty());
    }
}
```

### 7.3. Frontend Security Unit Tests (Vitest / Jest)

```javascript
// Kiểm tra bộ lọc URL CTA (VULN-H16) và kiểm tra JWT client (VULN-M10)
import { sanitizeCtaUrl } from "../utils/urlSanitizer";
import authApi from "../api/Admin/Auth/auth";

describe("Frontend Security Regression Suite", () => {
  test("VULN-H16: sanitizeCtaUrl chan cac scheme nguy hiem va protocol-relative URL", () => {
    expect(sanitizeCtaUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeCtaUrl("java\tscript:alert(1)")).toBeNull();
    expect(sanitizeCtaUrl("data:text/html,test")).toBeNull();
    expect(sanitizeCtaUrl("//external.example.com/phish")).toBeNull();
    expect(sanitizeCtaUrl("/products?category=bong-da")).toBe("/products?category=bong-da");
    expect(sanitizeCtaUrl("https://stylestore.vn/khuyen-mai")).toBe("https://stylestore.vn/khuyen-mai");
  });

  test("VULN-M10: authApi.isAuthenticated() tu choi chuoi khong phai JWT hop le", () => {
    localStorage.setItem("token", "not-a-valid-jwt");
    expect(authApi.isAuthenticated()).toBe(false);
    localStorage.clear();
  });
});
```

---

## PHẦN 8: FINAL SECURITY VERDICT (KẾT LUẬN BẢO MẬT CUỐI CÙNG)

### Kết luận chính thức: **`CRITICAL SECURITY RISK`**

Dựa trên bằng chứng xác minh trực tiếp từ mã nguồn (`CODE-VERIFIED`) và quan sát cấu hình thụ động (`OBSERVED (Passive)`), **StyleStore VN hiện KHÔNG AN TOÀN để triển khai lên môi trường production** khi chưa khắc phục toàn bộ nhóm lỗ hổng **P0 (CRITICAL)** và **P1 (HIGH)**:

1. **Rò rỉ dữ liệu khách hàng diện rộng (`VULN-C01`)** và **xóa/ghi đè ảnh toàn máy chủ (`VULN-C02`)** có thể thực hiện từ bất kỳ tài khoản `USER` thường nào.
2. **Chiếm đoạt tài khoản bao gồm cả `ADMIN` (`VULN-C03`, `VULN-C04`, `VULN-C05`)** tồn tại qua luồng đặt lại mật khẩu OTP không khóa sai/PRNG yếu và hardcoded fallback `JWT_SECRET`.
3. **Bỏ qua thanh toán (`VULN-C06`)** cho phép đặt đơn được ghi nhận ngay là `PAID` mà không thanh toán thật.
4. **Hàng loạt điểm gãy về vòng đời phiên (`VULN-H01`, `VULN-H02`, `VULN-H03`, `VULN-H17`), ranh giới quyền `MANAGER`/`STAFF`/`SUPPLIER` (`VULN-H07`, `VULN-H08`, `VULN-H10`, `VULN-H11`, `VULN-H16`), Pre-ATO Google (`VULN-H04`), Race Condition tồn kho/voucher (`VULN-H09`, `VULN-H13`), SSRF (`VULN-H14`) và AI Cache Poisoning (`VULN-H15`)** cần được vá có hệ thống theo lộ trình Phần 6.

> **Lưu ý nguyên tắc bảo mật:** Không có hệ thống nào đạt trạng thái "an toàn tuyệt đối". Sau khi hoàn thành lộ trình vá lỗi P0–P2 và bổ sung bộ **Security Regression Tests** ở Phần 7 vào pipeline kiểm thử tự động, hệ thống cần được **kiểm toán lại (Re-Audit)** và chạy kiểm thử tích hợp xác minh trên môi trường staging cô lập trước khi phát hành chính thức.
