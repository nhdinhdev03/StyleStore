/* ============================================================
   ProductShop - Schema tối ưu cho SQL Server 2016 SP1 trở lên
   - Chạy trên database MỚI, không đụng tới database cũ.
   - Thời gian lưu theo giờ UTC, đổi sang giờ VN ở tầng ứng dụng.
   - Chỉ CASCADE cho dữ liệu "con" không có giá trị lịch sử.
     Đơn hàng, thanh toán, kho: không bao giờ bị xóa dây chuyền.
   ============================================================ */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON; -- bắt buộc cho filtered index & computed column index
GO

IF DB_ID(N'ProductShop') IS NULL
BEGIN
    CREATE DATABASE ProductShop;
    -- Đọc không chặn ghi (RCSI)
    ALTER DATABASE ProductShop
        SET READ_COMMITTED_SNAPSHOT ON
        WITH ROLLBACK IMMEDIATE;
END
GO

USE ProductShop;
GO

-- Chốt an toàn: đã có bảng thì dừng, không chạy tiếp
IF OBJECT_ID(N'dbo.Accounts', N'U') IS NOT NULL
BEGIN
    RAISERROR (N'Database đã có bảng Accounts. Dừng script.', 16, 1);
    SET NOEXEC ON;
END
GO

/* ===================== 1. TÀI KHOẢN ===================== */
CREATE TABLE dbo.Accounts (
    id            NVARCHAR (100)  NOT NULL CONSTRAINT PK_Accounts PRIMARY KEY,
    email         NVARCHAR (254)  NOT NULL CONSTRAINT UQ_Accounts_Email UNIQUE,
    phone         VARCHAR (15)    NULL,
    password_hash VARCHAR (255)   NOT NULL, -- BCrypt/Argon2, không lưu mật khẩu thô
    fullname      NVARCHAR (100)  NULL,
    image_url     NVARCHAR (1000) NULL,
    birthday      DATE            NULL,
    gender        CHAR (1)        NULL CONSTRAINT CK_Accounts_Gender CHECK (gender IN ('M', 'F', 'O')),
    status        TINYINT         CONSTRAINT DF_Accounts_Status DEFAULT 1 NOT NULL CONSTRAINT CK_Accounts_Status CHECK (status IN (0, 1, 2)), -- 0 khóa, 1 hoạt động, 2 đã xóa
    verified      BIT             DEFAULT 0 NOT NULL,
    points        INT             DEFAULT 0 NOT NULL CONSTRAINT CK_Accounts_Points CHECK (points >= 0),
    created_at    DATETIME2 (0)   DEFAULT SYSUTCDATETIME() NOT NULL,
    updated_at    DATETIME2 (0)   DEFAULT SYSUTCDATETIME() NOT NULL
);

-- UNIQUE thường chỉ cho phép 1 dòng NULL, nên dùng filtered index
CREATE UNIQUE INDEX UX_Accounts_Phone
    ON dbo.Accounts(phone) WHERE phone IS NOT NULL;

CREATE INDEX IX_Accounts_Status_Created
    ON dbo.Accounts(status, created_at DESC);

CREATE TABLE dbo.Roles (
    id          BIGINT         IDENTITY (1, 1) PRIMARY KEY,
    name        NVARCHAR (50)  NOT NULL UNIQUE,
    description NVARCHAR (255) NULL
);

CREATE TABLE dbo.Accounts_Roles (
    account_id NVARCHAR (100) NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id) ON DELETE CASCADE,
    role_id    BIGINT         NOT NULL FOREIGN KEY REFERENCES dbo.Roles (id),
    PRIMARY KEY (account_id, role_id)
);

CREATE INDEX IX_AccountsRoles_Role
    ON dbo.Accounts_Roles(role_id);

