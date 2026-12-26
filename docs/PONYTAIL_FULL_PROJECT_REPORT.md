# PONYTAIL FULL PROJECT REPORT — StyleStore VN

> **Ngày thực hiện:** `2026-12-26` (GMT+7)  
> **Nhánh Git:** `nhdinh` (trên nền commit `f521236`)  
> **Chế độ áp dụng:** `/ponytail` (*full*, default — thay đổi nhỏ nhất nhưng hoàn chỉnh: đúng, an toàn, chịu tải thật, có kiểm thử, nhanh, gọn) kết hợp quy trình kiểm toán `/ponytail-audit` trên toàn bộ dự án.

---

## 1. Executive Summary

Dự án **StyleStore VN** (Spring Boot `3.5.16` + SQL Server + React `18.3.1` / Vite `6.4.6`) đã được rà soát toàn diện trên Backend, Frontend, Database schema và kiểm thử thực tế qua **JUnit**, **Vite production build**, **REST API live** và **trình duyệt (`/browser`) trên cả Desktop (`1440×900`) và Mobile (`390×844`)**.

Thay vì viết lại kiến trúc hay thêm thư viện mới, đợt thực thi `/ponytail` tập trung xử lý trực tiếp các lỗi nghiêm trọng nhất với diff tối giản (**net `-11` dòng code** trên 41 file chỉnh sửa: `+492 / -503`, kèm 1 file hằng số dùng chung `orderStatus.js` và xóa `864 kB` ảnh tĩnh chết):

- **Ngăn chặn 3 lỗi hỏng luồng & deadlock ở Backend:**
  1. Lỗi **self-deadlock SQL Server** khi người dùng nhập sai OTP (`/verify-account`, `/login-otp/verify`, `/reset-password`).
  2. Lỗi **tự đăng xuất ngay lập tức (`401 TOKEN_REVOKED`)** sau khi đổi mật khẩu do cache L1 của Hibernate giữ `token_version` cũ.
  3. Lỗi **deadlock khóa ngược thứ tự (`Invoices` ↔ `Payments`)** giữa luồng hủy đơn hàng và luồng webhook/đối soát/hết hạn thanh toán.
- **Ngăn chặn nghẽn tồn kho, sai dữ liệu doanh thu & lỗ hổng cấu hình:**
  - Sửa truy vấn hết hạn thanh toán `findOverdueOnlinePayments` bị 30 giao dịch `PROCESSING` khóa chết vĩnh viễn.
  - Khóa mặc định `server.forward-headers-strategy=none` ngăn giả mạo `X-Forwarded-For` vượt rate limit và làm bẩn `UserHistory`.
  - Sửa `GlobalExceptionHandler` trả đúng `404` / `405` / `400` thay vì `500` với đường dẫn/method/payload sai.
  - Sửa `ProductEmailService` khỏi lỗi `LazyInitializationException` khi gửi thông báo sản phẩm mới bất đồng bộ.
  - Sửa `InvoiceDAO` để bộ lọc sắp xếp `OLDEST` ("Cũ nhất") trên Admin Orders hoạt động đúng.
  - Đưa `AuditLogBuilder` trong `PaymentService` chạy sau khi commit (`afterCommit`) để lỗi ghi nhật ký không thể rollback thanh toán đã nhận tiền.
  - Xóa N+1 query (`invoiceDAO.findById` lặp trong vòng lặp) ở `PaymentService.listAdminPayments` bằng 1 lệnh batch `findAllById`.
- **Sửa lỗi vận hành & tối giản Frontend:**
  - Bổ sung hộp xác nhận `<Popconfirm>` cho nút **Đánh dấu hoàn tiền** trên `AdminPaymentPanel` (chống bấm nhầm 1 click).
  - Bỏ cắt ngầm `50/100` đơn ở Admin Dashboard & Charts (dùng `fetchAllInvoicePages`) và bổ sung đủ 6 trạng thái (`CONFIRMED`, `RETURNED`) vào biểu đồ trạng thái.
  - Gỡ lời gọi tải toàn bộ bảng `/api/detailedInvoices/get/all` ở trang Chi tiết hóa đơn Admin.
  - Ngừng gọi lại `/api/announcements/active` và tái tạo `BroadcastChannel` ở mỗi lần chuyển route trên Storefront.
  - Sửa chức năng **Mua lại (`Reorder`)** giữ đúng `variantId`/`colorId` và báo đúng số sản phẩm còn hàng.
  - Hợp nhất các bản đồ nhãn trạng thái/phương thức thanh toán trùng lặp ở 7 file vào một nguồn duy nhất [orderStatus.js](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/product-shopthethao/ShopeTheThao_frontend_react/src/constants/orderStatus.js).
  - Xóa dead code (`ProductService.java`, `TokenRefreshRequest.java`, `safeParseJSON`, `VALID_COUPONS`, `colWidthClass`, `generateUniqueId`) và `864 kB` ảnh không dùng trong `public/images/`.

