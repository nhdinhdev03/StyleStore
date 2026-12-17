/* ============================================================
   DULIEU.sql - Dữ liệu khởi tạo & đồng bộ an toàn cho ProductShop
   - Chạy idempotent (MERGE / IF NOT EXISTS) trên database ProductShop.
   - Tự động giữ nguyên các tài khoản thật (BCrypt) từ database cũ
     productShopessss (nếu có) mà KHÔNG thay đổi mật khẩu hay dữ liệu cũ.
   ============================================================ */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE ProductShop;
GO

/* ===================== 1. ĐỒNG BỘ TÀI KHOẢN THẬT TỪ DB CŨ (NẾU CÓ) ===================== */
IF DB_ID(N'productShopessss') IS NOT NULL
BEGIN
    INSERT INTO dbo.Accounts (
        id, email, phone, password_hash, fullname, image_url, birthday, gender, status, verified, points
    )
    SELECT
        src.id,
        LEFT(src.email, 254),
        LEFT(src.phone, 15),
        src.password,
        src.fullname,
        LEFT(src.image, 1000),
        src.birthday,
        CASE WHEN src.gender IN ('M', 'F', 'O') THEN src.gender ELSE NULL END,
        CASE WHEN src.status IN (0, 1, 2) THEN CAST(src.status AS TINYINT) ELSE 1 END,
        ISNULL(src.verified, 1),
        CASE WHEN ISNULL(src.points, 0) >= 0 THEN ISNULL(src.points, 0) ELSE 0 END
    FROM productShopessss.dbo.Accounts src
    WHERE src.password LIKE '$2%'
      AND NOT EXISTS (SELECT 1 FROM dbo.Accounts t WHERE t.id = src.id OR t.email = src.email);

    -- Đồng bộ vai trò tương ứng cho các tài khoản thật đã chuyển sang
    INSERT INTO dbo.Accounts_Roles (account_id, role_id)
    SELECT DISTINCT
        a.id,
        newRole.id
    FROM productShopessss.dbo.Accounts_Roles oldAr
    INNER JOIN productShopessss.dbo.Roles oldRole ON oldRole.id = oldAr.role_id
    INNER JOIN dbo.Accounts a ON a.id = oldAr.account_id
    INNER JOIN dbo.Roles newRole ON UPPER(newRole.name) = UPPER(oldRole.name)
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Accounts_Roles ar
        WHERE ar.account_id = a.id AND ar.role_id = newRole.id
    );

    -- Đồng bộ địa chỉ mặc định nếu tài khoản cũ có cột address
    INSERT INTO dbo.Account_Addresses (account_id, recipient_name, phone, province, ward, street, is_default)
    SELECT
        a.id,
        ISNULL(NULLIF(LTRIM(RTRIM(src.fullname)), N''), a.id),
        ISNULL(NULLIF(LTRIM(RTRIM(src.phone)), ''), '0900000000'),
        N'TP. Hồ Chí Minh',
        N'Phường Bến Nghé',
        LEFT(LTRIM(RTRIM(src.address)), 255),
        1
    FROM productShopessss.dbo.Accounts src
    INNER JOIN dbo.Accounts a ON a.id = src.id
    WHERE ISNULL(LTRIM(RTRIM(src.address)), N'') <> N''
      AND NOT EXISTS (SELECT 1 FROM dbo.Account_Addresses addr WHERE addr.account_id = a.id);
END
GO

/* ===================== 2. TÀI KHOẢN MẪU (BCRYPT HỢP LỆ) ===================== */
DECLARE @sampleHash VARCHAR(255) = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