-- Sổ địa chỉ (địa giới 2 cấp: tỉnh/thành và phường/xã)
CREATE TABLE dbo.Account_Addresses (
    id             INT            IDENTITY (1, 1) PRIMARY KEY,
    account_id     NVARCHAR (100) NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id) ON DELETE CASCADE,
    recipient_name NVARCHAR (100) NOT NULL,
    phone          VARCHAR (15)   NOT NULL,
    province       NVARCHAR (100) NOT NULL,
    ward           NVARCHAR (100) NOT NULL,
    street         NVARCHAR (255) NOT NULL,
    is_default     BIT            DEFAULT 0 NOT NULL
);

CREATE INDEX IX_Addresses_Account
    ON dbo.Account_Addresses(account_id);

CREATE UNIQUE INDEX UX_Addresses_Default
    ON dbo.Account_Addresses(account_id) WHERE is_default = 1;

CREATE TABLE dbo.lock_reasons (
    id         INT            IDENTITY (1, 1) PRIMARY KEY,
    account_id NVARCHAR (100) NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id),
    reason     NVARCHAR (255) NOT NULL,
    created_at DATETIME2 (0)  DEFAULT SYSUTCDATETIME() NOT NULL
);

CREATE INDEX IX_LockReasons_Account
    ON dbo.lock_reasons(account_id, created_at DESC);

CREATE TABLE dbo.Verification (
    id            BIGINT         IDENTITY (1, 1) PRIMARY KEY,
    account_id    NVARCHAR (100) NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id) ON DELETE CASCADE,
    purpose       VARCHAR (20)   NOT NULL CHECK (purpose IN ('VERIFY_EMAIL', 'RESET_PASSWORD')),
    code_hash     VARBINARY (32) NOT NULL, -- SHA-256
    attempt_count TINYINT        DEFAULT 0 NOT NULL, -- chặn dò mã
    created_at    DATETIME2 (0)  DEFAULT SYSUTCDATETIME() NOT NULL,
    expires_at    DATETIME2 (0)  NOT NULL,
    used_at       DATETIME2 (0)  NULL
);

CREATE INDEX IX_Verification_Account
    ON dbo.Verification(account_id, purpose, created_at DESC);

CREATE INDEX IX_Verification_CodeHash
    ON dbo.Verification(code_hash, purpose) WHERE used_at IS NULL;

CREATE TABLE dbo.RefreshToken (
    id          BIGINT         IDENTITY (1, 1) PRIMARY KEY,
    user_id     NVARCHAR (100) NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id) ON DELETE CASCADE,
    token_hash  VARBINARY (32) NOT NULL UNIQUE, -- lộ database cũng không dùng được token
    expiry_date DATETIME2 (0)  NOT NULL,
    revoked_at  DATETIME2 (0)  NULL
);

CREATE INDEX IX_RefreshToken_User
    ON dbo.RefreshToken(user_id);

/* ===================== 2. SẢN PHẨM ===================== */
CREATE TABLE dbo.Categories (
    id          INT            IDENTITY (1, 1) PRIMARY KEY,
    parent_id   INT            NULL FOREIGN KEY REFERENCES dbo.Categories (id), -- danh mục nhiều cấp
    name        NVARCHAR (100) NOT NULL UNIQUE,
    slug        VARCHAR (120)  NOT NULL UNIQUE,
    description NVARCHAR (200) NULL,
    is_active   BIT            DEFAULT 1 NOT NULL
);

CREATE INDEX IX_Categories_Parent
    ON dbo.Categories(parent_id) WHERE parent_id IS NOT NULL;

CREATE TABLE dbo.Brands (
    id           INT            IDENTITY (1, 1) PRIMARY KEY,
    name         NVARCHAR (200) NOT NULL UNIQUE,
    phone_number VARCHAR (15)   NULL,
    email        NVARCHAR (254) NULL,
    address      NVARCHAR (500) NULL
);

CREATE TABLE dbo.Suppliers (
    id           INT            IDENTITY (1, 1) PRIMARY KEY,
    name         NVARCHAR (200) NOT NULL UNIQUE,
    phone_number VARCHAR (15)   NOT NULL,
    email        NVARCHAR (254) NULL,
    address      NVARCHAR (500) NULL
);

