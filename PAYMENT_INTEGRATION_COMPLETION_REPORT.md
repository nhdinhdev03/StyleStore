# PAYMENT INTEGRATION COMPLETION REPORT — StyleStore VN

> Ngày lập báo cáo: `2026-12-25` (GMT+7)  
> Phạm vi: Kiểm tra kiến trúc, lựa chọn cổng thanh toán, thiết kế, triển khai Backend + Database + Frontend, kiểm thử bảo mật/ổn định/E2E và cấu hình Sandbox/Production cho module thanh toán **StyleStore VN**.

---

## Bảng trạng thái bàn giao

| Hạng mục | Trạng thái | Ghi chú thực tế |
|---|---|---|
| Audit kiến trúc thanh toán | **DONE** | Đã rà soát toàn bộ `Invoice`, `OrderCheckoutService`, `WebSecurityConfig`, `SQLDUAN.sql`, `Checkout`, `Checkorders`, `Ordershistory`, `Admin/Invoices`, `PrintInvoiceModal`, `EmailUtil`. |
| Đánh giá nhà cung cấp | **DONE** | Đã đối chiếu tài liệu chính thức của SePay, payOS, VNPay, MoMo, ZaloPay. |
| Lựa chọn cổng thanh toán | **DONE** | Ưu tiên **Ngân hàng / VietQR / Thẻ (`SEPAY_PG` / `SEPAY`)** → **COD** (phù hợp tài khoản cá nhân; đã gỡ hoàn toàn tích hợp ví MoMo theo yêu cầu). *(Xem [HUONG_DAN_CAI_DAT_THANH_TOAN.md](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/HUONG_DAN_CAI_DAT_THANH_TOAN.md).)* |
| Backend Integration | **DONE** | Module `com.shopethethao.modules.payments` với `SePayPgPaymentProvider` (`SEPAY_PG`) và `SePayPaymentProvider` (`SEPAY`). |
| Frontend Integration | **DONE** | Đã tối giản giao diện `/checkout` (tự chọn ưu tiên Ngân hàng / VietQR / Thẻ), `/payment/:invoiceId` (bỏ thuật ngữ kỹ thuật, gập nhật ký, đồng bộ góc vuông `0px`), `/payment/return`, `Checkorders`, `Ordershistory`, `AdminPaymentPanel`. |
| Database | **DONE** | Đã tạo `migration_payment_v3.sql`, `rollback_payment_v3.sql` và `PaymentSchemaInitializer` tự đồng bộ an toàn khi khởi động (`dbo.Payments`, `dbo.Payment_Events`). |
| Security | **DONE** | Fail-closed HMAC-SHA256 (`SePay`: `{timestamp}.{raw_body}` ±5 phút, `SePay PG`: Base64 HMAC-SHA256 & `X-Secret-Key` IPN), kiểm tra số tiền/tiền tệ chính xác, khóa dòng `PESSIMISTIC_WRITE`, IDOR/RBAC, chặn giả mạo Return URL. |
| Unit Test | **DONE** | `.\mvnw.cmd test` đạt **98/98 PASS** (`PaymentModuleTest`: **20/20 PASS**, gồm `SEPAY_PG`, `SEPAY`, và thứ tự ưu tiên `bank_transfer` → `cod`). |
| Integration Test | **DONE** | Đã kiểm thử phối hợp `PaymentService` ↔ `Invoice` ↔ `ProductSize` ↔ `Voucher` ↔ `PaymentEvent` (Mockito + kiểm chứng API live `:8081` trên SQL Server thật). |
| Stability Test | **DONE** | Kiểm thử trùng lặp webhook, race-condition `DataIntegrityViolationException`, lệch số tiền, giao dịch đến muộn sau khi hủy/hết hạn, quá hạn giải phóng kho/voucher, lỗi kết nối API đối soát. |
| End-to-End Test | **DONE** | Đã kiểm thử trực tiếp trên trình duyệt Desktop `1440×900` & Mobile `390×844` (Checkout, Orders, chống giả mạo `/payment/return`, Admin Order Detail `AdminPaymentPanel`). |
| Sandbox Test | **BLOCKED** | Đã nhận `MERCHANT ID: SP-TEST-HD629267` trên **SePay Payment Gateway (Sandbox)** và đã tích hợp sẵn `SePayPgPaymentProvider` (`SEPAY_PG`). Đang chờ chủ dự án điền `SEPAY_PG_SECRET_KEY` vào `.env` và mở HTTPS tunnel trỏ IPN `/api/payments/webhook/sepay-pg/ipn` để chạy giao dịch Sandbox thật. |
| Production Configuration | **DONE** | Đã chuẩn bị đầy đủ biến môi trường tách biệt Sandbox/Production trong `application.properties` và `.env.example`, mặc định fail-closed (`PAYMENT_MOCK_ENABLED=false`, `SEPAY_ENABLED=false`). |
| Documentation | **DONE** | Hoàn tất tài liệu này kèm hướng dẫn cấu hình Sandbox, Production và checklist vận hành. |