---

## 2. Original Project Architecture

| Thành phần | Công nghệ & Phiên bản hiện tại | Vai trò |
|---|---|---|
| **Backend** | Java `17`, Spring Boot `3.5.16` (`war`), Spring Security, Spring Data JPA (`hibernate.ddl-auto=none`), JJWT `0.12.7`, HikariCP | REST API, JWT + HttpOnly Refresh Token Rotation, Google OAuth2, Email OTP, Turnstile, SePay / SePay PG thanh toán, SSE audit logs, Gemini AI chat (`:8081`). |
| **Frontend** | React `18.3.1`, Vite `6.4.6`, React Router DOM `7.18.8`, Axios `1.23.0`, Tailwind CSS `3.4.19`, Radix UI (shadcn/ui), ApexCharts `4.7.0`, Framer Motion `11.18.2` | Storefront khách hàng & Admin Portal phân quyền RBAC 4 vai trò (`ADMIN`, `MANAGER`, `STAFF`, `USER`) (`:3000`). |
| **Database** | Microsoft SQL Server (`ProductShop`) | `SQLDUAN.sql`, `DULIEU.sql`, `DIA_GIOI_VN.sql`, `migration_security_upgrade_v2.sql`, `migration_payment_v3.sql` cùng các `*SchemaInitializer` khởi động tự đồng bộ. |

---

## 3. Scope of Execution

Đã quét và kiểm toán toàn bộ các nhóm module trong repository:
- **Backend (`ShopeTheThao_backend_stringboot`):** `auth/` (JWT, RefreshToken, OAuth2, OTP, RateLimit, Turnstile, `GlobalExceptionHandler`), `modules/payments/`, `modules/invoices/`, `modules/products/`, `modules/account/`, `modules/accountStaff/`, `modules/stock_receipts/`, `modules/trash/`, `modules/vouchers/`, `modules/userHistory/`, `modules/ai/`, `service/`, `application.properties`, `pom.xml`.
- **Frontend (`ShopeTheThao_frontend_react`):** `App.jsx`, `constants/`, `context/ShopContext.jsx`, `api/`, `hooks/`, `utils/networkStatus.js`, `components/ui/` (kể cả `shadcn/layout-feedback.jsx`, `ProductImage.jsx`), `components/Admin/Invoices/`, `components/User/` (`HolidayAnnouncementModal`, `AiShoppingAssistant`), `pages/Admin/` (`Home`, `Charts`, `Invoices`, `Detailed_Invoices`), `pages/User/` (`Checkout`, `Payment`, `Ordershistory`, `Checkorders`), `public/images/`, `package.json`, `vite.config.js`.
- **Database:** `SQLDUAN.sql`, `migration_security_upgrade_v2.sql`, `migration_payment_v3.sql`, `PaymentSchemaInitializer.java`. *(Không chạy migration phá hủy dữ liệu; giữ nguyên toàn bộ dữ liệu hiện có trong `ProductShop`.)*

---

## 4. Files and Modules Modified

### 4.1. File tạo mới (2 file)
| File | Mục đích |
|---|---|
| `product-shopthethao/ShopeTheThao_frontend_react/src/constants/orderStatus.js` | Nguồn duy nhất cho `PAYMENT_METHOD_LABELS`, `ORDER_STATUS_META`, `PAYMENT_STATUS_META`, `isCodMethod`, `getPaymentMethodLabel`, `getPaymentStatusMeta`, `parseInvoiceNumericId`, `fetchAllInvoicePages`. |
| `docs/PONYTAIL_FULL_PROJECT_REPORT.md` | Báo cáo bàn giao toàn dự án này. |