MERGE dbo.Accounts AS target
USING (VALUES
    (N'U1',  N'user1@stylestore.vn',  '0912345001', N'Nguyễn Minh Quân',  '1995-03-12', 'M', 1, 1, 120),
    (N'U2',  N'user2@stylestore.vn',  '0912345002', N'Trần Bảo Ngọc',     '1997-06-21', 'F', 1, 1, 85),
    (N'U3',  N'user3@stylestore.vn',  '0912345003', N'Lê Hoàng Nam',      '1994-11-05', 'M', 1, 1, 200),
    (N'U4',  N'user4@stylestore.vn',  '0912345004', N'Phạm Thanh Hà',     '1998-01-19', 'F', 1, 1, 60),
    (N'U5',  N'user5@stylestore.vn',  '0912345005', N'Hoàng Quốc Việt',   '1996-08-30', 'M', 1, 1, 150),
    (N'U6',  N'staff1@stylestore.vn', '0912345006', N'Nguyễn Thu Trang',  '1999-04-14', 'F', 1, 1, 0),
    (N'U7',  N'staff2@stylestore.vn', '0912345007', N'Đặng Gia Huy',      '1993-09-27', 'M', 1, 1, 0),
    (N'U8',  N'user8@stylestore.vn',  '0912345008', N'Lê Khánh Linh',     '2000-12-08', 'F', 1, 1, 40),
    (N'U9',  N'user9@stylestore.vn',  '0912345009', N'Võ Minh Khôi',      '1997-05-16', 'M', 1, 1, 95),
    (N'U10', N'user10@stylestore.vn', '0912345010', N'Bùi Phương Anh',    '2001-07-22', 'F', 1, 0, 0)
) AS src(id, email, phone, fullname, birthday, gender, status, verified, points)
ON target.id = src.id
WHEN NOT MATCHED AND NOT EXISTS (SELECT 1 FROM dbo.Accounts x WHERE x.email = src.email OR x.phone = src.phone) THEN
    INSERT (id, email, phone, password_hash, fullname, birthday, gender, status, verified, points)
    VALUES (src.id, src.email, src.phone, @sampleHash, src.fullname, src.birthday, src.gender, src.status, src.verified, src.points);

DECLARE @roleUser BIGINT  = (SELECT id FROM dbo.Roles WHERE name = N'USER');
DECLARE @roleStaff BIGINT = (SELECT id FROM dbo.Roles WHERE name = N'STAFF');

INSERT INTO dbo.Accounts_Roles (account_id, role_id)
SELECT a.id, CASE WHEN a.id IN (N'U6', N'U7') THEN @roleStaff ELSE @roleUser END
FROM dbo.Accounts a
WHERE a.id IN (N'U1',N'U2',N'U3',N'U4',N'U5',N'U6',N'U7',N'U8',N'U9',N'U10')
  AND NOT EXISTS (SELECT 1 FROM dbo.Accounts_Roles ar WHERE ar.account_id = a.id);

-- Sổ địa chỉ mẫu cho khách hàng
INSERT INTO dbo.Account_Addresses (account_id, recipient_name, phone, province, ward, street, is_default)
SELECT src.account_id, src.recipient_name, src.phone, src.province, src.ward, src.street, 1
FROM (VALUES
    (N'U1', N'Nguyễn Minh Quân', '0912345001', N'TP. Hồ Chí Minh', N'Phường Bến Nghé',   N'123 Lê Lợi'),
    (N'U2', N'Trần Bảo Ngọc',    '0912345002', N'TP. Hồ Chí Minh', N'Phường Thảo Điền', N'45 Xuân Thủy'),
    (N'U3', N'Lê Hoàng Nam',     '0912345003', N'Hà Nội',          N'Phường Dịch Vọng', N'88 Cầu Giấy'),
    (N'U4', N'Phạm Thanh Hà',    '0912345004', N'Đà Nẵng',         N'Phường Hải Châu 1',N'210 Bạch Đằng'),
    (N'U5', N'Hoàng Quốc Việt',  '0912345005', N'TP. Hồ Chí Minh', N'Phường Tân Phong', N'19 Nguyễn Lương Bằng')
) AS src(account_id, recipient_name, phone, province, ward, street)
INNER JOIN dbo.Accounts a ON a.id = src.account_id
WHERE NOT EXISTS (SELECT 1 FROM dbo.Account_Addresses addr WHERE addr.account_id = src.account_id);
GO

/* ===================== 3. DANH MỤC, THƯƠNG HIỆU, NHÀ CUNG CẤP ===================== */
MERGE dbo.Categories AS target
USING (VALUES
    (N'Giày thể thao',     'giay-the-thao',     N'Giày chạy bộ, tập luyện và thi đấu hiệu suất cao'),
    (N'Áo thể thao',       'ao-the-thao',       N'Áo tập thoáng khí, thấm hút mồ hôi nhanh'),
    (N'Quần thể thao',     'quan-the-thao',     N'Quần chạy bộ, quần tập gym co giãn 4 chiều'),
    (N'Phụ kiện',          'phu-kien',          N'Phụ kiện hỗ trợ vận động chuyên dụng'),
    (N'Dụng cụ thể thao',  'dung-cu-the-thao',  N'Dụng cụ hỗ trợ tập luyện thể chất'),
    (N'Balo thể thao',     'balo-the-thao',     N'Balo và túi trống thể thao chống thấm nước'),
    (N'Đồng hồ thể thao',  'dong-ho-the-thao',  N'Đồng hồ GPS đo nhịp tim và quãng đường'),
    (N'Kính thể thao',     'kinh-the-thao',     N'Kính chạy bộ và đạp xe chống tia UV400'),
    (N'Nón thể thao',      'non-the-thao',      N'Nón chạy bộ siêu nhẹ thoáng khí'),
    (N'Vớ thể thao',       'vo-the-thao',       N'Vớ nén cổ chân chống phồng rộp khi vận động')
) AS src(name, slug, description)
ON target.name = src.name
WHEN NOT MATCHED THEN
    INSERT (name, slug, description, is_active)
    VALUES (src.name, src.slug, src.description, 1);

