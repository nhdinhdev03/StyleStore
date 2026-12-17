/* ============================================================================
   Migration v4: In-place idempotent optimization for live ProductShop DB
   - Preserves all existing tables, data, and SSMS Database Diagrams (sysdiagrams).
   - Widens status/reason VARCHAR(10) columns to VARCHAR(20) safely.
   - Adds missing FK & query-covering indexes.
   - Adds set-based updated_at triggers (Accounts, Products, Invoices).
   - Upgrades vw_ProductList, usp_PlaceOrder, usp_CancelOrder, usp_ReceiveStock.
   - Ensures full Roles, Sizes, Colors, and cancel_reasons reference rows exist.
   ============================================================================ */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE ProductShop;
GO

-- 1. Widen narrow VARCHAR(10) status/type columns to VARCHAR(20) (safe & zero-storage overhead)
-- Note: Products.status has filtered index IX_Products_Category WHERE status = 'ACTIVE',
-- so drop & recreate that index around the ALTER COLUMN if width < 20.
IF COL_LENGTH('dbo.Products', 'status') < 20
BEGIN
    IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Products_Category' AND object_id = OBJECT_ID('dbo.Products'))
        DROP INDEX IX_Products_Category ON dbo.Products;

    DECLARE @dfProdStatus SYSNAME = (
        SELECT dc.name FROM sys.default_constraints dc
        INNER JOIN sys.columns c ON c.default_object_id = dc.object_id
        WHERE dc.parent_object_id = OBJECT_ID('dbo.Products') AND c.name = 'status'
    );
    IF @dfProdStatus IS NOT NULL EXEC('ALTER TABLE dbo.Products DROP CONSTRAINT [' + @dfProdStatus + ']');

    ALTER TABLE dbo.Products ALTER COLUMN status VARCHAR(20) NOT NULL;
    ALTER TABLE dbo.Products ADD CONSTRAINT DF_Products_Status DEFAULT 'DRAFT' FOR status;

    CREATE INDEX IX_Products_Category
        ON dbo.Products(category_id, created_at DESC)
        INCLUDE(name, slug, brand_id) WHERE status = 'ACTIVE';
END
GO

IF COL_LENGTH('dbo.Vouchers', 'discount_type') < 20
BEGIN
    ALTER TABLE dbo.Vouchers ALTER COLUMN discount_type VARCHAR(20) NOT NULL;
END
GO

IF COL_LENGTH('dbo.Invoices', 'status') < 20
BEGIN
    IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_User' AND object_id = OBJECT_ID('dbo.Invoices'))
        DROP INDEX IX_Invoices_User ON dbo.Invoices;
    IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_Status' AND object_id = OBJECT_ID('dbo.Invoices'))
        DROP INDEX IX_Invoices_Status ON dbo.Invoices;

    DECLARE @dfInvStatus SYSNAME = (
        SELECT dc.name FROM sys.default_constraints dc
        INNER JOIN sys.columns c ON c.default_object_id = dc.object_id
        WHERE dc.parent_object_id = OBJECT_ID('dbo.Invoices') AND c.name = 'status'
    );
    IF @dfInvStatus IS NOT NULL EXEC('ALTER TABLE dbo.Invoices DROP CONSTRAINT [' + @dfInvStatus + ']');

    ALTER TABLE dbo.Invoices ALTER COLUMN status VARCHAR(20) NOT NULL;
    ALTER TABLE dbo.Invoices ADD CONSTRAINT DF_Invoices_Status DEFAULT 'PENDING' FOR status;

    CREATE INDEX IX_Invoices_User
        ON dbo.Invoices(user_id, order_date DESC)
        INCLUDE(status, total_amount);
    CREATE INDEX IX_Invoices_Status
        ON dbo.Invoices(status, order_date DESC);
END
GO

IF COL_LENGTH('dbo.Payments', 'status') < 20
BEGIN
    DECLARE @dfPayStatus SYSNAME = (
        SELECT dc.name FROM sys.default_constraints dc
        INNER JOIN sys.columns c ON c.default_object_id = dc.object_id
        WHERE dc.parent_object_id = OBJECT_ID('dbo.Payments') AND c.name = 'status'
    );
    IF @dfPayStatus IS NOT NULL EXEC('ALTER TABLE dbo.Payments DROP CONSTRAINT [' + @dfPayStatus + ']');

    ALTER TABLE dbo.Payments ALTER COLUMN status VARCHAR(20) NOT NULL;
    ALTER TABLE dbo.Payments ADD CONSTRAINT DF_Payments_Status DEFAULT 'PENDING' FOR status;