### 4.2. File đã xóa (4 file dead code & dead assets)
| File | Lý do xóa |
|---|---|
| `product-shopthethao/ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/service/ProductService.java` | Wrapper 19 dòng thừa chỉ chuyển tiếp 1 hàm tới `productsDAO.findProductDetailsById`; đã gọi trực tiếp trong `ProductsAPI.java`. |
| `product-shopthethao/ShopeTheThao_backend_stringboot/src/main/java/com/shopethethao/auth/security/token/TokenRefreshRequest.java` | DTO chết có `0` tham chiếu trên toàn bộ codebase. |
| `product-shopthethao/ShopeTheThao_frontend_react/public/images/bento-runner.jpg` | Ảnh tĩnh `411.7 kB` không còn tham chiếu ở bất kỳ file nào. |
| `product-shopthethao/ShopeTheThao_frontend_react/public/images/trionn-prism.jpg` | Ảnh tĩnh `452.2 kB` không còn tham chiếu ở bất kỳ file nào. |

### 4.3. File đã chỉnh sửa — Backend (18 file)
| File | Tóm tắt thay đổi |
|---|---|
| `src/main/java/com/shopethethao/auth/controllers/AuthController.java` | Bỏ `incrementOtpAttemptInNewTx` (`REQUIRES_NEW` gây self-deadlock trên dòng đang khóa `PESSIMISTIC_WRITE`), cập nhật trực tiếp `attemptCount` trong transaction hiện hành. |
| `src/main/java/com/shopethethao/modules/account/AccountDAO.java` | Thêm `flushAutomatically = true, clearAutomatically = true` trên `@Modifying` `incrementTokenVersion` để tránh L1 cache giữ version cũ sau đổi mật khẩu. |
| `src/main/java/com/shopethethao/auth/otp/util/GlobalExceptionHandler.java` | Bổ sung handler trả `404` (`NoResourceFoundException`), `405` (`HttpRequestMethodNotSupportedException`), `400` (`HttpMessageNotReadableException`, `MethodArgumentTypeMismatchException`, `MissingServletRequestParameterException`) thay vì rơi vào `500`. |
| `src/main/java/com/shopethethao/auth/security/WebSecurityConfig.java` | Nâng `new DaoAuthenticationProvider(userDetailsService)` loại bỏ cảnh báo deprecated Spring Security 6.5 (`0` javac warning). |
| `src/main/resources/application.properties` | Chuyển `server.forward-headers-strategy=${FORWARD_HEADERS_STRATEGY:none}` mặc định an toàn. |
| `src/main/java/com/shopethethao/modules/payments/PaymentDAO.java` | Đổi `findOverdueOnlinePayments` sang `p.status = 'PENDING'` để tránh 30 giao dịch `PROCESSING` làm nghẽn job hết hạn vĩnh viễn. |
| `src/main/java/com/shopethethao/modules/payments/PaymentService.java` | Thống nhất thứ tự khóa dòng `Invoice -> Payment` trên mọi path; chạy `AuditLogBuilder.logSafely` qua `runAfterCommit`; thay N+1 `invoiceDAO.findById` trong `listAdminPayments` bằng batch `invoiceDAO.findAllById`. |
| `src/main/java/com/shopethethao/modules/payments/SePayPaymentProvider.java` | Cập nhật javadoc chính xác danh sách ngân hàng SePay (không còn ghi nhầm Techcombank). |
| `src/main/java/com/shopethethao/modules/invoices/InvoiceDAO.java` | Gỡ `ORDER BY i.orderDate DESC` cứng khỏi `findByStatus` / `findByStatusIn` để `Pageable` Sort (`OLDEST` / `NEWEST`) có hiệu lực thực sự. |
| `src/main/java/com/shopethethao/modules/products/services/ProductEmailService.java` | Render nội dung email và đọc danh sách email trong transaction `readOnly` ngắn, giải phóng kết nối DB trước khi gửi SMTP bất đồng bộ (sửa `LazyInitializationException`). |
| `src/main/java/com/shopethethao/auth/otp/util/EmailUtil.java` | Mở `createNewProductEmailContent` và thêm `sendRenderedNewProductEmail` phục vụ `ProductEmailService`. |
| `src/main/java/com/shopethethao/service/OrderCheckoutService.java` | Ưu tiên ảnh sản phẩm khớp đúng `color.id` của biến thể khách đã mua trong `mapInvoiceToDetailDTO` và lọc bỏ URL rỗng. |
| `src/main/java/com/shopethethao/modules/products/ProductsAPI.java` | Gọi trực tiếp `productsDAO.findProductDetailsById(productId)` thay cho wrapper `ProductService`. |
| `src/main/java/com/shopethethao/modules/trash/TrashAPI.java` | Gỡ lệnh `catalogCacheService.evict()` đặt sai vị trí trong nhánh chặn xóa tài khoản; ghi log lỗi với SLF4J ở `listTrash`/`restoreItem`/`permanentDeleteItem` và ngừng lộ `e.getMessage()` trong response `500`. |
| `src/main/java/com/shopethethao/modules/accountStaff/AccountStaffAPI.java` | Sửa logger từ `AccountAPI.class` thành `AccountStaffAPI.class`, ghi log và ngừng lộ `e.getMessage()` ra response `500`. |
| `src/main/java/com/shopethethao/modules/stock_receipts/StockReceiptsAPI.java` | Ngừng lộ `e.getMessage()` ra response `500` khi xóa phiếu nhập kho lỗi. |
| `src/main/java/com/shopethethao/service/UploadImageController.java` | Xóa import `java.net.MalformedURLException` không dùng. |
| `src/test/java/com/shopethethao/modules/payments/PaymentModuleTest.java` | Cập nhật stub khớp thứ tự khóa `Invoice -> Payment` và bổ sung test hồi quy `ponytailRegressions_overdueQueryExcludesProcessing_andAdminListBatchesInvoices`. |