MERGE dbo.Brands AS target
USING (VALUES
    (N'Nike',         '0901234580', N'nike@nike.com',          N'Hoa Kỳ (USA)'),
    (N'Adidas',       '0901234581', N'adidas@adidas.com',      N'Đức (Germany)'),
    (N'Puma',         '0901234582', N'puma@puma.com',          N'Đức (Germany)'),
    (N'Under Armour', '0901234583', N'underarmour@ua.com',     N'Hoa Kỳ (USA)'),
    (N'Reebok',       '0901234584', N'reebok@reebok.com',      N'Hoa Kỳ (USA)'),
    (N'New Balance',  '0901234585', N'newbalance@nb.com',      N'Hoa Kỳ (USA)'),
    (N'Asics',        '0901234586', N'asics@asics.com',        N'Nhật Bản (Japan)'),
    (N'Mizuno',       '0901234587', N'mizuno@mizuno.com',      N'Nhật Bản (Japan)'),
    (N'Garmin',       '0901234588', N'garmin@garmin.com',      N'Hoa Kỳ (USA)'),
    (N'Oakley',       '0901234589', N'oakley@oakley.com',      N'Hoa Kỳ (USA)')
) AS src(name, phone_number, email, address)
ON target.name = src.name
WHEN NOT MATCHED THEN
    INSERT (name, phone_number, email, address)
    VALUES (src.name, src.phone_number, src.email, src.address);

MERGE dbo.Suppliers AS target
USING (VALUES
    (N'Công ty TNHH Thể Thao Việt',       '0901234570', N'thethao@gmail.com',        N'Hà Nội'),
    (N'Công ty CP Thể Thao Sài Gòn',      '0901234571', N'saigonsport@gmail.com',    N'TP. Hồ Chí Minh'),
    (N'Công ty TNHH Thể Thao Đà Nẵng',    '0901234572', N'danangsport@gmail.com',    N'Đà Nẵng'),
    (N'Công ty TNHH Thể Thao Cần Thơ',    '0901234573', N'canthosport@gmail.com',    N'Cần Thơ'),
    (N'Công ty TNHH Thể Thao Hải Phòng',  '0901234574', N'haiphongsport@gmail.com',  N'Hải Phòng'),
    (N'Công ty TNHH Thể Thao Huế',        '0901234575', N'huesport@gmail.com',       N'Huế'),
    (N'Công ty TNHH Thể Thao Nha Trang',  '0901234576', N'nhatrangsport@gmail.com',  N'Nha Trang'),
    (N'Công ty TNHH Thể Thao Vũng Tàu',   '0901234577', N'vungtausport@gmail.com',   N'Vũng Tàu'),
    (N'Công ty TNHH Thể Thao Bình Dương', '0901234578', N'binhduongsport@gmail.com', N'Bình Dương'),
    (N'Công ty TNHH Thể Thao Đồng Nai',   '0901234579', N'dongnaisport@gmail.com',   N'Đồng Nai')
) AS src(name, phone_number, email, address)
ON target.name = src.name
WHEN NOT MATCHED THEN
    INSERT (name, phone_number, email, address)
    VALUES (src.name, src.phone_number, src.email, src.address);
GO