CREATE TABLE dbo.Products (
    id          INT            IDENTITY (1, 1) PRIMARY KEY,
    category_id INT            NOT NULL FOREIGN KEY REFERENCES dbo.Categories (id),
    brand_id    INT            NULL FOREIGN KEY REFERENCES dbo.Brands (id),
    name        NVARCHAR (255) NOT NULL,
    slug        VARCHAR (280)  NOT NULL UNIQUE, -- URL thân thiện SEO
    description NVARCHAR (MAX) NULL,
    status      VARCHAR (20)   DEFAULT 'DRAFT' NOT NULL CHECK (status IN ('DRAFT', 'ACTIVE', 'ARCHIVED')), -- ngừng bán = ARCHIVED, không xóa
    created_at  DATETIME2 (0)  DEFAULT SYSUTCDATETIME() NOT NULL,
    updated_at  DATETIME2 (0)  DEFAULT SYSUTCDATETIME() NOT NULL
);

CREATE INDEX IX_Products_Category
    ON dbo.Products(category_id, created_at DESC)
    INCLUDE(name, slug, brand_id) WHERE status = 'ACTIVE';

CREATE INDEX IX_Products_Brand
    ON dbo.Products(brand_id);

CREATE TABLE dbo.Sizes (
    id         INT           IDENTITY (1, 1) PRIMARY KEY,
    name       NVARCHAR (50) NOT NULL UNIQUE,
    sort_order INT           DEFAULT 0 NOT NULL
);

CREATE TABLE dbo.Colors (
    id       INT           IDENTITY (1, 1) PRIMARY KEY,
    name     NVARCHAR (50) NOT NULL UNIQUE,
    hex_code CHAR (7)      NULL
);

-- Biến thể (SKU): nơi DUY NHẤT lưu giá bán và tồn kho
CREATE TABLE dbo.Product_Variants (
    id               INT             IDENTITY (1, 1) PRIMARY KEY,
    product_id       INT             NOT NULL FOREIGN KEY REFERENCES dbo.Products (id),
    size_id          INT             NOT NULL FOREIGN KEY REFERENCES dbo.Sizes (id),
    color_id         INT             NULL FOREIGN KEY REFERENCES dbo.Colors (id),
    sku              VARCHAR (64)    NOT NULL UNIQUE,
    price            DECIMAL (18, 2) NOT NULL CHECK (price >= 0),
    compare_at_price DECIMAL (18, 2) NULL CHECK (compare_at_price >= 0), -- giá gạch ngang
    stock_quantity   INT             DEFAULT 0 NOT NULL CHECK (stock_quantity >= 0),
    is_active        BIT             DEFAULT 1 NOT NULL,
    CONSTRAINT UQ_Variants UNIQUE (product_id, size_id, color_id)
);

CREATE INDEX IX_Variants_Listing
    ON dbo.Product_Variants(product_id)
    INCLUDE(price, compare_at_price, stock_quantity, size_id, color_id) WHERE is_active = 1;

CREATE INDEX IX_Variants_Size
    ON dbo.Product_Variants(size_id);

CREATE TABLE dbo.Product_Images (
    id         INT             IDENTITY (1, 1) PRIMARY KEY,
    product_id INT             NOT NULL FOREIGN KEY REFERENCES dbo.Products (id) ON DELETE CASCADE,
    color_id   INT             NULL FOREIGN KEY REFERENCES dbo.Colors (id),
    image_url  NVARCHAR (1000) NOT NULL, -- ảnh đặt trên CDN/object storage
    sort_order INT             DEFAULT 0 NOT NULL,
    is_primary BIT             DEFAULT 0 NOT NULL
);

CREATE INDEX IX_ProductImages_Product
    ON dbo.Product_Images(product_id, sort_order);

CREATE UNIQUE INDEX UX_ProductImages_Primary
    ON dbo.Product_Images(product_id) WHERE is_primary = 1;