### 4.4. File đã chỉnh sửa — Frontend (19 file)
| File | Tóm tắt thay đổi |
|---|---|
| `src/components/Admin/Invoices/AdminPaymentPanel.jsx` | Bọc nút **Đánh dấu hoàn tiền** trong `<Popconfirm>`; dùng chung `getPaymentMethodLabel` & `PAYMENT_STATUS_META`. |
| `src/components/Admin/Invoices/PrintInvoiceModal.jsx` | Dùng chung `ORDER_STATUS_META`, `PAYMENT_STATUS_META`, `getPaymentMethodLabel` (không còn in raw enum). |
| `src/pages/Admin/Home/index.jsx` | Thay cố định `limit=50` bằng `fetchAllInvoicePages` (tối đa 1.000 đơn/nhóm) để KPI doanh thu không bị cắt sớm. |
| `src/pages/Admin/Charts/charts.jsx` | Dùng `fetchAllInvoicePages`, loại `RETURNED` khỏi doanh thu, hiển thị đủ 6 trạng thái (`PENDING`, `CONFIRMED`, `SHIPPING`, `DELIVERED`, `CANCELLED`, `RETURNED`). |
| `src/pages/Admin/Invoices/index.jsx` | Dùng chung `orderStatus.js` và `formatVND`, thay raw `<Image>` + `generateUniqueId` bằng `<ProductImage>` + key ổn định, xóa debug `console.error`, chuẩn hóa nhãn thanh toán cả Desktop/Mobile/Modal. |
| `src/pages/Admin/Detailed_Invoices/index.jsx` | Gỡ lời gọi `/api/detailedInvoices/get/all` tải toàn bảng; dùng chung `ORDER_STATUS_META` (thêm `CONFIRMED`, `RETURNED`), `getPaymentMethodLabel`, `formatVND` và `<ProductImage>` trên cả bảng Desktop và `<AdminMobileList>`. |
| `src/api/Admin/invoices/InvoicesApi.js` | Ngừng nuốt lỗi API thành mảng rỗng / `null` và xóa `console.error` thừa. |
| `src/components/User/HolidayAnnouncementModal.jsx` | Gỡ `location.pathname` khỏi effect fetch/BroadcastChannel để ngừng gọi lại `/api/announcements/active` mỗi lần đổi trang. |
| `src/pages/User/Ordershistory/index.jsx` | Sửa `handleReorder` truyền `variantId`/`colorId` và đếm số SP thêm thành công thật; dùng `parseInvoiceNumericId`, `getPaymentStatusMeta`, `fallbackSrcs`. |
| `src/pages/User/Checkorders/index.jsx` | Sửa `handleReorder`, dùng chung `orderStatus.js` và `fallbackSrcs` cho `<ProductImage>`. |
| `src/pages/User/Payment/index.jsx` | Dùng `getPaymentMethodLabel` chung; sửa countdown `useEffect` chỉ phụ thuộc cờ boolean `isCountingDown` tránh tạo lại interval mỗi giây. |
| `src/hooks/useCountdown.js` | Sửa dependency `[seconds]` thành `[seconds > 0]` tránh recreate interval mỗi giây. |
| `src/utils/networkStatus.js` | Không phát sự kiện re-render toàn bộ subscribers trên mỗi request `200 OK` khi hệ thống đang online ổn định. |
| `src/components/ui/shadcn/layout-feedback.jsx` | Xóa helper thừa `colWidthClass` (và `void colWidthClass`); sửa rò rỉ URL trong `Image.PreviewGroup` bằng ref-count cleanup và tách `setActiveIdx` khỏi state updater. |
| `src/components/User/AiShoppingAssistant/index.jsx` | Dùng `lockScroll()` / `unlockScroll()` ref-counted thay vì ghi đè `document.body.style.overflow` trực tiếp. |
| `src/components/ui/ProductImage.jsx` | Chặn các URL scheme `data:` tùy ý (chỉ cho phép `PRODUCT_PLACEHOLDER_SVG` và `blob:`). |
| `src/App.jsx` | Lưu và dọn sạch `resetTimerId` trong cleanup của `SessionExpiryWatcher`. |
| `src/api/Admin/Auth/auth.js` | Xóa helper chết `safeParseJSON`. |
| `src/context/ShopContext.jsx` | Xóa hằng số rỗng chết `VALID_COUPONS`. |