/* ===================== 4. SẢN PHẨM, BIẾN THỂ SKU, HÌNH ẢNH & THUỘC TÍNH ===================== */
MERGE dbo.Products AS target
USING (
    SELECT
        c.id AS category_id,
        b.id AS brand_id,
        src.name,
        src.slug,
        src.description
    FROM (VALUES
        (N'Giày Nike Air Max Pulse',        'giay-nike-air-max-pulse',        N'Giày thể thao đệm khí Air Max đàn hồi tối ưu cho chạy bộ và di chuyển hàng ngày.', N'Giày thể thao',    N'Nike'),
        (N'Áo Nike Dri-FIT Run Division',   'ao-nike-dri-fit-run-division',   N'Áo chạy bộ công nghệ Dri-FIT thoát ẩm siêu tốc, trọng lượng nhẹ.',                  N'Áo thể thao',      N'Nike'),
        (N'Quần Adidas Own The Run',        'quan-adidas-own-the-run',        N'Quần chạy bộ Adidas có khóa kéo chống mồ hôi và chi tiết phản quang.',             N'Quần thể thao',    N'Adidas'),
        (N'Giày Adidas Ultraboost Light',   'giay-adidas-ultraboost-light',   N'Đệm Light BOOST nhẹ hơn 30%, hoàn trả năng lượng vượt trội trên mọi cung đường.',  N'Giày thể thao',    N'Adidas'),
        (N'Áo Puma Velocity Nitro Tee',     'ao-puma-velocity-nitro-tee',     N'Áo tập luyện Puma dryCELL co giãn linh hoạt, đường may phẳng chống ma sát.',       N'Áo thể thao',      N'Puma'),
        (N'Balo Adidas 4ATHLTS Camper',     'balo-adidas-4athlts-camper',     N'Balo thể thao đa năng ngăn chứa giày riêng biệt, đáy phủ chống thấm bền bỉ.',      N'Balo thể thao',    N'Adidas'),
        (N'Đồng hồ Garmin Forerunner 265',  'dong-ho-garmin-forerunner-265',  N'Đồng hồ chạy bộ GPS đa băng tần, màn hình AMOLED và phân tích VO2 Max chuyên sâu.',N'Đồng hồ thể thao', N'Garmin'),
        (N'Kính Oakley Sutro Lite Prizm',   'kinh-oakley-sutro-lite-prizm',   N'Tròng kính Prizm tăng cường tương phản mặt đường, bảo vệ 100% tia UV.',             N'Kính thể thao',    N'Oakley'),
        (N'Nón Nike Dri-FIT AeroBill',      'non-nike-dri-fit-aerobill',      N'Nón chạy bộ siêu nhẹ với rãnh thoát khí laser giúp đầu luôn khô thoáng.',          N'Nón thể thao',     N'Nike'),
        (N'Vớ Cổ Cao Adidas Cushioned 3S',  'vo-co-cao-adidas-cushioned-3s',  N'Bộ vớ thể thao đệm gót và mũi chân nâng đỡ vòm bàn chân khi chạy cường độ cao.',   N'Vớ thể thao',      N'Adidas')
    ) AS src(name, slug, description, cat_name, brand_name)
    INNER JOIN dbo.Categories c ON c.name = src.cat_name
    INNER JOIN dbo.Brands b ON b.name = src.brand_name
) AS s
ON target.slug = s.slug
WHEN NOT MATCHED THEN
    INSERT (category_id, brand_id, name, slug, description, status)
    VALUES (s.category_id, s.brand_id, s.name, s.slug, s.description, 'ACTIVE');

