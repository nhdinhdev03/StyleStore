# SKILL_DISCOVERY_REPORT.md — StyleStore VN

> Ngày lập: 2026-12-26 | Nhánh Git: `nhdinh` | Commit nền: `4dc1568`
> Thực hiện bởi: `architect` (kiểm kê trực tiếp hệ thống tệp, không tự tạo skill mới)

## 1. Tổng quan skill đã cài đặt thực tế

Tổng cộng **134 skills** được xác minh tồn tại trên máy:

| Nguồn gốc | Số lượng | Nhóm / Plugin |
|---|---:|---|
| `C:\Users\HOANG DINH\.gemini\config\plugins\` | 111 | 7 plugin: `ponytail` (7), `chrome-devtools-plugin` (7), `gemini-api` (6), `cloudflare` (24), `marketing-skills` (53), `firebase` (13), `agy-powertools` (1) |
| `C:\Users\HOANG DINH\.agents\skills\` | 2 | `find-skills`, `ui-ux-pro-max` |
| `C:\Users\HOANG DINH\.gemini\antigravity\builtin\skills\` | 21 | Skill hệ thống điều phối, swarm, theme, plugin, workflow |
| **Tổng cộng** | **134** | |

## 2. Phân loại mức độ áp dụng cho StyleStore VN

Công nghệ thực tế của dự án: **Java 17 / Spring Boot 3.5.16 / SQL Server (`ProductShop`)** + **React 18.3.1 / Vite 6.4.6 / Tailwind CSS 3.4.19 / Radix UI (shadcn/ui)** + **Gemini API (`modules/ai`)** + **Cloudflare Turnstile** (đang tạm comment ở `App.jsx`).

### A. Áp dụng trực tiếp (đã đọc & sử dụng trong đợt này)
| Skill | Đường dẫn | Vai trò sử dụng |
|---|---|---|
| `ponytail` | `C:\Users\HOANG DINH\.gemini\config\plugins\ponytail\skills\ponytail\SKILL.md` | Quy chuẩn sửa đổi tối giản (`full`) cho toàn bộ `backend`, `database`, `frontend`, `devops`, `security`, `qa` |
| `ponytail-audit` | `C:\Users\HOANG DINH\.gemini\config\plugins\ponytail\skills\ponytail-audit\SKILL.md` | Cấu trúc kiểm toán toàn kho cho `architect` và `performance` |
| `ui-ux-pro-max` | `C:\Users\HOANG DINH\.agents\skills\ui-ux-pro-max\SKILL.md` | Kiểm toán responsive, tương phản WCAG AA, focus state, modal/scroll-lock cho `frontend` và `performance` |
| `swarm_pane` | `C:\Users\HOANG DINH\.gemini\antigravity\builtin\skills\swarm_pane\SKILL.md` | Quản lý `plan.json` hiển thị tiến độ Overview cho `coordinator` |
| `swarm_monitor` | `C:\Users\HOANG DINH\.gemini\antigravity\builtin\skills\swarm_monitor\SKILL.md` | Giám sát chống kẹt bảng chung cho `monitor` |

### B. Áp dụng trực tiếp cho các tác vụ mở rộng tiếp theo (đã cài, sẵn sàng dùng)
- `ponytail` còn lại (5): `ponytail-debt`, `ponytail-gain`, `ponytail-help`, `ponytail-review`, `ponytail-task-to-pr`.
- `chrome-devtools-plugin` (7): `a11y-debugging`, `chrome-devtools`, `cookie-debugging`, `debug-optimize-lcp`, `inspect-in-devtools`, `memory-leak-debugging`, `troubleshooting` (hữu ích khi kiểm thử runtime / LCP / cookie refresh token).
- `gemini-api` (`gemini-api-dev`): tham chiếu tích hợp `modules/ai` gọi Gemini API.
- `cloudflare` (2/24): `turnstile-spin` (khi bật lại `<SecurityGate>`), `web-perf` (Core Web Vitals).

### C. Áp dụng có điều kiện (tăng trưởng / SEO, ngoài phạm vi kỹ thuật đợt này)
- `marketing-skills` (một phần): `seo-audit`, `schema`, `site-architecture`, `cro`, `copywriting`, `analytics`, `conversion-tracking`, `emails`.

### D. Không áp dụng cho kiến trúc hiện tại
- `firebase/*` (13 skills): dự án không sử dụng Firebase (dùng SQL Server + Spring Security JWT).
- `cloudflare/*` (22/24 skills còn lại): dự án không chạy trên Cloudflare Workers / D1 / R2 / Durable Objects / Next.js.
- Các `marketing-skills` còn lại (45 skills): không thuộc phạm vi kiểm toán kỹ thuật.
- Các skill quản trị IDE/plugin nội bộ còn lại (`agy-customizations`, `plugin`, `theme`, `mcp-app-development`, ...).

## 3. Kết luận
- Không có skill giả định hoặc tự tạo.
- Toàn bộ agent đã đọc hướng dẫn `SKILL.md` tương ứng trước khi thao tác mã nguồn và lập báo cáo.
