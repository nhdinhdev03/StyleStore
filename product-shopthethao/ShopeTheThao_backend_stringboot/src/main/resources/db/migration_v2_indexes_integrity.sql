-- ============================================================================
-- Migration v2: Restore missing tables from SQLDUAN.sql DDL ordering bug,
-- add performance indexes, unique constraints, and verify data integrity.
-- Safe & Idempotent: NEVER drops tables or modifies/deletes existing user data.
-- Target DB: SQL Server (productShopessss)
-- ============================================================================

-- 1. Create missing tables (skipped in initial setup due to DDL ordering in SQLDUAN.sql)
IF OBJECT_ID('dbo.Suppliers', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Suppliers (
        id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(200) NOT NULL UNIQUE,
        phone_number NVARCHAR(15) NOT NULL,
        email NVARCHAR(100),
        address NVARCHAR(MAX)
    );
END;

IF OBJECT_ID('dbo.Stock_Receipts', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Stock_Receipts (
        id INT IDENTITY(1,1) PRIMARY KEY,
        supplier_id INT NOT NULL,
        brand_id INT NOT NULL,
        order_date DATE NOT NULL DEFAULT GETDATE(),
        FOREIGN KEY (supplier_id) REFERENCES dbo.Suppliers(id) ON DELETE CASCADE,
        FOREIGN KEY (brand_id) REFERENCES dbo.Brands(id) ON DELETE CASCADE
    );
END;

IF OBJECT_ID('dbo.Receipt_Products', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Receipt_Products (
        receipt_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL CHECK (quantity >= 0),
        price DECIMAL(15, 2) NOT NULL CHECK (price >= 0),
        total_amount AS (quantity * price) PERSISTED,
        PRIMARY KEY (receipt_id, product_id),
        FOREIGN KEY (receipt_id) REFERENCES dbo.Stock_Receipts(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES dbo.Products(id) ON DELETE CASCADE,
        CONSTRAINT CHK_TotalAmount CHECK (total_amount = quantity * price)
    );
END;

IF OBJECT_ID('dbo.Product_Images', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Product_Images (
        id INT IDENTITY(1,1) PRIMARY KEY,
        product_id INT NOT NULL,
        image_url NVARCHAR(MAX) NOT NULL,
        FOREIGN KEY (product_id) REFERENCES dbo.Products(id) ON DELETE CASCADE
    );
END;

-- 2. Ensure UserHistory.read_status exists for unread notification tracking
IF COL_LENGTH('dbo.UserHistory', 'read_status') IS NULL
BEGIN
    ALTER TABLE dbo.UserHistory ADD read_status INT NOT NULL DEFAULT 0;
END;

-- 3. Unique constraint on Product_Sizes(product_id, size_id) to prevent duplicate SKU variants
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'UQ_ProductSizes_Product_Size'
      AND object_id = OBJECT_ID('dbo.Product_Sizes')
)
AND NOT EXISTS (
    SELECT product_id, size_id FROM dbo.Product_Sizes
    GROUP BY product_id, size_id HAVING COUNT(*) > 1
)
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX UQ_ProductSizes_Product_Size
        ON dbo.Product_Sizes(product_id, size_id);
END;

-- 4. Performance indexes for high-frequency storefront & admin queries
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Products_CategoryId' AND object_id = OBJECT_ID('dbo.Products'))
    CREATE NONCLUSTERED INDEX IX_Products_CategoryId ON dbo.Products(category_id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Products_Status' AND object_id = OBJECT_ID('dbo.Products'))
    CREATE NONCLUSTERED INDEX IX_Products_Status ON dbo.Products(status) INCLUDE (category_id, price, quantity);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ProductImages_ProductId' AND object_id = OBJECT_ID('dbo.Product_Images'))
    CREATE NONCLUSTERED INDEX IX_ProductImages_ProductId ON dbo.Product_Images(product_id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Comments_ProductId' AND object_id = OBJECT_ID('dbo.Comments'))
    CREATE NONCLUSTERED INDEX IX_Comments_ProductId ON dbo.Comments(product_id, id DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Comments_UserId' AND object_id = OBJECT_ID('dbo.Comments'))
    CREATE NONCLUSTERED INDEX IX_Comments_UserId ON dbo.Comments(user_id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_UserId_OrderDate' AND object_id = OBJECT_ID('dbo.Invoices'))
    CREATE NONCLUSTERED INDEX IX_Invoices_UserId_OrderDate ON dbo.Invoices(user_id, order_date DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_Status_OrderDate' AND object_id = OBJECT_ID('dbo.Invoices'))
    CREATE NONCLUSTERED INDEX IX_Invoices_Status_OrderDate ON dbo.Invoices(status, order_date DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserHistory_UserId_Date' AND object_id = OBJECT_ID('dbo.UserHistory'))
    CREATE NONCLUSTERED INDEX IX_UserHistory_UserId_Date ON dbo.UserHistory(user_id, history_datetime DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserHistory_ReadStatus' AND object_id = OBJECT_ID('dbo.UserHistory'))
    CREATE NONCLUSTERED INDEX IX_UserHistory_ReadStatus ON dbo.UserHistory(read_status, actionType);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LockReasons_AccountId' AND object_id = OBJECT_ID('dbo.lock_reasons'))
    CREATE NONCLUSTERED INDEX IX_LockReasons_AccountId ON dbo.lock_reasons(account_id, created_at DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshToken_UserId' AND object_id = OBJECT_ID('dbo.RefreshToken'))
    CREATE NONCLUSTERED INDEX IX_RefreshToken_UserId ON dbo.RefreshToken(user_id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_StockReceipts_Supplier_Brand' AND object_id = OBJECT_ID('dbo.Stock_Receipts'))
    CREATE NONCLUSTERED INDEX IX_StockReceipts_Supplier_Brand ON dbo.Stock_Receipts(supplier_id, brand_id, order_date DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ReceiptProducts_ProductId' AND object_id = OBJECT_ID('dbo.Receipt_Products'))
    CREATE NONCLUSTERED INDEX IX_ReceiptProducts_ProductId ON dbo.Receipt_Products(product_id);

-- ============================================================================
-- ROLLBACK GUIDE (Manual - only drops indexes added by v2, never touches data):
-- DROP INDEX IF EXISTS UQ_ProductSizes_Product_Size ON dbo.Product_Sizes;
-- DROP INDEX IF EXISTS IX_Products_CategoryId ON dbo.Products;
-- DROP INDEX IF EXISTS IX_Products_Status ON dbo.Products;
-- DROP INDEX IF EXISTS IX_ProductImages_ProductId ON dbo.Product_Images;
-- DROP INDEX IF EXISTS IX_Comments_ProductId ON dbo.Comments;
-- DROP INDEX IF EXISTS IX_Comments_UserId ON dbo.Comments;
-- DROP INDEX IF EXISTS IX_Invoices_UserId_OrderDate ON dbo.Invoices;
-- DROP INDEX IF EXISTS IX_Invoices_Status_OrderDate ON dbo.Invoices;
-- DROP INDEX IF EXISTS IX_UserHistory_UserId_Date ON dbo.UserHistory;
-- DROP INDEX IF EXISTS IX_UserHistory_ReadStatus ON dbo.UserHistory;
-- DROP INDEX IF EXISTS IX_LockReasons_AccountId ON dbo.lock_reasons;
-- DROP INDEX IF EXISTS IX_RefreshToken_UserId ON dbo.RefreshToken;
-- DROP INDEX IF EXISTS IX_StockReceipts_Supplier_Brand ON dbo.Stock_Receipts;
-- DROP INDEX IF EXISTS IX_ReceiptProducts_ProductId ON dbo.Receipt_Products;
-- ============================================================================
