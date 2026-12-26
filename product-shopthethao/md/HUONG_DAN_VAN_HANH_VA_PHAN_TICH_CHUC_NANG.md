# StyleStore — Phân tích Chức năng & Hướng dẫn Vận hành Chi tiết (User & Admin)

Tài liệu này phân tích hiện trạng thực tế của dự án **StyleStore** (gồm **Storefront** cho khách hàng, **Admin Portal** `/nhdinh`, Backend **Spring Boot** cổng `8081` và SQL Server `ProductShop`), đề xuất các chức năng nên bổ sung và hướng dẫn **từng bước thao tác** cho cả **Khách hàng** lẫn **Admin / Quản lý / Nhân viên**.

> **Tài liệu liên quan:** Xem [README.md](./README.md) để biết cấu hình `.env`, thứ tự chạy SQL migration, lệnh khởi chạy/build/test và xử lý sự cố kỹ thuật.

---

## Mục lục
1. [Tổng quan hiện trạng hệ thống](#1-tổng-quan-hiện-trạng-hệ-thống)
2. [Phân tích các chức năng còn thiếu & Đề xuất nâng cấp](#2-phân-tích-các-chức-năng-còn-thiếu--đề-xuất-nâng-cấp)
3. [Hướng dẫn thao tác phía Khách hàng (Storefront)](#3-hướng-dẫn-thao-tác-phía-khách-hàng-storefront)
4. [Hướng dẫn thao tác phía Quản trị (Admin Portal `/nhdinh`)](#4-hướng-dẫn-thao-tác-phía-quản-trị-admin-portal-nhdinh)
5. [Sơ đồ luồng nghiệp vụ chính](#5-sơ-đồ-luồng-nghiệp-vụ-chính)
6. [Kịch bản mẫu để Demo / Kiểm thử toàn hệ thống](#6-kịch-bản-mẫu-để-demo--kiểm-thử-toàn-hệ-thống)

---

## 1. Tổng quan hiện trạng hệ thống

### 1.1. Quy mô thực tế hiện tại
- **Database (`ProductShop` — SQL Server):** **32 bảng** đang hoạt động (đã dọn các bảng không dùng như `Cart_Items`, `Comment_Likes`, `Wishlist`, `Payments`, `administrative_regions`, `administrative_units`).
- **Backend (`ShopeTheThao_backend_stringboot`):** **29 REST `*API` controllers** + **3 Auth controllers** (`AuthController`, `TurnstileController`, `UserController`).
- **Frontend (`ShopeTheThao_frontend_react`):**
  - **10 trang Storefront** dành cho khách hàng (cộng trang Đăng nhập/OTP/OAuth2 và các trang thông tin tĩnh).
  - **22 trang Admin Portal** chia làm 4 nhóm menu trên Sidebar (`Tổng quan`, `Sản phẩm & Kho`, `Đơn hàng & Khuyến mãi`, `Người dùng & Hệ thống`).

### 1.2. Ma trận phân quyền 4 vai trò (`Sidebar.jsx` & `roles.js`)

| Vai trò | Tên hiển thị | Số trang Admin truy cập | Phạm vi quyền chính |
| :--- | :--- | :---: | :--- |
| **`ADMIN`** | Quản trị viên | **22 / 22** | Toàn quyền hệ thống, Voucher, Phân quyền, Xác thực OTP, Thùng rác, Đổi vai trò nhân viên, Nhật ký đầy đủ |
| **`MANAGER`** | Quản lý vận hành | **18 / 22** | Doanh thu, toàn quyền Sản phẩm/Kho/Phiếu nhập, Đơn hàng, Thông báo dịp lễ, Khách hàng, Nhân viên (không đổi role/xóa), Tài khoản bị khóa, Kiểm duyệt & phản hồi Bình luận, Lịch sử đăng nhập *(ẩn: Voucher, Phân quyền, Xác thực OTP, Thùng rác)* |
| **`STAFF`** | Nhân viên cửa hàng | **9 / 22** | Bảng điều khiển, xem Sản phẩm & Tồn kho theo size, Lập & In Phiếu nhập kho (không sửa/xóa), Xử lý Đơn hàng & In hóa đơn A4, Thông báo dịp lễ, xem Bình luận, Lịch sử đăng nhập cá nhân & khách hàng |
| **`USER`** | Người dùng | **0 / 22** | Chỉ sử dụng Storefront; truy cập `/nhdinh/*` sẽ bị chặn |

---

## 2. Phân tích các chức năng còn thiếu & Đề xuất nâng cấp

Qua đối chiếu trực tiếp giữa **Database**, **Backend API** và **Frontend UI**, dự án đã rất hoàn chỉnh cho luồng bán hàng & quản trị cốt lõi, nhưng vẫn còn các khoảng trống thực tế sau:

### 2.1. Ưu tiên CAO (Backend/DB đã có sẵn hoặc ảnh hưởng trực tiếp vận hành)

| # | Chức năng đề xuất | Hiện trạng thực tế trong code | Giá trị mang lại |
| :-: | :--- | :--- | :--- |
| 1 | **Trang Admin quản lý Góp ý / Liên hệ (`Feedback`)** | Backend đã có đầy đủ `FeedbackAPI.java` (`/get/all`, `/submit`, `/update-status/{id}/{status}`, `/respond/{id}` gửi email phản hồi). Storefront đã có `FeedbackModal` & trang Liên hệ, **nhưng chưa có trang Admin để xem và trả lời góp ý**. | Khép kín luồng CSKH, tránh sót góp ý của khách nằm trong DB. |
| 2 | **Trang Admin quản lý Màu sắc (`Colors`)** | Backend đã có `ColorAPI.java`, bảng `dbo.Colors` và `ProductForm` đang tải `/colors/get/all`, **nhưng chưa có trang CRUD Màu sắc trong Admin** (khác với Kích cỡ, Thương hiệu, Danh mục). | Admin tự thêm màu mới (VD: *Xanh rêu*, *Be kem*, *Cam đất*) mà không cần sửa SQL tay. |
| 3 | **Trang Admin quản lý Lý do hủy đơn & Lý do khóa tài khoản** | Backend đã có `CancelReasonAPI.java` và `LockReasonsAPI.java` (`dbo.cancel_reasons`, `dbo.lock_reasons`), nhưng chưa có màn hình Admin để thêm/sửa danh sách lý do mẫu. | Chuẩn hóa thống kê nguyên nhân hủy đơn / khóa tài khoản. |
| 4 | **Làm rõ / Hoàn thiện phương thức thanh toán ở Checkout** | Trang `User/Checkout/index.jsx` vẫn hiển thị 2 lựa chọn mô phỏng `card_sandbox` và `qr_sandbox`. Ở `OrderCheckoutService.java`, nếu chọn khác `COD`, hệ thống tự đặt `payment_status = "PAID"` mà **không qua cổng thanh toán thật** (do bảng `Payments` đã gỡ). | **Nên chọn 1 trong 2 hướng:** (a) Ẩn 2 nút Sandbox nếu chỉ bán COD, hoặc (b) tích hợp cổng thật (VNPay / MoMo / PayOS VietQR) có webhook xác thực chữ ký. |
| 5 | **Đồng bộ lại số liệu trong `README.md`** | *(Đã hoàn tất)* Đã cập nhật `README.md` sang cấu trúc 3 file SQL (`SQLDUAN.sql`, `DULIEU.sql`, `DIA_GIOI_VN.sql`) và số trang Admin thực tế `22/22`. | Tài liệu dự án khớp 100% với code. |

### 2.2. Ưu tiên TRUNG BÌNH (Nâng tầm thương mại điện tử thực tế)

| # | Chức năng đề xuất | Mô tả & Lý do |
| :-: | :--- | :--- |
| 6 | **Quản lý Đổi / Trả hàng & Hoàn tiền (RMA)** | Storefront có cam kết *"Đổi size tận nhà 30 ngày"* nhưng hệ thống chưa có luồng khách gửi yêu cầu đổi/trả, Admin duyệt và tự hoàn tồn kho. |
| 7 | **Xuất báo cáo Excel / CSV** | Đã có in A4 cho Hóa đơn & Phiếu nhập, nên bổ sung nút xuất `.xlsx`/`.csv` cho Đơn hàng, Doanh thu, Tồn kho, Phiếu nhập để phục vụ kế toán/báo cáo. |
| 8 | **Quản lý Banner / Slideshow & Flash Sale trên Admin** | Đã có *Thông báo dịp lễ (Popup)* và *Voucher*, nếu thêm CRUD Banner trang chủ và chương trình Flash Sale theo khung giờ (giá giảm có đếm ngược), đội marketing sẽ chủ động 100%. |
| 9 | **Đánh giá có ảnh/video + nhãn "Đã mua hàng"** | `Comments` hiện hỗ trợ sao, ẩn/hiện và phản hồi chính thức từ `StyleStore`. Thêm đính kèm ảnh thực tế và xác minh khách đã có đơn `DELIVERED` sẽ tăng độ tin cậy đáng kể. |
| 10 | **Tích hợp đơn vị vận chuyển (GHN / GHTK / Viettel Post)** | Tự động tính phí ship theo Tỉnh/Phường (đã có dữ liệu 34 Tỉnh/Thành & 3.321 Phường/Xã), sinh mã vận đơn và theo dõi hành trình giao hàng. |
| 11 | **Trang Cấu hình cửa hàng (Site Settings)** | Gom các thông số đang hardcode (Hotline `1900 6868`, ngưỡng freeship `500.000₫`, phí ship mặc định, email liên hệ, mạng xã hội) vào 1 bảng cấu hình trên Admin. |
| 12 | **Thông báo Email tự động khi đổi trạng thái đơn / phản hồi bình luận** | Hiện mới gửi email khi đặt hàng thành công & OTP. Gửi thêm email khi đơn chuyển sang *Đang giao*, *Đã giao*, *Đã hủy* hoặc khi Shop trả lời câu hỏi ở bình luận. |

### 2.3. Ưu tiên MỞ RỘNG (Dài hạn khi lượng người dùng lớn)

| # | Chức năng đề xuất | Mô tả & Lý do |
| :-: | :--- | :--- |
| 13 | **Đồng bộ Giỏ hàng & Yêu thích lên Database** | Hiện tại đã dọn bảng `Cart_Items` và `Wishlist` nên dữ liệu giỏ/yêu thích lưu ở `localStorage` của trình duyệt. Khi khách đổi từ máy tính sang điện thoại sẽ không thấy giỏ cũ. |
| 14 | **Phân trang Server-side đồng bộ** | Hiện một số bảng Admin (`Comments`, `Accounts`, `UserHistory`, `Vouchers`...) tải danh sách rồi phân trang phía Client. Khi dữ liệu > 5.000 dòng nên chuyển sang query `Pageable` từ SQL Server. |
| 15 | **Xác thực 2 lớp (2FA / OTP bắt buộc) cho `ADMIN`** | Bảo vệ tài khoản quyền cao nhất trước nguy cơ lộ mật khẩu. |
| 16 | **Gợi ý size tự động / Chatbot tư vấn** | Nhập chiều cao – cân nặng để gợi ý size (dựa trên bảng size áo/giày sẵn có ở trang chi tiết sản phẩm) và giải đáp nhanh tồn kho. |

---

## 3. Hướng dẫn thao tác phía Khách hàng (Storefront)

Địa chỉ mặc định: `http://localhost:3000`

### 3.1. Vào trang chủ & Thông báo dịp lễ (Popup)
1. Khách mở trang chủ `/`.
2. Nếu Admin đang bật một chiến dịch **Thông báo & Dịp lễ** còn hạn, popup lễ hội (Tết, Noel, Sale...) sẽ hiển thị.
3. Khách có thể bấm nút kêu gọi hành động (CTA), bấm **Đóng** / dấu `X`, hoặc tick **Không hiển thị lại hôm nay** để tạm ẩn trong ngày.

### 3.2. Đăng ký tài khoản nhanh (2 cách)
**Cách 1 — Email + OTP (nhanh, không bắt buộc mật khẩu ngay):**
1. Bấm **Đăng nhập / Đăng ký** trên Header (hoặc vào `/Cnhdinh/auth/login` → tab **Đăng ký**).
2. Nhập địa chỉ **Email** hợp lệ và hoàn tất xác thực **Cloudflare Turnstile** (nếu được yêu cầu).
3. Bấm **Gửi mã OTP**.
4. Mở hộp thư email, lấy **mã OTP 6 chữ số** → nhập vào màn hình xác thực (`/Cnhdinh/auth/otp`).
5. Xác nhận thành công → hệ thống **tự động đăng nhập và chuyển thẳng về trang chủ** (không cần đăng nhập lại lần 2). Các thông tin cá nhân khác có thể bổ sung sau trong Hồ sơ.

**Cách 2 — Tiếp tục với Google (OAuth 2.0):**
1. Bấm nút **Tiếp tục với Google**.
2. Chọn tài khoản Google trong popup → xác nhận.
3. Nếu email chưa có trong hệ thống, Backend tự tạo tài khoản mới; nếu đã có, tự động liên kết an toàn và đăng nhập ngay.

### 3.3. Đăng nhập & Quên mật khẩu
- **Đăng nhập bằng Mật khẩu:** Nhập tài khoản/Email + Mật khẩu → bấm **Đăng nhập**.
- **Đăng nhập nhanh bằng OTP:** Chọn phương thức **OTP qua email** → nhập Email → nhận mã 6 số → xác thực để vào thẳng tài khoản.
- **Đăng nhập Google:** Bấm **Tiếp tục với Google**.
- **Phiên đăng nhập:** Access Token hiệu lực **30 phút**, Refresh Token **60 phút**; khi tải lại trang vẫn giữ trạng thái đăng nhập trong thời hạn.

### 3.4. Cập nhật Hồ sơ, Sổ địa chỉ 34 Tỉnh/Thành & Tạo/Đổi mật khẩu
1. Bấm vào **Avatar / Tên** góc phải Header → chọn **Hồ sơ cá nhân** (`/Cnhdinh/user/profile`).
2. Có **3 tab chính**:
   - **Thông tin cá nhân:** Tải ảnh đại diện mới, cập nhật Họ tên, Số điện thoại, Ngày sinh, Giới tính → nhấn **Lưu**.
   - **Địa chỉ giao hàng:** Thêm/sửa/xóa địa chỉ nhận hàng bằng bộ chọn hành chính Việt Nam 2 cấp (**34 Tỉnh/Thành → 3.321 Phường/Xã**, có tìm kiếm không dấu) + số nhà/đường → đặt làm địa chỉ mặc định.
   - **Tạo mật khẩu & Bảo mật** (hoặc **Đổi mật khẩu & Bảo mật** nếu đã có mật khẩu): Với tài khoản tạo bằng OTP/Google, nhập mật khẩu mới (tối thiểu `8` ký tự) và xác nhận để sau này có thể đăng nhập bằng cả mật khẩu lẫn OTP/Google.

### 3.5. Tìm kiếm, Lọc sản phẩm & Yêu thích
1. Gõ từ khóa trên thanh tìm kiếm (hỗ trợ **tiếng Việt không dấu**, VD: `giay chay bo` vẫn ra *Giày chạy bộ*, `ao nike` vẫn ra *Áo Nike*).
2. Hoặc duyệt theo menu: **Sản phẩm**, **Hàng mới**, **Bán chạy**, **Thương hiệu**, **Outlet** (`/Cnhdinh/shop/products`).
3. Lọc theo danh mục, thương hiệu, khoảng giá hoặc sắp xếp.
4. Bấm biểu tượng **Trái tim** trên thẻ sản phẩm để lưu vào **Danh sách yêu thích** (`/Cnhdinh/user/wishlist`).

### 3.6. Xem chi tiết sản phẩm & Chọn biến thể Màu – Size
1. Bấm vào sản phẩm để mở `/Cnhdinh/shop/seefulldetails/:productId`.
2. Bấm **Bảng hướng dẫn size** nếu cần tham khảo chiều cao/cân nặng (áo) hoặc chiều dài bàn chân `cm` / EU / US (giày).
3. Chọn **Màu sắc** và **Kích cỡ (Size)**:
   - **Hình ảnh chính tự động đổi** theo đúng màu sắc đã chọn.
   - **Giá bán** và **số lượng tồn kho** cập nhật ngay theo biến thể `(Size + Màu)` thực tế.
4. Điều chỉnh **Số lượng** → bấm **Thêm vào giỏ hàng** (hoặc **Mua ngay** để chuyển thẳng tới Thanh toán).

### 3.7. Quản lý Giỏ hàng
1. Bấm biểu tượng **Giỏ hàng** trên Header (mở ngăn kéo nhanh `CartDrawer`) hoặc vào `/Cnhdinh/user/cart`.
2. Tăng/giảm số lượng, xóa sản phẩm không mua hoặc xem tạm tính (miễn phí vận chuyển cho đơn đủ ngưỡng `500.000₫`).
3. Bấm **Tiến hành thanh toán**.

### 3.8. Đặt hàng & Thanh toán (`/Cnhdinh/user/checkout`)
1. **Nếu chưa đăng nhập:** Hệ thống tự chuyển sang trang Đăng nhập. Sau khi đăng nhập xong, sẽ **tự quay lại trang Thanh toán** và **tự điền sẵn toàn bộ thông tin cá nhân/địa chỉ giao hàng mới nhất**.
2. Kiểm tra/chọn **Địa chỉ giao hàng** (từ sổ địa chỉ đã lưu hoặc nhập mới với bộ chọn 34 Tỉnh/Thành – Phường/Xã) và nhập **Ghi chú đơn hàng** (nếu có).
3. **Áp dụng Mã giảm giá (Voucher):**
   - Mã Voucher **không tự hiển thị sẵn** — khách nhập đúng mã (VD: `TET2027`, `SUMMER50K`) vào ô Voucher và bấm **Áp dụng**.
   - Hệ thống kiểm tra tính hợp lệ phía Backend (còn hạn, còn lượt, đạt giá trị đơn tối thiểu, **mỗi tài khoản chỉ dùng mỗi mã đúng 1 lần**).
   - Khi hợp lệ, hiển thị rõ **số tiền được giảm** và **tổng tiền còn lại phải trả**.
4. **Chọn phương thức thanh toán:**
   - **Thanh toán khi nhận hàng (COD)** — phương thức thực tế chính.
   - *(Ghi chú: 2 tùy chọn `Sandbox thử nghiệm` hiện chỉ dùng mô phỏng kiểm thử, không trừ tiền thật.)*
5. Bấm **Đặt hàng** (có cơ chế `Idempotency Key` chống bấm đúp tạo trùng 2 đơn).
6. **Kết quả:** Hệ thống trừ tồn kho chuẩn xác, tạo đơn ở trạng thái **Chờ xử lý** và tự động gửi **email xác nhận đơn hàng** (gồm mã đơn, danh sách sản phẩm, tổng tiền, phương thức thanh toán và địa chỉ giao hàng).

### 3.9. Theo dõi đơn hàng & Lịch sử đơn hàng
- **Kiểm tra đơn đang xử lý (`/Cnhdinh/user/checkorders`):** Xem trạng thái (`Chờ xử lý` → `Đang giao hàng` → `Đã giao hàng` / `Đã hủy`). Khi đơn còn ở trạng thái cho phép, khách có thể thực hiện hủy đơn kèm lý do.
- **Lịch sử đơn hàng (`/Cnhdinh/user/ordershistory`):** Tra cứu toàn bộ các đơn đã hoàn tất hoặc đã hủy.

### 3.10. Đánh giá / Bình luận sản phẩm & Xem phản hồi từ StyleStore
1. Mở trang chi tiết sản phẩm (`/Cnhdinh/shop/seefulldetails/:productId`) → chuyển tới tab **Bình luận**.
2. (Cần đăng nhập) Chọn số **sao đánh giá** (`1–5`), nhập nội dung câu hỏi/nhận xét (`4–2000` ký tự) → bấm **Gửi bình luận**.
3. Khi Quản trị viên / Quản lý trả lời, phản hồi chính thức sẽ hiển thị ngay bên dưới bình luận gốc kèm huy hiệu **`Phản hồi từ StyleStore`** và dấu tích xác minh.

### 3.11. Gửi góp ý / Liên hệ cửa hàng
1. Mở nút **Góp ý** (Feedback Modal) hoặc vào trang **Liên hệ** (`/contact`).
2. Nhập **Email** hợp lệ và **Nội dung góp ý** (tối thiểu `5` ký tự) → bấm **Gửi**.
3. Hệ thống lưu vào bảng `Feedback` và gửi email xác nhận đã tiếp nhận.

---

## 4. Hướng dẫn thao tác phía Quản trị (Admin Portal `/nhdinh`)

Đăng nhập bằng tài khoản **`ADMIN`**, **`MANAGER`** hoặc **`STAFF`** tại `/Cnhdinh/auth/login` → hệ thống tự đưa vào `/nhdinh`. Các mục/nút không thuộc quyền sẽ **tự động ẩn hoàn toàn** trên giao diện và bị chặn cả ở Backend.

### 4.1. Tổng quan: Bảng điều khiển & Biểu đồ phân tích
- **Bảng điều khiển (`/nhdinh`):** Xem nhanh các chỉ số đơn hàng, doanh thu, cảnh báo **tồn kho thấp** (`≤ 15` sản phẩm/biến thể) và các lối tắt nghiệp vụ theo đúng vai trò.
- **Biểu đồ & Phân tích (`/nhdinh/charts`):** *(ADMIN, MANAGER)* Theo dõi biểu đồ doanh thu, đơn hàng theo thời gian để ra quyết định nhập hàng và khuyến mãi.

### 4.2. Quy trình chuẩn TẠO SẢN PHẨM MỚI đầy đủ (từng bước)

Để một sản phẩm hiển thị đẹp, đổi đúng ảnh theo màu và bán được đúng giá/tồn kho, hãy làm theo đúng thứ tự sau:

**Bước 1 — Chuẩn bị dữ liệu nền (nếu chưa có):**
1. Vào **Sản phẩm & Kho → Danh mục** (`/nhdinh/catalog/categories`): Thêm danh mục mới (VD: *Giày chạy bộ*, *Áo thun thể thao*).
2. Vào **Sản phẩm & Kho → Thương hiệu** (`/nhdinh/inventory/brands`): Thêm thương hiệu (VD: *Nike*, *Adidas*, *Garmin*).
3. Vào **Sản phẩm & Kho → Kích cỡ** (`/nhdinh/inventory/sizes`): Thêm các size cần dùng (VD: `S`, `M`, `L`, `XL` hoặc `39`, `40`, `41`, `42`).
4. Vào **Sản phẩm & Kho → Thuộc tính** (`/nhdinh/catalog/product-attributes`): Thêm đặc tính sản phẩm (chất liệu, form dáng, công nghệ...) nếu cần.
   *(Lưu ý: Màu sắc lấy từ bảng `dbo.Colors` đã có sẵn; nếu muốn thêm màu mới mà chưa có UI, thêm trực tiếp trong DB `dbo.Colors`.)*

**Bước 2 — Tạo sản phẩm tại `/nhdinh/catalog/products`:** *(ADMIN, MANAGER)*
1. Bấm nút **Thêm sản phẩm**.
2. Điền thông tin cơ bản:
   - **Tên sản phẩm** (bắt buộc).
   - **Mô tả sản phẩm** (bắt buộc).
   - **Danh mục** (bắt buộc — có ô tìm kiếm).
   - **Thương hiệu** (tùy chọn).
   - **Trạng thái xuất bản:**
     - `ACTIVE`: Đang kinh doanh (hiện ngoài cửa hàng).
     - `DRAFT`: Bản nháp (chỉ lưu nội bộ, chưa bán).
     - `ARCHIVED`: Lưu trữ (tạm ngưng kinh doanh).
3. **Tải hình ảnh & Gắn màu sắc (Tối đa 10 ảnh):**
   - Bấm **`+ Upload`** (chấp nhận `.png`, `.jpg`, `.jpeg`, `.webp`).
   - **Ảnh #1 (có ngôi sao đỏ):** Hiển thị làm **ảnh bìa mặc định** ngoài trang chủ/danh sách. Có thể bấm **Đặt ảnh bìa** trên bất kỳ ảnh nào để đưa lên vị trí `#1`.
   - **Ảnh #2:** Hiển thị khi khách rê chuột (**hover**) vào thẻ sản phẩm.
   - **Gắn Màu sắc cho từng ảnh:** Ở khung bên dưới ảnh, chọn đúng màu tương ứng (VD: ảnh giày đỏ gắn màu *Đỏ*, ảnh giày đen gắn màu *Đen*). Khi khách chọn size & màu ngoài cửa hàng, ảnh sẽ **tự động chuyển đúng màu đó**. Để trống nếu là ảnh *Màu chung*.
4. **Nhập Giá bán gốc / mặc định (₫):**
   - Tối thiểu `1.000₫` (tối đa `1.000.000.000₫`).
   - Khi thêm dòng kích cỡ mới, giá này được tự điền sẵn; giá hiển thị ngoài cửa hàng luôn đồng bộ theo mức giá thấp nhất của các biến thể.
5. **Thêm các biến thể Kích cỡ – Màu sắc – Tồn kho – Giá (`SizeFields`):**
   - Bấm nút **Thêm size / biến thể** để tạo từng dòng:
     - **Kích cỡ** (bắt buộc)
     - **Màu sắc** (tùy chọn — nên chọn khớp với màu ảnh đã gắn ở bước 3)
     - **Tồn kho** (bắt buộc, `≥ 0`)
     - **Giá bán (₫)** (bắt buộc, `≥ 1.000₫` — có thể đặt giá khác nhau theo từng size/màu)
   - Trường **Tổng số lượng tồn kho** ở trên sẽ tự động cộng dồn từ tất cả các dòng biến thể.
6. Bấm **Lưu / Tạo sản phẩm**. Danh sách ngoài Storefront tự động làm mới ngay.

**Bước 3 — Chỉnh sửa hoặc Xóa sản phẩm:**
- Bấm nút **Sửa** (biểu tượng cây bút) ở cột `Thao tác` để cập nhật tên, ảnh, màu, giá hoặc thêm/bớt biến thể.
- Bấm nút **Xóa** (biểu tượng thùng rác đỏ) để xóa mềm (chỉ `ADMIN` có thể vào Thùng rác khôi phục lại).

### 4.3. Quản lý Tồn kho theo size (`/nhdinh/catalog/product-sizes`)
- Xem toàn bộ danh sách biến thể `(Sản phẩm · Size · Màu · SKU · Giá · Tồn kho)`.
- Dùng ô tìm kiếm không dấu để kiểm tra nhanh size nào sắp hết hàng hoặc cần bổ sung.

### 4.4. Quản lý Nhà cung cấp & Lập Phiếu nhập kho
**Bước 1 — Thêm Nhà cung cấp (`/nhdinh/inventory/suppliers`):** *(ADMIN, MANAGER)*
- Bấm thêm nhà cung cấp → nhập tên, SĐT, email, địa chỉ → Lưu.

**Bước 2 — Lập Phiếu nhập kho (`/nhdinh/inventory/stock-receipts`):** *(ADMIN, MANAGER, STAFF)*
1. Bấm **Tạo phiếu nhập kho**.
2. Chọn **Nhà cung cấp** (hỗ trợ tìm kiếm tiếng Việt không dấu).
3. Chọn **Ngày nhập kho** (không được chọn ngày tương lai).
4. Nhập **Ghi chú chứng từ** (VD: *"Nhập bổ sung lô hàng mùa giải mới"*).
5. Ở mục **Danh sách biến thể SKU nhập kho**:
   - Chọn **Sản phẩm – Size – Màu – SKU** (có hiển thị sẵn số tồn hiện tại).
   - Nhập **Số lượng nhập** (mặc định điền sẵn `10`).
   - Nhập **Đơn giá nhập (₫)** (mặc định gợi ý `70%` giá bán).
   - Bấm nút **Thêm dòng** nếu nhập nhiều biến thể trong cùng 1 phiếu.
6. Bấm **Lưu phiếu nhập** → hệ thống **tự động cộng thêm số lượng vào tồn kho** của đúng biến thể SKU tương ứng.

**Bước 3 — Xem trước & In Phiếu nhập A4:**
- Bấm nút **In / Xem trước** ở cột `Thao tác` → kiểm tra bố cục khổ A4 → bấm **In phiếu nhập** (khi in tự động ẩn các nút Đóng/In).
- *(Lưu ý: `STAFF` chỉ được tạo mới và in phiếu; `ADMIN` và `MANAGER` mới được sửa/xóa phiếu.)*

### 4.5. Quy trình xử lý Đơn hàng & In Hóa đơn chi tiết A4
**Tại `/nhdinh/invoices` (Quản lý đơn hàng — có 4 tab trạng thái):**
1. **`Chờ xử lý`:** Đơn mới do khách đặt. Kiểm tra thông tin người nhận, sản phẩm, số lượng, voucher đã áp và tổng tiền → bấm nút xác nhận / chuyển sang **`Đang giao hàng`**.
2. **`Đang giao hàng`:** Theo dõi giao vận. Khi khách đã nhận hàng & thanh toán xong → chuyển sang **`Đã giao hàng`**.
3. **`Đã giao hàng`:** Đơn hoàn tất (ghi nhận vào doanh thu chính thức).
4. **`Đã hủy`:** Các đơn bị khách hoặc shop hủy (tự động cập nhật tồn kho theo nghiệp vụ hủy đơn).

**Xem & In Hóa đơn chi tiết A4:**
- Bấm biểu tượng **Xem / In hóa đơn** trên đơn hàng (hoặc mở mục **Chi tiết hóa đơn** `/nhdinh/invoices/detailed`).
- Kiểm tra thông tin khách, bảng sản phẩm – biến thể, chiết khấu voucher, phí ship, tổng cộng → bấm **In hóa đơn** (khổ A4 chuẩn, tự ẩn thanh nút khi in).

### 4.6. Quản lý Mã giảm giá — Voucher (`/nhdinh/vouchers`) *(Chỉ `ADMIN`)*
1. Bấm **Tạo Voucher mới**.
2. Điền thông tin:
   - **Mã Voucher:** In hoa, không dấu (VD: `TET2027`, `FREESHIP50`).
   - **Hình thức giảm giá:** Chọn **Phần trăm (`%`)** hoặc **Số tiền cố định (`₫`)**.
   - **Giá trị giảm:** Số `%` hoặc số tiền `₫` giảm.
   - **Giảm tối đa (₫):** *(Chỉ hiện khi chọn `%` — bỏ trống nếu không giới hạn trần giảm.)*
   - **Đơn hàng tối thiểu (₫):** Ngưỡng tối thiểu để khách được áp mã.
   - **Giới hạn tổng lượt sử dụng:** Bỏ trống nếu không giới hạn.
   - **Thời gian áp dụng (`dateRange`):** Chọn **Ngày bắt đầu → Ngày kết thúc** (linh hoạt tạo sẵn cho các dịp lễ).
3. Lưu lại. Khi đang trong hạn và bật kích hoạt, khách hàng nhập đúng mã ở trang Checkout sẽ được trừ tiền chính xác (mỗi khách chỉ dùng mỗi mã **1 lần**).
4. Có nút **Sao chép mã** nhanh và thanh tiến độ lượt đã dùng trong bảng.

### 4.7. Quản lý Thông báo & Dịp lễ (`/nhdinh/announcements`) *(ADMIN, MANAGER, STAFF)*
1. Bấm **Tạo thông báo mới**.
2. Chọn 1 trong 2 chế độ thiết kế:
   - **Mẫu thiết kế sẵn (`TEMPLATE`):** Chọn template lễ hội, nhập tên chiến dịch, tiêu đề, phụ đề, lời chúc, nhãn nút CTA và đường dẫn khi bấm.
   - **Import Code `HTML/CSS/JS` (`CUSTOM_CODE`):** Dán trực tiếp mã HTML/CSS/JS (hệ thống tự tách/chuẩn hóa nếu dán nguyên file HTML đầy đủ) để tạo hiệu ứng động phong phú (pháo hoa, hoa mai rơi, thiệp chúc Tết...).
3. Đặt **Mức ưu tiên**, **Phạm vi & Tần suất hiển thị** và **Lịch hiển thị** (bắt đầu – kết thúc).
4. Bấm **Xem trước** ngay trong form để kiểm tra giao diện thật → bật trạng thái **Đang hiển thị** (`LIVE`) và bấm **Lưu**.
5. Lọc nhanh theo trạng thái: `Đang hiển thị` / `Đã lên lịch` / `Đang tắt` / `Hết hạn`.

### 4.8. Quản lý Khách hàng & Khóa / Mở khóa tài khoản độc lập
Tại **Người dùng & Hệ thống → Khách hàng** (`/nhdinh/users/accounts`): *(ADMIN, MANAGER)*
- Xem thống kê tổng thực tế từ Backend (không đếm sai theo trang hiện tại), tìm kiếm tiếng Việt không dấu theo tên/email/SĐT/ID.
- **Thêm / Sửa khách hàng:** Bấm nút tương ứng ở thanh công cụ / cột `Thao tác`.
- **Khóa tài khoản nhanh (ĐỘC LẬP với form sửa):**
  1. Ở cột `Thao tác` bên ngoài bảng, bấm nút **Khóa tài khoản** (hoạt động ngay cả khi khách chưa điền đủ ngày sinh/SĐT/địa chỉ).
  2. Nhập **Lý do khóa** trong popup nhỏ → bấm **Xác nhận khóa**.
- **Mở khóa nhanh:** Với tài khoản đang bị khóa, nút đổi thành **Mở khóa** → bấm xác nhận để mở lại ngay.

### 4.9. Quản lý Nhân viên, Đổi vai trò & Tài khoản bị khóa
- **Nhân viên (`/nhdinh/users/staff`):**
  - `ADMIN` và `MANAGER`: Thêm, sửa thông tin, khóa/mở khóa nhân viên.
  - **Chỉ `ADMIN`:** Thấy và dùng được nút **Đổi vai trò** (chuyển linh hoạt giữa `ADMIN` / `MANAGER` / `STAFF` / `USER` khi nhân sự thăng/điều chuyển chức vụ) và nút **Xóa** nhân viên.
- **Tài khoản bị khóa (`/nhdinh/users/accounts/lock`):** Xem tập trung toàn bộ tài khoản đang bị khóa (đồng bộ 100% số lượng với trang Khách hàng & Xác thực OTP), xem lý do khóa và mở khóa nhanh.

### 4.10. Kiểm duyệt & Phản hồi Bình luận khách hàng (`/nhdinh/users/comments`)
- **Bộ lọc góc phải trên:** Chuyển nhanh giữa `Tất cả`, `Chưa phản hồi` (kèm số lượng cần trả lời), `Đã phản hồi` và `Đang ẩn`.
- **Tìm kiếm:** Gõ không dấu theo nội dung bình luận, tên sản phẩm, tên khách hàng hoặc nội dung đã phản hồi.
- **Phản hồi bình luận *(ADMIN, MANAGER)*:**
  1. Bấm nút **Phản hồi** (biểu tượng mũi tên xanh `Reply`) ở cột `Thao tác`.
  2. Modal mở ra hiển thị sẵn ngữ cảnh bình luận gốc (tên khách, tên sản phẩm, số sao, nội dung).
  3. Chọn nhanh 1 trong **4 gợi ý trả lời nhanh** (cảm ơn, báo ngày về hàng, hỗ trợ hotline, cảm ơn góp ý) hoặc tự soạn nội dung (`2–2000` ký tự).
  4. Bấm **Gửi phản hồi** → câu trả lời hiện ngay dưới bình luận dạng thẻ **`StyleStore (...)`** và đồng thời hiện ngoài trang chi tiết sản phẩm.
- **Sửa / Xóa phản hồi:** Trên từng thẻ phản hồi có nút cây bút (**Sửa**) và thùng rác (**Xóa**).
- **Ẩn / Hiện bình luận:** Bấm biểu tượng **Mắt / Mắt gạch chéo** để tạm ẩn bình luận không phù hợp khỏi trang sản phẩm.
- *(Lưu ý: `STAFF` chỉ có quyền xem danh sách bình luận, không thấy các nút thao tác.)*

### 4.11. Phân quyền vai trò & Xác thực OTP *(Chỉ `ADMIN`)*
- **Phân quyền (`/nhdinh/users/roles`):** Xem 4 vai trò cốt lõi của hệ thống (`ADMIN`, `MANAGER`, `STAFF`, `USER`), mô tả và phạm vi quyền hạn từng vai trò.
- **Xác thực OTP (`/nhdinh/verification`):** Theo dõi toàn bộ trạng thái xác thực email OTP, thống kê thực tế từ Backend (trạng thái `Đã xác thực`, `Chưa xác thực`, `Hết hạn`, tổng `Tài khoản bị khóa` bấm chuyển nhanh sang trang khóa).

### 4.12. Nhật ký hoạt động & Chuông thông báo thời gian thực (SSE)
Tại **Người dùng & Hệ thống → Nhật ký hoạt động** (`/nhdinh/users/history`) và biểu tượng **Chuông** trên Header:
- **`ADMIN` (Cấp 4):** Xem toàn bộ **Nhật ký thao tác hệ thống** + **Lịch sử đăng nhập** của mọi vai trò; bấm mở **Chi tiết nhật ký** (với log đơn hàng có nút chuyển thẳng sang Quản lý đơn hàng / Chi tiết hóa đơn).
- **`MANAGER` (Cấp 3):** Chỉ xem **Lịch sử đăng nhập / đăng xuất** của cá nhân, `STAFF` và `USER` (ẩn hoàn toàn `ADMIN`, `MANAGER` khác và log thao tác hệ thống).
- **`STAFF` (Cấp 2):** Chỉ xem **Lịch sử đăng nhập / đăng xuất** của cá nhân và `USER`.
- Nút **Đánh dấu tất cả đã đọc** chỉ tác động đến các bản ghi nằm trong phạm vi quyền của người bấm.

### 4.13. Xóa mềm & Khôi phục dữ liệu trong Thùng rác (`/nhdinh/users/trash`) *(Chỉ `ADMIN`)*
- Hỗ trợ **11 module**: `Sản phẩm`, `Danh mục`, `Thương hiệu`, `Nhà cung cấp`, `Kích cỡ`, `Thuộc tính`, `Biến thể`, `Khách hàng`, `Nhân viên`, `Bình luận`, `Phiếu nhập kho`.
- Khi cần lấy lại dữ liệu lỡ xóa nhầm:
  1. Bấm lối tắt **Thùng rác** ngay trên các trang quản lý hoặc vào `/nhdinh/users/trash`.
  2. Chọn tab module tương ứng (hoặc lọc ở tab `Tất cả`).
  3. Kiểm tra ai đã xóa (`deletedBy`), thời điểm xóa (`deletedAt`) và trạng thái trước đó (`previousStatus`).
  4. Bấm **Khôi phục** để đưa bản ghi về đúng trạng thái cũ mà không làm mất lịch sử đơn hàng hay liên kết khóa ngoại.

---

## 5. Sơ đồ luồng nghiệp vụ chính

### 5.1. Luồng Khách hàng mua hàng trên StyleStore
```mermaid
flowchart LR
    A["Trang chủ / Popup Dịp lễ"] --> B["Tìm kiếm không dấu / Lọc SP"]
    B --> C["Chi tiết SP: Chọn Màu & Size\n(Tự đổi ảnh & giá)"]
    C --> D["Thêm vào Giỏ hàng"]
    D --> E{"Đã đăng nhập?"}
    E -- "Chưa" --> F["Đăng nhập (Mật khẩu / OTP / Google)"]
    F --> G["Tự quay lại Checkout\n& điền sẵn địa chỉ mới nhất"]
    E -- "Rồi" --> G
    G --> H["Nhập Voucher (tùy chọn)\nKiểm tra 1 lần/mã"]
    H --> I["Đặt hàng (COD)\n+ Gửi Email xác nhận"]
    I --> J["Theo dõi đơn & Đánh giá SP\nNhận phản hồi từ StyleStore"]
```

### 5.2. Luồng Admin vận hành Sản phẩm – Kho – Đơn hàng
```mermaid
flowchart TD
    A["Danh mục · Thương hiệu · Kích cỡ · Thuộc tính"] --> B["Tạo sản phẩm mới\n(Upload ảnh gắn Màu + Biến thể Size/Màu/Giá)"]
    B --> C["Lập Phiếu nhập kho\n(Chọn Nhà cung cấp & SKU)"]
    C --> D["Tự động cộng Tồn kho biến thể\n& In phiếu nhập A4"]
    D --> E["Khách đặt đơn\n(Chờ xử lý)"]
    E --> F["Admin/Staff xác nhận -> Đang giao hàng\n& In Hóa đơn A4"]
    F --> G["Đã giao hàng\n(Cộng doanh thu Biểu đồ)"]
    E -. "Hủy đơn" .-> H["Đã hủy"]
    B -. "Xóa nhầm" .-> I["Thùng rác (Chỉ ADMIN)\nKhôi phục đúng trạng thái cũ"]
```

---

## 6. Kịch bản mẫu để Demo / Kiểm thử toàn hệ thống

Khi cần trình diễn đồ án hoặc kiểm thử tổng thể, hãy chạy theo thứ tự sau để thể hiện đầy đủ giá trị hệ thống:

1. **Quản trị tạo dữ liệu (`ADMIN`):**
   - Tạo **1 Voucher** (VD: `DEMO20`, giảm `20%`, giảm tối đa `100.000₫`).
   - Bật **1 Thông báo dịp lễ** (mẫu sẵn hoặc Import Code HTML/CSS/JS).
   - Tạo **1 sản phẩm mới** có **2 màu**, gắn ảnh đúng cho từng màu, đặt **ảnh bìa #1**, thêm biến thể size/màu.
   - Tạo **1 Phiếu nhập kho** cộng thêm tồn kho cho sản phẩm vừa tạo → mở **Xem trước & In A4**.
2. **Khách hàng mua sắm (`USER`):**
   - Mở trang chủ thấy **Popup dịp lễ**.
   - Tìm kiếm không dấu sản phẩm vừa tạo → vào chi tiết → đổi màu thấy **ảnh đổi đúng màu**, đổi size thấy **giá & tồn kho đổi đúng**.
   - Đăng ký mới bằng **Email OTP** (hoặc **Google OAuth**) → tự đăng nhập → cập nhật **Hồ sơ & Địa chỉ 34 Tỉnh/Thành**.
   - Vào **Checkout** (tự điền sẵn địa chỉ) → nhập `DEMO20` thấy **trừ đúng tiền** → Đặt hàng → kiểm tra **email xác nhận đơn**.
   - Gửi **1 bình luận / câu hỏi** trên sản phẩm vừa mua.
3. **Vận hành & Phân quyền (`ADMIN` → `MANAGER` → `STAFF`):**
   - Trên **`ADMIN`**: Xử lý đơn `Chờ xử lý` → `Đang giao` → `Đã giao` + **In hóa đơn A4** → vào **Bình luận** lọc `Chưa phản hồi` và bấm **Phản hồi** → quay lại trang sản phẩm khách thấy thẻ **Phản hồi từ StyleStore** → mở **Nhật ký hoạt động** (SSE) → xóa thử 1 bản ghi và **Khôi phục từ Thùng rác**.
   - Chuyển sang **`MANAGER`**: Cho thấy các mục *Voucher, Phân quyền, Xác thực OTP, Thùng rác* đã ẩn và chỉ thấy lịch sử đăng nhập cấp dưới.
   - Chuyển sang **`STAFF`**: Cho thấy chỉ hiển thị **9/22** trang được phép, không sửa/xóa được sản phẩm hay phiếu nhập.