-- Biến thể SKU (nhiều kích cỡ & mức giá thực tế để đồng bộ giá theo size)
MERGE dbo.Product_Variants AS target
USING (
    SELECT
        p.id AS product_id,
        sz.id AS size_id,
        cl.id AS color_id,
        v.sku,
        v.price,
        v.compare_at_price,
        v.stock_qty
    FROM (VALUES
        ('giay-nike-air-max-pulse',       N'40',       N'Đen',         'SS-NK-AM-40-BLK', 2500000, 2850000, 35),
        ('giay-nike-air-max-pulse',       N'41',       N'Đen',         'SS-NK-AM-41-BLK', 2500000, 2850000, 40),
        ('giay-nike-air-max-pulse',       N'42',       N'Đỏ Thể Thao', 'SS-NK-AM-42-RED', 2650000, 2950000, 23),
        ('ao-nike-dri-fit-run-division',  N'M',        N'Đen',         'SS-NK-DF-M-BLK',   850000,  950000, 60),
        ('ao-nike-dri-fit-run-division',  N'L',        N'Trắng',       'SS-NK-DF-L-WHT',   850000,  950000, 55),
        ('ao-nike-dri-fit-run-division',  N'XL',       N'Xanh Navy',   'SS-NK-DF-XL-NVY',  890000,  990000, 35),
        ('quan-adidas-own-the-run',       N'M',        N'Đen',         'SS-AD-OR-M-BLK',   750000,    NULL, 65),
        ('quan-adidas-own-the-run',       N'L',        N'Đen',         'SS-AD-OR-L-BLK',   750000,    NULL, 55),
        ('giay-adidas-ultraboost-light',  N'40',       N'Trắng',       'SS-AD-UB-40-WHT', 3200000, 3600000, 25),
        ('giay-adidas-ultraboost-light',  N'41',       N'Đen',         'SS-AD-UB-41-BLK', 3200000, 3600000, 30),
        ('giay-adidas-ultraboost-light',  N'42',       N'Đen',         'SS-AD-UB-42-BLK', 3350000, 3750000, 25),
        ('ao-puma-velocity-nitro-tee',    N'S',        N'Trắng',       'SS-PM-VN-S-WHT',   650000,    NULL, 70),
        ('ao-puma-velocity-nitro-tee',    N'M',        N'Đỏ Thể Thao', 'SS-PM-VN-M-RED',   650000,    NULL, 80),
        ('ao-puma-velocity-nitro-tee',    N'L',        N'Đen',         'SS-PM-VN-L-BLK',   680000,    NULL, 50),
        ('balo-adidas-4athlts-camper',    N'Freesize', N'Đen',         'SS-AD-BP-FS-BLK', 1200000, 1390000, 50),
        ('dong-ho-garmin-forerunner-265', N'Freesize', N'Đen',         'SS-GM-265-FS-BLK',5000000, 5490000, 30),
        ('kinh-oakley-sutro-lite-prizm',  N'Freesize', N'Đen',         'SS-OK-SL-FS-BLK', 3000000,    NULL, 40),
        ('non-nike-dri-fit-aerobill',     N'Freesize', N'Đen',         'SS-NK-CP-FS-BLK',  450000,    NULL, 45),
        ('non-nike-dri-fit-aerobill',     N'Freesize', N'Trắng',       'SS-NK-CP-FS-WHT',  450000,    NULL, 25),
        ('vo-co-cao-adidas-cushioned-3s', N'M',        N'Trắng',       'SS-AD-SK-M-WHT',   150000,    NULL, 90),
        ('vo-co-cao-adidas-cushioned-3s', N'L',        N'Đen',         'SS-AD-SK-L-BLK',   165000,    NULL, 75)
    ) AS v(prod_slug, size_name, color_name, sku, price, compare_at_price, stock_qty)
    INNER JOIN dbo.Products p ON p.slug = v.prod_slug
    INNER JOIN dbo.Sizes sz ON sz.name = v.size_name
    LEFT JOIN dbo.Colors cl ON cl.name = v.color_name
) AS s
ON target.sku = s.sku
WHEN NOT MATCHED THEN
    INSERT (product_id, size_id, color_id, sku, price, compare_at_price, stock_quantity, is_active)
    VALUES (s.product_id, s.size_id, s.color_id, s.sku, s.price, s.compare_at_price, s.stock_qty, 1);

-- Thuộc tính kỹ thuật & giá trị chi tiết
MERGE dbo.Product_Attributes AS target
USING (VALUES
    (N'Chất liệu'),
    (N'Công nghệ đệm / thoát ẩm'),
    (N'Trọng lượng'),
    (N'Khả năng kháng nước'),
    (N'Môn thể thao phù hợp')
) AS src(name)
ON target.name = src.name
WHEN NOT MATCHED THEN
    INSERT (name) VALUES (src.name);

INSERT INTO dbo.Product_Attribute_Mappings (product_id, attribute_id, value)
SELECT p.id, a.id, m.val
FROM (VALUES
    ('giay-nike-air-max-pulse',       N'Công nghệ đệm / thoát ẩm', N'Đệm khí Air Max điểm tựa kép'),
    ('giay-nike-air-max-pulse',       N'Môn thể thao phù hợp',     N'Chạy bộ & Tập luyện đa năng'),
    ('ao-nike-dri-fit-run-division',  N'Chất liệu',                N'Polyester tái chế pha Spandex thoáng khí'),
    ('ao-nike-dri-fit-run-division',  N'Công nghệ đệm / thoát ẩm', N'Nike Dri-FIT ADV'),
    ('quan-adidas-own-the-run',       N'Chất liệu',                N'100% Polyester AEROREADY'),
    ('giay-adidas-ultraboost-light',  N'Công nghệ đệm / thoát ẩm', N'Light BOOST & Đế ngoài Continental'),
    ('giay-adidas-ultraboost-light',  N'Trọng lượng',              N'293g (Size 41 EU)'),
    ('balo-adidas-4athlts-camper',    N'Khả năng kháng nước',      N'Đáy phủ TPE chống thấm ẩm'),
    ('dong-ho-garmin-forerunner-265', N'Khả năng kháng nước',      N'Chuẩn bơi lội 5 ATM'),
    ('kinh-oakley-sutro-lite-prizm',  N'Chất liệu',                N'Gọng O-Matter siêu nhẹ, tròng Prizm UV400')
) AS m(prod_slug, attr_name, val)
INNER JOIN dbo.Products p ON p.slug = m.prod_slug
INNER JOIN dbo.Product_Attributes a ON a.name = m.attr_name
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.Product_Attribute_Mappings x
    WHERE x.product_id = p.id AND x.attribute_id = a.id
);
GO