---

## 5. Changes Implemented (Chi tiết kỹ thuật theo nhóm)

1. **Correctness & Concurrency (Chống lỗi & Deadlock):**
   - `AuthController.validateAndConsumeOtp`: bỏ transaction `REQUIRES_NEW` lồng bên trong dòng đang giữ khóa `PESSIMISTIC_WRITE` (`Verification`). Khi sai OTP, cập nhật `latest.setAttemptCount(nextAttempts); verificationDAO.save(latest);` và trả HTTP `400`/`429` nên transaction commit bình thường mà không deadlock.
   - `AccountDAO.incrementTokenVersion`: thêm `flushAutomatically = true, clearAutomatically = true` để `accountDAO.findByIdWithRoles(...)` trong `AuthController.changePassword` luôn nạp `tokenVersion` đã tăng từ DB.
   - `PaymentService`: chuẩn hóa toàn bộ các nhánh (`cancelPaymentByCode`, `processVerifiedWebhookTx`, `simulateSandbox`, `reconcilePayment`, `markRefunded`, `expireOverduePayments`) khóa `Invoice` trước rồi mới khóa `Payment` — đồng nhất 100% với `OrderCheckoutService.updateInvoiceStatus`.
   - `PaymentDAO.findOverdueOnlinePayments`: lọc duy nhất `p.status = 'PENDING'` thay vì `IN ('PENDING', 'PROCESSING')`.
   - `PaymentService`: bọc `AuditLogBuilder.logSafely(...)` trong `runAfterCommit(...)` để tránh lỗi DB của bảng log làm rollback giao dịch thanh toán đã xác nhận.
2. **Data Accuracy & UX Safety:**
   - `AdminPaymentPanel`: yêu cầu xác nhận 2 bước qua `<Popconfirm>` trước khi đánh dấu hoàn tiền.
   - `Admin/Home` & `Admin/Charts`: dùng `fetchAllInvoicePages` thay vì chỉ lấy 50/100 đơn đầu, bổ sung `CONFIRMED` & `RETURNED` vào biểu đồ tỷ trọng trạng thái và loại `RETURNED` khỏi doanh thu.
   - `Ordershistory` & `Checkorders`: truyền đủ `variantId` + `colorId` khi Mua lại, kiểm tra giá trị trả về của `addToCart`, thông báo cảnh báo nếu mọi sản phẩm đều hết hàng.
   - `OrderCheckoutService.mapInvoiceToDetailDTO`: sắp ảnh đúng màu biến thể khách đặt lên đầu + truyền `fallbackSrcs` ở Frontend.
3. **Lean & Maintainability:**
   - Tạo `src/constants/orderStatus.js` loại bỏ 7 bản sao trùng lặp.
   - Xóa 2 file Java chết (`ProductService`, `TokenRefreshRequest`), 3 helper/constant JS chết (`safeParseJSON`, `VALID_COUPONS`, `colWidthClass`), `generateUniqueId` không ổn định và `864 kB` ảnh không dùng.

---

## 6. Dependencies Changed

- **Backend (`pom.xml`):** `0` dependency thêm/xóa (giữ lại `spring-boot-starter-actuator` ở bản này vì đã khóa cứng `hasRole("ADMIN")` tại `WebSecurityConfig` và có thể cần cho healthcheck triển khai Production; xem Mục 10/11).
- **Frontend (`package.json`):** `0` dependency thêm/xóa (toàn bộ 24 dependencies và 6 devDependencies trong `package.json` đều đã xác minh có sử dụng thực tế; không còn `antd` trong `package.json`).

