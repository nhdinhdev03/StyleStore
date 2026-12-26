# TESTING_REPORT.md — StyleStore VN

> Ngày lập: 2026-12-26 | Thực hiện bởi: `qa` (xác minh độc lập toàn bộ workspace sau khi mọi tác nhân sửa xong)
> **Kết luận tổng thể: `PASS`** (0 lỗi test, 0 lỗi build, 0 warning compiler/deprecation, 0 mã thanh toán MoMo hoạt động, 0 file lạ/bí mật).

## 1. Kiểm thử Backend (Maven / JUnit 5)
- **Lệnh thực thi:**
  ```powershell
  $env:JAVA_HOME="C:\Program Files\Java\jdk-17"
  cd product-shopthethao\ShopeTheThao_backend_stringboot
  .\mvnw.cmd clean test "-Dmaven.compiler.showDeprecation=true" "-Dmaven.compiler.showWarnings=true"
  ```
- **Biên dịch:** `218` file Java chính + `16` file test (`0` compiler warning, `0` deprecation warning).
- **Kết quả:** **`Tests run: 102, Failures: 0, Errors: 0, Skipped: 0`** — **`BUILD SUCCESS`** (`39.419 s`, `exit 0`).

| Test Suite | Số test PASS |
|---|---:|
| `PaymentModuleTest` | 21 |
| `SecurityRemediationRegressionTest` *(+3 test mới: OTP lock, `tv` revocation, SEC-01/02/03)* | **17** |
| `GoogleAuthTest` | 8 |
| `SiteAnnouncementAPITest` | 7 |
| `OrderCheckoutServiceTest` | 7 |
| `UserHistoryRoleAccessTest` | 7 |
| `AccountStaffRoleTest` | 6 |
| `VoucherAPITest` | 6 |
| `AuthSecurityRegressionTest` | 4 |
| `TurnstileServiceTest` | 4 |
| `TrashAPITest` | 4 |
| `VnLocationServiceTest` | 3 |
| `StorefrontCacheServiceTest` | 3 |
| `AuditLogSystemTest` | 2 |
| `VietnameseSearchUtilTest` | 2 |
| `AccountSummaryTest` | 1 |
| **Tổng cộng (16/16 suites)** | **102 / 102** |

## 2. Build Production Frontend (Vite)
- **Lệnh thực thi:** `cd product-shopthethao\ShopeTheThao_frontend_react; npm run build`
- **Kết quả:** **`exit 0`**, `✓ 2329 modules transformed`, **`✓ built in 14.07s`**.
- **Cảnh báo duy nhất:** `charts-pxt-8BAi.js` (`579.94 kB` raw / `157.87 kB` gzip) — chunk lazy-load riêng cho ApexCharts ở Admin.
- **Tài nguyên đã xác minh trên đĩa:** `public/logo.png` = `30,952 B`, `public/favicon.ico` = `11,812 B` (header ICO `type=1, entries=4`).

## 3. Quét kiểm chứng tĩnh toàn kho
| Kiểm tra | Kết quả | Đánh giá |
|---|---|---|
| Substring `momo` (mã/cấu hình, trừ binary/build/lock/báo cáo) | Chỉ **2** dòng nhãn hiển thị lịch sử ở `src/constants/orderStatus.js:18,27` (`"Ví điện tử (ngừng hỗ trợ)"`) | **PASS** (0 endpoint/tùy chọn thanh toán MoMo) |
| `ADMIN_ROUTES.ORDERS` | **0** kết quả | **PASS** (đã sửa crash `Detailed_Invoices`) |
| `CardDescription` / `CardFooter` | **0** kết quả | **PASS** (đã dọn export thừa) |
| `Barlow Condensed` (`src/` + `index.html`) | **0** kết quả | **PASS** (đã gỡ font thừa) |
| `3fe3f07e-7a9d-4b32-8f92-ba83b8c5f218` | `0` trong FE/BE Java; `1` trong `DULIEU.sql:456` | **PASS với lưu ý** (FE có `onerror` fallback) |
| `@Deprecated` trong `src/main/java` | **0** kết quả | **PASS** |
| PowerShell 5.1 AST parse (`start-fast.ps1`) | `0` lỗi cú pháp; xác minh fallback `.\mvnw.cmd` | **PASS** |
| T-SQL tĩnh (5 file DB) | Cân bằng ngoặc, `TRY`/`CATCH` (6/6), `BEGIN`/`END` | **PASS** |
| `git status --short` / `.env` hygiene | `30` file sửa có chủ đích, `0` untracked code, chỉ 2 `.env.example` được theo dõi | **PASS** |

## 4. Phần chưa kiểm thử & lý do
- **Live HTTP / Browser E2E:** không thực hiện trong đợt này vì Backend `:8081` không chạy (FE `:3000` được ghi nhận đang lắng nghe PID `25752` ở thời điểm sweep cuối).
- **SQL Server live execution:** không có kết nối DB thật; toàn bộ 5 file SQL được xác minh tĩnh.
- **Automated Frontend Tests:** dự án chưa cài Vitest/Playwright (`package.json` chỉ có `dev`, `build`, `preview`).