/* ===================== 5. MÃ GIẢM GIÁ (VOUCHERS) ===================== */
MERGE dbo.Vouchers AS target
USING (VALUES
    ('SPORT10',      'PERCENT', 10,   300000,  500000, 500),
    ('STYLESTORE15', 'PERCENT', 15,   500000, 1500000, 300),
    ('RUN20',        'PERCENT', 20,  1000000, 3000000, 150)
) AS src(code, discount_type, discount_value, max_discount, min_order_amount, usage_limit)
ON target.code = src.code
WHEN NOT MATCHED THEN
    INSERT (code, discount_type, discount_value, max_discount, min_order_amount, usage_limit, used_count, starts_at, ends_at)
    VALUES (
        src.code,
        src.discount_type,
        src.discount_value,
        src.max_discount,
        src.min_order_amount,
        src.usage_limit,
        0,
        DATEADD(DAY, -30, SYSUTCDATETIME()),
        DATEADD(YEAR, 2, SYSUTCDATETIME())
    );
GO

/* ===================== 6. PHIẾU NHẬP KHO & SỔ KHO ===================== */
IF NOT EXISTS (SELECT 1 FROM dbo.Stock_Receipts)
BEGIN
    DECLARE @creator NVARCHAR(100) = COALESCE(
        (SELECT TOP 1 a.id FROM dbo.Accounts a INNER JOIN dbo.Accounts_Roles ar ON ar.account_id = a.id INNER JOIN dbo.Roles r ON r.id = ar.role_id WHERE r.name = N'ADMIN'),
        (SELECT TOP 1 id FROM dbo.Accounts ORDER BY id)
    );

    DECLARE @SeedReceipts TABLE (
        seq INT PRIMARY KEY,
        sup_name NVARCHAR(200),
        sku VARCHAR(64),
        qty INT,
        cost_price DECIMAL(18,2),
        days_ago INT,
        note NVARCHAR(200)
    );

    INSERT INTO @SeedReceipts VALUES
        (1,  N'Công ty TNHH Thể Thao Việt',       'SS-NK-AM-40-BLK',  20, 1850000, 18, N'Nhập lô giày Nike Air Max đầu mùa'),
        (2,  N'Công ty CP Thể Thao Sài Gòn',      'SS-NK-DF-M-BLK',   40,  580000, 16, N'Nhập áo chạy bộ Dri-FIT'),
        (3,  N'Công ty TNHH Thể Thao Đà Nẵng',    'SS-AD-OR-M-BLK',   35,  510000, 14, N'Nhập quần chạy bộ Adidas'),
        (4,  N'Công ty TNHH Thể Thao Cần Thơ',    'SS-AD-UB-41-BLK',  20, 2350000, 12, N'Nhập giày Adidas Ultraboost Light'),
        (5,  N'Công ty TNHH Thể Thao Hải Phòng',  'SS-PM-VN-M-RED',   50,  430000, 10, N'Nhập áo tập Puma Velocity'),
        (6,  N'Công ty TNHH Thể Thao Huế',        'SS-AD-BP-FS-BLK',  30,  820000,  8, N'Nhập balo thể thao Adidas'),
        (7,  N'Công ty TNHH Thể Thao Nha Trang',  'SS-GM-265-FS-BLK', 15, 3900000,  6, N'Nhập đồng hồ GPS Garmin 265'),
        (8,  N'Công ty TNHH Thể Thao Vũng Tàu',   'SS-OK-SL-FS-BLK',  20, 2100000,  4, N'Nhập kính thể thao Oakley Prizm'),
        (9,  N'Công ty TNHH Thể Thao Bình Dương', 'SS-NK-CP-FS-BLK',  45,  290000,  2, N'Nhập nón chạy bộ AeroBill'),
        (10, N'Công ty TNHH Thể Thao Đồng Nai',   'SS-AD-SK-M-WHT',   80,   95000,  1, N'Nhập vớ cổ cao Adidas Cushioned');

    DECLARE @i INT = 1;
    WHILE @i <= 10
    BEGIN
        DECLARE @supId INT = NULL, @varId INT = NULL, @rQty INT = NULL,
                @cPrice DECIMAL(18,2) = NULL, @dAgo INT = 0, @rNote NVARCHAR(200) = NULL, @recId INT = NULL;

        SELECT
            @supId = s.id,
            @varId = pv.id,
            @rQty = sr.qty,
            @cPrice = sr.cost_price,
            @dAgo = sr.days_ago,
            @rNote = sr.note
        FROM @SeedReceipts sr
        INNER JOIN dbo.Suppliers s ON s.name = sr.sup_name
        INNER JOIN dbo.Product_Variants pv ON pv.sku = sr.sku
        WHERE sr.seq = @i;

        IF @supId IS NOT NULL AND @varId IS NOT NULL AND @creator IS NOT NULL
        BEGIN
            INSERT INTO dbo.Stock_Receipts (supplier_id, created_by, order_date, note)
            VALUES (@supId, @creator, DATEADD(DAY, -@dAgo, SYSUTCDATETIME()), @rNote);

            SET @recId = SCOPE_IDENTITY();

            INSERT INTO dbo.Receipt_Products (receipt_id, variant_id, quantity, price)
            VALUES (@recId, @varId, @rQty, @cPrice);

            INSERT INTO dbo.Inventory_Transactions (variant_id, change_qty, reason, receipt_id, created_at)
            VALUES (@varId, @rQty, 'RECEIPT', @recId, DATEADD(DAY, -@dAgo, SYSUTCDATETIME()));
        END

        SET @i = @i + 1;
    END