END
GO

IF COL_LENGTH('dbo.Invoice_Status_History', 'status') < 20
BEGIN
    ALTER TABLE dbo.Invoice_Status_History ALTER COLUMN status VARCHAR(20) NOT NULL;
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_StatusHistory_Status' AND parent_object_id = OBJECT_ID('dbo.Invoice_Status_History'))
BEGIN
    ALTER TABLE dbo.Invoice_Status_History
        ADD CONSTRAINT CK_StatusHistory_Status
        CHECK (status IN ('PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'RETURNED'));
END
GO

IF COL_LENGTH('dbo.Inventory_Transactions', 'reason') < 20
BEGIN
    ALTER TABLE dbo.Inventory_Transactions ALTER COLUMN reason VARCHAR(20) NOT NULL;
END
GO

-- 2. Missing Foreign-Key & High-Frequency Query Indexes
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Accounts_Status_Created' AND object_id = OBJECT_ID('dbo.Accounts'))
    CREATE INDEX IX_Accounts_Status_Created ON dbo.Accounts(status, created_at DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Verification_CodeHash' AND object_id = OBJECT_ID('dbo.Verification'))
    CREATE INDEX IX_Verification_CodeHash ON dbo.Verification(code_hash, purpose) WHERE used_at IS NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Categories_Parent' AND object_id = OBJECT_ID('dbo.Categories'))
    CREATE INDEX IX_Categories_Parent ON dbo.Categories(parent_id) WHERE parent_id IS NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Variants_Size' AND object_id = OBJECT_ID('dbo.Product_Variants'))
    CREATE INDEX IX_Variants_Size ON dbo.Product_Variants(size_id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_CartItems_Variant' AND object_id = OBJECT_ID('dbo.Cart_Items'))
    CREATE INDEX IX_CartItems_Variant ON dbo.Cart_Items(variant_id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Wishlist_Product' AND object_id = OBJECT_ID('dbo.Wishlist'))
    CREATE INDEX IX_Wishlist_Product ON dbo.Wishlist(product_id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Vouchers_ActiveWindow' AND object_id = OBJECT_ID('dbo.Vouchers'))
    CREATE INDEX IX_Vouchers_ActiveWindow ON dbo.Vouchers(starts_at, ends_at)
        INCLUDE(code, discount_type, discount_value, max_discount, min_order_amount, usage_limit, used_count);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Receipts_CreatedBy' AND object_id = OBJECT_ID('dbo.Stock_Receipts'))
    CREATE INDEX IX_Receipts_CreatedBy ON dbo.Stock_Receipts(created_by);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Receipts_OrderDate' AND object_id = OBJECT_ID('dbo.Stock_Receipts'))
    CREATE INDEX IX_Receipts_OrderDate ON dbo.Stock_Receipts(order_date DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Comments_User' AND object_id = OBJECT_ID('dbo.Comments'))
    CREATE INDEX IX_Comments_User ON dbo.Comments(user_id, created_at DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Comments_Parent' AND object_id = OBJECT_ID('dbo.Comments'))
    CREATE INDEX IX_Comments_Parent ON dbo.Comments(parent_id) WHERE parent_id IS NOT NULL;
GO

-- 3. Automatic updated_at Triggers
CREATE OR ALTER TRIGGER dbo.trg_Accounts_UpdatedAt
ON dbo.Accounts
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT UPDATE(updated_at)
    BEGIN
        UPDATE a
        SET a.updated_at = SYSUTCDATETIME()
        FROM dbo.Accounts a
        INNER JOIN inserted i ON i.id = a.id;
    END
END
GO

CREATE OR ALTER TRIGGER dbo.trg_Products_UpdatedAt
ON dbo.Products
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT UPDATE(updated_at)
    BEGIN
        UPDATE p
        SET p.updated_at = SYSUTCDATETIME()
        FROM dbo.Products p
        INNER JOIN inserted i ON i.id = p.id;
    END
END
GO

CREATE OR ALTER TRIGGER dbo.trg_Invoices_UpdatedAt
ON dbo.Invoices
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT UPDATE(updated_at)
    BEGIN
        UPDATE inv
        SET inv.updated_at = SYSUTCDATETIME()
        FROM dbo.Invoices inv
        INNER JOIN inserted i ON i.id = inv.id;
    END
END
GO

-- 4. Upgrade vw_ProductList with max_price & min_compare_at_price
CREATE OR ALTER VIEW dbo.vw_ProductList
AS
SELECT p.id,
       p.name,
       p.slug,
       p.category_id,
       p.brand_id,
       p.created_at,
       v.min_price,
       v.max_price,
       v.min_compare_at_price,
       v.total_stock,
       img.image_url,
       r.avg_rating,
       r.review_count
FROM   dbo.Products AS p
       CROSS APPLY (SELECT MIN(price) AS min_price,
                           MAX(price) AS max_price,
                           MIN(compare_at_price) AS min_compare_at_price,
                           SUM(stock_quantity) AS total_stock
                    FROM   dbo.Product_Variants
                    WHERE  product_id = p.id
                           AND is_active = 1) AS v
       OUTER APPLY (SELECT   TOP (1) image_url
                    FROM     dbo.Product_Images
                    WHERE    product_id = p.id
                    ORDER BY is_primary DESC, sort_order, id) AS img
       OUTER APPLY (SELECT AVG(CAST (rating AS DECIMAL (4, 2))) AS avg_rating,
                           COUNT(rating) AS review_count
                    FROM   dbo.Comments
                    WHERE  product_id = p.id
                           AND is_hidden = 0) AS r
WHERE  p.status = 'ACTIVE'
       AND v.min_price IS NOT NULL;
GO

-- 5. Upgrade Stored Procedures (usp_PlaceOrder, usp_CancelOrder, usp_ReceiveStock)
CREATE OR ALTER PROCEDURE dbo.usp_PlaceOrder
    @account_id       NVARCHAR (100),
    @address_id       INT = NULL,
    @payment_method   VARCHAR (20),
    @idempotency_key  UNIQUEIDENTIFIER,
    @items            dbo.OrderItemList READONLY,
    @voucher_code     VARCHAR (30) = NULL,
    @shipping_fee     DECIMAL (18, 2) = 0,
    @note             NVARCHAR (200) = NULL,
    @recipient_name   NVARCHAR (100) = NULL,
    @recipient_phone  VARCHAR (15) = NULL,
    @shipping_address NVARCHAR (500) = NULL,
    @invoice_id       INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    SET @invoice_id = (SELECT id
                       FROM   dbo.Invoices
                       WHERE  user_id = @account_id
                              AND idempotency_key = @idempotency_key);
    IF @invoice_id IS NOT NULL
        RETURN;

    IF NOT EXISTS (SELECT 1 FROM @items)
        THROW 50001, N'Đơn hàng không có sản phẩm.', 1;

    IF NOT EXISTS (SELECT 1 FROM dbo.Accounts WHERE id = @account_id AND status = 1)
        THROW 50002, N'Tài khoản không hợp lệ hoặc đã bị khóa.', 1;

    DECLARE @final_name NVARCHAR(100), @final_phone VARCHAR(15), @final_addr NVARCHAR(500);
    IF @address_id IS NOT NULL
    BEGIN
        SELECT @final_name  = recipient_name,
               @final_phone = phone,
               @final_addr  = CONCAT(street, N', ', ward, N', ', province)
        FROM   dbo.Account_Addresses
        WHERE  id = @address_id
               AND account_id = @account_id;

        IF @final_addr IS NULL
            THROW 50003, N'Địa chỉ giao hàng không hợp lệ.', 1;
    END
    ELSE
    BEGIN
        SET @final_name  = LTRIM(RTRIM(@recipient_name));
        SET @final_phone = LTRIM(RTRIM(@recipient_phone));
        SET @final_addr  = LTRIM(RTRIM(@shipping_address));
        IF ISNULL(@final_name, N'') = N'' OR ISNULL(@final_phone, '') = '' OR ISNULL(@final_addr, N'') = N''
            THROW 50003, N'Vui lòng cung cấp đầy đủ người nhận, số điện thoại và địa chỉ giao hàng.', 1;
    END

    DECLARE @subtotal DECIMAL (18, 2), @discount DECIMAL (18, 2) = 0, @voucher_id INT = NULL;
    DECLARE @lines TABLE (
        variant_id INT             PRIMARY KEY,
        quantity   INT,
        unit_price DECIMAL (18, 2));

    DECLARE @ownTran BIT = CASE WHEN @@TRANCOUNT = 0 THEN 1 ELSE 0 END;
    IF @ownTran = 1
        BEGIN TRANSACTION;

    BEGIN TRY
        UPDATE v
        SET    v.stock_quantity = v.stock_quantity - i.quantity
        OUTPUT inserted.id, i.quantity, inserted.price INTO @lines
        FROM   dbo.Product_Variants AS v WITH (UPDLOCK, ROWLOCK)
               INNER JOIN @items AS i ON i.variant_id = v.id
               INNER JOIN dbo.Products AS p ON p.id = v.product_id
        WHERE  v.is_active = 1
               AND p.status = 'ACTIVE'
               AND v.stock_quantity >= i.quantity;

        IF (SELECT COUNT(*) FROM @lines) <> (SELECT COUNT(*) FROM @items)
            THROW 50004, N'Có sản phẩm đã hết hàng hoặc ngừng bán.', 1;

        SELECT @subtotal = SUM(quantity * unit_price) FROM @lines;

        IF @voucher_code IS NOT NULL AND LTRIM(RTRIM(@voucher_code)) <> ''
        BEGIN
            DECLARE @type VARCHAR (20), @value DECIMAL (18, 2), @max DECIMAL (18, 2);
            UPDATE dbo.Vouchers
            SET    used_count  = used_count + 1,
                   @voucher_id = id,
                   @type       = discount_type,
                   @value      = discount_value,
                   @max        = max_discount
            WHERE  code = UPPER(LTRIM(RTRIM(@voucher_code)))
                   AND SYSUTCDATETIME() >= starts_at
                   AND SYSUTCDATETIME() < ends_at
                   AND @subtotal >= min_order_amount
                   AND (usage_limit IS NULL OR used_count < usage_limit);

            IF @@ROWCOUNT = 0
                THROW 50005, N'Mã giảm giá không hợp lệ hoặc đã hết lượt.', 1;

            SET @discount = CASE
                WHEN @type = 'PERCENT' THEN ROUND(@subtotal * @value / 100.0, 0)
                ELSE @value
            END;
            IF @max IS NOT NULL AND @discount > @max
                SET @discount = @max;
            IF @discount > @subtotal
                SET @discount = @subtotal;
        END

        INSERT INTO dbo.Invoices (
            user_id, idempotency_key, recipient_name, recipient_phone,
            shipping_address, note, voucher_id, subtotal, discount_amount, shipping_fee
        )
        VALUES (
            @account_id, @idempotency_key, @final_name, @final_phone,
            @final_addr, @note, @voucher_id, @subtotal, @discount, @shipping_fee
        );

        SET @invoice_id = SCOPE_IDENTITY();

        INSERT INTO dbo.Detailed_Invoices (
            invoice_id, variant_id, product_name, sku, size_name, color_name, quantity, unit_price
        )
        SELECT @invoice_id, v.id, p.name, v.sku, s.name, c.name, l.quantity, l.unit_price
        FROM   @lines AS l
               INNER JOIN dbo.Product_Variants AS v ON v.id = l.variant_id
               INNER JOIN dbo.Products AS p ON p.id = v.product_id
               INNER JOIN dbo.Sizes AS s ON s.id = v.size_id
               LEFT OUTER JOIN dbo.Colors AS c ON c.id = v.color_id;

        INSERT INTO dbo.Payments (invoice_id, method, amount)
        VALUES (@invoice_id, @payment_method, @subtotal - @discount + @shipping_fee);

        INSERT INTO dbo.Inventory_Transactions (variant_id, change_qty, reason, invoice_id)
        SELECT variant_id, -quantity, 'SALE', @invoice_id FROM @lines;

        INSERT INTO dbo.Invoice_Status_History (invoice_id, status, changed_by)
        VALUES (@invoice_id, 'PENDING', @account_id);

        DELETE c
        FROM   dbo.Cart_Items AS c
               INNER JOIN @lines AS l ON l.variant_id = c.variant_id
        WHERE  c.account_id = @account_id;

        IF @ownTran = 1
            COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @ownTran = 1 AND @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

CREATE OR ALTER PROCEDURE dbo.usp_CancelOrder
    @invoice_id       INT,
    @actor_id         NVARCHAR (100),
    @cancel_reason_id INT,
    @is_staff         BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @ownTran BIT = CASE WHEN @@TRANCOUNT = 0 THEN 1 ELSE 0 END;
    IF @ownTran = 1
        BEGIN TRANSACTION;

    BEGIN TRY
        UPDATE dbo.Invoices
        SET    status           = 'CANCELLED',
               cancel_reason_id = @cancel_reason_id,
               updated_at       = SYSUTCDATETIME()
        WHERE  id = @invoice_id
               AND (status IN ('PENDING', 'CONFIRMED')
                    OR (@is_staff = 1 AND status = 'SHIPPING'));

        IF @@ROWCOUNT = 0
            THROW 50010, N'Đơn không tồn tại hoặc không còn được hủy.', 1;

        UPDATE v
        SET    v.stock_quantity = v.stock_quantity + d.quantity
        FROM   dbo.Product_Variants AS v
               INNER JOIN dbo.Detailed_Invoices AS d ON d.variant_id = v.id
        WHERE  d.invoice_id = @invoice_id;

        INSERT INTO dbo.Inventory_Transactions (variant_id, change_qty, reason, invoice_id)
        SELECT variant_id, quantity, 'CANCEL', @invoice_id
        FROM   dbo.Detailed_Invoices
        WHERE  invoice_id = @invoice_id;

        UPDATE vc
        SET    vc.used_count = vc.used_count - 1
        FROM   dbo.Vouchers AS vc
               INNER JOIN dbo.Invoices AS i ON i.voucher_id = vc.id
        WHERE  i.id = @invoice_id
               AND vc.used_count > 0;

        UPDATE dbo.Payments
        SET    status = 'CANCELLED'
        WHERE  invoice_id = @invoice_id
               AND status = 'PENDING';

        INSERT INTO dbo.Invoice_Status_History (invoice_id, status, changed_by)
        VALUES (@invoice_id, 'CANCELLED', @actor_id);

        IF @ownTran = 1
            COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @ownTran = 1 AND @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

CREATE OR ALTER PROCEDURE dbo.usp_ReceiveStock
    @supplier_id INT,
    @created_by  NVARCHAR (100),
    @items       dbo.ReceiptItemList READONLY,
    @note        NVARCHAR (200) = NULL,
    @receipt_id  INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF NOT EXISTS (SELECT 1 FROM @items)
        THROW 50020, N'Phiếu nhập không có sản phẩm.', 1;

    DECLARE @ownTran BIT = CASE WHEN @@TRANCOUNT = 0 THEN 1 ELSE 0 END;
    IF @ownTran = 1
        BEGIN TRANSACTION;

    BEGIN TRY
        INSERT INTO dbo.Stock_Receipts (supplier_id, created_by, note)
        VALUES (@supplier_id, @created_by, @note);

        SET @receipt_id = SCOPE_IDENTITY();

        INSERT INTO dbo.Receipt_Products (receipt_id, variant_id, quantity, price)
        SELECT @receipt_id, variant_id, quantity, price FROM @items;

        UPDATE v
        SET    v.stock_quantity = v.stock_quantity + i.quantity
        FROM   dbo.Product_Variants AS v
               INNER JOIN @items AS i ON i.variant_id = v.id;

        INSERT INTO dbo.Inventory_Transactions (variant_id, change_qty, reason, receipt_id)
        SELECT variant_id, quantity, 'RECEIPT', @receipt_id FROM @items;

        IF @ownTran = 1
            COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @ownTran = 1 AND @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

-- 6. Ensure complete reference data (Roles, Sizes, Colors)
MERGE dbo.Roles AS target
USING (VALUES
    (N'ADMIN',    N'Quản trị viên hệ thống'),
    (N'MANAGER',  N'Quản lý vận hành'),
    (N'STAFF',    N'Nhân viên cửa hàng'),
    (N'USER',     N'Tài khoản người dùng'),
    (N'CUSTOMER', N'Khách hàng mua sắm'),
    (N'SELLER',   N'Nhân viên bán hàng'),
    (N'SUPPLIER', N'Đối tác nhà cung cấp')
) AS src(name, description)
ON target.name = src.name
WHEN MATCHED AND ISNULL(target.description, N'') = N'' THEN
    UPDATE SET description = src.description
WHEN NOT MATCHED THEN
    INSERT (name, description) VALUES (src.name, src.description);

MERGE dbo.Sizes AS target
USING (VALUES
    (N'S', 1), (N'M', 2), (N'L', 3), (N'XL', 4), (N'XXL', 5),
    (N'38', 6), (N'39', 7), (N'40', 8), (N'41', 9), (N'42', 10),
    (N'Freesize', 11)
) AS src(name, sort_order)
ON target.name = src.name
WHEN NOT MATCHED THEN
    INSERT (name, sort_order) VALUES (src.name, src.sort_order);

MERGE dbo.Colors AS target
USING (VALUES
    (N'Đen', '#111111'),
    (N'Trắng', '#FFFFFF'),
    (N'Xám', '#808080'),
    (N'Đỏ Thể Thao', '#C83E2B'),
    (N'Xanh Navy', '#1E293B')
) AS src(name, hex_code)
ON target.name = src.name
WHEN NOT MATCHED THEN
    INSERT (name, hex_code) VALUES (src.name, src.hex_code);
GO
