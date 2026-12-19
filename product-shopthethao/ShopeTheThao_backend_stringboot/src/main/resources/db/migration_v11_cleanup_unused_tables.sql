-- =============================================================================
-- Migration v11: Cleanup unused tables & sync schema with StyleStore Backend
-- Database: ProductShop (SQL Server)
-- - Drops 5 unused tables: Cart_Items, Comment_Likes, Wishlist,
--   administrative_regions, administrative_units (keeping unit id columns
--   on provinces & wards for Vietnamese sorting in VnLocationService).
-- - Drops unused payment_expires_at column & index from dbo.Invoices while
--   keeping payment_method, payment_status, and paid_at directly on Invoices.
-- - Updates usp_CancelOrder and usp_PlaceOrder to remove dropped Payments /
--   Cart_Items references and write payment fields directly on dbo.Invoices.
-- =============================================================================

SET NOCOUNT ON;

-- 1. Drop unused foreign keys pointing to administrative_units
IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'provinces_administrative_unit_id_fkey')
    ALTER TABLE dbo.provinces DROP CONSTRAINT provinces_administrative_unit_id_fkey;
GO

IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'wards_administrative_unit_id_fkey')
    ALTER TABLE dbo.wards DROP CONSTRAINT wards_administrative_unit_id_fkey;
GO

-- 2. Drop completely unused tables (0 BE/FE references)
IF OBJECT_ID('dbo.Cart_Items', 'U') IS NOT NULL
    DROP TABLE dbo.Cart_Items;
GO

IF OBJECT_ID('dbo.Comment_Likes', 'U') IS NOT NULL
    DROP TABLE dbo.Comment_Likes;
GO

IF OBJECT_ID('dbo.Wishlist', 'U') IS NOT NULL
    DROP TABLE dbo.Wishlist;
GO

IF OBJECT_ID('dbo.administrative_regions', 'U') IS NOT NULL
    DROP TABLE dbo.administrative_regions;
GO

IF OBJECT_ID('dbo.administrative_units', 'U') IS NOT NULL
    DROP TABLE dbo.administrative_units;
GO

-- 3. Drop leftover payment_expires_at index & column from dbo.Invoices
IF EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'IX_Invoices_PaymentExpiry'
      AND object_id = OBJECT_ID('dbo.Invoices')
)
    DROP INDEX IX_Invoices_PaymentExpiry ON dbo.Invoices;
GO

IF COL_LENGTH('dbo.Invoices', 'payment_expires_at') IS NOT NULL
    ALTER TABLE dbo.Invoices DROP COLUMN payment_expires_at;
GO

-- 4. Sync usp_CancelOrder with current schema (no dbo.Payments)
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
               payment_status   = CASE WHEN payment_status IN ('UNPAID', 'PENDING') THEN 'FAILED' ELSE payment_status END,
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

-- 5. Sync usp_PlaceOrder with current schema (no dbo.Payments / dbo.Cart_Items)
CREATE OR ALTER PROCEDURE dbo.usp_PlaceOrder
    @account_id       NVARCHAR (100),
    @address_id       INT = NULL,
    @payment_method   VARCHAR (30),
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

        DECLARE @normalized_method VARCHAR(30) = UPPER(LTRIM(RTRIM(ISNULL(@payment_method, 'COD'))));

        INSERT INTO dbo.Invoices (
            user_id,
            idempotency_key,
            recipient_name,
            recipient_phone,
            shipping_address,
            note,
            voucher_id,
            subtotal,
            discount_amount,
            shipping_fee,
            payment_method,
            payment_status,
            paid_at
        )
        VALUES (
            @account_id,
            @idempotency_key,
            @final_name,
            @final_phone,
            @final_addr,
            @note,
            @voucher_id,
            @subtotal,
            @discount,
            @shipping_fee,
            @normalized_method,
            CASE WHEN @normalized_method = 'COD' THEN 'UNPAID' ELSE 'PAID' END,
            CASE WHEN @normalized_method = 'COD' THEN NULL ELSE SYSUTCDATETIME() END
        );

        SET @invoice_id = SCOPE_IDENTITY();

        INSERT INTO dbo.Detailed_Invoices (
            invoice_id,
            variant_id,
            product_name,
            sku,
            size_name,
            color_name,
            quantity,
            unit_price
        )
        SELECT @invoice_id,
               v.id,
               p.name,
               v.sku,
               s.name,
               c.name,
               l.quantity,
               l.unit_price
        FROM   @lines AS l
               INNER JOIN dbo.Product_Variants AS v ON v.id = l.variant_id
               INNER JOIN dbo.Products AS p ON p.id = v.product_id
               INNER JOIN dbo.Sizes AS s ON s.id = v.size_id
               LEFT OUTER JOIN dbo.Colors AS c ON c.id = v.color_id;

        INSERT INTO dbo.Inventory_Transactions (variant_id, change_qty, reason, invoice_id)
        SELECT variant_id, -quantity, 'SALE', @invoice_id
        FROM   @lines;

        INSERT INTO dbo.Invoice_Status_History (invoice_id, status, changed_by)
        VALUES (@invoice_id, 'PENDING', @account_id);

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
