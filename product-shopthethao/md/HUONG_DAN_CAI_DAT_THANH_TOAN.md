# HƯỚNG DẪN CÀI ĐẶT & KÍCH HOẠT THANH TOÁN — StyleStore VN

> Tài liệu tối giản dành cho **cá nhân / shop mới vận hành**, ưu tiên **Ngân hàng / VietQR / Thẻ quốc tế (`SEPAY_PG` & `SEPAY`)** song song **Tiền mặt (`COD`)**.  
> Đã gỡ bỏ hoàn toàn tích hợp ví điện tử MoMo để codebase gọn nhẹ, không yêu cầu giấy phép kinh doanh doanh nghiệp.  
> Cập nhật ngày: `26/12/2026`.

---

## 1. Các phương thức thanh toán trên StyleStore VN

Thứ tự hiển thị trên trang `/checkout` (**tự động chọn sẵn mục #1 khi được bật**):

| Thứ tự | Phương thức trên Web | Cổng Backend | Hỗ trợ | Yêu cầu để chạy |
|---:|---|---|---|---|
| **1** | **Ngân hàng / VietQR / Thẻ** | `SEPAY_PG` *(ưu tiên)* hoặc `SEPAY` | `SEPAY_PG`: VietQR, NAPAS QR, thẻ Visa/Master/JCB<br>`SEPAY`: VietQR trực tiếp về tài khoản cá nhân | `SEPAY_PG`: Dùng sẵn `SP-TEST-HD629267` để test Sandbox<br>`SEPAY`: **Không cần GPKD** với 6 NH `Online · dùng ngay` (MBBank, TPBank, ACB, VPBank, Sacombank, KienLongBank — **không có Techcombank**) |
| **2** | **Tiền mặt (COD)** | `COD` | Trả tiền mặt khi nhận hàng | Luôn sẵn sàng, không cần cấu hình |

---

## 2. File cấu hình duy nhất bạn cần sửa

Mở file (đã có trong `.gitignore`, **tuyệt đối không đẩy lên Git**):

```
product-shopthethao/ShopeTheThao_backend_stringboot/.env
```

*(Mẫu đầy đủ nằm ở `.env.example` cùng thư mục. **Không dán Secret Key / API Key vào khung chat.**)*

---

## 3. Mở HTTPS Tunnel khi test trên máy local

SePay cần gửi thông báo kết quả thanh toán (**IPN / Webhook**) về máy bạn qua đường link **HTTPS công khai** (không gọi được `localhost:8081`).

1. Tải **`cloudflared-windows-amd64.exe`** tại: https://github.com/cloudflare/cloudflared/releases
2. Mở PowerShell tại thư mục chứa file vừa tải và chạy (**giữ nguyên cửa sổ này không tắt trong lúc test**):
   ```powershell
   .\cloudflared-windows-amd64.exe tunnel --url http://localhost:8081
   ```
3. Copy đường link HTTPS được in ra, dạng:
   ```
   https://abc-xyz-123.trycloudflare.com
   ```
   *(Mỗi lần chạy lại Quick Tunnel sẽ có link mới — nhớ cập nhật lại vào Dashboard SePay.)*

---

## 4. CÁCH 1 (Khuyến nghị test ngay): Cổng SePay PG Sandbox (`SEPAY_PG`)

Dùng ngay màn hình **Cổng thanh toán SePay — Môi trường Test** (`MERCHANT ID: SP-TEST-HD629267`).

### Bước 1 — Lấy `SECRET KEY`
- Dùng lại `SECRET KEY` (`spsk_test_...`) lúc khởi tạo.
- Nếu quên (SePay chỉ hiển thị 1 lần), bấm link **Thông tin đơn vị** ngay dưới ô `SECRET KEY` để tạo lại key mới.

### Bước 2 — Điền vào `.env`
```properties
PAYMENT_MOCK_ENABLED=false

SEPAY_PG_ENABLED=true
SEPAY_PG_ENV=sandbox
SEPAY_PG_MERCHANT_ID=SP-TEST-HD629267
SEPAY_PG_SECRET_KEY=<dan_spsk_test_key_cua_ban>
# Để trống nếu không có IPN Secret Key riêng (tự dùng SEPAY_PG_SECRET_KEY)
SEPAY_PG_IPN_SECRET_KEY=
# Để trống để hiện đủ VietQR + NAPAS + Thẻ; hoặc ép riêng: BANK_TRANSFER | NAPAS_BANK_TRANSFER | CARD
SEPAY_PG_PAYMENT_METHOD=
```

### Bước 3 — Cấu hình IPN trên trang SePay PG
Tại ô **Cấu hình IPN nhận thông báo**, dán chính xác:
```
https://<link-trycloudflare-cua-ban>.trycloudflare.com/api/payments/webhook/sepay-pg/ipn
```
*(Chú ý đúng đuôi `/api/payments/webhook/sepay-pg/ipn`.)* → bấm **Lưu lại** → bấm **Gửi test** *(sau khi đã restart Backend ở Mục 6)*.

---

## 5. CÁCH 2 (Nhận tiền thật cá nhân, không cần GPKD): SePay Bank Webhook (`SEPAY`)

1. Đăng nhập `https://my.sepay.vn` → liên kết **1 trong 6 ngân hàng `Online · dùng ngay`**:
   - **MBBank** (`MB`), **TPBank** (`TPB`), **ACB** (`ACB`), **VPBank** (`VPB`), **Sacombank** (`STB`), **KienLongBank** (`KLB`).
   - *(Lưu ý: SePay **không** hỗ trợ Techcombank — khách dùng app Techcombank vẫn quét QR chuyển vào TK nhận bình thường.)*
2. Vào **Webhooks → Thêm Webhook**:
   - URL: `https://<link-trycloudflare-hoac-domain>/api/payments/webhook/sepay`
   - Sự kiện: chỉ biến động **Tiền vào (`in`)**.
   - Xác thực: chọn **HMAC-SHA256** (khuyến nghị) → copy Secret Key.
3. Điền vào `.env` (đặt `SEPAY_PG_ENABLED=false` để dùng VietQR trực tiếp này):
   ```properties
   PAYMENT_MOCK_ENABLED=false
   SEPAY_PG_ENABLED=false

   SEPAY_ENABLED=true
   SEPAY_BANK_CODE=MBBank
   SEPAY_BANK_DISPLAY_NAME=MBBank
   SEPAY_ACCOUNT_NUMBER=<so_tai_khoan_cua_ban>
   SEPAY_ACCOUNT_NAME=<TEN CHU TAI KHOAN IN HOA KHONG DAU>
   SEPAY_WEBHOOK_SECRET=<hmac_secret_tu_my_sepay_vn>
   SEPAY_API_BASE_URL=https://userapi.sepay.vn/v2
   SEPAY_API_TOKEN=<api_v2_token_de_doi_soat_tu_dong_neu_co>
   ```

---

## 6. Khởi động lại server & kiểm tra hoạt động

Mỗi lần sửa `.env`, tắt và chạy lại Backend `:8081`:

```powershell
# Cửa sổ 1 — Backend (:8081)
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
cd "c:\Users\HOANG DINH\Desktop\StyleStore\product-shopthethao\ShopeTheThao_backend_stringboot"
.\mvnw.cmd spring-boot:run

# Cửa sổ 2 — Frontend (:3000)
cd "c:\Users\HOANG DINH\Desktop\StyleStore\product-shopthethao\ShopeTheThao_frontend_react"
npm run dev
```

### Kiểm tra nhanh:
1. Mở `http://localhost:8081/api/payments/config` → kiểm tra `methods[0]` là `bank_transfer` (`enabled: true`, `provider: "SEPAY_PG"` hoặc `"SEPAY"`).
2. Mở `http://localhost:3000`, đăng nhập → thêm 1 sản phẩm vào giỏ → vào `/checkout`:
   - Kiểm tra **Ngân hàng / VietQR / Thẻ** đứng đầu và được **tự động chọn sẵn**.
   - Đặt đơn thử → chuyển sang `/payment/{id}` → bấm **"Tiếp tục tới Cổng SePay"** (hoặc quét mã VietQR).
   - Sau khi thanh toán, trang `/payment/{id}` tự kiểm tra mỗi 4 giây và chuyển sang **Đã thanh toán**.
   - Mở **Admin → Quản lý đơn hàng → Chi tiết đơn** để xem lịch sử thanh toán, **Đối soát API** hoặc **Đánh dấu hoàn tiền**.

---

## 7. Xử lý lỗi nhanh

| Triệu chứng | Nguyên nhân | Cách sửa |
|---|---|---|
| `/checkout` báo phương thức **"Chưa bật"** | Chưa restart `:8081` sau khi sửa `.env`, hoặc thiếu biến bắt buộc | Kiểm tra lại tên biến trong `.env`, lưu file và chạy lại `.\mvnw.cmd spring-boot:run` |
| IPN / Webhook trả về **`401 Unauthorized`** | Sai `SEPAY_PG_SECRET_KEY` / `SEPAY_PG_IPN_SECRET_KEY` / `SEPAY_WEBHOOK_SECRET` | Copy lại key chính xác (không thừa khoảng trắng), restart `:8081` |
| IPN / Webhook bị **`502` / Timeout** | Đóng cửa sổ `cloudflared` hoặc link Quick Tunnel đã đổi | Mở lại `cloudflared` và cập nhật link HTTPS mới lên SePay |
| Đã thanh toán nhưng web chưa tự `PAID` | IPN bị trễ / sai URL | Chờ 5–10 giây hoặc vào Admin bấm **Đối soát API** |

---

## 8. Checklist bảo mật trước khi chạy tiền thật (Production)

- [ ] `PAYMENT_MOCK_ENABLED=false` (chặn hoàn toàn endpoint mô phỏng, trả `403`).
- [ ] `SEPAY_PG_ENV=production` (nếu dùng SePay PG Live).
- [ ] Không commit `.env` lên Git; không chia sẻ Secret Key.
- [ ] Backend chạy bằng **domain HTTPS chính thức**.
- [ ] Sao lưu database `ProductShop` trước ngày Go-Live.
- [ ] Test 1 giao dịch thật giá trị nhỏ (2.000đ – 10.000đ) từ đặt đơn → thanh toán → webhook về → đơn tự `CONFIRMED` + `PAID` → email xác nhận → đối soát Admin.

---

## 9. Chế độ test nội bộ không cần key (chỉ dev/QA)

Đặt `PAYMENT_MOCK_ENABLED=true` trong `.env` và khởi động lại `:8081` để kiểm thử trọn giao diện (`Thanh toán thành công`, `Lệch tiền`, `Thất bại`, `Hết hạn`). **Bắt buộc đổi lại `PAYMENT_MOCK_ENABLED=false` khi gắn key thật hoặc deploy.**