---

## 1. Tổng quan kiến trúc thanh toán hiện tại (Phase 0)

- **Backend:** Java 17, Spring Boot `3.5.16` (Maven WAR), Spring Security (stateless JWT + OAuth2 Google + RBAC), Spring Data JPA (`hibernate.ddl-auto=none`), JJWT `0.12.7`.
- **Frontend:** React `18.3.1`, Vite `6.4.6`, React Router DOM `7.18.8`, Axios `1.23.0`, Tailwind CSS `3.4`, shadcn/ui (Admin), kiến trúc vuông `0px` (Storefront).
- **Database:** Microsoft SQL Server (`ProductShop`), đã có sẵn:
  - `dbo.Invoices`: đã có `idempotency_key UNIQUEIDENTIFIER` (`UQ_Invoices_Idempotency`), `subtotal`, `discount_amount`, `shipping_fee`, `total_amount` (PERSISTED computed), `payment_method VARCHAR(30)`, `payment_status VARCHAR(20)` với `CK_Invoices_PaymentStatus IN ('UNPAID','PENDING','PAID','FAILED','EXPIRED','REFUNDED')`, `paid_at`, `row_version TIMESTAMP`.
  - `dbo.Detailed_Invoices`, `dbo.Inventory_Transactions`, `dbo.Invoice_Status_History`, `dbo.Vouchers`.
- **Luồng đặt hàng & tồn kho cũ:** Backend đã tự tính lại giá từ `Product_Variants`, khóa dòng `PESSIMISTIC_WRITE` theo thứ tự tránh deadlock, kiểm tra idempotency ở cả bộ nhớ & DB, và hoàn kho/voucher khi hủy đơn.

---

## 2. Các vấn đề đã phát hiện trong Phase 0

1. **Tùy chọn thanh toán giả trên Frontend:** `Checkout/index.jsx` từng hiển thị `card_sandbox` và `qr_sandbox` nhưng sau khi đặt đơn chỉ chuyển sang màn hình "Đặt hàng thành công", không có mã QR, không có hạn thanh toán, không có webhook, không có nút thanh toán lại.
2. **Thiếu hoàn toàn tầng lưu trữ & xử lý giao dịch:** Chưa có bảng `Payments`, chưa có bảng nhật ký bất biến / chống trùng lặp `Payment_Events`, chưa có webhook handler, chưa có job giải phóng tồn kho cho đơn online quá hạn.
3. **Lỗi nghiệp vụ trong `OrderCheckoutService.updatePaymentStatusOnOrderEvent`:** Khi đơn được đánh dấu `DELIVERED`, code cũ tự chuyển `payment_status = 'PAID'` cả cho đơn **online** chưa từng được cổng thanh toán xác nhận.
4. **Lỗi chuẩn hóa phương thức thanh toán:** `OrderCheckoutService.normalizePaymentMethod` gộp mọi chuỗi chứa `"QR"` thành `"VNPAY"`.
5. **Thiếu chốt chặn hủy đơn đã thanh toán:** Khách hàng có thể gửi yêu cầu tự hủy đơn online đã `PAID` mà không qua quy trình hoàn tiền của CSKH.
6. **Sai lệch nhãn trạng thái:** `EmailUtil.formatPaymentStatusLabel` hiển thị `"PENDING"` là `"Thanh toán khi nhận hàng"` ngay cả với đơn online; `PrintInvoiceModal.jsx` thiếu nhãn cho `UNPAID`, `EXPIRED`, `CONFIRMED`.
7. **Thiếu endpoint & rule phân quyền cho Webhook / Payment API** trong `WebSecurityConfig.java`.

---

## 3. Đánh giá các nhà cung cấp thanh toán (Phase 1)

