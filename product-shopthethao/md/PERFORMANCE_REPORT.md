# PERFORMANCE_REPORT.md — StyleStore VN

> Ngày lập: 2026-12-26 | Thực hiện bởi: `performance` (số đo trực tiếp từ đĩa & build output), `frontend`, `database`, `qa`
> **Lưu ý:** Toàn bộ số liệu dưới đây là số đo thực tế từ tệp và lệnh build. Không có số liệu Lighthouse / SQL execution plan giả lập.

## 1. Số liệu Bundle Frontend sau nâng cấp (`npm run build`, `vite 6.4.6`)
- `build/index.html`: `6.49 kB` (gzip `2.10 kB`)
- `build/assets/index-Bhqu91fz.css`: `196.28 kB` (gzip `31.89 kB`)
- Key JS chunks (raw / gzip):
  - `charts-pxt-8BAi.js`: `579.94 kB` / `157.87 kB` *(ApexCharts lazy chunk — cảnh báo `>500 kB` duy nhất, chỉ tải ở `Admin/Home` & `Admin/Charts`)*
  - `index-CesC0gOM.js`: `369.82 kB` / `102.79 kB`
  - `react-vendor-_ZYwC1EJ.js`: `206.24 kB` / `69.04 kB`
  - `ui-vendor-IYLKAcWd.js`: `155.64 kB` / `48.74 kB`
  - `motion-BS6tr94P.js`: `114.72 kB` / `37.90 kB`
  - `upload-BQfsdBi-.js`: `86.00 kB` / `24.11 kB`
  - `utils-vendor-BBdmYAni.js`: `71.81 kB` / `26.92 kB`
  - `icons-CxU5E9-p.js`: `58.95 kB` / `11.53 kB`
  - Route chunks chính: `Products-Bxqyp2tW.js` `58.23 kB`, `Seefulldetails-Coa6bnn8.js` `45.42 kB`, `Admin-toW30kxH.js` `44.08 kB`, `Invoices-LkNSKGLs.js` `39.62 kB`, `Detailed_Invoices-CSRRTocg.js` `12.95 kB`, `orderStatus-CZOMa1th.js` `4.01 kB`.
- `build/` tổng trước khi tối ưu ảnh đạt `4.48 MB` (`4,694,904 B`); sau khi nén `logo.png` & `favicon.ico` giảm thêm **~790 KB**.

## 2. Tối ưu tài nguyên & mã đã hoàn tất trong đợt này
| Hạng mục | Trước | Sau | Tác động |
|---|---:|---:|---|
| `public/logo.png` (preloaded trên mọi route!) | `549,630 B` (536.75 KB, 1040×962) | `30,952 B` (30.2 KB, 256×237) | **-94.4%** tải preload đầu trang |
| `public/favicon.ico` (trước là PNG giả ICO) | `283,497 B` (276.85 KB) | `11,812 B` (11.5 KB, ICO 4 size) | **-95.8%**, chuẩn định dạng ICO |
| Google Fonts (`index.html:19`) | 4 họ font (`Barlow Condensed` thừa) | 3 họ font đang dùng | Giảm 1 request font chặn render |
| `userHistorySSE.js` | `setTimeout(..., 0)` không hủy khi unmount | Tracking + `clearTimeout` + guard callback | Loại bỏ rò rỉ callback/timer |
| `Admin/Header` Ctrl+K | Không khóa cuộn nền | Dùng `lockScroll()`/`unlockScroll()` + hủy rAF | Trải nghiệm modal mượt & chuẩn |
| Endpoint `/get/all` không FE dùng | Không giới hạn (`DetailedInvoices`, `Verifications`, `Feedback`) | Trần `MAX_GET_ALL_LIMIT = 500` | Tránh kéo cạn RAM JVM |
| DB Indexes (`SQLDUAN.sql` + v2/v3 migrations) | Thiếu index sort/filter Admin | +4 index (`IX_Payments_Status_Created`, `IX_Payments_CreatedAt`, `IX_UserHistory_HistoryDate`, `IX_Invoices_User_Voucher`) | Tăng tốc phân trang & kiểm tra voucher |

## 3. Các điểm nghẽn hiệu năng & UI/UX còn mở (ưu tiên cho đợt kế tiếp)