END
GO

/* ===================== 7. ĐƠN HÀNG MẪU, THANH TOÁN & LỊCH SỬ TRẠNG THÁI ===================== */
IF NOT EXISTS (SELECT 1 FROM dbo.Invoices)
BEGIN
    DECLARE @SeedOrders TABLE (
        seq INT PRIMARY KEY,
        uid NVARCHAR(100),
        r_name NVARCHAR(100),
        r_phone VARCHAR(15),
        addr NVARCHAR(500),
        st VARCHAR(20),
        sku VARCHAR(64),
        qty INT,
        pay_method VARCHAR(20),
        pay_status VARCHAR(20),
        days_ago INT
    );

    INSERT INTO @SeedOrders VALUES
        (1, N'U1', N'Nguyễn Minh Quân', '0912345001', N'123 Lê Lợi, Phường Bến Nghé, TP. Hồ Chí Minh',        'DELIVERED', 'SS-NK-AM-41-BLK', 1, 'COD',           'PAID',    12),
        (2, N'U2', N'Trần Bảo Ngọc',    '0912345002', N'45 Xuân Thủy, Phường Thảo Điền, TP. Hồ Chí Minh',     'DELIVERED', 'SS-NK-DF-M-BLK',  2, 'VNPAY',         'PAID',     9),
        (3, N'U3', N'Lê Hoàng Nam',     '0912345003', N'88 Cầu Giấy, Phường Dịch Vọng, Hà Nội',               'SHIPPING',  'SS-AD-UB-41-BLK', 1, 'BANK_TRANSFER', 'PAID',     4),
        (4, N'U4', N'Phạm Thanh Hà',    '0912345004', N'210 Bạch Đằng, Phường Hải Châu 1, Đà Nẵng',           'CONFIRMED', 'SS-GM-265-FS-BLK',1, 'CARD',          'PAID',     2),
        (5, N'U5', N'Hoàng Quốc Việt',  '0912345005', N'19 Nguyễn Lương Bằng, Phường Tân Phong, TP. HCM',     'PENDING',   'SS-AD-BP-FS-BLK', 1, 'COD',           'PENDING',  1);

    DECLARE @k INT = 1;
    WHILE @k <= 5
    BEGIN
        DECLARE @oUid NVARCHAR(100) = NULL, @oName NVARCHAR(100), @oPhone VARCHAR(15), @oAddr NVARCHAR(500),
                @oSt VARCHAR(20), @oVarId INT = NULL, @oProdName NVARCHAR(255), @oSku VARCHAR(64),
                @oSizeName NVARCHAR(50), @oColorName NVARCHAR(50), @oQty INT, @oPrice DECIMAL(18,2),
                @oPayMethod VARCHAR(20), @oPaySt VARCHAR(20), @oDays INT, @invId INT;

        SELECT
            @oUid = a.id,
            @oName = so.r_name,
            @oPhone = so.r_phone,
            @oAddr = so.addr,
            @oSt = so.st,
            @oVarId = pv.id,
            @oProdName = p.name,
            @oSku = pv.sku,
            @oSizeName = sz.name,
            @oColorName = cl.name,
            @oQty = so.qty,
            @oPrice = pv.price,
            @oPayMethod = so.pay_method,
            @oPaySt = so.pay_status,
            @oDays = so.days_ago
        FROM @SeedOrders so
        INNER JOIN dbo.Accounts a ON a.id = so.uid
        INNER JOIN dbo.Product_Variants pv ON pv.sku = so.sku
        INNER JOIN dbo.Products p ON p.id = pv.product_id
        INNER JOIN dbo.Sizes sz ON sz.id = pv.size_id
        LEFT JOIN dbo.Colors cl ON cl.id = pv.color_id
        WHERE so.seq = @k;

        IF @oUid IS NOT NULL AND @oVarId IS NOT NULL
        BEGIN
            DECLARE @sub DECIMAL(18,2) = @oPrice * @oQty;
            DECLARE @ship DECIMAL(18,2) = CASE WHEN @sub >= 500000 THEN 0 ELSE 30000 END;
            DECLARE @ordTime DATETIME2(0) = DATEADD(DAY, -@oDays, SYSUTCDATETIME());

            INSERT INTO dbo.Invoices (
                user_id, idempotency_key, status, recipient_name, recipient_phone,
                shipping_address, subtotal, discount_amount, shipping_fee, order_date, updated_at
            )
            VALUES (
                @oUid, NEWID(), @oSt, @oName, @oPhone,
                @oAddr, @sub, 0, @ship, @ordTime, @ordTime
            );

            SET @invId = SCOPE_IDENTITY();

            INSERT INTO dbo.Detailed_Invoices (
                invoice_id, variant_id, product_name, sku, size_name, color_name, quantity, unit_price
            )
            VALUES (
                @invId, @oVarId, @oProdName, @oSku, @oSizeName, @oColorName, @oQty, @oPrice
            );

            INSERT INTO dbo.Payments (invoice_id, method, amount, status, created_at, paid_at)
            VALUES (
                @invId, @oPayMethod, @sub + @ship, @oPaySt, @ordTime,
                CASE WHEN @oPaySt = 'PAID' THEN @ordTime ELSE NULL END
            );

            INSERT INTO dbo.Inventory_Transactions (variant_id, change_qty, reason, invoice_id, created_at)
            VALUES (@oVarId, -@oQty, 'SALE', @invId, @ordTime);

            INSERT INTO dbo.Invoice_Status_History (invoice_id, status, changed_by, changed_at)
            VALUES (@invId, @oSt, @oUid, @ordTime);
        END

        SET @k = @k + 1;
    END