CREATE TABLE dbo.Product_Attributes (
    id   INT            IDENTITY (1, 1) PRIMARY KEY,
    name NVARCHAR (100) NOT NULL UNIQUE -- ví dụ: Chất liệu
);

CREATE TABLE dbo.Product_Attribute_Mappings (
    product_id   INT            NOT NULL FOREIGN KEY REFERENCES dbo.Products (id) ON DELETE CASCADE,
    attribute_id INT            NOT NULL FOREIGN KEY REFERENCES dbo.Product_Attributes (id),
    value        NVARCHAR (255) NOT NULL, -- ví dụ: Cotton 100%
    PRIMARY KEY (product_id, attribute_id)
);

CREATE INDEX IX_AttrMap_Attribute
    ON dbo.Product_Attribute_Mappings(attribute_id, value);

/* ===================== 3. GIỎ HÀNG, YÊU THÍCH, MÃ GIẢM GIÁ ===================== */
CREATE TABLE dbo.Cart_Items (
    account_id NVARCHAR (100) NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id) ON DELETE CASCADE,
    variant_id INT            NOT NULL FOREIGN KEY REFERENCES dbo.Product_Variants (id),
    quantity   INT            NOT NULL CHECK (quantity > 0),
    updated_at DATETIME2 (0)  DEFAULT SYSUTCDATETIME() NOT NULL,
    PRIMARY KEY (account_id, variant_id)
);

CREATE INDEX IX_CartItems_Variant
    ON dbo.Cart_Items(variant_id);

CREATE TABLE dbo.Wishlist (
    account_id NVARCHAR (100) NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id) ON DELETE CASCADE,
    product_id INT            NOT NULL FOREIGN KEY REFERENCES dbo.Products (id),
    created_at DATETIME2 (0)  DEFAULT SYSUTCDATETIME() NOT NULL,
    PRIMARY KEY (account_id, product_id)
);

CREATE INDEX IX_Wishlist_Product
    ON dbo.Wishlist(product_id);

CREATE TABLE dbo.Vouchers (
    id               INT             IDENTITY (1, 1) PRIMARY KEY,
    code             VARCHAR (30)    NOT NULL UNIQUE,
    discount_type    VARCHAR (20)    NOT NULL CHECK (discount_type IN ('PERCENT', 'AMOUNT')),
    discount_value   DECIMAL (18, 2) NOT NULL CHECK (discount_value > 0),
    max_discount     DECIMAL (18, 2) NULL CHECK (max_discount >= 0),
    min_order_amount DECIMAL (18, 2) DEFAULT 0 NOT NULL,
    usage_limit      INT             NULL,
    used_count       INT             DEFAULT 0 NOT NULL CHECK (used_count >= 0),
    starts_at        DATETIME2 (0)   NOT NULL,
    ends_at          DATETIME2 (0)   NOT NULL,
    CONSTRAINT CK_Vouchers_Time CHECK (ends_at > starts_at),
    CONSTRAINT CK_Vouchers_Percent CHECK (discount_type <> 'PERCENT'
                                          OR discount_value <= 100)
);

CREATE INDEX IX_Vouchers_ActiveWindow
    ON dbo.Vouchers(starts_at, ends_at)
    INCLUDE(code, discount_type, discount_value, max_discount, min_order_amount, usage_limit, used_count);

/* ===================== 4. ĐƠN HÀNG ===================== */
CREATE TABLE dbo.cancel_reasons (
    id     INT            IDENTITY (1, 1) PRIMARY KEY,
    reason NVARCHAR (255) NOT NULL UNIQUE
);

