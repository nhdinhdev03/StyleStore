-- ============================================================================
-- Migration v3: Synchronize Product <-> Product_Sizes pricing, widen
-- Brands.phone_number, and idempotently restore skipped DULIEU.sql inventory
-- records (Suppliers, Brands, Sizes, Stock_Receipts, Receipt_Products, and
-- zero-total seed Invoices #1-#10).
-- Safe & Idempotent: NEVER drops tables or deletes/overwrites user data.
-- Target DB: SQL Server (productShopessss)
-- ============================================================================
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- 1. Widen Brands.phone_number from NVARCHAR(10) to NVARCHAR(15) to match Suppliers
IF COL_LENGTH('dbo.Brands', 'phone_number') IS NOT NULL
   AND COL_LENGTH('dbo.Brands', 'phone_number') < 30 -- NVARCHAR(15) = 30 bytes
BEGIN
    ALTER TABLE dbo.Brands ALTER COLUMN phone_number NVARCHAR(15) NOT NULL;
END;

-- 2. Synchronize Products.price & Products.quantity with Product_Sizes where variants exist
--    Ensures Admin Products, Storefront ProductCard/Detail, and Checkout always agree.
UPDATE p
SET
    p.price = v.min_price,
    p.quantity = v.total_qty
FROM dbo.Products p
CROSS APPLY (
    SELECT
        MIN(CASE WHEN ps.price > 0 THEN ps.price ELSE NULL END) AS min_price,
        SUM(CASE WHEN ps.quantity > 0 THEN ps.quantity ELSE 0 END) AS total_qty
    FROM dbo.Product_Sizes ps
    WHERE ps.product_id = p.id
    HAVING COUNT(*) > 0
) v
WHERE v.min_price IS NOT NULL
  AND (p.price <> v.min_price OR p.quantity <> v.total_qty);

-- 3. Idempotently restore Suppliers from DULIEU.sql
MERGE dbo.Suppliers AS target
USING (VALUES
    (N'Công ty TNHH Thể Thao Việt',      N'0901234570', N'thethao@gmail.com',        N'Hà Nội'),
    (N'Công ty CP Thể Thao Sài Gòn',     N'0901234571', N'saigonsport@gmail.com',    N'TP.HCM'),
    (N'Công ty TNHH Thể Thao Đà Nẵng',   N'0901234572', N'danangsport@gmail.com',    N'Đà Nẵng'),
    (N'Công ty TNHH Thể Thao Cần Thơ',   N'0901234573', N'canthosport@gmail.com',    N'Cần Thơ'),
    (N'Công ty TNHH Thể Thao Hải Phòng', N'0901234574', N'haiphongsport@gmail.com',  N'Hải Phòng'),
    (N'Công ty TNHH Thể Thao Huế',       N'0901234575', N'huesport@gmail.com',       N'Huế'),
    (N'Công ty TNHH Thể Thao Nha Trang', N'0901234576', N'nhatrangsport@gmail.com',  N'Nha Trang'),
    (N'Công ty TNHH Thể Thao Vũng Tàu',  N'0901234577', N'vungtausport@gmail.com',   N'Vũng Tàu'),
    (N'Công ty TNHH Thể Thao Bình Dương',N'0901234578', N'binhduongsport@gmail.com', N'Bình Dương'),
    (N'Công ty TNHH Thể Thao Đồng Nai',  N'0901234579', N'dongnaisport@gmail.com',   N'Đồng Nai')
) AS src(name, phone_number, email, address)
ON target.name = src.name
WHEN NOT MATCHED THEN
    INSERT (name, phone_number, email, address)
    VALUES (src.name, src.phone_number, src.email, src.address);

-- 4. Idempotently restore Brands from DULIEU.sql
MERGE dbo.Brands AS target
USING (VALUES
    (N'Nike',         N'0901234580', N'nike@nike.com',               N'Hoa Kỳ (USA)'),
    (N'Adidas',       N'0901234581', N'adidas@adidas.com',           N'Đức (Germany)'),
    (N'Puma',         N'0901234582', N'puma@puma.com',               N'Đức (Germany)'),
    (N'Under Armour', N'0901234583', N'underarmour@ua.com',          N'Hoa Kỳ (USA)'),
    (N'Reebok',       N'0901234584', N'reebok@reebok.com',           N'Hoa Kỳ (USA)'),
    (N'New Balance',  N'0901234585', N'newbalance@nb.com',           N'Hoa Kỳ (USA)'),
    (N'Asics',        N'0901234586', N'asics@asics.com',             N'Nhật Bản (Japan)'),
    (N'Mizuno',       N'0901234587', N'mizuno@mizuno.com',           N'Nhật Bản (Japan)'),
    (N'Converse',     N'0901234588', N'converse@converse.com',       N'Hoa Kỳ (USA)'),
    (N'Vans',         N'0901234589', N'vans@vans.com',               N'Hoa Kỳ (USA)')
) AS src(name, phone_number, email, address)
ON target.name = src.name
WHEN NOT MATCHED THEN
    INSERT (name, phone_number, email, address)
    VALUES (src.name, src.phone_number, src.email, src.address);

-- 5. Idempotently ensure standard athletic Sizes exist from DULIEU.sql
MERGE dbo.Sizes AS target
USING (VALUES
    (N'S',         N'Kích cỡ trang phục S'),
    (N'M',         N'Kích cỡ trang phục M'),
    (N'L',         N'Kích cỡ trang phục L'),
    (N'XL',        N'Kích cỡ trang phục XL'),
    (N'39',        N'Cỡ giày 39 EU'),
    (N'40',        N'Cỡ giày 40 EU'),
    (N'41',        N'Cỡ giày 41 EU'),
    (N'42',        N'Cỡ giày 42 EU'),
    (N'Free Size', N'Kích cỡ tiêu chuẩn phụ kiện')
) AS src(name, description)
ON target.name = src.name
WHEN NOT MATCHED THEN
    INSERT (name, description)
    VALUES (src.name, src.description);

-- 6. Idempotently restore Stock_Receipts & Receipt_Products from DULIEU.sql
--    Only inserts when Stock_Receipts is currently empty.
IF NOT EXISTS (SELECT 1 FROM dbo.Stock_Receipts)
BEGIN
    DECLARE @SeedReceipts TABLE (
        seq INT PRIMARY KEY,
        supplier_name NVARCHAR(200),
        brand_name NVARCHAR(200),
        product_id INT,
        qty INT,
        unit_price DECIMAL(15, 2),
        days_ago INT
    );

    INSERT INTO @SeedReceipts (seq, supplier_name, brand_name, product_id, qty, unit_price, days_ago) VALUES
        (1,  N'Công ty TNHH Thể Thao Việt',      N'Nike',         1,  10, 2500000.00, 18),
        (2,  N'Công ty CP Thể Thao Sài Gòn',     N'Adidas',       2,  20,  850000.00, 16),
        (3,  N'Công ty TNHH Thể Thao Đà Nẵng',   N'Puma',         3,  30,  750000.00, 14),
        (4,  N'Công ty TNHH Thể Thao Cần Thơ',   N'Under Armour', 4,  40, 3200000.00, 12),
        (5,  N'Công ty TNHH Thể Thao Hải Phòng', N'Reebok',       5,  50,  650000.00, 10),
        (6,  N'Công ty TNHH Thể Thao Huế',       N'New Balance',  6,  60, 1200000.00,  8),
        (7,  N'Công ty TNHH Thể Thao Nha Trang', N'Asics',        7,  70, 5000000.00,  6),
        (8,  N'Công ty TNHH Thể Thao Vũng Tàu',  N'Mizuno',       8,  80, 3000000.00,  4),
        (9,  N'Công ty TNHH Thể Thao Bình Dương',N'Converse',     9,  90,  450000.00,  2),
        (10, N'Công ty TNHH Thể Thao Đồng Nai',  N'Vans',         10, 100,  150000.00, 1);

    DECLARE @seq INT = 1;
    WHILE @seq <= 10
    BEGIN
        DECLARE @supId INT = NULL, @brId INT = NULL, @prodId INT = NULL,
                @qty INT = NULL, @uPrice DECIMAL(15,2) = NULL, @daysAgo INT = 0, @newRecId INT = NULL;

        SELECT
            @supId = sup.id,
            @brId = b.id,
            @prodId = p.id,
            @qty = sr.qty,
            @uPrice = sr.unit_price,
            @daysAgo = sr.days_ago
        FROM @SeedReceipts sr
        INNER JOIN dbo.Suppliers sup ON sup.name = sr.supplier_name
        INNER JOIN dbo.Brands b ON b.name = sr.brand_name
        INNER JOIN dbo.Products p ON p.id = sr.product_id
        WHERE sr.seq = @seq;

        IF @supId IS NOT NULL AND @brId IS NOT NULL AND @prodId IS NOT NULL
        BEGIN
            INSERT INTO dbo.Stock_Receipts (supplier_id, brand_id, order_date)
            VALUES (@supId, @brId, CAST(DATEADD(DAY, -@daysAgo, GETDATE()) AS DATE));

            SET @newRecId = SCOPE_IDENTITY();

            INSERT INTO dbo.Receipt_Products (receipt_id, product_id, quantity, price)
            VALUES (@newRecId, @prodId, @qty, @uPrice);
        END;

        SET @seq = @seq + 1;
    END;
END;

-- 7. Backfill skipped DULIEU.sql Detailed_Invoices & total_amount ONLY for seed Invoices 1..10
--    that still have total_amount = 0 and 0 Detailed_Invoices rows. Never touches user invoices!
DECLARE @defaultSizeId INT = (SELECT TOP 1 id FROM dbo.Sizes WHERE name = N'Free Size');
IF @defaultSizeId IS NULL
    SET @defaultSizeId = (SELECT TOP 1 id FROM dbo.Sizes ORDER BY id);

IF @defaultSizeId IS NOT NULL
BEGIN
    INSERT INTO dbo.Detailed_Invoices (invoice_id, product_id, size_id, quantity, unit_price, payment_method)
    SELECT
        i.id,
        p.id,
        COALESCE(
            (SELECT TOP 1 ps.size_id FROM dbo.Product_Sizes ps WHERE ps.product_id = p.id ORDER BY ps.id),
            @defaultSizeId
        ),
        src.qty,
        p.price,
        src.pay_method
    FROM (VALUES
        (1,  1,  2, N'Tiền mặt'),
        (2,  2,  2, N'Chuyển khoản'),
        (3,  3,  3, N'Tiền mặt'),
        (4,  4,  1, N'Chuyển khoản'),
        (5,  5,  3, N'Tiền mặt'),
        (6,  6,  2, N'Chuyển khoản'),
        (7,  7,  1, N'Tiền mặt'),
        (8,  8,  1, N'Chuyển khoản'),
        (9,  9,  2, N'Tiền mặt'),
        (10, 10, 2, N'Chuyển khoản')
    ) AS src(inv_id, prod_id, qty, pay_method)
    INNER JOIN dbo.Invoices i ON i.id = src.inv_id
    INNER JOIN dbo.Products p ON p.id = src.prod_id
    WHERE i.total_amount = 0
      AND NOT EXISTS (SELECT 1 FROM dbo.Detailed_Invoices di WHERE di.invoice_id = i.id);

    UPDATE i
    SET i.total_amount = calc.line_sum
    FROM dbo.Invoices i
    CROSS APPLY (
        SELECT SUM(di.quantity * di.unit_price) AS line_sum
        FROM dbo.Detailed_Invoices di
        WHERE di.invoice_id = i.id
    ) calc
    WHERE i.id BETWEEN 1 AND 10
      AND i.total_amount = 0
      AND calc.line_sum > 0;
END;