---

## 7. Security Improvements

- **Chống giả mạo IP / Bypass Rate Limit:** `server.forward-headers-strategy` chuyển mặc định sang `none` (`FORWARD_HEADERS_STRATEGY` chỉ bật `framework` khi đứng sau reverse proxy tin cậy có ghi đè `X-Forwarded-For`).
- **Chống lộ lỗi nội bộ (`500` & `e.getMessage()`):** `GlobalExceptionHandler` xử lý chuẩn `404`/`405`/`400`; `TrashAPI`, `AccountStaffAPI`, `StockReceiptsAPI` không còn nối `e.getMessage()` vào phản hồi HTTP 500.
- **Bảo toàn xác thực khi đổi mật khẩu & nhập sai OTP:** `token_version` đồng bộ đúng sau `changePassword`; bộ đếm sai OTP không còn treo/500 ở lần sai đầu tiên.
- **Đồng nhất chính sách URL ảnh:** `ProductImage` chỉ cho phép `blob:` và `PRODUCT_PLACEHOLDER_SVG`, chặn các chuỗi `data:` tùy ý từ nguồn dữ liệu ngoài.
- **Chống thao tác nhầm tài chính:** Nút hoàn tiền Admin bắt buộc xác nhận qua `<Popconfirm>`.

---

## 8. Performance Improvements

- **Loại bỏ N+1 query trong `PaymentService.listAdminPayments`:** giảm từ tối đa `5.001` câu SQL (`1` query list + `N` `findById`) xuống còn **`2` câu SQL** (`1` query list + `1` batch `invoiceDAO.findAllById`).
- **Loại bỏ full-table scan trên Frontend Admin:** Trang `/admin/orders/details` không còn gọi `/api/detailedInvoices/get/all` ở mỗi lần mount/refresh; chỉ gọi endpoint phân trang `/api/detailedInvoices?page=1&limit=10...`.
- **Giảm request thừa khi duyệt Storefront:** `HolidayAnnouncementModal` chỉ gọi `/api/announcements/active` đúng **1 lần** khi vào storefront thay vì gọi lại ở mọi lần chuyển trang, đồng thời ngừng đóng/mở `BroadcastChannel` liên tục.
- **Giảm re-render thừa & rò rỉ bộ nhớ Frontend:** `networkStatus.reportSuccess` không kích hoạt re-render toàn bộ thanh trạng thái trên mỗi `200 OK`; `useCountdown` & `Payment` không recreate `setInterval` mỗi giây; `Image.PreviewGroup` giải phóng URL theo reference count khi unmount.
- **Giảm dung lượng đóng gói & giải phóng kết nối DB:** Xóa `864 kB` ảnh chết khỏi `public/images/`; `ProductEmailService` không giữ DB connection trong lúc ngủ/retry SMTP.

---

## 9. Build & Test Results

| Hạng mục kiểm thử | Lệnh / Công cụ | Kết quả | Chi tiết xác minh |
|---|---|---|---|
| **Backend Compile** | `.\mvnw.cmd test` (`javac release 17`) | **PASS** | `218` source files + `16` test files, **`0` lỗi, `0` cảnh báo deprecation**. |
| **Backend Unit & Regression Tests** | `.\mvnw.cmd test` (JUnit 5 + Mockito) | **PASS (`99/99`)** | `Tests run: 99, Failures: 0, Errors: 0, Skipped: 0` (`PaymentModuleTest`: **21/21 PASS**). |
| **Frontend Production Build** | `npm run build` (Vite `6.4.6`) | **PASS** | `2329` modules, **`0` lỗi**, hoàn tất trong `15.68s` (`Payment`: `5.97 kB` gzip; `Invoices`: `39.51 kB`; `Detailed_Invoices`: `12.95 kB`). |
| **Live REST API & Server Logs** | PowerShell `Invoke-WebRequest` + `task-15714.log` (`:8081`) | **PASS** | `GET /api/payments/config` → `200`; `POST /api/payments/webhook/momo/ipn` (đã xóa) → **`404`** (trước đây `500`); unsigned webhooks → `401`; `0` unhandled server stack trace trong log. |
| **Database Schema Init** | Startup Spring Boot (`:8081`) | **PASS** | Xác minh `dbo.Payments`, `dbo.Payment_Events`, `dbo.Motion_Showcase_Items`, `dbo.Hero_Slides`, `dbo.Site_Announcements` nguyên vẹn, `0` lỗi SQL. |
| **Browser E2E — Storefront** | `/browser` (`1440×900` & `390×844`) | **PASS** | `/` → `/products` → `/product/184` → `/` chỉ gọi `/api/announcements/active` đúng **1 lần** (`0` console errors); Order `#63` modal tải đủ ảnh; `/checkout` tự chọn sẵn `Ngân hàng / VietQR`; Mobile AI Chat khóa/mở scroll sạch sẽ, `0px` tràn ngang. |
| **Browser E2E — Admin Portal** | `/browser` (`1440×900` & `390×844`) | **PASS** | `/admin` (KPI & charts), `/admin/analytics` (đủ 6 nhãn trạng thái gồm `Đã xác nhận`, `Hoàn trả`), `/admin/orders` (`Mới nhất` `#INV-00070` ↔ `Cũ nhất` `#INV-00060`, Order `#63` modal + `<Popconfirm>` hoàn tiền không bắn request khi bấm Hủy), `/admin/orders/details` cả **Desktop & Mobile** (`0` lỗi console, không gọi `/get/all`, nhãn thanh toán tiếng Việt sạch sẽ). |