CREATE TABLE dbo.Invoices (
    id               INT              IDENTITY (1, 1) PRIMARY KEY,
    user_id          NVARCHAR (100)   NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id),
    idempotency_key  UNIQUEIDENTIFIER NOT NULL, -- bấm "Đặt hàng" 2 lần chỉ ra 1 đơn
    status           VARCHAR (20)     DEFAULT 'PENDING' NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'RETURNED')),
    -- Chụp lại địa chỉ lúc đặt: khách đổi địa chỉ không làm sai đơn cũ
    recipient_name   NVARCHAR (100)   NOT NULL,
    recipient_phone  VARCHAR (15)     NOT NULL,
    shipping_address NVARCHAR (500)   NOT NULL,
    note             NVARCHAR (200)   NULL,
    voucher_id       INT              NULL FOREIGN KEY REFERENCES dbo.Vouchers (id),
    subtotal         DECIMAL (18, 2)  NOT NULL CHECK (subtotal >= 0),
    discount_amount  DECIMAL (18, 2)  DEFAULT 0 NOT NULL CHECK (discount_amount >= 0),
    shipping_fee     DECIMAL (18, 2)  DEFAULT 0 NOT NULL CHECK (shipping_fee >= 0),
    total_amount     AS               (subtotal - discount_amount + shipping_fee) PERSISTED,
    cancel_reason_id INT              NULL FOREIGN KEY REFERENCES dbo.cancel_reasons (id),
    order_date       DATETIME2 (0)    DEFAULT SYSUTCDATETIME() NOT NULL,
    updated_at       DATETIME2 (0)    DEFAULT SYSUTCDATETIME() NOT NULL,
    row_version      ROWVERSION      , -- chống 2 nhân viên sửa đè nhau
    CONSTRAINT CK_Invoices_Discount CHECK (discount_amount <= subtotal),
    CONSTRAINT UQ_Invoices_Idempotency UNIQUE (user_id, idempotency_key)
);

CREATE INDEX IX_Invoices_User
    ON dbo.Invoices(user_id, order_date DESC)
    INCLUDE(status, total_amount);

CREATE INDEX IX_Invoices_Status
    ON dbo.Invoices(status, order_date DESC);

CREATE TABLE dbo.Detailed_Invoices (
    id           INT             IDENTITY (1, 1) PRIMARY KEY,
    invoice_id   INT             NOT NULL FOREIGN KEY REFERENCES dbo.Invoices (id),
    variant_id   INT             NOT NULL FOREIGN KEY REFERENCES dbo.Product_Variants (id),
    -- Chụp lại thông tin lúc mua
    product_name NVARCHAR (255)  NOT NULL,
    sku          VARCHAR (64)    NOT NULL,
    size_name    NVARCHAR (50)   NOT NULL,
    color_name   NVARCHAR (50)   NULL,
    quantity     INT             NOT NULL CHECK (quantity > 0),
    unit_price   DECIMAL (18, 2) NOT NULL CHECK (unit_price >= 0),
    line_total   AS              (quantity * unit_price) PERSISTED,
    CONSTRAINT UQ_Detail UNIQUE (invoice_id, variant_id)
);

CREATE INDEX IX_Detail_Variant
    ON dbo.Detailed_Invoices(variant_id)
    INCLUDE(quantity, unit_price);

CREATE TABLE dbo.Payments (
    id              BIGINT          IDENTITY (1, 1) PRIMARY KEY,
    invoice_id      INT             NOT NULL FOREIGN KEY REFERENCES dbo.Invoices (id),
    method          VARCHAR (20)    NOT NULL CHECK (method IN ('COD', 'BANK_TRANSFER', 'MOMO', 'VNPAY', 'ZALOPAY', 'CARD')),
    amount          DECIMAL (18, 2) NOT NULL CHECK (amount >= 0),
    status          VARCHAR (20)    DEFAULT 'PENDING' NOT NULL CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED')),
    transaction_ref VARCHAR (100)   NULL, -- mã giao dịch từ cổng thanh toán
    created_at      DATETIME2 (0)   DEFAULT SYSUTCDATETIME() NOT NULL,
    paid_at         DATETIME2 (0)   NULL
);

CREATE INDEX IX_Payments_Invoice
    ON dbo.Payments(invoice_id);