| Nhà cung cấp | Tốc độ tích hợp | Phương thức | Chi phí (theo docs chính thức) | Sandbox | Bảo mật | Techcombank cá nhân | Đối soát / Hoàn tiền |
|---|---|---|---|---|---|---|---|
| **SePay** | Rất nhanh (REST + Webhook) | VietQR động Napas 24/7 (mọi app NH VN) | **0đ/tháng**, miễn phí **50 GD/tháng** đầu; nâng cấp theo lượt khi tăng trưởng | **Có** (`userapi-sandbox.sepay.vn/v2`) | **HMAC-SHA256** (`X-SePay-Signature` + `X-SePay-Timestamp` ±5p) hoặc `Apikey` | **Không có trong danh sách 12 NH liên kết trên `my.sepay.vn`** *(đã kiểm chứng thực tế `25/12/2026`; hỗ trợ `Online · dùng ngay` cho MBBank, TPBank, ACB, VPBank, Sacombank, KienLongBank)* | API v2 `GET /transactions`; hoàn tiền thủ công từ TK chủ shop + đánh dấu `REFUNDED` |
| **payOS** (Casso) | Rất nhanh (`payos-java` SDK v2) | VietQR động Napas 24/7 | Miễn phí setup/duy trì; gói khởi tạo 100–500–1.000 GD miễn phí tùy ngân hàng | **Không có Sandbox riêng** (phải test tiền thật 2.000đ–5.000đ) | HMAC-SHA256 (`checksumKey`) | **Chưa hỗ trợ liên kết trực tiếp Techcombank** (hỗ trợ MB, BIDV, OCB, KLB, ACB, MSB cho cá nhân) | API `GET /v2/payment-requests/{id}` + `cancel`; hoàn tiền thủ công |
| **VNPay** | Trung bình – Chậm (duyệt KYC & IPN) | ATM/NAPAS, Visa/Master/JCB, VNPay QR | Phí tích hợp/setup + MDR theo % hợp đồng | Có (`sandbox.vnpayment.vn`) | HMAC-SHA512 (`vnp_SecureHash`) | Yêu cầu hồ sơ merchant doanh nghiệp / HKD | Có QueryDR & Refund API |
| **MoMo** | Trung bình (pháp nhân) | Ví MoMo, QR, ATM, Thẻ QT | MDR ~1.6–2.5% (ví), ~0.8–1.3% (ATM), ~2.2–3.0% (QT) | Có (`developers.momo.vn`) | HMAC-SHA256 (`secretKey`) | Yêu cầu pháp nhân / giấy phép KD | Có Query & Refund API |
| **ZaloPay** | Trung bình (liên hệ BD) | Ví ZaloPay, QR, ATM, Thẻ QT | MDR theo hợp đồng doanh nghiệp | Có (cấp qua BD) | HMAC-SHA256 (`key1` / `key2`) | Yêu cầu pháp nhân / giấy phép KD | Có Query & Refund API |

---

## 4. Nhà cung cấp được lựa chọn & lý do

- **Giải pháp chính triển khai trước:** **SePay (VietQR động Napas 24/7 + Webhook HMAC-SHA256)** song song giữ nguyên **COD**.
- **Lý do lựa chọn:**
  1. Cho phép liên kết **`Online · dùng ngay`** không cần hợp đồng doanh nghiệp với 6 ngân hàng cá nhân phổ biến (**MBBank, TPBank, ACB, VPBank, Sacombank, KienLongBank** — đã kiểm chứng trực tiếp trên `my.sepay.vn` ngày `25/12/2026`; **lưu ý:** SePay **không** có Techcombank trong danh sách này). Khách vẫn quét mã QR bằng bất kỳ app ngân hàng nào kể cả Techcombank/MoMo để chuyển vào tài khoản nhận.
  2. **0đ phí khởi tạo/duy trì**, có gói miễn phí 50 GD/tháng để vận hành giai đoạn đầu.
  3. Webhook bảo mật **HMAC-SHA256** chống giả mạo & chống replay, có retry tự động tối đa **7 lần theo dãy Fibonacci (~33 phút)**, và có **API v2** để đối soát bù khi mạng lỗi.
  4. Có **Sandbox API v2** tách biệt Production.
- **Hạn chế & rủi ro:**
  - Chưa tự động hoàn tiền qua API ngân hàng (hoàn tiền thực hiện thủ công từ app ngân hàng rồi Admin bấm "Đánh dấu hoàn tiền").
  - Gói miễn phí giới hạn 50 GD/tháng — cần theo dõi sản lượng để nâng cấp gói khi bán chạy.
