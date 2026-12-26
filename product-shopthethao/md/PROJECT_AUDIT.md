# PROJECT_AUDIT.md — StyleStore VN

> Ngày lập: 2026-12-26 | Nhánh: `nhdinh` | Commit nền: `4dc1568`

## 1. Kiến trúc hệ thống thực tế
- **Backend (`product-shopthethao/ShopeTheThao_backend_stringboot`):**
  - Java 17, Spring Boot `3.5.16` (WAR), `jjwt 0.12.7`, port `8081`.
  - **218** file Java chính + **16** file kiểm thử JUnit (`102` test case sau đợt nâng cấp).
  - CSDL SQL Server (`ProductShop`), `spring.jpa.hibernate.ddl-auto=none`, khởi tạo bổ sung qua `*SchemaInitializer`.
  - Thanh toán: **SePay PG** (`SEPAY_PG`), **SePay Bank Webhook** (`SEPAY`), **COD**. MoMo đã được gỡ bỏ hoàn toàn (chỉ giữ nhãn hiển thị lịch sử đơn cũ `"Ví điện tử (ngừng hỗ trợ)"`).
- **Frontend (`product-shopthethao/ShopeTheThao_frontend_react`):**
  - React `18.3.1`, Vite `6.4.6`, React Router DOM `7.18.8`, Axios `1.23.0`, Tailwind CSS `3.4.19`, Radix UI (`shadcn/ui`, không còn `antd`), ApexCharts `4.7.0`, Framer Motion `11.18.2`.
  - **230** file trong `src/` (24 nhóm trang Admin, 11 trang User, lazy-loaded route splitting).
  - `<SecurityGate>` (Cloudflare Turnstile) đang tạm comment ở `App.jsx` theo chủ đích của chủ dự án (giữ nguyên).
- **Database (`product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/`):**
  - `SQLDUAN.sql` (đã đồng bộ **36 bảng**, 3 stored procedure, 3 trigger), `DULIEU.sql`, `DIA_GIOI_VN.sql`.
  - Migration & rollback: `migration_payment_v3.sql`, `rollback_payment_v3.sql`, `migration_security_upgrade_v2.sql`, `rollback_security_upgrade_v2.sql`.
- **Scripts & cấu hình gốc:** `start-fast.ps1`, `.gitignore`, `data/activity-log-retention.json`.

## 2. Những vấn đề đã khắc phục trong đợt này

### A. Backend (10 file)
- Khử trùng lặp `restoreInventoryAndVoucher` giữa `OrderCheckoutService.java` và `PaymentService.java` (giữ nguyên thứ tự khóa `Invoice -> Payment -> variantId ASC`).
- Đồng bộ thông tin cửa hàng (`STORE_HOTLINE`, `STORE_HOURS`, `STORE_ADDRESS`) giữa `EmailUtil.java` và `AiShoppingService.java` về `128 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh` / `08:00–21:00` / `1900 6868` (khớp FE).
- Sửa `ProductsAPI.updateProduct` cho phép xóa thương hiệu (`brand: null` hoặc `id <= 0`), lưu vết audit diff.
- Sửa `pageNo == 0` → `pageNo < 1` tại `StockReceiptsAPI`, `DetailedInvoicesAPI`, `VerificationsAPI`.
- Giới hạn `MAX_GET_ALL_LIMIT = 500` (sắp xếp `id DESC`) trên `/get/all` không có FE gọi ở `DetailedInvoicesAPI`, `VerificationsAPI`, `FeedbackAPI`.
- Vá 3 lỗi bảo mật `SEC-01`, `SEC-02`, `SEC-03` (chi tiết tại [SECURITY_REPORT.md](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/SECURITY_REPORT.md)).
- Thêm 3 test hồi quy vào `SecurityRemediationRegressionTest.java` (14 → 17 test).

### B. Database (5 file SQL)
- Bổ sung `dbo.Payments` (24 cột) và `dbo.Payment_Events` (13 cột) idempotent vào `SQLDUAN.sql` (34 → 36 bảng).
- Đồng bộ lệch kiểu dữ liệu: `RefreshToken.token_family` (`VARCHAR(64)` → `NVARCHAR(64)`), `UserHistory.actor_role_level` (`TINYINT` → `INT`).
- Đồng bộ các index v2 còn thiếu vào `SQLDUAN.sql` và bổ sung 4 index tối ưu Admin (`IX_Payments_Status_Created`, `IX_Payments_CreatedAt`, `IX_UserHistory_HistoryDate`, `IX_Invoices_User_Voucher`).
- Sửa lỗi múi giờ trong `usp_PlaceOrder`: thay `SYSUTCDATETIME()` bằng `@now_vn` (UTC+7, khớp `VoucherAPI.nowVn()`).
- Bổ sung `SET ANSI_NULLS ON; SET QUOTED_IDENTIFIER ON; GO` cho `migration_security_upgrade_v2.sql` (tránh lỗi SQL Server `1934` với filtered index).
- Bổ sung chốt chặn chống xóa nhầm dữ liệu trong `rollback_payment_v3.sql` và `rollback_security_upgrade_v2.sql`.