CREATE UNIQUE INDEX UX_Payments_Ref
    ON dbo.Payments(method, transaction_ref) WHERE transaction_ref IS NOT NULL;

CREATE TABLE dbo.Invoice_Status_History (
    id         BIGINT         IDENTITY (1, 1) PRIMARY KEY,
    invoice_id INT            NOT NULL FOREIGN KEY REFERENCES dbo.Invoices (id),
    status     VARCHAR (20)   NOT NULL CONSTRAINT CK_StatusHistory_Status CHECK (status IN ('PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'RETURNED')),
    changed_by NVARCHAR (100) NULL FOREIGN KEY REFERENCES dbo.Accounts (id),
    changed_at DATETIME2 (0)  DEFAULT SYSUTCDATETIME() NOT NULL
);

CREATE INDEX IX_StatusHistory_Invoice
    ON dbo.Invoice_Status_History(invoice_id, changed_at);

/* ===================== 5. KHO ===================== */
CREATE TABLE dbo.Stock_Receipts (
    id          INT            IDENTITY (1, 1) PRIMARY KEY,
    supplier_id INT            NOT NULL FOREIGN KEY REFERENCES dbo.Suppliers (id),
    created_by  NVARCHAR (100) NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id),
    order_date  DATETIME2 (0)  DEFAULT SYSUTCDATETIME() NOT NULL,
    note        NVARCHAR (200) NULL
);

CREATE INDEX IX_Receipts_Supplier
    ON dbo.Stock_Receipts(supplier_id, order_date DESC);

CREATE INDEX IX_Receipts_CreatedBy
    ON dbo.Stock_Receipts(created_by);

CREATE INDEX IX_Receipts_OrderDate
    ON dbo.Stock_Receipts(order_date DESC);

CREATE TABLE dbo.Receipt_Products (
    receipt_id   INT             NOT NULL FOREIGN KEY REFERENCES dbo.Stock_Receipts (id),
    variant_id   INT             NOT NULL FOREIGN KEY REFERENCES dbo.Product_Variants (id), -- nhập đúng size, đúng màu
    quantity     INT             NOT NULL CHECK (quantity > 0),
    price        DECIMAL (18, 2) NOT NULL CHECK (price >= 0), -- giá vốn
    total_amount AS              (quantity * price) PERSISTED,
    PRIMARY KEY (receipt_id, variant_id)
);

CREATE INDEX IX_ReceiptProducts_Variant
    ON dbo.Receipt_Products(variant_id);

-- Sổ kho: mọi thay đổi tồn đều có dấu vết
CREATE TABLE dbo.Inventory_Transactions (
    id         BIGINT        IDENTITY (1, 1) PRIMARY KEY,
    variant_id INT           NOT NULL FOREIGN KEY REFERENCES dbo.Product_Variants (id),
    change_qty INT           NOT NULL CHECK (change_qty <> 0),
    reason     VARCHAR (20)  NOT NULL CHECK (reason IN ('RECEIPT', 'SALE', 'CANCEL', 'RETURN', 'ADJUST')),
    receipt_id INT           NULL FOREIGN KEY REFERENCES dbo.Stock_Receipts (id),
    invoice_id INT           NULL FOREIGN KEY REFERENCES dbo.Invoices (id),
    created_at DATETIME2 (0) DEFAULT SYSUTCDATETIME() NOT NULL
);

CREATE INDEX IX_InventoryTx_Variant
    ON dbo.Inventory_Transactions(variant_id, created_at DESC);

/* ===================== 6. TƯƠNG TÁC ===================== */
CREATE TABLE dbo.Comments (
    id                  INT             IDENTITY (1, 1) PRIMARY KEY,
    product_id          INT             NOT NULL FOREIGN KEY REFERENCES dbo.Products (id),
    user_id             NVARCHAR (100)  NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id),
    parent_id           INT             NULL FOREIGN KEY REFERENCES dbo.Comments (id), -- trả lời
    detailed_invoice_id INT             NULL FOREIGN KEY REFERENCES dbo.Detailed_Invoices (id), -- "Đã mua hàng"
    rating              TINYINT         NULL CHECK (rating BETWEEN 1 AND 5),
    content             NVARCHAR (2000) NOT NULL,
    like_count          INT             DEFAULT 0 NOT NULL CHECK (like_count >= 0),
    is_hidden           BIT             DEFAULT 0 NOT NULL,
    created_at          DATETIME2 (0)   DEFAULT SYSUTCDATETIME() NOT NULL
);