END
GO

/* ===================== 8. ĐÁNH GIÁ SẢN PHẨM (COMMENTS) ===================== */
IF NOT EXISTS (SELECT 1 FROM dbo.Comments)
BEGIN
    INSERT INTO dbo.Comments (product_id, user_id, rating, content, like_count, is_hidden, created_at)
    SELECT p.id, a.id, c.rating, c.content, c.likes, 0, DATEADD(DAY, -c.days_ago, SYSUTCDATETIME())
    FROM (VALUES
        ('giay-nike-air-max-pulse',       N'U1', 5, N'Đệm Air Max cực êm, chạy 10km không bị mỏi gót chân, form ôm vừa vặn.', 4, 7),
        ('ao-nike-dri-fit-run-division',  N'U2', 5, N'Vải siêu nhẹ và thoáng, tập cường độ cao mồ hôi khô rất nhanh.',         3, 6),
        ('giay-adidas-ultraboost-light',  N'U3', 5, N'Đế Light BOOST bật nảy tốt, bám đường chắc chắn ngay cả khi trời mưa.',  6, 4),
        ('dong-ho-garmin-forerunner-265', N'U4', 5, N'Màn hình AMOLED sắc nét dưới nắng, bắt GPS cực nhanh và pin bền.',       5, 2),
        ('balo-adidas-4athlts-camper',    N'U5', 4, N'Ngăn đựng giày tách biệt rất tiện khi đi tập sau giờ làm.',              2, 1)
    ) AS c(slug, uid, rating, content, likes, days_ago)
    INNER JOIN dbo.Products p ON p.slug = c.slug
    INNER JOIN dbo.Accounts a ON a.id = c.uid;
END
GO