> **Giá trị của kiểm thử `/browser`:** Trong quá trình chạy E2E thực tế, `/browser` đã bắt ngay **2 lỗi runtime** mà bundler tĩnh không báo (`void colWidthClass` trong `layout-feedback.jsx` và `getUploadImageUrl` trong `<AdminMobileList>` của `Detailed_Invoices/index.jsx`). Cả 2 đều đã được sửa dứt điểm, build lại và kiểm chứng **PASS** trên trình duyệt.

---

## 10. Remaining Issues (Đã ghi nhận, chủ động giữ ngoài phạm vi đợt này)

Theo đúng nguyên tắc `/ponytail` (*không viết lại hệ thống lớn khi chưa cần thiết, không tự ý đụng schema/data sản xuất*):

1. **Phân trang hoàn toàn bằng SQL cho các bảng Admin rất lớn:** `PaymentService.listAdminPayments` (cap `5.000`), `InvoiceAPI` filter path (cap `50.000`), `LockReasonsAPI` (cap `10.000`), `AccountAPI` / `AccountStaffAPI`, `UserHistoryService.getUnreadCounts` và `fetchAllInvoicePages` (cap `1.000`/nhóm) hiện xử lý mượt ở quy mô vài nghìn đơn hàng, nhưng nên chuyển sang SQL `COUNT`/`SUM` và `WHERE` phân trang khi vượt `>10.000` đơn.
2. **Đồng bộ schema cơ sở `SQLDUAN.sql` & múi giờ:** `SQLDUAN.sql` chưa gộp bảng `dbo.Payments` / `dbo.Payment_Events` (đang tạo qua `migration_payment_v3.sql` + `PaymentSchemaInitializer`) và có sai lệch kiểu cột nhỏ với `migration_security_upgrade_v2.sql` (`VARCHAR` vs `NVARCHAR` cho `token_family`, `TINYINT` vs `INT` cho `actor_role_level`); ngoài ra `usp_PlaceOrder` dùng `SYSUTCDATETIME()` còn `VoucherAPI` dùng `Asia/Ho_Chi_Minh`.
3. **Tái cấu trúc code trùng lặp lớn (rủi ro cao hơn lợi ích ngắn hạn):**
   - ~400 dòng gần giống nhau giữa `AccountAPI` và `AccountStaffAPI`, cùng helper `restoreInventoryAndVoucher` ở `OrderCheckoutService` vs `PaymentService`.
   - `SecurityGate.jsx` (587 dòng đang được comment tạm trong `App.jsx` theo yêu cầu tạm tắt Turnstile trước đó của chủ dự án — giữ nguyên để dễ bật lại).
4. **Tối ưu ảnh static còn lại:** `public/logo.png` (`550 kB`, có `preload` ở `index.html`) và `public/favicon.ico` (`283 kB`) nên nén xuống `<40 kB`; ảnh banner `/api/upload/3fe3f07e-7a9d-4b32-8f92-ba83b8c5f218.png` đang trả `404` trên trang `/login` (do dữ liệu DB trỏ tới tệp ảnh đã xóa trên ổ đĩa).
5. **Trùng lặp thông tin cửa hàng & thư viện tùy chọn:** Địa chỉ/giờ làm việc trong `EmailUtil` (`Nha Trang`, `08:00–22:00`) khác `AiShoppingService` (`TP.HCM`, `08:00–21:00`); `spring-boot-starter-actuator` và 2 endpoint chưa dùng (`AccountRoleAPI`, `ReceiptProductAPI`) được giữ lại để chủ dự án quyết định trước khi cắt.