CREATE INDEX IX_Comments_Product
    ON dbo.Comments(product_id, created_at DESC)
    INCLUDE(rating) WHERE is_hidden = 0;

CREATE INDEX IX_Comments_User
    ON dbo.Comments(user_id, created_at DESC);

CREATE INDEX IX_Comments_Parent
    ON dbo.Comments(parent_id) WHERE parent_id IS NOT NULL;

CREATE UNIQUE INDEX UX_Comments_OneReview
    ON dbo.Comments(detailed_invoice_id) WHERE detailed_invoice_id IS NOT NULL;

CREATE TABLE dbo.Comment_Likes (
    comment_id INT            NOT NULL FOREIGN KEY REFERENCES dbo.Comments (id) ON DELETE CASCADE,
    account_id NVARCHAR (100) NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id),
    PRIMARY KEY (comment_id, account_id) -- mỗi người like 1 lần
);

CREATE TABLE dbo.UserHistory (
    id_history       BIGINT          IDENTITY (1, 1) PRIMARY KEY,
    user_id          NVARCHAR (100)  NOT NULL FOREIGN KEY REFERENCES dbo.Accounts (id),
    actionType       NVARCHAR (50)   NULL,
    note             NVARCHAR (1000) NULL,
    ipAddress        VARCHAR (45)    NULL,
    deviceInfo       NVARCHAR (200)  NULL,
    status           INT             DEFAULT 1 NOT NULL,
    read_status      INT             DEFAULT 0 NOT NULL,
    history_datetime DATETIME2 (0)   DEFAULT SYSUTCDATETIME() NOT NULL
);

CREATE INDEX IX_UserHistory_User
    ON dbo.UserHistory(user_id, history_datetime DESC);

CREATE INDEX IX_UserHistory_Unread
    ON dbo.UserHistory(actionType, history_datetime DESC) WHERE read_status = 0;

CREATE TABLE dbo.Feedback (
    id         INT             IDENTITY (1, 1) PRIMARY KEY,
    email      NVARCHAR (254)  NOT NULL,
    message    NVARCHAR (4000) NOT NULL,
    status     TINYINT         DEFAULT 0 NOT NULL CHECK (status IN (0, 1, 2)), -- chưa/đang/đã xử lý
    created_at DATETIME2 (0)   DEFAULT SYSUTCDATETIME() NOT NULL
);

CREATE INDEX IX_Feedback_Status
    ON dbo.Feedback(status, created_at DESC);

CREATE INDEX IX_Feedback_Email
    ON dbo.Feedback(email);
GO

/* ===================== 6.1 TRIGGER CẬP NHẬT updated_at ===================== */
CREATE TRIGGER dbo.trg_Accounts_UpdatedAt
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

CREATE TRIGGER dbo.trg_Products_UpdatedAt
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

CREATE TRIGGER dbo.trg_Invoices_UpdatedAt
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

/* ===================== 7. VIEW DANH SÁCH SẢN PHẨM ===================== */
CREATE VIEW dbo.vw_ProductList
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

/* ===================== 8. THỦ TỤC NGHIỆP VỤ ===================== */
CREATE TYPE dbo.OrderItemList AS TABLE (
    variant_id INT NOT NULL PRIMARY KEY,
    quantity   INT NOT NULL CHECK (quantity > 0));
GO

