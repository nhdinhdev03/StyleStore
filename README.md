# StyleStore — Cấu hình hệ thống & Tác vụ thực hiện

Nền tảng thương mại điện tử thời trang & thể thao **StyleStore**, bao gồm **Storefront** dành cho khách hàng và **Admin Portal** quản trị vận hành theo mô hình phân quyền 4 vai trò.

## Mục lục
1. [Tổng quan & Công nghệ sử dụng](#1-tổng-quan--công-nghệ-sử-dụng)
2. [Cấu trúc thư mục](#2-cấu-trúc-thư-mục)
3. [Cấu hình Môi trường & Ứng dụng](#3-cấu-hình-môi-trường--ứng-dụng)
4. [Cơ sở dữ liệu & Thứ tự Migration (SQL Server)](#4-cơ-sở-dữ-liệu--thứ-tự-migration-sql-server)
5. [Bảo mật, Xác thực & Phân quyền (RBAC 4 vai trò)](#5-bảo-mật-xác-thực--phân-quyền-rbac-4-vai-trò)
6. [Bản đồ Route & Component dùng chung](#6-bản-đồ-route--component-dùng-chung)
7. [Hướng dẫn Khởi chạy, Build & Kiểm thử (Windows PowerShell 5.1)](#7-hướng-dẫn-khởi-chạy-build--kiểm-thử-windows-powershell-51)
8. [Tác vụ thực hiện (Task Board & Checklist)](#8-tác-vụ-thực-hiện-task-board--checklist)
9. [Xử lý sự cố thường gặp (Troubleshooting)](#9-xử-lý-sự-cố-thường-gặp-troubleshooting)

---

## 1. Tổng quan & Công nghệ sử dụng

| Lớp | Công nghệ & Phiên bản thực tế | Ghi chú cấu hình |
| :--- | :--- | :--- |
| **Frontend** | React `18.3.1`, Vite `6.0.11`, React Router DOM `6.16.0` | Port `3000`, thư mục build `build/` |
| **UI & Styling** | Tailwind CSS `3.3.5`, Ant Design `5.10.1`, `@ant-design/icons` `5.2.6`, Lucide React `0.474.0`, Framer Motion `11.18.2`, Sass `1.68.0` | Design System `src/styles/tokens.css` (UI/UX Pro Max 3-tier, WCAG 2.2 AA) |
| **Data & Charts** | Axios `1.5.0`, Day.js `1.11.10`, ApexCharts `4.3.0`, `react-apexcharts` `1.7.0` | Code splitting theo vendor chunk trong `vite.config.js` |
| **Backend** | Java `17`, Spring Boot `3.2.11` (`packaging: war`) | Port `8081`, profile mặc định `dev` trong `spring-boot-maven-plugin` |
| **Spring Starters** | Web, Data JPA (Hibernate), Security, OAuth2 Client, Mail, Validation, Actuator, DevTools, Test | JWT `jjwt` `0.11.5`, Lombok, `mssql-jdbc` |
| **Database** | Microsoft SQL Server (2016 SP1+) | Tên database: `ProductShop` |

**Định hướng Design System (`src/styles/tokens.css`)**:
- **Storefront**: *Athletic Editorial Minimalism* — tối ưu tập trung hình ảnh sản phẩm, biến thể màu/size và luồng chuyển đổi mua hàng.
- **Admin Portal**: *Flagship Retail Ops* — bố cục quản trị rõ ràng, bảng dữ liệu ghim cột thao tác bên phải, phân trang thống nhất.
- Tương phản màu tuân thủ chuẩn **WCAG 2.2 AA** và hỗ trợ responsive từ `320px` đến `2560px`.

---

## 2. Cấu trúc thư mục

```text
StyleStore/
├── README.md                                          # Tài liệu cấu hình & tác vụ thực hiện (file này)
├── start-fast.ps1                                     # Script khởi chạy nhanh FE + BE (dev / prod)
└── product-shopthethao/
    ├── ShopeTheThao_backend_stringboot/               # Backend Spring Boot (Java 17)
    │   ├── .env.example                               # Mẫu biến môi trường Backend
    │   ├── pom.xml                                    # Cấu hình Maven & Spring Boot 3.2.11
    │   ├── mvnw / mvnw.cmd                            # Maven Wrapper
    │   └── src/
    │       ├── main/java/com/shopethethao/
    │       │   ├── auth/                              # AuthController, JWT, OAuth2 Google, Turnstile, AuditLoggingInterceptor
    │       │   ├── dto/                               # Các lớp Request / Response DTO
    │       │   ├── modules/                           # 31 module nghiệp vụ (account, products, invoices, stock_receipts, trash, userHistory, locations, ...)
    │       │   └── service/                           # Business services (OrderCheckoutService, UserHistoryService, UserHistorySSEService, ...)
    │       ├── main/resources/
    │       │   ├── application.properties             # Cấu hình Spring Boot, JPA, HikariCP, JWT, Mail, Turnstile
    │       │   ├── db/                                # 6 file SQL schema, seed và migration (v4 -> v7)
    │       │   └── static/images/                     # Kho ảnh sản phẩm và tài nguyên tải lên
    │       └── test/java/com/shopethethao/            # Bộ kiểm thử JUnit (10 lớp test, 44 test case)
    │
    └── ShopeTheThao_frontend_react/                   # Frontend React + Vite
        ├── .env.example                               # Mẫu biến môi trường Frontend
        ├── package.json                               # Scripts: dev, build, preview
        ├── vite.config.js                             # Cấu hình Vite, alias src/*, COOP header, manualChunks
        └── src/
            ├── api/                                   # API client theo từng module Admin/User + SSE client
            ├── components/                            # UI Design System (ui/), Admin components, User components
            ├── config/                                # env.js (API_BASE_URL, GOOGLE_CLIENT_ID, TURNSTILE_SITE_KEY)
            ├── constants/                             # routeConstants.js (định nghĩa toàn bộ route)
            ├── context/                               # ShopContext, AuthContext
            ├── hooks/                                 # roles.js, useAuth, useClientPagination, ...
            ├── layouts/                               # UserLayout, AdminLayout (Header, Sidebar)
            ├── pages/
            │   ├── User/                              # 10 trang Storefront (Home, Products, Seefulldetails, Cart, Checkout, UserProfile, ...)
            │   ├── Admin/                             # 20 trang quản trị (Home, Charts, Products, Invoices, Stock_Receipts, UserHistory, Trash, ...)
            │   └── NotFound/                          # Trang 404 & Unauthorized
            ├── router/                                # index.js (lazy-loaded code-split routes)
            ├── styles/                                # tokens.css & stylesheet toàn cục
            └── utils/                                 # roleManager.js, activityLogHelpers.js, vietnameseSearch.js, ...
```

---

## 3. Cấu hình Môi trường & Ứng dụng

> **Cảnh báo bảo mật:**
> - **Tuyệt đối không** commit file `.env` chứa thông tin thật lên Git.
> - **Không** sử dụng các giá trị fallback mặc định trong `application.properties` khi triển khai môi trường Production — bắt buộc ghi đè bằng biến môi trường hệ điều hành hoặc file `.env` bảo mật trên máy chủ.

### 3.1. Biến môi trường Backend (`.env`)
Sao chép mẫu từ `product-shopthethao/ShopeTheThao_backend_stringboot/.env.example` thành `.env`. Nhờ cấu hình `spring.config.import`, Spring Boot tự nạp `.env` từ thư mục backend hoặc thư mục gốc workspace (biến môi trường OS/CLI luôn có độ ưu tiên cao hơn).

| Biến môi trường | Giá trị mẫu / Mặc định | Mô tả |
| :--- | :--- | :--- |
| `DB_URL` | `jdbc:sqlserver://localhost:1433;databaseName=ProductShop;encrypt=true;trustServerCertificate=true` | Chuỗi kết nối SQL Server |
| `DB_USERNAME` | `your_db_username` | Tài khoản kết nối SQL Server |
| `DB_PASSWORD` | `your_db_password` | Mật khẩu kết nối SQL Server |
| `APP_FRONTEND_URL` | `http://localhost:3000` | URL Frontend (dùng cho redirect OAuth2 & link email) |
| `APP_CORS_ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Danh sách origin được phép CORS (phân tách dấu phẩy) |
| `JWT_SECRET` | `replace_with_base64_encoded_256bit_secret_key` | Khóa bí mật ký JWT (tối thiểu 256-bit dạng Base64) |
| `JWT_EXPIRATION_MS` | `1800000` | Thời hạn Access Token (`30 phút`) |
| `JWT_REFRESH_EXPIRATION_MS` | `3600000` | Thời hạn Refresh Token (`60 phút` / `1 giờ`) |
| `GOOGLE_CLIENT_ID` | `your-google-client-id.apps.googleusercontent.com` | OAuth 2.0 Web Client ID từ Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | `your-google-client-secret` | OAuth 2.0 Client Secret (chỉ lưu phía Backend) |
| `MAIL_HOST` | `smtp.gmail.com` | Máy chủ SMTP gửi email OTP & xác nhận đơn hàng |
| `MAIL_PORT` | `587` | Cổng SMTP (STARTTLS) |
| `MAIL_USERNAME` | `your-email@gmail.com` | Địa chỉ email gửi thông báo |
| `MAIL_PASSWORD` | `your-gmail-app-password` | Mật khẩu ứng dụng (App Password) của email |
| `TURNSTILE_SITE_KEY` | `your-turnstile-site-key` | Site Key Cloudflare Turnstile (khớp với Frontend) |
| `TURNSTILE_SECRET` | `your-turnstile-secret-key` | Secret Key Cloudflare Turnstile (xác minh phía Backend) |
| `TURNSTILE_HOSTNAMES` | `localhost,127.0.0.1` | Hostname hợp lệ (Production phải bỏ `localhost`, `127.0.0.1`) |
| `TURNSTILE_CLEARANCE_TTL_MINUTES` | `30` | Thời hạn hiệu lực phiên xác minh Turnstile (phút) |

### 3.2. Biến môi trường Frontend (`.env`)
Sao chép mẫu từ `product-shopthethao/ShopeTheThao_frontend_react/.env.example` thành `.env`:

| Biến môi trường | Giá trị mẫu | Mô tả |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:8081/api` | URL gốc gọi REST API & SSE của Backend |
| `VITE_GOOGLE_CLIENT_ID` | `your-google-client-id.apps.googleusercontent.com` | Google Web Client ID công khai cho Google Identity Services |
| `VITE_TURNSTILE_SITE_KEY` | `your-turnstile-site-key` | Site Key công khai cho widget Cloudflare Turnstile |

### 3.3. Tham số cốt lõi trong `application.properties` & `vite.config.js`
- **Backend (`application.properties`)**:
  - Cổng dịch vụ: `server.port=8081`.
  - Kết nối pool **HikariCP**: `maximum-pool-size=15`, `minimum-idle=5`, `connection-timeout=20000ms`, `idle-timeout=300000ms`, `max-lifetime=1200000ms`.
  - **Hibernate / JPA**: `ddl-auto=none`, `PhysicalNamingStrategyStandardImpl`, `default_batch_fetch_size=20`, `open-in-view=true`.
  - **Upload & HTTP**: `max-file-size=5MB`, `max-request-size=10MB`, bật nén HTTP (`min-response-size=1024`), `spring.mvc.async.request-timeout=120000` (phục vụ SSE), `bezkoder.app.jwtClockSkew=30`.
- **Frontend (`vite.config.js`)**:
  - Cổng dev & preview: `3000`, gắn header `Cross-Origin-Opener-Policy: same-origin-allow-popups` để popup đăng nhập Google hoạt động ổn định.
  - Tự động ánh xạ alias cho mọi thư mục cấp 1 trong `src/` (`api`, `components`, `config`, `constants`, `context`, `hooks`, `layouts`, `pages`, `utils`, ...).
  - Tách bundle `manualChunks`: `charts`, `motion`, `icons`, `utils-vendor`, `antd-vendor`, `react-vendor`; thư mục xuất bản `build/`.

---

## 4. Cơ sở dữ liệu & Thứ tự Migration (SQL Server)

Backend cấu hình `spring.jpa.hibernate.ddl-auto=none`, do đó toàn bộ schema và cập nhật cấu trúc bảng được quản lý qua các file SQL trong `product-shopthethao/ShopeTheThao_backend_stringboot/src/main/resources/db/`.

Chạy lần lượt theo đúng thứ tự sau trên SQL Server (2016 SP1+, database `ProductShop`):

| Thứ tự | File SQL | Chức năng |
| :---: | :--- | :--- |
| 1 | `SQLDUAN.sql` | Tạo schema `ProductShop` mới (lưu thời gian UTC, thiết lập khóa ngoại an toàn, không xóa dây chuyền đơn hàng/kho) |
| 2 | `DULIEU.sql` | Khởi tạo dữ liệu mẫu idempotent (`MERGE / IF NOT EXISTS`), bảo toàn tài khoản BCrypt sẵn có |
| 3 | `migration_v4_productshop_optimizations.sql` | Mở rộng cột `status`/`reason` lên `VARCHAR(20)`, bổ sung index FK/query, tạo trigger `updated_at` (`Accounts`, `Products`, `Invoices`) |
| 4 | `migration_v5_soft_delete.sql` | Hỗ trợ xóa mềm & Thùng rác (`deleted_at`, `deleted_by`, `previous_status` + filtered indexes) |
| 5 | `migration_v6_google_oauth.sql` | Hỗ trợ Google OAuth 2.0 (`google_id`, `auth_provider`, `last_login` + filtered unique index) |
| 6 | `migration_v7_vn_provinces_v5.sql` | Nạp dữ liệu hành chính Việt Nam v5.2.0 (Nghị quyết `388/NQ-UBTVQH16`: 2 cấp — 34 Tỉnh/Thành, 3.321 Phường/Xã) + cột `code`, `postal_code` cho `dbo.Account_Addresses` |

**Lệnh chạy mẫu bằng `sqlcmd` (Windows PowerShell 5.1)**:
```powershell
$dbDir = "c:\Users\HOANG DINH\Desktop\StyleStore\product-shopthethao\ShopeTheThao_backend_stringboot\src\main\resources\db"
sqlcmd -S "localhost,1433" -d ProductShop -U "<DB_USER>" -P "<DB_PASSWORD>" -C -i "$dbDir\SQLDUAN.sql"
sqlcmd -S "localhost,1433" -d ProductShop -U "<DB_USER>" -P "<DB_PASSWORD>" -C -i "$dbDir\DULIEU.sql"
sqlcmd -S "localhost,1433" -d ProductShop -U "<DB_USER>" -P "<DB_PASSWORD>" -C -i "$dbDir\migration_v4_productshop_optimizations.sql"
sqlcmd -S "localhost,1433" -d ProductShop -U "<DB_USER>" -P "<DB_PASSWORD>" -C -i "$dbDir\migration_v5_soft_delete.sql"
sqlcmd -S "localhost,1433" -d ProductShop -U "<DB_USER>" -P "<DB_PASSWORD>" -C -i "$dbDir\migration_v6_google_oauth.sql"
sqlcmd -S "localhost,1433" -d ProductShop -U "<DB_USER>" -P "<DB_PASSWORD>" -C -i "$dbDir\migration_v7_vn_provinces_v5.sql"
```

---

## 5. Bảo mật, Xác thực & Phân quyền (RBAC 4 vai trò)

### 5.1. Cơ chế xác thực & bảo vệ
- **Đăng nhập truyền thống**: Tài khoản/Email + mật khẩu băm bằng `BCryptPasswordEncoder`.
- **Đăng ký & Đăng nhập nhanh Email OTP**: Nhập email -> nhận OTP 6 số -> xác thực và cấp JWT đăng nhập ngay (hỗ trợ tạo/đổi mật khẩu bổ sung trong Hồ sơ cá nhân).
- **Google OAuth 2.0**: Hỗ trợ Google Identity Services (ID Token gửi lên `POST /api/auth/google`, xác minh chữ ký/issuer/audience/expiration phía Backend) và OAuth2 Redirect (`/oauth2/redirect` qua URL fragment `#...`).
- **Phiên JWT**: Access Token `30 phút`, Refresh Token `60 phút`, `jwtClockSkew = 30s`, thu hồi token khi đăng xuất.
- **Chống bot / spam**: Tích hợp Cloudflare Turnstile xác minh server-side (`/api/security/turnstile/**`).
- **Tự xác thực nghiệp vụ phía Backend**: Giá sản phẩm theo biến thể size/màu, tồn kho, voucher, phí vận chuyển, tổng thanh toán và chống trùng đơn hàng (Idempotency key) đều được Backend kiểm soát.

### 5.2. Ma trận phân quyền 4 vai trò (`ProductShop.dbo.Roles`)
Đồng bộ giữa `src/hooks/roles.js`, `PrivateRoute.jsx`, `Sidebar.jsx`, `Admin/Header`, `Admin/Home` và `WebSecurityConfig.java`:

| Vai trò | Số route Admin | Quyền hiển thị & thao tác | Hạn chế & Bảo mật |
| :--- | :---: | :--- | :--- |
| **`ADMIN`** (Quản trị viên hệ thống) | **20 / 20** | Toàn quyền hệ thống: Dashboard, Biểu đồ, Danh mục/Sản phẩm/Kho, Đơn hàng & In A4, Khách hàng, Nhân viên (đổi vai trò & xóa), Phân quyền, Xác thực OTP, Nhật ký đầy đủ, Thùng rác | Không giới hạn |
| **`MANAGER`** (Quản lý vận hành) | **17 / 20** | Biểu đồ doanh thu, toàn quyền Sản phẩm/Danh mục/Kho/Nhà cung cấp/Phiếu nhập, Đơn hàng & In A4, Khách hàng, Nhân viên (thêm/sửa/khóa), Tài khoản bị khóa, Kiểm duyệt bình luận, Lịch sử đăng nhập | Ẩn & chặn: **Phân quyền**, **Xác thực OTP**, **Thùng rác**; trang Nhân viên ẩn nút **Xóa** & **Đổi vai trò** |
| **`STAFF`** (Nhân viên cửa hàng) | **8 / 20** | Dashboard (đơn hàng & cảnh báo tồn kho), Sản phẩm (chỉ xem), Tồn kho theo size, Phiếu nhập kho (chỉ tạo & in A4), Đơn hàng & In Chi tiết hóa đơn A4, Bình luận (chỉ xem), Lịch sử đăng nhập | Ẩn & chặn **12 trang quản trị**; không được sửa/xóa sản phẩm, phiếu nhập hay kiểm duyệt bình luận |
| **`USER`** (Khách hàng) | **0 / 20** | Storefront: mua sắm, giỏ hàng, thanh toán, sổ địa chỉ 34 Tỉnh/Thành, lịch sử đơn, yêu thích, đánh giá | Chặn toàn bộ `/nhdinh/*` (hiển thị trang `UserNotFound`) |

> Nếu `MANAGER` hoặc `STAFF` nhập trực tiếp URL ngoài phạm vi quyền, `PrivateRoute.jsx` tự động chuyển hướng ngay về `/nhdinh` trước khi component mount hoặc gọi API.

### 5.3. Phân cấp Nhật ký hoạt động & Thông báo SSE
Áp dụng đồng thời tại `UserHistoryService.java`, `UserHistorySSEService.java`, `UserHistoryAPI.java` và `activityLogHelpers.js`:

| Vai trò (Cấp) | Dữ liệu được xem (REST + SSE + Bộ đếm chưa đọc) | Bị ẩn & chặn hoàn toàn |
| :--- | :--- | :--- |
| **`ADMIN`** (Cấp 4) | Toàn bộ **Nhật ký thao tác hệ thống** + **Lịch sử đăng nhập** của mọi vai trò | Không giới hạn |
| **`MANAGER`** (Cấp 3) | Chỉ **Lịch sử đăng nhập / đăng xuất** của cá nhân, **`STAFF`** và **`USER`** | Ẩn toàn bộ bản ghi của **`ADMIN`**, quản lý khác và mọi thao tác hệ thống |
| **`STAFF`** (Cấp 2) | Chỉ **Lịch sử đăng nhập / đăng xuất** của cá nhân và **`USER`** | Ẩn toàn bộ bản ghi của **`ADMIN`**, **`MANAGER`**, nhân viên khác và mọi thao tác hệ thống |

- Mỗi kết nối SSE lưu `(viewerUserId, viewerRoleLevel)` riêng biệt; server lọc payload theo từng subscriber trước khi đẩy sự kiện.
- Thao tác *"Đánh dấu tất cả đã đọc"* chỉ cập nhật các bản ghi thuộc phạm vi quyền của người bấm.

---

## 6. Bản đồ Route & Component dùng chung

### 6.1. Route Storefront (Khách hàng)
- Trang chủ & danh mục: `/`, `/Cnhdinh/shop/products`, `/products`, `/search`, `/categories`, `/category/:categorySlug`, `/brands`, `/brands/:brandSlug`
- Chi tiết sản phẩm: `/Cnhdinh/shop/seefulldetails/:productId`, `/product/:productId`
- Mua sắm & tài khoản: `/Cnhdinh/user/cart`, `/Cnhdinh/user/checkout`, `/Cnhdinh/user/profile`, `/Cnhdinh/user/wishlist` (alias `/wishlist`), `/Cnhdinh/user/ordershistory`, `/Cnhdinh/user/checkorders`
- Xác thực: `/Cnhdinh/auth/login`, `/Cnhdinh/auth/otp`, `/oauth2/redirect`
- Trang thông tin & lỗi: `/about`, `/about-us`, `/contact`, `/policy/:type`, `/Cnhdinh/404`

### 6.2. Route Admin Portal (`/nhdinh`)
- **Tổng quan & Phân tích**: `/nhdinh`, `/nhdinh/charts`, `/nhdinh/verification`
- **Danh mục & Sản phẩm**: `/nhdinh/catalog/products`, `/nhdinh/catalog/categories`, `/nhdinh/catalog/product-attributes`, `/nhdinh/catalog/product-sizes`
- **Kho hàng & Đối tác**: `/nhdinh/inventory/sizes`, `/nhdinh/inventory/brands`, `/nhdinh/inventory/suppliers`, `/nhdinh/inventory/stock-receipts`
- **Đơn hàng & Hóa đơn**: `/nhdinh/invoices`, `/nhdinh/invoices/detailed`
- **Người dùng & Hệ thống**: `/nhdinh/users/accounts`, `/nhdinh/users/staff`, `/nhdinh/users/accounts/lock`, `/nhdinh/users/roles`, `/nhdinh/users/comments`, `/nhdinh/users/history`, `/nhdinh/users/trash`

### 6.3. Component & Utility chuẩn hóa
- `src/components/Admin/common/AdminPaginationBar.jsx` + `src/hooks/useClientPagination.js`: Thanh phân trang + đếm bản ghi + chọn số hàng (`5/10/20/50`) dùng chung cho **18/18** trang Admin.
- `src/components/Admin/tableColumns/ActionColumn.jsx`: Cột thao tác chuẩn hóa, mặc định ghim bên phải (`fixed: "right"`), tự ẩn cột khi vai trò không có nút nào.
- `src/components/Admin/Invoices/PrintInvoiceModal.jsx` & `src/components/Admin/Stock_Receipts/PrintReceiptModal.jsx`: Xem trước và in khổ A4 (`@media print`).
- `src/components/Admin/common/TrashShortcutButton.jsx`: Lối tắt Thùng rác (chỉ hiển thị với `ADMIN`).
- `src/components/Admin/Notifications/NotificationDropdown.jsx` & `src/utils/activityLogHelpers.js`: Chuông thông báo thời gian thực SSE, lọc chưa đọc/gần đây, định dạng thiết bị/IP/vai trò.
- `src/utils/vietnameseSearch.js`: Tìm kiếm tiếng Việt không dấu, không phân biệt hoa/thường toàn hệ thống.

---

## 7. Hướng dẫn Khởi chạy, Build & Kiểm thử (Windows PowerShell 5.1)

> **Lưu ý PowerShell 5.1:**
> - Không dùng toán tử `&&` hay `||`; dùng dấu `;` để nối lệnh.
> - Đảm bảo cài đặt **JDK 17** và **Node.js 18+**. Đặt `$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"` trước khi chạy Maven.

### 7.1. Khởi chạy nhanh bằng script `start-fast.ps1`
```powershell
# Chế độ phát triển (FE Vite port 3000 + BE Spring Boot port 8081)
.\start-fast.ps1 -Mode dev

# Chế độ production cục bộ (build WAR + Vite build + preview)
.\start-fast.ps1 -Mode prod
```
> *Ghi chú:* `start-fast.ps1` gọi lệnh `mvn` toàn cục. Nếu máy chưa cài Maven global, hãy dùng Maven Wrapper `.\mvnw.cmd` theo hướng dẫn thủ công bên dưới.

### 7.2. Khởi chạy & kiểm thử thủ công Backend
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
cd "c:\Users\HOANG DINH\Desktop\StyleStore\product-shopthethao\ShopeTheThao_backend_stringboot"

# Chạy máy chủ Backend (port 8081, dev profile)
.\mvnw.cmd spring-boot:run

# Chạy toàn bộ bộ test JUnit
.\mvnw.cmd test

# Đóng gói file WAR
.\mvnw.cmd package -DskipTests
```

### 7.3. Khởi chạy & build thủ công Frontend
```powershell
cd "c:\Users\HOANG DINH\Desktop\StyleStore\product-shopthethao\ShopeTheThao_frontend_react"

# Cài đặt thư viện
npm install

# Chạy dev server (Vite, port 3000)
npm run dev

# Build production (xuất ra thư mục build/)
npm run build

# Xem trước bản build production
npm run preview
```

### 7.4. Địa chỉ truy cập & Kết quả kiểm thử gần nhất
| Dịch vụ | URL |
| :--- | :--- |
| Storefront (Khách hàng) | `http://localhost:3000` |
| Admin Portal (Quản trị) | `http://localhost:3000/nhdinh` |
| Backend REST API | `http://localhost:8081/api` |

- **Backend JUnit (`.\mvnw.cmd test`)**: **44 / 44 PASS** trên 10 lớp kiểm thử (`AuthSecurityRegressionTest`, `GoogleAuthTest`, `TurnstileServiceTest`, `AccountSummaryTest`, `AccountStaffRoleTest`, `VnLocationServiceTest`, `TrashAPITest`, `OrderCheckoutServiceTest`, `UserHistoryRoleAccessTest`, `VietnameseSearchUtilTest`).
- **Frontend Production Build (`npm run build`)**: **PASS** (`5150 modules transformed`, `0` lỗi).

---

## 8. Tác vụ thực hiện (Task Board & Checklist)

### 8.1. Các hạng mục đã hoàn thành
- [x] **Design System & Redesign toàn diện**: Xây dựng `tokens.css` (UI/UX Pro Max 3-tier, WCAG 2.2 AA), thiết kế lại toàn bộ Storefront và Admin Portal; đồng bộ hiệu ứng chuyển động nhẹ (GPU micro-interactions) và nâng cấp trạng thái loading.
- [x] **Chuyển đổi công cụ build Frontend**: Loại bỏ `react-scripts` (CRA), nâng cấp sang **Vite 6** với code splitting và HMR tức thì; tách `antd` khỏi Storefront để giảm kích thước bundle ban đầu.
- [x] **Xác thực & Tài khoản**: Thiết kế lại trang Đăng nhập / Đăng ký / Quên mật khẩu (kèm dấu ấn chủ quyền *Hoang Sa, Truong Sa belong to Viet Nam*); luồng đăng ký/đăng nhập nhanh Email OTP tự đăng nhập; tích hợp **Google OAuth 2.0**; cấu hình JWT Access `30 phút` / Refresh `60 phút`; đồng bộ hiển thị avatar & họ tên trên Header.
- [x] **Sản phẩm, Giá & Kho hàng**: Chuẩn hóa giá theo từng biến thể size/màu (bỏ trường giá gốc mặc định dư thừa); đổi ảnh đúng theo màu sắc đang chọn; đồng bộ kho ảnh tĩnh từ Backend; hiển thị đầy đủ thương hiệu, nhà cung cấp, phiếu nhập kho; sửa lỗi tràn cột thao tác tại `/nhdinh/inventory/stock-receipts`.
- [x] **Địa chỉ, Thanh toán & Email**: Tích hợp bộ dữ liệu hành chính Việt Nam v5.2.0 (34 Tỉnh/Thành, 3.321 Phường/Xã); tự động điều hướng quay lại Checkout và điền sẵn hồ sơ mới nhất sau khi đăng nhập; gửi email OTP và email xác nhận đơn hàng tự động; xem & in hóa đơn chi tiết / phiếu nhập kho khổ A4.
- [x] **Tìm kiếm & Quản trị dữ liệu**: Nâng cấp tìm kiếm tiếng Việt không dấu toàn hệ thống; tách nút **Khóa / Mở khóa tài khoản** độc lập; đồng bộ số liệu thống kê (Stat Cards) trực tiếp từ Backend; triển khai **Xóa mềm & Thùng rác** (chỉ `ADMIN` thấy và khôi phục); tích hợp **Cloudflare Turnstile** chống spam.
- [x] **Phân quyền 4 vai trò & Nhật ký cấp bậc**: Triển khai RBAC đồng nhất FE + BE cho 4 vai trò (`ADMIN`, `MANAGER`, `STAFF`, `USER`); ẩn hoàn toàn trang/menu/widget/nút ngoài quyền và chặn truy cập URL trực tiếp; phân cấp **Nhật ký hoạt động & Thông báo SSE** (nhân viên/quản lý không xem được lịch sử của vai trò cao hơn hay thao tác hệ thống).
- [x] **Chuẩn hóa mã nguồn Admin**: Gộp phân trang toàn bộ **18/18 trang Admin** về `AdminPaginationBar` + `useClientPagination`; xóa các alias phân trang dư thừa; sửa lỗi thiếu import `Select` tại trang `Accounts_Lock`.

### 8.2. Kiểm thử QA thủ công trên trình duyệt
- [ ] **Luồng khách hàng (Storefront)**: Đăng ký Email OTP -> cập nhật hồ sơ & địa chỉ 34 Tỉnh/Thành -> tạo mật khẩu -> tìm kiếm không dấu & lọc sản phẩm -> chọn biến thể màu/size (kiểm tra đổi ảnh & giá) -> thêm giỏ hàng -> thanh toán (kiểm tra auto-fill sau đăng nhập) -> nhận email xác nhận -> xem lịch sử đơn.
- [ ] **Luồng Google OAuth 2.0**: Đăng nhập lần đầu (tạo tài khoản mới), đăng nhập lại bằng tài khoản đã có, đăng xuất và tải lại trang.
- [ ] **Ma trận 4 vai trò Admin**:
  - [ ] Đăng nhập `ADMIN`: kiểm tra đủ 20/20 trang, Thùng rác, đổi vai trò nhân viên, Nhật ký đầy đủ (tab Hệ thống + Đăng nhập).
  - [ ] Đăng nhập `MANAGER`: xác nhận ẩn *Phân quyền*, *Xác thực OTP*, *Thùng rác*; gõ trực tiếp `/nhdinh/verification` tự chuyển về `/nhdinh`; Nhật ký chỉ hiển thị lịch sử đăng nhập của cá nhân, `STAFF` và `USER`.
  - [ ] Đăng nhập `STAFF`: xác nhận chỉ hiển thị 8/20 trang; ẩn nút tạo/sửa/xóa sản phẩm và sửa/xóa phiếu nhập; Nhật ký chỉ hiển thị lịch sử đăng nhập của cá nhân và `USER`.
  - [ ] Đăng nhập `USER`: truy cập `/nhdinh` hiển thị `UserNotFound`.
- [ ] **Kiểm tra giao diện các trang vừa tối ưu**: Mở `/nhdinh/users/accounts/lock` (xác nhận hết lỗi hiển thị, bộ lọc & phân trang hoạt động), `/nhdinh/inventory/stock-receipts` (cột Thao tác ghim phải rõ ràng), in thử A4 hóa đơn & phiếu nhập.
- [ ] **Responsive**: Kiểm tra hiển thị trên Mobile (`375px`, `390px`), Tablet (`768px`, `1024px`) và Desktop (`1440px`, `1920px`) — không tràn ngang, không che nút thao tác.

### 8.3. Tác vụ vận hành & bảo trì định kỳ
- [ ] Sao lưu cơ sở dữ liệu `ProductShop` trên SQL Server định kỳ (hàng ngày/hàng tuần).
- [ ] Kiểm tra mục **Nhật ký hoạt động** (lọc kết quả *Thất bại*) để phát hiện sớm truy cập bất thường.
- [ ] Rà soát cảnh báo **Tồn kho thấp (`≤ 15`)** trên Dashboard và lập phiếu nhập kho kịp thời.
- [ ] Dọn dẹp định kỳ các bản ghi quá hạn trong **Thùng rác** (`/nhdinh/users/trash`).

### 8.4. Checklist bắt buộc trước khi Deploy Production
- [ ] Thiết lập toàn bộ biến môi trường bí mật (`DB_PASSWORD`, `JWT_SECRET`, `MAIL_PASSWORD`, `GOOGLE_CLIENT_SECRET`, `TURNSTILE_SECRET`) qua OS Env / Secret Manager; rà soát `application.properties` để không phụ thuộc fallback mặc định.
- [ ] Cập nhật `APP_FRONTEND_URL`, `VITE_API_URL`, `APP_CORS_ALLOWED_ORIGINS` theo domain Production (HTTPS).
- [ ] Cập nhật `TURNSTILE_HOSTNAMES` chỉ giữ domain Production (xóa `localhost`, `127.0.0.1`).
- [ ] Cập nhật **Authorized JavaScript Origins** và **Authorized Redirect URIs** trên Google Cloud Console cho domain thật.
- [ ] Chạy đầy đủ kiểm thử & đóng gói sạch trước khi phát hành: `.\mvnw.cmd test`, `.\mvnw.cmd package`, `npm run build`.

---

## 9. Xử lý sự cố thường gặp (Troubleshooting)

| Sự cố | Nguyên nhân thường gặp | Cách xử lý |
| :--- | :--- | :--- |
| Lỗi `JAVA_HOME is not set` hoặc sai phiên bản Java | Máy chưa trỏ `JAVA_HOME` tới JDK 17 | Chạy `$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"` trước khi gọi `.\mvnw.cmd` |
| PowerShell báo lỗi ký tự `&&` | Windows PowerShell 5.1 không hỗ trợ `&&` | Thay `&&` bằng dấu `;` |
| Thông báo *"Đăng nhập Google chưa được cấu hình trên máy chủ"* | Thiếu `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` ở `.env` Backend hoặc `VITE_GOOGLE_CLIENT_ID` ở Frontend | Kiểm tra lại `.env` cả 2 phía và khởi động lại Backend + Frontend |
| Popup Google bị chặn / không trả kết quả | Thiếu header COOP hoặc sai Authorized JavaScript Origin | Kiểm tra header `Cross-Origin-Opener-Policy: same-origin-allow-popups` trong `vite.config.js` và origin `http://localhost:3000` trên Google Cloud Console |
| Lỗi CORS hoặc không tải được dữ liệu API | Backend chưa chạy cổng `8081` hoặc sai `APP_CORS_ALLOWED_ORIGINS` / `VITE_API_URL` | Đảm bảo Backend chạy tại `http://localhost:8081` và khớp origin Frontend |
| `403 Forbidden` hoặc tự chuyển hướng về `/nhdinh` | Vai trò hiện tại không có quyền truy cập trang/API đó hoặc JWT đã hết hạn (sau 30 phút) | Kiểm tra ma trận phân quyền mục 5.2 hoặc đăng nhập lại để làm mới phiên |
| SSE ngắt kết nối sau 2 phút | Cơ chế timeout SSE mặc định `120000ms` của Spring/Tomcat | Bình thường; `userHistorySSE.js` tự động reconnect theo exponential backoff |
| Màn hình *"Đã xảy ra sự cố hiển thị"* (`ReferenceError`) | Thiếu import component hoặc cache HMR cũ sau khi sửa code | Chạy `npm run build` để kiểm tra lỗi biên dịch và tải lại trình duyệt (`Ctrl+F5`) |