### P0 — Tác động cao khi dữ liệu/tải lớn
1. **Admin Dashboard & Charts gọi tối đa 40 HTTP request/lần mở** (`Admin/Home/index.jsx:115-136`, `Admin/Charts/charts.jsx:20-26`): `fetchAllInvoicePages(..., 100, 10)` trên 4 trạng thái (cắt ngầm khi >1.000 đơn/trạng thái) + `GET /products/get/all`. Ngoài ra `charts.jsx:297` khai báo **6 nhãn nhưng chỉ 4 màu** và chưa fetch `/confirmed`, `/returned`. → *Khuyến nghị:* thêm 1 endpoint SQL aggregate `/api/invoice/summary` thay thế vòng lặp phân trang.
2. **Truy vấn nạp quá nhiều vào bộ nhớ JVM:**
   - `UserHistoryService.getUnreadCounts` (`:589-609`) & `markAll*AsRead` (`:542-571`): tải toàn bộ dòng chưa đọc + `Account` thay vì SQL `COUNT`/`UPDATE`.
   - `InvoiceAPI.getInvoicesByStatuses` (`:280-285`): nạp tới `50,000` dòng khi filter/sort nâng cao.
   - `LockReasonsAPI.getLockedAccounts` (`:108-115`): nạp tới `10,000` dòng.
   - `PaymentService.listAdminPayments` (`:890-919`): nạp tới `5,000` dòng và dùng `UPPER(p.provider) = UPPER(:provider)` (không tận dụng index seek dù collation `Vietnamese_CI_AS`).
   - `DetailedInvoicesAPI.findAll` (`:70-120`): gọi `findAll(sort)` không giới hạn khi lọc/sắp xếp.

### P1 — Tối ưu tải & đồng thời
3. **Ảnh hero chưa tối ưu:** `public/images/hero-flagship.jpg` (`504.25 KB`), `auth-editorial.jpg` (`473.17 KB`) — nên chuyển WebP/AVIF.
4. **First-visit preloader (`BrandPreloader.jsx:31-38`):** khóa `#root` tối thiểu `1200 + 820 = 2020ms` (`max 5000ms`, CSS failsafe `8s`).
5. **`spring.jpa.open-in-view=true` (`application.properties:36`):** giữ kết nối Hikari (max `35`, min-idle `10`) suốt quá trình serialize JSON.
6. **Cấu hình async bị ghi đè (`AsyncConfig.java:14-23`):** bean `asyncExecutor` cố định `core=3 / max=5 / queue=100`, đè `spring.task.execution.pool` (`10/20/100`).
7. **SSE heartbeat (`UserHistorySSEService.java:39-44`):** 2 thread ghi tuần tự cho tối đa 200 emitter dưới `synchronized(state.lock)`; FE `mergeReadStatus` có độ phức tạp O(N²).
8. **`Admin/Home/index.jsx:3`:** import tĩnh `ReactApexChart` kéo cả chunk `charts` `579.94 kB` chỉ cho 1 biểu đồ donut 190px.

### P2 — UI/UX & Accessibility (`ui-ux-pro-max`)
9. `Admin/Home/index.jsx:980-990`: thẻ `<li onClick>` chưa có `role="button"`, `tabIndex={0}`, `onKeyDown`.
10. Tương phản màu: `#a1a1aa` trên nền trắng/xám nhạt (~2.5:1 < WCAG AA 4.5:1) tại `Admin/Header:163`, `Admin/Home:515`; `--ss-text-muted` `#71717a` trên `#f4f4f5` (~4.39:1).
11. `tokens.css:295-305` ép `border-radius: 0px !important` trên storefront mobile (`[class*="rounded"]`) — hiện có **35** chỗ dùng `rounded-full` ở User nhưng **0** chỗ gắn `data-keep-round="true"` (avatar/chấm trạng thái bị vuông).
12. `Modal.jsx`, `Drawer.jsx` và bảng Ctrl+K chưa có `Tab` focus trap; 64 vị trí dùng `outline-none`.

## 4. Chưa đo được
- Chỉ số Core Web Vitals thực tế (LCP/INP/CLS) qua Lighthouse khi BE/FE chạy thật (`:8081` tắt).
- Execution plan & thống kê hàng thực tế trên SQL Server `ProductShop`.