CREATE TYPE dbo.ReceiptItemList AS TABLE (
    variant_id INT             NOT NULL PRIMARY KEY,
    quantity   INT             NOT NULL CHECK (quantity > 0),
    price      DECIMAL (18, 2) NOT NULL CHECK (price >= 0));
GO

-- Đặt hàng: một transaction, không bán quá tồn kho.
-- Giá lấy từ database, KHÔNG nhận từ trình duyệt. Hỗ trợ cả địa chỉ lưu sẵn (@address_id) hoặc nhập trực tiếp.
CREATE PROCEDURE dbo.usp_PlaceOrder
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
        -- Trừ kho nguyên tử với khóa dòng chống oversell & deadlock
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
            user_id,
            idempotency_key,
            recipient_name,
            recipient_phone,
            shipping_address,
            note,
            voucher_id,
            subtotal,
            discount_amount,
            shipping_fee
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
            @shipping_fee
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

        INSERT INTO dbo.Payments (invoice_id, method, amount)
        VALUES (@invoice_id, @payment_method, @subtotal - @discount + @shipping_fee);

        INSERT INTO dbo.Inventory_Transactions (variant_id, change_qty, reason, invoice_id)
        SELECT variant_id, -quantity, 'SALE', @invoice_id
        FROM   @lines;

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

-- Hủy đơn: trả lại kho và lượt voucher. Backend kiểm tra quyền của @actor_id.
CREATE PROCEDURE dbo.usp_CancelOrder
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

        -- Đơn đã PAID giữ nguyên để kế toán hoàn tiền rồi chuyển REFUNDED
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

-- Nhập kho: tạo phiếu, cộng tồn, ghi sổ
CREATE PROCEDURE dbo.usp_ReceiveStock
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
        SELECT @receipt_id, variant_id, quantity, price
        FROM   @items;

        UPDATE v
        SET    v.stock_quantity = v.stock_quantity + i.quantity
        FROM   dbo.Product_Variants AS v
               INNER JOIN @items AS i ON i.variant_id = v.id;

        INSERT INTO dbo.Inventory_Transactions (variant_id, change_qty, reason, receipt_id)
        SELECT variant_id, quantity, 'RECEIPT', @receipt_id
        FROM   @items;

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

/* ===================== 9. DỮ LIỆU KHỞI TẠO ===================== */
INSERT INTO dbo.Roles (name, description)
VALUES (N'ADMIN',    N'Quản trị viên hệ thống'),
       (N'MANAGER',  N'Quản lý vận hành'),
       (N'STAFF',    N'Nhân viên cửa hàng'),
       (N'USER',     N'Tài khoản người dùng'),
       (N'CUSTOMER', N'Khách hàng mua sắm'),
       (N'SELLER',   N'Nhân viên bán hàng'),
       (N'SUPPLIER', N'Đối tác nhà cung cấp');

INSERT INTO dbo.Sizes (name, sort_order)
VALUES (N'S', 1),
       (N'M', 2),
       (N'L', 3),
       (N'XL', 4),
       (N'XXL', 5),
       (N'38', 6),
       (N'39', 7),
       (N'40', 8),
       (N'41', 9),
       (N'42', 10),
       (N'Freesize', 11);

INSERT INTO dbo.Colors (name, hex_code)
VALUES (N'Đen', '#111111'),
       (N'Trắng', '#FFFFFF'),
       (N'Xám', '#808080'),
       (N'Đỏ Thể Thao', '#C83E2B'),
       (N'Xanh Navy', '#1E293B');

INSERT INTO dbo.cancel_reasons (reason)
VALUES (N'Đổi ý, không muốn mua nữa'),
       (N'Đặt nhầm sản phẩm hoặc size'),
       (N'Muốn đổi địa chỉ giao hàng'),
       (N'Thời gian giao hàng chậm hơn dự kiến'),
       (N'Tìm thấy chương trình ưu đãi khác'),
       (N'Shop tạm hết hàng');
GO

SET NOEXEC OFF;