### C. Frontend & Tài nguyên (12 file)
- Sửa lỗi **crash `TypeError`** tại `src/pages/Admin/Detailed_Invoices/index.jsx:391` (`ADMIN_ROUTES.ORDERS.INVOICES` → `ADMIN_ROUTES.INVOICES.LIST`).
- Việt hóa toàn bộ nhãn nhà cung cấp & dòng sự kiện thanh toán trong `src/constants/orderStatus.js`, `AdminPaymentPanel.jsx`, `pages/User/Payment/index.jsx` + nhãn lịch sử chỉ hiển thị cho đơn cũ có `MOMO`.
- Bổ sung `lockScroll()`/`unlockScroll()` (và hủy `requestAnimationFrame`) cho bảng lệnh Ctrl+K ở `Admin/Header/index.jsx`.
- Khắc phục rò rỉ timer `setTimeout(..., 0)` không được hủy khi unsubscribe ở `userHistorySSE.js` (cả kênh auth & admin).
- Xác định gốc rễ lỗi 404 `3fe3f07e-7a9d-4b32-8f92-ba83b8c5f218.png` nằm ở `DULIEU.sql:456` (`Hero_Slides` #4 `mobile_image_url`); thêm `onerror` fallback trong `HeroSlideshow.jsx` để ngừng retry.
- Gỡ bỏ Google Font thừa `Barlow Condensed` khỏi `index.html` (0 tham chiếu trong `src/`).
- Xóa 2 export shadcn không dùng: `CardDescription`, `CardFooter`.
- Nén an toàn `public/logo.png` (`549,630 B` → `30,952 B`, **-94.4%**) và thay `public/favicon.ico` giả PNG bằng ICO 4 kích thước chuẩn (`283,497 B` → `11,812 B`, **-95.8%**).

### D. DevOps (2 file)
- `start-fast.ps1`: tự động fallback sang `.\mvnw.cmd` khi không có `mvn` toàn cục (tương thích PowerShell 5.1), thêm `try/finally` và kiểm tra `$LASTEXITCODE`.
- `product-shopthethao/ShopeTheThao_backend_stringboot/.env.example`: bổ sung `FORWARD_HEADERS_STRATEGY=none` (giữ `PAYMENT_MOCK_ENABLED=false`).
- Xác minh `pom.xml` (`spring-boot-starter-actuator` giữ lại vì `WebSecurityConfig` đã khóa `ADMIN`), `package.json` (**0** runtime/dev dependency thừa), `vite.config.js` (header bảo mật dev/preview đầy đủ).

## 3. Các hạng mục tồn đọng (ngoài phạm vi tối giản đợt này)
1. `LockReasonsAPI.java:72` vẫn dùng `pageNo.get() == 0` thay vì `< 1`.
2. `src/main/resources/db/DULIEU.sql:456` còn trỏ `3fe3f07e-7a9d-4b32-8f92-ba83b8c5f218.png` (FE đã chặn lỗi lặp).
3. `public/manifest.json` còn ghi kích thước `512x512 192x192 64x64` cho `logo.png` (hiện `256×237`).
4. `AccountRoleAPI.java` & `ReceiptProductAPI.java`: 0 FE gọi nhưng vẫn đăng ký ở `WebSecurityConfig` & `AuditLoggingInterceptor` (chờ chủ dự án quyết định xóa đồng bộ).
5. `AccountServiceDTO.java`: đang được dùng thực tế (`@Service`), chỉ đặt lệch thư mục `dto/`.
6. `data/activity-log-retention.json` tồn tại ở cả root repo và root backend (phụ thuộc CWD khi khởi chạy).
7. `README.md` còn thông tin cũ (`jjwt 0.11.5` thay vì `0.12.7`).
8. `server.port=8081` cứng trong `application.properties`; `bezkoder.app.jwtRefreshExpirationMs` mặc định `3600000` (1h) trái comment `7 days`; `spring.jpa.open-in-view=true`.
9. Chưa có test tự động cho Frontend (`package.json` chỉ có `dev`/`build`/`preview`).