---

## 11. Risks and Recommendations

1. **Triển khai sau Reverse Proxy (Nginx / Cloudflare):** Vì `server.forward-headers-strategy` nay mặc định là `none` để chống giả mạo IP, khi đưa lên server thật phía sau proxy đáng tin cậy hãy đặt biến môi trường `FORWARD_HEADERS_STRATEGY=framework` và cấu hình proxy ghi đè `X-Forwarded-For`.
2. **Chế độ thanh toán local:** Server `:8081` hiện đang bật tạm biến môi trường tiến trình `PAYMENT_MOCK_ENABLED=true` phục vụ kiểm thử; trong `application.properties` và `.env.example` vẫn là `false`. Tuyệt đối giữ `PAYMENT_MOCK_ENABLED=false` trên Production.
3. **Hành vi `AccountDAO.incrementTokenVersion` (`clearAutomatically = true`):** Bất kỳ hàm mới nào gọi `incrementTokenVersion` sau này cần lưu ý Hibernate sẽ clear L1 cache ngay sau lệnh update (tất cả caller hiện tại trong `AuthController`, `RefreshTokenService`, `SessionRevocationService` đã kiểm tra đều tương thích an toàn).
4. **Khuyến nghị bước tiếp theo:** Nén `public/logo.png` & `public/favicon.ico`, thay ảnh bị `404` trên `/login`, đồng bộ địa chỉ shop giữa `EmailUtil` và `AiShoppingService`, và hoàn thiện cấu hình `SEPAY_PG` / `SEPAY` thật theo [HUONG_DAN_CAI_DAT_THANH_TOAN.md](file:///c:/Users/HOANG%20DINH/Desktop/StyleStore/HUONG_DAN_CAI_DAT_THANH_TOAN.md).

---

## 12. Rollback Instructions

Toàn bộ thay đổi hiện nằm trong working tree nhánh `nhdinh` (chưa commit, không sửa dữ liệu DB):

- **Rollback toàn bộ đợt `/ponytail` về commit trước (`f521236`):**
  ```powershell
  git checkout -- .
  Remove-Item -Force "product-shopthethao\ShopeTheThao_frontend_react\src\constants\orderStatus.js" -ErrorAction SilentlyContinue
  Remove-Item -Force "docs\PONYTAIL_FULL_PROJECT_REPORT.md" -ErrorAction SilentlyContinue
  ```
- **Rollback từng file riêng lẻ (ví dụ chỉ hoàn tác `application.properties`):**
  ```powershell
  git checkout -- product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/application.properties
  ```
- **Database:** Không có DDL migration nào được thay đổi hay xóa dữ liệu trong đợt này nên không cần rollback DB.

---

## 13. Final Completion Status

| Giai đoạn | Trạng thái | Ghi chú |
|---|---|---|
| Phase 1 — Full Project Discovery & Deep Audit | **COMPLETE** | Đã audit toàn diện Backend, Frontend, DB, cấu hình và dependency. |
| Phase 2 — Global Execution (`/ponytail`) | **COMPLETE** | Đã áp dụng sửa lỗi tối giản & gọn trên 41 file + xóa 4 file thừa (`-11` dòng net, `-864 kB` ảnh chết). |
| Phase 3 — Quality & Security Verification | **COMPLETE** | Đã xử lý deadlock OTP/Payment, L1 cache đổi mật khẩu, `X-Forwarded-For`, `404/405/400`, `Popconfirm` hoàn tiền, `data:` URL. |
| Phase 4 — Testing & Browser E2E Verification | **COMPLETE** | Backend **99/99 PASS**, Frontend build **0 lỗi**, Live API & Browser E2E Desktop/Mobile **PASS toàn bộ**. |
| Phase 5 — Report & Handover | **COMPLETE** | Hoàn tất `docs/PONYTAIL_FULL_PROJECT_REPORT.md`. |

**Kết luận cuối cùng:** **`COMPLETE`** — Hệ thống đã ổn định, sạch lỗi hồi quy trong phạm vi đã kiểm thử và sẵn sàng commit / triển khai bước tiếp theo.