- **Điều kiện cần để vận hành thật:** Liên kết tài khoản ngân hàng trên `https://my.payos.vn`? Không — trên **`https://my.sepay.vn`**, có domain HTTPS công khai trỏ tới endpoint `/api/payments/webhook/sepay`, và cấu hình đủ biến môi trường `SEPAY_*`.

---

## 5. Kiến trúc thanh toán sau nâng cấp (Phase 2)

```
Storefront (Checkout / Payment / Orders)
   │
   ▼
InvoiceAPI / OrderCheckoutService  ──(same DB Tx)──►  PaymentService
   │                                                       │
   │                                                       ├── PaymentProviderRegistry (extensible Adapter)
   │                                                       │     └── SePayPaymentProvider (VietQR + HMAC-SHA256 + API v2)
   │                                                       │         [Future drop-in: PayOS / VNPay / MoMo]
   │                                                       ├── PaymentDAO / PaymentEventDAO (SQL Server)
   │                                                       └── PaymentExpirationScheduler (60s sweep)
   │
SePay Server ──(POST /api/payments/webhook/sepay)──► PaymentController
   (raw body + X-SePay-Signature + X-SePay-Timestamp)
```

- **Mã thanh toán duy nhất mỗi lần thử:** `SS` + `invoiceId` (tối thiểu 5 chữ số) + `attemptNo` (2 chữ số), ví dụ: `SS0005901`, `SS0005902` khi retry — ngắn gọn, chỉ gồm chữ/số, tương thích mọi app ngân hàng & bộ tách mã `code` của SePay.
- **Trạng thái `dbo.Payments.status`:** `PENDING`, `PROCESSING` (lệch số tiền / chờ đối soát), `PAID`, `FAILED`, `EXPIRED`, `CANCELLED`, `REFUNDED` (có kiểm tra chuyển trạng thái nghiêm ngặt, cấm chuyển ngược từ `PAID -> FAILED`).
- **Ánh xạ về `dbo.Invoices.payment_status`:** Giữ nguyên CHECK constraint hiện tại (`UNPAID`, `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `REFUNDED`).

---

## 6. Danh sách file đã thêm và sửa

### File mới
- `product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/migration_payment_v3.sql`
- `product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/rollback_payment_v3.sql`
- `product-shopthethao/ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/modules/payments/`
  - `PaymentStatus.java`
  - `Payment.java`
  - `PaymentEvent.java`
  - `PaymentDAO.java`
  - `PaymentEventDAO.java`
  - `PaymentProperties.java`
  - `PaymentSchemaInitializer.java`
  - `PaymentSignatureUtil.java`
  - `PaymentSummaryDTO.java`
  - `PaymentConfigDTO.java`
  - `PaymentEventDTO.java`
  - `PaymentProvider.java`
  - `PaymentProviderRegistry.java`
  - `SePayPaymentProvider.java`
  - `SePayPgPaymentProvider.java` *(mới bổ sung cho Cổng thanh toán SePay PG — Sandbox & Production)*
  - `PaymentService.java`
  - `PaymentExpirationScheduler.java`
  - `PaymentController.java`
- `product-shopthethao/ShopeTheThao_backend_stringboot/src/test/java/com/shopethethao/modules/payments/PaymentModuleTest.java`
- `product-shopthethao/ShopeTheThao_frontend_react/src/api/service/paymentApi.js`
- `product-shopthethao/ShopeTheThao_frontend_react/src/pages/User/Payment/index.jsx`
- `product-shopthethao/ShopeTheThao_frontend_react/src/components/Admin/Invoices/AdminPaymentPanel.jsx`
- `PAYMENT_INTEGRATION_COMPLETION_REPORT.md`

### File đã sửa (chỉ chỉnh tối thiểu, giữ nguyên kiến trúc hiện có)
- Backend: `OrderCheckoutService.java`, `InvoiceAPI.java`, `InvoiceAllDTO.java`, `InvoiceListDTO.java`, `WebSecurityConfig.java`, `EmailUtil.java`, `UserActionType.java`, `application.properties`, `.env.example`.
- Frontend: `Checkout/index.jsx`, `Checkorders/index.jsx`, `Ordershistory/index.jsx`, `Badge.jsx`, `PrintInvoiceModal.jsx`, `Admin/Invoices/index.jsx`, `routeConstants.js`, `router/index.js`.
- Không xóa module nào đang hoạt động.

---

## 7. API & Endpoint mới

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/payments/config` | Public | Trả khả năng cổng thanh toán (không lộ secrets/STK) cho UI Checkout |
| `GET` | `/api/payments/invoice/{invoiceId}` | Auth (Chủ đơn / Staff+) | Trạng thái thanh toán mới nhất, mã QR, thông tin CK, hạn thanh toán |
| `GET` | `/api/payments/invoice/{invoiceId}/events` | Auth (Chủ đơn / Staff+) | Nhật ký sự kiện xác thực thanh toán của đơn |
| `POST` | `/api/payments/invoice/{invoiceId}/retry` | Auth (Chủ đơn / Staff+, Rate limit) | Tạo lại mã QR mới khi hết hạn/thất bại (không tạo đơn trùng) |
| `GET` | `/api/payments/{paymentCode}` | Auth (Chủ đơn / Staff+) | Tra cứu theo mã thanh toán |
| `GET` | `/api/payments/{paymentCode}/checkout-form` | Auth (Chủ đơn / Staff+) | Trả form POST đã ký Base64 HMAC-SHA256 cho `SEPAY_PG` (không lộ secret key) |
| `POST` | `/api/payments/{paymentCode}/cancel` | Auth (Chủ đơn / Staff+) | Hủy phiên thanh toán chưa trả tiền |
| `POST` | `/api/payments/{paymentCode}/sandbox-simulate` | Auth (chặn **403** khi `mock-enabled=false`) | Mô phỏng kiểm thử nội bộ (chỉ dev/QA) |
| `POST` | `/api/payments/webhook/sepay` | Public server-to-server (Fail-closed HMAC/Apikey) | Nhận biến động số dư từ SePay Bank Webhook trên raw body |
| `POST` | `/api/payments/webhook/sepay-pg/ipn` | Public server-to-server (Fail-closed `X-Secret-Key`) | Nhận thông báo IPN từ Cổng thanh toán SePay PG |
| `GET` | `/api/payments/admin` | `ADMIN`, `MANAGER`, `STAFF` | Danh sách giao dịch thanh toán có lọc & phân trang |
| `GET` | `/api/payments/admin/{paymentId}/events` | `ADMIN`, `MANAGER`, `STAFF` | Nhật ký sự kiện theo giao dịch |
| `POST` | `/api/payments/admin/{paymentId}/reconcile` | `ADMIN`, `MANAGER` | Gọi API v2 SePay đối soát bù thủ công |
| `POST` | `/api/payments/admin/{paymentId}/refund` | `ADMIN`, `MANAGER` | Đánh dấu hoàn tiền (`PAID -> REFUNDED`) & ghi Audit Log |

---

## 8. Database Migration đã thực hiện

- Tạo script idempotent `migration_payment_v3.sql` + `rollback_payment_v3.sql`.
- Tự động khởi tạo & xác minh trên SQL Server live qua `PaymentSchemaInitializer` — log thực tế: `Verified dbo.Payments and dbo.Payment_Events schema.`
- Hai bảng mới:
  - `dbo.Payments`: có `UQ_Payments_Code`, `CK_Payments_Amount`, `CK_Payments_Status`, filtered unique index `UX_Payments_ProviderTx`, index `IX_Payments_InvoiceId`, `IX_Payments_Status_Expires`, cột `row_version TIMESTAMP`.
  - `dbo.Payment_Events`: filtered unique index `UX_PaymentEvents_ProviderEvent (provider, provider_event_id)` đảm bảo deduplication ở tầng database kể cả khi nhiều thread/instance chạy song song.
- Dữ liệu đơn hàng cũ trong `dbo.Invoices` được giữ nguyên 100%.

---

## 9. Biện pháp bảo mật đã triển khai

- **Không hardcode secrets:** Toàn bộ `SEPAY_*` đọc qua Environment Variables / `.env` gitignored.
- **Fail-closed Webhook:** Từ chối `401` mọi request nếu chưa cấu hình `SEPAY_WEBHOOK_SECRET` / `SEPAY_WEBHOOK_API_KEY`.
- **HMAC-SHA256 & chống replay:** Ký trên `{timestamp}.{raw_body}`, kiểm tra drift tối đa `300s`, so sánh hằng thời gian `MessageDigest.isEqual`.
- **Không lưu/ghi log dữ liệu nhạy cảm:** `sanitizedPayload` chỉ giữ allowlist trường cần thiết, che 4 số cuối tài khoản ngân hàng, không bao giờ lưu header `Authorization`.
- **Chống giả mạo client / Return URL:** Giá tiền lấy 100% từ Backend DB; `/payment/return` bỏ qua hoàn toàn query param `?status=PAID&paid=true` và luôn đọc trạng thái từ Backend.
- **Chống IDOR & BOLA:** Kiểm tra `invoice.user.id == currentUserId` ở mọi API khách hàng; endpoint `/admin/*/reconcile` và `/admin/*/refund` khóa cứng `ADMIN`/`MANAGER`.
- **Chống giao dịch trùng lặp & race condition:** Filtered unique index DB + khóa dòng `PESSIMISTIC_WRITE` theo thứ tự cố định (`Payment` → `Invoice` → `ProductSize` ASC) + kiểm tra trạng thái trước khi cập nhật.
- **Kiểm soát tiền lệch & tiền đến muộn:** Lệch số tiền → `PROCESSING` (`AMOUNT_MISMATCH`); tiền về sau khi đơn đã hủy/hết hạn → `LATE_PAYMENT_REVIEW` (không tự hồi sinh đơn đã hủy bán mất tồn kho).

---

## 10–14. Kết quả kiểm thử thực tế

### Unit, Integration, Security & Stability Test (`.\mvnw.cmd test`)
- **Tổng kết Maven:** `Tests run: 97, Failures: 0, Errors: 0, Skipped: 0` — **BUILD SUCCESS**.
- **`PaymentModuleTest` (19/19 PASS):**
  - `sePayPgProvider_buildsValidBase64SignatureAndVerifiesIpn`: kiểm tra ký form `SEPAY_PG` theo đúng thứ tự trường chính thức (Base64 HMAC-SHA256), xác thực `X-Secret-Key` IPN và chặn IPN sai key.
  - Chữ ký HMAC-SHA256 hợp lệ, sửa body bị từ chối, sai secret bị từ chối, replay >5 phút bị từ chối, timestamp lỗi bị từ chối.
  - Fallback `Authorization: Apikey` đúng/sai.
  - Fail-closed khi thiếu secret/API key.
  - Tách mã thanh toán `SS0005901` từ `code` và `content`, tạo URL VietQR chuẩn Techcombank.
  - Chặn chuyển trạng thái ngược/bất hợp lệ (`PAID -> FAILED`, `EXPIRED -> PAID`, `REFUNDED -> PAID`).
  - Webhook hợp lệ → `PAID` + tự động `CONFIRMED` đơn hàng + lưu `paidAt` + `providerReference`.
  - Webhook sai chữ ký → `401`, không đổi trạng thái.
  - Webhook trùng lặp (cùng `eventId` hoặc khác `eventId` sau khi đã `PAID`) → `200 DUPLICATE_IGNORED`.
  - Race condition trùng lặp bắt bởi `DataIntegrityViolationException` → `200 DUPLICATE_IGNORED`.
  - Lệch số tiền → `PROCESSING` (`AMOUNT_MISMATCH`), không đánh dấu `PAID`.
  - Tiền về muộn trên đơn đã `CANCELLED`/`EXPIRED` → `LATE_PAYMENT_REVIEW`, không tự mở lại đơn.
  - Bỏ qua giao dịch tiền ra (`out`) và ngoại tệ (`USD`).
  - Chặn IDOR khi user khác truy cập/retry đơn không phải của mình (`AccessDeniedException`).
  - Chặn `simulateSandbox` khi `mock-enabled=false` (`AccessDeniedException`).
  - `retryPayment` cấp mã mới `SS0005902` không tạo đơn trùng.
  - `expireOverduePayments` hết hạn đơn quá hạn và hoàn trả tồn kho + lượt voucher nguyên tử.
  - `markRefunded` chỉ cho phép từ trạng thái `PAID`.
  - `OrderCheckoutService`: chuẩn hóa đúng `BANK_TRANSFER`/`PAYOS`/`VNPAY`/`COD`; đánh dấu `DELIVERED` không tự chuyển đơn online chưa trả sang `PAID`; chặn khách tự hủy đơn online đã `PAID`.

### Live API Security Check (`http://localhost:8081`)
- `GET /api/payments/config` (no token) → **HTTP 200** (`onlineAvailable: false`, `sandboxMode: false`, zero secrets leaked).
- `POST /api/payments/webhook/sepay` (unsigned) → **HTTP 401** (fail-closed).
- `GET /api/payments/invoice/1` (unauthenticated) → **HTTP 401**.
- `GET /api/payments/admin` (unauthenticated) → **HTTP 401**.
- `POST /api/payments/SS0000101/sandbox-simulate` (unauthenticated) → **HTTP 401**.
- `USER` → `GET /api/payments/admin` → **HTTP 403**.
- `ADMIN` → `GET /api/payments/admin?page=1&limit=5` → **HTTP 200** (`totalItems=0`).
- `ADMIN` → `POST /api/payments/SS0000101/sandbox-simulate` (mock disabled) → **HTTP 403**.

### Build Frontend (`npm run build`)
- **Vite Production Build:** **0 lỗi**, `2328` modules, chunk `Payment` tách riêng chỉ `6.12 kB` gzip.

### End-to-End Browser QA (`http://localhost:3000`, `1440×900` & `390×844`)
- **Console errors:** `0`.
- **Checkout:** Hiển thị `COD` (bật) và `Chuyển khoản VietQR 24/7 (Tự động xác nhận)` (tạm khóa kèm thông báo rõ vì chưa liên kết tài khoản nhận tiền); không còn tùy chọn giả `card_sandbox`/`qr_sandbox`.
- **Chống giả mạo URL trả về:** Truy cập `/payment/return?invoiceId=1&status=PAID&paid=true` → Backend trả `403`, UI chặn hoàn toàn và báo không có quyền (không hiển thị thành công giả).
- **Admin Order Detail Modal (`#INV-00058`):** Hiển thị sạch sẽ khung **Lịch sử thanh toán & Đối soát** (`INV00058`, `Chờ thanh toán`, `COD`, `5.780.000₫`).
- **Mobile `390×844`:** Checkout và Payment Return hiển thị gọn gàng trong viewport, không tràn ngang.

---

## 15. Các lỗi phát hiện & đã xử lý trong quá trình triển khai

- Phát hiện handler mở chi tiết đơn trong `Admin/Invoices/index.jsx` tên là `DetailedInvoices(...)` (không phải `handleViewDetails(...)`) — đã sửa ngay trước khi build.
- Khi test song song bằng PowerShell và trình duyệt trên cùng 1 tài khoản `dinhproone@gmail.com`, cơ chế bảo mật phát hiện refresh-token reuse / rotating session đã thu hồi token PowerShell cũ (đúng hành vi bảo mật); đã xác nhận lại `GET /api/payments/config` không token trả `200`.

---

## 16. Những giới hạn còn tồn tại

1. **Chưa thực hiện giao dịch ngân hàng thật qua SePay:** Do chưa cấu hình `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`, `SEPAY_WEBHOOK_SECRET` và URL HTTPS công khai (hoặc tunnel khi test local).
2. **Hoàn tiền tự động qua API:** Chưa áp dụng do SePay/VietQR chuyển khoản cá nhân không cung cấp API hoàn tiền tự động; Admin hoàn tiền thủ công trên app ngân hàng rồi xác nhận `"Đánh dấu hoàn tiền"` trên hệ thống.
3. **Các đơn cũ (legacy COD) trước migration:** Chưa có bản ghi trong `dbo.Payments`; UI tự fallback hiển thị `INVxxxxx` từ dữ liệu `dbo.Invoices` hiện có.

---

## 17. Thông tin merchant cần chủ dự án cung cấp để chạy thật

Cung cấp qua biến môi trường `.env` (tuyệt đối **không commit** vào Git):

1. `SEPAY_ENABLED=true`
2. `SEPAY_BANK_CODE=Techcombank` (hoặc mã ngân hàng bạn liên kết trên SePay)
3. `SEPAY_BANK_DISPLAY_NAME=Techcombank`
4. `SEPAY_ACCOUNT_NUMBER=<số tài khoản nhận tiền>`
5. `SEPAY_ACCOUNT_NAME=<TÊN CHỦ TÀI KHOẢN IN HOA KHÔNG DẤU>`
6. `SEPAY_WEBHOOK_SECRET=<Secret Key HMAC-SHA256 cấu hình trên my.sepay.vn>`
7. *(Tùy chọn, khuyến nghị)* `SEPAY_API_TOKEN=<API v2 Token trên SePay để đối soát tự động khi webhook chậm/mất>`

---

## 18. Hướng dẫn cấu hình Sandbox (Dev / QA)

1. **Chế độ Sandbox cục bộ (không cần tài khoản SePay):**
   - Đặt `PAYMENT_MOCK_ENABLED=true` trong `.env` local (hoặc biến môi trường chạy Backend).
   - Khởi động lại Backend `:8081` → Checkout sẽ bật tùy chọn **Chuyển khoản VietQR tự động (Sandbox kiểm thử)**.
   - Đặt 1 đơn test → hệ thống chuyển sang `/payment/{invoiceId}` và hiển thị khung mô phỏng **Đã thanh toán / Lệch số tiền / Thất bại / Hết hạn**.
   - Nhớ đặt lại `PAYMENT_MOCK_ENABLED=false` sau khi test xong!
2. **Chế độ SePay Sandbox API v2 (khi đã có tài khoản SePay):**
   - Đặt `SEPAY_API_BASE_URL=https://userapi-sandbox.sepay.vn/v2` và điền `SEPAY_API_TOKEN`.
   - Public backend bằng HTTPS tunnel (Cloudflare Tunnel / ngrok) để trỏ Webhook URL: `https://<tunnel>/api/payments/webhook/sepay`.
   - Chọn phương thức bảo mật **HMAC-SHA256** trên SePay Dashboard và copy Secret vào `SEPAY_WEBHOOK_SECRET`.

---

## 19. Hướng dẫn triển khai Production

1. Sao lưu database `ProductShop` trước khi triển khai.
2. Chạy (hoặc xác nhận `PaymentSchemaInitializer` đã chạy) script [migration_payment_v3.sql](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/migration_payment_v3.sql). (Rollback sẵn tại `rollback_payment_v3.sql`.)
3. Cấu hình domain **HTTPS** công khai và đảm bảo reverse proxy giữ nguyên raw request body khi forward `/api/payments/webhook/sepay`.
4. Thiết lập biến môi trường Production tách biệt hoàn toàn:
   - `PAYMENT_MOCK_ENABLED=false` (**bắt buộc**)
   - `SEPAY_ENABLED=true`
   - `SEPAY_API_BASE_URL=https://userapi.sepay.vn/v2`
   - `SEPAY_BANK_CODE`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`, `SEPAY_WEBHOOK_SECRET`, `SEPAY_API_TOKEN`
5. Cấu hình trên `my.sepay.vn` → **Webhooks**:
   - URL: `https://<your-api-domain>/api/payments/webhook/sepay`
   - Sự kiện: chỉ biến động **tiền vào** (`in`)
   - Xác thực: **HMAC-SHA256** (khuyến nghị)
   - Mẫu tiền tố mã đơn hàng: `SS` (khớp định dạng `SS0005901`).
6. Build & deploy Backend (`./mvnw clean package`) và Frontend (`npm run build`), sau đó chạy 1 giao dịch thật giá trị nhỏ (vd: `2.000đ`–`10.000đ`) để nghiệm thu end-to-end.

---

## 20. Checklist trước ngày Go-Live

- [ ] Đã backup full database `ProductShop`.
- [ ] `PAYMENT_MOCK_ENABLED=false` đã được xác nhận trên server Production (`POST /api/payments/*/sandbox-simulate` trả `403`).
- [ ] `SEPAY_WEBHOOK_SECRET` là chuỗi ngẫu nhiên mạnh, chỉ lưu ở env/secret manager.
- [ ] Reverse proxy HTTPS forward nguyên vẹn raw body và 2 header `X-SePay-Signature`, `X-SePay-Timestamp`.
- [ ] Đã test 1 giao dịch thật số tiền nhỏ qua app ngân hàng: QR hiển thị đúng → Webhook về trả `200` → Đơn tự chuyển `CONFIRMED` + `PAID` → Gửi email xác nhận thanh toán.
- [ ] Đã test gửi lặp 1 webhook đã xử lý → trả `200 DUPLICATE_IGNORED`, không cập nhật đúp.
- [ ] Đã phân quyền tài khoản vận hành (chỉ `ADMIN`/`MANAGER` được đối soát/hoàn tiền).
- [ ] Theo dõi log `LATE_PAYMENT_REVIEW` và `AMOUNT_MISMATCH` hằng ngày.
