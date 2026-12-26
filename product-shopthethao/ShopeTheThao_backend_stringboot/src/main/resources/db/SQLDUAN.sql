/* ============================================================================
   SQLDUAN.sql — Schema hợp nhất hoàn chỉnh cho StyleStore (ProductShop)
   - Gộp toàn bộ schema từ SQLDUAN gốc + migration v4 -> v5 -> v6 -> v7 -> v8 -> v9 -> v11 + đồng bộ BE hiện tại (Motion_Showcase_Items & TOP_BAR Site_Announcements).
   - Bao gồm: 36 bảng, 2 table type, 1 view, 3 stored procedure, 3 trigger.
   - Tương thích: Microsoft SQL Server 2016 SP1+ (Collation: Vietnamese_CI_AS).
   - Thứ tự chạy: SQLDUAN.sql -> DIA_GIOI_VN.sql (địa giới hành chính VN); DULIEU.sql là dữ liệu mẫu tùy chọn.
   - An toàn: Nếu database đã có bảng dbo.Accounts, script tự dừng (không ghi đè).
   ============================================================================ */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF DB_ID(N'ProductShop') IS NULL
BEGIN
    CREATE DATABASE [ProductShop] COLLATE Vietnamese_CI_AS;
    ALTER DATABASE [ProductShop] SET READ_COMMITTED_SNAPSHOT ON WITH ROLLBACK IMMEDIATE;
END
GO

USE [ProductShop];
GO

IF OBJECT_ID(N'dbo.Accounts', N'U') IS NOT NULL
BEGIN
    RAISERROR(N'Database ProductShop đã có bảng Accounts. Dừng script để bảo vệ dữ liệu hiện có.', 16, 1);
    SET NOEXEC ON;
END
GO

/* ===================== 1. USER-DEFINED TABLE TYPES ===================== */
CREATE TYPE [dbo].[OrderItemList] AS TABLE (
    [variant_id] INT NOT NULL,
    [quantity] INT NOT NULL
);
GO

CREATE TYPE [dbo].[ReceiptItemList] AS TABLE (
    [variant_id] INT NOT NULL,
    [quantity] INT NOT NULL,
    [price] DECIMAL(18, 2) NOT NULL
);
GO

/* ===================== 2. TABLES (34 BẢNG HOẠT ĐỘNG) ===================== */
CREATE TABLE [dbo].[Account_Addresses] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [account_id] NVARCHAR(100) NOT NULL,
    [recipient_name] NVARCHAR(100) NOT NULL,
    [phone] VARCHAR(15) NOT NULL,
    [province] NVARCHAR(100) NOT NULL,
    [ward] NVARCHAR(100) NOT NULL,
    [street] NVARCHAR(255) NOT NULL,
    [is_default] BIT NOT NULL CONSTRAINT [DF__Account_A__is_de__5BE2A6F2] DEFAULT ((0)),
    [province_code] NVARCHAR(20) NULL,
    [ward_code] NVARCHAR(20) NULL,
    [postal_code] NVARCHAR(20) NULL
);
GO

CREATE TABLE [dbo].[Accounts] (
    [id] NVARCHAR(100) NOT NULL,
    [email] NVARCHAR(254) NOT NULL,
    [phone] VARCHAR(15) NULL,
    [password_hash] VARCHAR(255) NOT NULL,
    [fullname] NVARCHAR(100) NULL,
    [image_url] NVARCHAR(1000) NULL,
    [birthday] DATE NULL,
    [gender] CHAR(1) NULL,
    [status] TINYINT NOT NULL CONSTRAINT [DF_Accounts_Status] DEFAULT ((1)),
    [verified] BIT NOT NULL CONSTRAINT [DF__Accounts__verifi__4D94879B] DEFAULT ((0)),
    [points] INT NOT NULL CONSTRAINT [DF__Accounts__points__4E88ABD4] DEFAULT ((0)),
    [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Accounts__create__5070F446] DEFAULT (sysutcdatetime()),
    [updated_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Accounts__update__5165187F] DEFAULT (sysutcdatetime()),
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL,
    [google_id] NVARCHAR(255) NULL,
    [auth_provider] NVARCHAR(30) NOT NULL CONSTRAINT [DF_Accounts_AuthProvider] DEFAULT (N'LOCAL'),
    [last_login] DATETIME2(7) NULL,
    [token_version] INT NOT NULL CONSTRAINT [DF_Accounts_TokenVersion] DEFAULT ((0))
);
GO

CREATE TABLE [dbo].[Accounts_Roles] (
    [account_id] NVARCHAR(100) NOT NULL,
    [role_id] BIGINT NOT NULL
);
GO

CREATE TABLE [dbo].[Brands] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [phone_number] VARCHAR(15) NULL,
    [email] NVARCHAR(254) NULL,
    [address] NVARCHAR(500) NULL,
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL
);
GO

CREATE TABLE [dbo].[cancel_reasons] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [reason] NVARCHAR(255) NOT NULL
);
GO

CREATE TABLE [dbo].[Categories] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [parent_id] INT NULL,
    [name] NVARCHAR(100) NOT NULL,
    [slug] VARCHAR(120) NOT NULL,
    [description] NVARCHAR(200) NULL,
    [is_active] BIT NOT NULL CONSTRAINT [DF__Categorie__is_ac__6EF57B66] DEFAULT ((1)),
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL
);
GO

CREATE TABLE [dbo].[Colors] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    [hex_code] CHAR(7) NULL
);
GO

CREATE TABLE [dbo].[Comments] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [product_id] INT NOT NULL,
    [user_id] NVARCHAR(100) NOT NULL,
    [parent_id] INT NULL,
    [detailed_invoice_id] INT NULL,
    [rating] TINYINT NULL,
    [content] NVARCHAR(2000) NOT NULL,
    [like_count] INT NOT NULL CONSTRAINT [DF__Comments__like_c__70A8B9AE] DEFAULT ((0)),
    [is_hidden] BIT NOT NULL CONSTRAINT [DF__Comments__is_hid__72910220] DEFAULT ((0)),
    [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Comments__create__73852659] DEFAULT (sysutcdatetime()),
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL
);
GO

CREATE TABLE [dbo].[Detailed_Invoices] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [invoice_id] INT NOT NULL,
    [variant_id] INT NOT NULL,
    [product_name] NVARCHAR(255) NOT NULL,
    [sku] VARCHAR(64) NOT NULL,
    [size_name] NVARCHAR(50) NOT NULL,
    [color_name] NVARCHAR(50) NULL,
    [quantity] INT NOT NULL,
    [unit_price] DECIMAL(18, 2) NOT NULL,
    [line_total] AS ([quantity]*[unit_price]) PERSISTED
);
GO

CREATE TABLE [dbo].[Feedback] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [email] NVARCHAR(254) NOT NULL,
    [message] NVARCHAR(4000) NOT NULL,
    [status] TINYINT NOT NULL CONSTRAINT [DF__Feedback__status__7FEAFD3E] DEFAULT ((0)),
    [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Feedback__create__01D345B0] DEFAULT (sysutcdatetime())
);
GO

CREATE TABLE [dbo].[Inventory_Transactions] (
    [id] BIGINT IDENTITY(1, 1) NOT NULL,
    [variant_id] INT NOT NULL,
    [change_qty] INT NOT NULL,
    [reason] VARCHAR(20) NOT NULL,
    [receipt_id] INT NULL,
    [invoice_id] INT NULL,
    [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Inventory__creat__690797E6] DEFAULT (sysutcdatetime())
);
GO

CREATE TABLE [dbo].[Invoice_Status_History] (
    [id] BIGINT IDENTITY(1, 1) NOT NULL,
    [invoice_id] INT NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    [changed_by] NVARCHAR(100) NULL,
    [changed_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Invoice_S__chang__56E8E7AB] DEFAULT (sysutcdatetime())
);
GO

CREATE TABLE [dbo].[Invoices] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [user_id] NVARCHAR(100) NOT NULL,
    [idempotency_key] UNIQUEIDENTIFIER NOT NULL,
    [status] VARCHAR(20) NOT NULL CONSTRAINT [DF__Invoices__status__3864608B] DEFAULT ('PENDING'),
    [recipient_name] NVARCHAR(100) NOT NULL,
    [recipient_phone] VARCHAR(15) NOT NULL,
    [shipping_address] NVARCHAR(500) NOT NULL,
    [note] NVARCHAR(200) NULL,
    [voucher_id] INT NULL,
    [subtotal] DECIMAL(18, 2) NOT NULL,
    [discount_amount] DECIMAL(18, 2) NOT NULL CONSTRAINT [DF__Invoices__discou__3C34F16F] DEFAULT ((0)),
    [shipping_fee] DECIMAL(18, 2) NOT NULL CONSTRAINT [DF__Invoices__shippi__3E1D39E1] DEFAULT ((0)),
    [total_amount] AS (([subtotal]-[discount_amount])+[shipping_fee]) PERSISTED,
    [cancel_reason_id] INT NULL,
    [order_date] DATETIME2(0) NOT NULL CONSTRAINT [DF__Invoices__order___40F9A68C] DEFAULT (sysutcdatetime()),
    [updated_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Invoices__update__41EDCAC5] DEFAULT (sysutcdatetime()),
    [row_version] TIMESTAMP NOT NULL,
    [payment_method] VARCHAR(30) NOT NULL CONSTRAINT [DF_Invoices_PaymentMethod] DEFAULT ('COD'),
    [payment_status] VARCHAR(20) NOT NULL CONSTRAINT [DF_Invoices_PaymentStatus] DEFAULT ('UNPAID'),
    [paid_at] DATETIME2(0) NULL
);
GO

CREATE TABLE [dbo].[lock_reasons] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [account_id] NVARCHAR(100) NOT NULL,
    [reason] NVARCHAR(255) NOT NULL,
    [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__lock_reas__creat__5FB337D6] DEFAULT (sysutcdatetime())
);
GO

CREATE TABLE [dbo].[Motion_Showcase_Items] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [product_id] INT NOT NULL,
    [tab_group] VARCHAR(20) NOT NULL CONSTRAINT [DF_Motion_Showcase_Tab] DEFAULT ('ALL'),
    [custom_tag] NVARCHAR(40) NULL,
    [custom_title] NVARCHAR(120) NULL,
    [aura_theme] VARCHAR(20) NOT NULL CONSTRAINT [DF_Motion_Showcase_Aura] DEFAULT ('AUTO'),
    [sort_order] INT NOT NULL CONSTRAINT [DF_Motion_Showcase_SortOrder] DEFAULT ((1)),
    [is_active] BIT NOT NULL CONSTRAINT [DF_Motion_Showcase_Active] DEFAULT ((1)),
    [created_at] DATETIME2(7) NOT NULL CONSTRAINT [DF_Motion_Showcase_CreatedAt] DEFAULT (sysdatetime()),
    [updated_at] DATETIME2(7) NOT NULL CONSTRAINT [DF_Motion_Showcase_UpdatedAt] DEFAULT (sysdatetime())
);
GO

CREATE TABLE [dbo].[Product_Attribute_Mappings] (
    [product_id] INT NOT NULL,
    [attribute_id] INT NOT NULL,
    [value] NVARCHAR(255) NOT NULL
);
GO

CREATE TABLE [dbo].[Product_Attributes] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [name] NVARCHAR(100) NOT NULL,
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL
);
GO

CREATE TABLE [dbo].[Product_Images] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [product_id] INT NOT NULL,
    [color_id] INT NULL,
    [image_url] NVARCHAR(1000) NOT NULL,
    [sort_order] INT NOT NULL CONSTRAINT [DF__Product_I__sort___14270015] DEFAULT ((0)),
    [is_primary] BIT NOT NULL CONSTRAINT [DF__Product_I__is_pr__151B244E] DEFAULT ((0))
);
GO

CREATE TABLE [dbo].[Product_Variants] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [product_id] INT NOT NULL,
    [size_id] INT NOT NULL,
    [color_id] INT NULL,
    [sku] VARCHAR(64) NOT NULL,
    [price] DECIMAL(18, 2) NOT NULL,
    [stock_quantity] INT NOT NULL CONSTRAINT [DF__Product_V__stock__0D7A0286] DEFAULT ((0)),
    [is_active] BIT NOT NULL CONSTRAINT [DF__Product_V__is_ac__0F624AF8] DEFAULT ((1)),
    [compare_at_price] DECIMAL(18, 2) NULL,
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL
);
GO

CREATE TABLE [dbo].[Products] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [category_id] INT NOT NULL,
    [brand_id] INT NULL,
    [name] NVARCHAR(255) NOT NULL,
    [slug] VARCHAR(280) NOT NULL,
    [description] NVARCHAR(MAX) NULL,
    [status] VARCHAR(20) NOT NULL CONSTRAINT [DF__Products__status__7A672E12] DEFAULT ('DRAFT'),
    [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Products__create__7C4F7684] DEFAULT (sysutcdatetime()),
    [updated_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Products__update__7D439ABD] DEFAULT (sysutcdatetime()),
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL
);
GO

CREATE TABLE [dbo].[provinces] (
    [code] NVARCHAR(20) NOT NULL,
    [name] NVARCHAR(255) NOT NULL,
    [name_en] NVARCHAR(255) NULL,
    [full_name] NVARCHAR(255) NOT NULL,
    [full_name_en] NVARCHAR(255) NULL,
    [code_name] NVARCHAR(255) NULL,
    [postal_code_prefix] NVARCHAR(255) NULL,
    [administrative_unit_id] INT NULL
);
GO

CREATE TABLE [dbo].[Receipt_Products] (
    [receipt_id] INT NOT NULL,
    [variant_id] INT NOT NULL,
    [quantity] INT NOT NULL,
    [price] DECIMAL(18, 2) NOT NULL,
    [total_amount] AS ([quantity]*[price]) PERSISTED
);
GO

CREATE TABLE [dbo].[RefreshToken] (
    [id] BIGINT IDENTITY(1, 1) NOT NULL,
    [user_id] NVARCHAR(100) NOT NULL,
    [token_hash] VARBINARY(32) NOT NULL,
    [expiry_date] DATETIME2(0) NOT NULL,
    [revoked_at] DATETIME2(0) NULL,
    [token_family] NVARCHAR(64) NULL,
    [replaced_by_hash] VARBINARY(32) NULL
);
GO

CREATE TABLE [dbo].[Roles] (
    [id] BIGINT IDENTITY(1, 1) NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    [description] NVARCHAR(255) NULL
);
GO

CREATE TABLE [dbo].[Hero_Slides] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [name] NVARCHAR(120) NOT NULL,
    [eyebrow] NVARCHAR(120) NULL,
    [headline] NVARCHAR(200) NOT NULL,
    [accent_line] NVARCHAR(200) NULL,
    [subtitle] NVARCHAR(500) NULL,
    [image_url] NVARCHAR(500) NOT NULL,
    [mobile_image_url] NVARCHAR(500) NULL,
    [image_alt] NVARCHAR(220) NULL,
    [focal_point] VARCHAR(20) NOT NULL CONSTRAINT [DF_Hero_Slides_FocalPoint] DEFAULT ('CENTER'),
    [text_align] VARCHAR(12) NOT NULL CONSTRAINT [DF_Hero_Slides_TextAlign] DEFAULT ('LEFT'),
    [overlay_style] VARCHAR(20) NOT NULL CONSTRAINT [DF_Hero_Slides_Overlay] DEFAULT ('DARK_GRADIENT'),
    [overlay_opacity] INT NOT NULL CONSTRAINT [DF_Hero_Slides_Opacity] DEFAULT ((72)),
    [accent_color] VARCHAR(20) NOT NULL CONSTRAINT [DF_Hero_Slides_Accent] DEFAULT ('#E12D39'),
    [text_theme] VARCHAR(10) NOT NULL CONSTRAINT [DF_Hero_Slides_TextTheme] DEFAULT ('LIGHT'),
    [primary_cta_label] NVARCHAR(80) NULL,
    [primary_cta_url] NVARCHAR(300) NULL,
    [secondary_cta_label] NVARCHAR(80) NULL,
    [secondary_cta_url] NVARCHAR(300) NULL,
    [show_spotlight] BIT NOT NULL CONSTRAINT [DF_Hero_Slides_Spotlight] DEFAULT ((1)),
    [spotlight_product_id] INT NULL,
    [transition_effect] VARCHAR(20) NOT NULL CONSTRAINT [DF_Hero_Slides_Transition] DEFAULT ('KEN_BURNS'),
    [autoplay_duration_ms] INT NOT NULL CONSTRAINT [DF_Hero_Slides_Duration] DEFAULT ((6500)),
    [sort_order] INT NOT NULL CONSTRAINT [DF_Hero_Slides_SortOrder] DEFAULT ((1)),
    [is_active] BIT NOT NULL CONSTRAINT [DF_Hero_Slides_Active] DEFAULT ((1)),
    [starts_at] DATETIME2(7) NULL,
    [ends_at] DATETIME2(7) NULL,
    [created_at] DATETIME2(7) NOT NULL CONSTRAINT [DF_Hero_Slides_CreatedAt] DEFAULT (sysdatetime()),
    [updated_at] DATETIME2(7) NOT NULL CONSTRAINT [DF_Hero_Slides_UpdatedAt] DEFAULT (sysdatetime())
);
GO

CREATE TABLE [dbo].[Site_Announcements] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [name] NVARCHAR(120) NOT NULL,
    [display_type] VARCHAR(20) NOT NULL CONSTRAINT [DF_Site_Announcements_DisplayType] DEFAULT ('POPUP'),
    [render_mode] VARCHAR(20) NOT NULL CONSTRAINT [DF_Site_Announcements_Mode] DEFAULT ('TEMPLATE'),
    [theme_preset] VARCHAR(40) NOT NULL CONSTRAINT [DF_Site_Announcements_Theme] DEFAULT ('TET'),
    [badge_text] NVARCHAR(100) NULL,
    [title] NVARCHAR(200) NOT NULL CONSTRAINT [DF_Site_Announcements_Title] DEFAULT (N''),
    [subtitle] NVARCHAR(260) NULL,
    [message] NVARCHAR(MAX) NULL,
    [image_url] NVARCHAR(500) NULL,
    [cta_label] NVARCHAR(80) NULL,
    [cta_url] NVARCHAR(300) NULL,
    [effect_type] VARCHAR(30) NOT NULL CONSTRAINT [DF_Site_Announcements_Effect] DEFAULT ('BLOSSOM'),
    [custom_html] NVARCHAR(MAX) NULL,
    [custom_css] NVARCHAR(MAX) NULL,
    [display_scope] VARCHAR(30) NOT NULL CONSTRAINT [DF_Site_Announcements_Scope] DEFAULT ('HOME_ONLY'),
    [display_frequency] VARCHAR(30) NOT NULL CONSTRAINT [DF_Site_Announcements_Freq] DEFAULT ('ONCE_PER_SESSION'),
    [is_active] BIT NOT NULL CONSTRAINT [DF_Site_Announcements_Active] DEFAULT ((0)),
    [priority] INT NOT NULL CONSTRAINT [DF_Site_Announcements_Priority] DEFAULT ((10)),
    [starts_at] DATETIME2(7) NULL,
    [ends_at] DATETIME2(7) NULL,
    [created_at] DATETIME2(7) NOT NULL CONSTRAINT [DF_Site_Announcements_CreatedAt] DEFAULT (sysdatetime()),
    [updated_at] DATETIME2(7) NOT NULL CONSTRAINT [DF_Site_Announcements_UpdatedAt] DEFAULT (sysdatetime()),
    [custom_js] NVARCHAR(MAX) NULL,
    [popup_size] VARCHAR(20) NOT NULL CONSTRAINT [DF_Site_Announcements_Size] DEFAULT ('LARGE'),
    [ticker_bg_color] VARCHAR(30) NULL,
    [ticker_text_color] VARCHAR(30) NULL,
    [ticker_accent_color] VARCHAR(30) NULL,
    [ticker_animation] VARCHAR(20) NOT NULL CONSTRAINT [DF_Site_Announcements_TickerAnim] DEFAULT ('FADE'),
    [ticker_speed_ms] INT NOT NULL CONSTRAINT [DF_Site_Announcements_TickerSpeed] DEFAULT ((4500))
);
GO

CREATE TABLE [dbo].[Sizes] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    [sort_order] INT NOT NULL CONSTRAINT [DF__Sizes__sort_orde__01142BA1] DEFAULT ((0)),
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL
);
GO

CREATE TABLE [dbo].[Stock_Receipts] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [supplier_id] INT NOT NULL,
    [created_by] NVARCHAR(100) NOT NULL,
    [order_date] DATETIME2(0) NOT NULL CONSTRAINT [DF__Stock_Rec__order__5BAD9CC8] DEFAULT (sysutcdatetime()),
    [note] NVARCHAR(200) NULL,
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL
);
GO

CREATE TABLE [dbo].[Suppliers] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [phone_number] VARCHAR(15) NOT NULL,
    [email] NVARCHAR(254) NULL,
    [address] NVARCHAR(500) NULL,
    [deleted_at] DATETIME2(7) NULL,
    [deleted_by] NVARCHAR(100) NULL,
    [previous_status] NVARCHAR(30) NULL
);
GO

CREATE TABLE [dbo].[UserHistory] (
    [id_history] BIGINT IDENTITY(1, 1) NOT NULL,
    [user_id] NVARCHAR(100) NOT NULL,
    [actionType] NVARCHAR(50) NULL,
    [note] NVARCHAR(1000) NULL,
    [ipAddress] VARCHAR(45) NULL,
    [deviceInfo] NVARCHAR(200) NULL,
    [status] INT NOT NULL CONSTRAINT [DF__UserHisto__statu__7B264821] DEFAULT ((1)),
    [read_status] INT NOT NULL CONSTRAINT [DF__UserHisto__read___7C1A6C5A] DEFAULT ((0)),
    [history_datetime] DATETIME2(0) NOT NULL CONSTRAINT [DF__UserHisto__histo__7D0E9093] DEFAULT (sysutcdatetime()),
    [actor_role_level] INT NULL
);
GO

CREATE TABLE [dbo].[Verification] (
    [id] BIGINT IDENTITY(1, 1) NOT NULL,
    [account_id] NVARCHAR(100) NOT NULL,
    [purpose] VARCHAR(20) NOT NULL,
    [code_hash] VARBINARY(32) NOT NULL,
    [attempt_count] TINYINT NOT NULL CONSTRAINT [DF__Verificat__attem__6477ECF3] DEFAULT ((0)),
    [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF__Verificat__creat__656C112C] DEFAULT (sysutcdatetime()),
    [expires_at] DATETIME2(0) NOT NULL,
    [used_at] DATETIME2(0) NULL
);
GO

CREATE TABLE [dbo].[vn_provinces_metadata] (
    [dataset_version] NVARCHAR(50) NOT NULL,
    [latest_decree] NVARCHAR(100) NULL,
    [generated_at] DATETIME2(7) NOT NULL
);
GO

CREATE TABLE [dbo].[Vouchers] (
    [id] INT IDENTITY(1, 1) NOT NULL,
    [code] VARCHAR(30) NOT NULL,
    [discount_type] VARCHAR(20) NOT NULL,
    [discount_value] DECIMAL(18, 2) NOT NULL,
    [max_discount] DECIMAL(18, 2) NULL,
    [min_order_amount] DECIMAL(18, 2) NOT NULL CONSTRAINT [DF__Vouchers__min_or__2CF2ADDF] DEFAULT ((0)),
    [usage_limit] INT NULL,
    [used_count] INT NOT NULL CONSTRAINT [DF__Vouchers__used_c__2DE6D218] DEFAULT ((0)),
    [starts_at] DATETIME2(0) NOT NULL,
    [ends_at] DATETIME2(0) NOT NULL
);
GO

CREATE TABLE [dbo].[wards] (
    [code] NVARCHAR(20) NOT NULL,
    [name] NVARCHAR(255) NOT NULL,
    [name_en] NVARCHAR(255) NULL,
    [full_name] NVARCHAR(255) NULL,
    [full_name_en] NVARCHAR(255) NULL,
    [code_name] NVARCHAR(255) NULL,
    [postal_code] NVARCHAR(20) NULL,
    [province_code] NVARCHAR(20) NULL,
    [administrative_unit_id] INT NULL
);
GO

/* ===================== 3. PRIMARY KEYS & UNIQUE CONSTRAINTS ===================== */
ALTER TABLE [dbo].[Account_Addresses] ADD CONSTRAINT [PK__Account___3213E83FC4841643] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Accounts] ADD CONSTRAINT [UQ_Accounts_Email] UNIQUE NONCLUSTERED ([email]);
ALTER TABLE [dbo].[Accounts] ADD CONSTRAINT [PK_Accounts] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Accounts_Roles] ADD CONSTRAINT [PK__Accounts__91C2B491FA211939] PRIMARY KEY CLUSTERED ([account_id], [role_id]);
ALTER TABLE [dbo].[Brands] ADD CONSTRAINT [UQ__Brands__72E12F1B0AE70D5E] UNIQUE NONCLUSTERED ([name]);
ALTER TABLE [dbo].[Brands] ADD CONSTRAINT [PK__Brands__3213E83F62D919E3] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[cancel_reasons] ADD CONSTRAINT [UQ__cancel_r__934D43547AEDFC59] UNIQUE NONCLUSTERED ([reason]);
ALTER TABLE [dbo].[cancel_reasons] ADD CONSTRAINT [PK__cancel_r__3213E83F8A7AFDB5] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Categories] ADD CONSTRAINT [UQ__Categori__32DD1E4CA2877027] UNIQUE NONCLUSTERED ([slug]);
ALTER TABLE [dbo].[Categories] ADD CONSTRAINT [UQ__Categori__72E12F1BFE362B91] UNIQUE NONCLUSTERED ([name]);
ALTER TABLE [dbo].[Categories] ADD CONSTRAINT [PK__Categori__3213E83FBF64C457] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Colors] ADD CONSTRAINT [UQ__Colors__72E12F1B86930A72] UNIQUE NONCLUSTERED ([name]);
ALTER TABLE [dbo].[Colors] ADD CONSTRAINT [PK__Colors__3213E83F787A23DC] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Comments] ADD CONSTRAINT [PK__Comments__3213E83FD7FAE660] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Detailed_Invoices] ADD CONSTRAINT [UQ_Detail] UNIQUE NONCLUSTERED ([invoice_id], [variant_id]);
ALTER TABLE [dbo].[Detailed_Invoices] ADD CONSTRAINT [PK__Detailed__3213E83F2790DBC1] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Feedback] ADD CONSTRAINT [PK__Feedback__3213E83F5C69DEC6] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Inventory_Transactions] ADD CONSTRAINT [PK__Inventor__3213E83F9DF66C08] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Invoice_Status_History] ADD CONSTRAINT [PK__Invoice___3213E83F9485BFC0] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Invoices] ADD CONSTRAINT [UQ_Invoices_Idempotency] UNIQUE NONCLUSTERED ([user_id], [idempotency_key]);
ALTER TABLE [dbo].[Invoices] ADD CONSTRAINT [PK__Invoices__3213E83FEACCF4C8] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[lock_reasons] ADD CONSTRAINT [PK__lock_rea__3213E83F1F774D89] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Motion_Showcase_Items] ADD CONSTRAINT [PK_Motion_Showcase_Items] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Motion_Showcase_Items] ADD CONSTRAINT [UQ_Motion_Showcase_Product] UNIQUE NONCLUSTERED ([product_id]);
ALTER TABLE [dbo].[Product_Attribute_Mappings] ADD CONSTRAINT [PK__Product___EE0B716EA0B3E3CE] PRIMARY KEY CLUSTERED ([product_id], [attribute_id]);
ALTER TABLE [dbo].[Product_Attributes] ADD CONSTRAINT [UQ__Product___72E12F1B02360147] UNIQUE NONCLUSTERED ([name]);
ALTER TABLE [dbo].[Product_Attributes] ADD CONSTRAINT [PK__Product___3213E83F5CCB626A] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Product_Images] ADD CONSTRAINT [PK__Product___3213E83F9E9D5D11] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Product_Variants] ADD CONSTRAINT [UQ__Product___DDDF4BE7E6A8C34D] UNIQUE NONCLUSTERED ([sku]);
ALTER TABLE [dbo].[Product_Variants] ADD CONSTRAINT [UQ_Variants] UNIQUE NONCLUSTERED ([product_id], [size_id], [color_id]);
ALTER TABLE [dbo].[Product_Variants] ADD CONSTRAINT [PK__Product___3213E83F11FE8522] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Products] ADD CONSTRAINT [UQ__Products__32DD1E4C80DC5B54] UNIQUE NONCLUSTERED ([slug]);
ALTER TABLE [dbo].[Products] ADD CONSTRAINT [PK__Products__3213E83FB34C770C] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[provinces] ADD CONSTRAINT [provinces_pkey] PRIMARY KEY CLUSTERED ([code]);
ALTER TABLE [dbo].[Receipt_Products] ADD CONSTRAINT [PK__Receipt___FF59EA94B990E8B5] PRIMARY KEY CLUSTERED ([receipt_id], [variant_id]);
ALTER TABLE [dbo].[RefreshToken] ADD CONSTRAINT [UQ__RefreshT__9F6BDB130E76B305] UNIQUE NONCLUSTERED ([token_hash]);
ALTER TABLE [dbo].[RefreshToken] ADD CONSTRAINT [PK__RefreshT__3213E83FE8ADE7AD] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Roles] ADD CONSTRAINT [UQ__Roles__72E12F1B8D3629CD] UNIQUE NONCLUSTERED ([name]);
ALTER TABLE [dbo].[Roles] ADD CONSTRAINT [PK__Roles__3213E83F9A597027] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Hero_Slides] ADD CONSTRAINT [PK_Hero_Slides] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Site_Announcements] ADD CONSTRAINT [PK__Site_Ann__3213E83F9368441F] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Sizes] ADD CONSTRAINT [UQ__Sizes__72E12F1B0FEE5D49] UNIQUE NONCLUSTERED ([name]);
ALTER TABLE [dbo].[Sizes] ADD CONSTRAINT [PK__Sizes__3213E83F28765B64] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Stock_Receipts] ADD CONSTRAINT [PK__Stock_Re__3213E83FE6E1D7CF] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Suppliers] ADD CONSTRAINT [UQ__Supplier__72E12F1B82023297] UNIQUE NONCLUSTERED ([name]);
ALTER TABLE [dbo].[Suppliers] ADD CONSTRAINT [PK__Supplier__3213E83F7947C38B] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[UserHistory] ADD CONSTRAINT [PK__UserHist__0B4F24D396B38283] PRIMARY KEY CLUSTERED ([id_history]);
ALTER TABLE [dbo].[Verification] ADD CONSTRAINT [PK__Verifica__3213E83FA22C177E] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[Vouchers] ADD CONSTRAINT [UQ__Vouchers__357D4CF951D90F77] UNIQUE NONCLUSTERED ([code]);
ALTER TABLE [dbo].[Vouchers] ADD CONSTRAINT [PK__Vouchers__3213E83FEE616C6D] PRIMARY KEY CLUSTERED ([id]);
ALTER TABLE [dbo].[wards] ADD CONSTRAINT [wards_pkey] PRIMARY KEY CLUSTERED ([code]);
GO

/* ===================== 4. CHECK CONSTRAINTS ===================== */
ALTER TABLE [dbo].[Accounts] WITH CHECK ADD CONSTRAINT [CK_Accounts_Gender] CHECK ([gender]='O' OR [gender]='F' OR [gender]='M');
ALTER TABLE [dbo].[Accounts] CHECK CONSTRAINT [CK_Accounts_Gender];
ALTER TABLE [dbo].[Accounts] WITH CHECK ADD CONSTRAINT [CK_Accounts_Points] CHECK ([points]>=(0));
ALTER TABLE [dbo].[Accounts] CHECK CONSTRAINT [CK_Accounts_Points];
ALTER TABLE [dbo].[Accounts] WITH CHECK ADD CONSTRAINT [CK_Accounts_Status] CHECK ([status]=(2) OR [status]=(1) OR [status]=(0));
ALTER TABLE [dbo].[Accounts] CHECK CONSTRAINT [CK_Accounts_Status];
ALTER TABLE [dbo].[Comments] WITH CHECK ADD CONSTRAINT [CK__Comments__like_c__719CDDE7] CHECK ([like_count]>=(0));
ALTER TABLE [dbo].[Comments] CHECK CONSTRAINT [CK__Comments__like_c__719CDDE7];
ALTER TABLE [dbo].[Comments] WITH CHECK ADD CONSTRAINT [CK__Comments__rating__6FB49575] CHECK ([rating]>=(1) AND [rating]<=(5));
ALTER TABLE [dbo].[Comments] CHECK CONSTRAINT [CK__Comments__rating__6FB49575];
ALTER TABLE [dbo].[Detailed_Invoices] WITH CHECK ADD CONSTRAINT [CK__Detailed___quant__489AC854] CHECK ([quantity]>(0));
ALTER TABLE [dbo].[Detailed_Invoices] CHECK CONSTRAINT [CK__Detailed___quant__489AC854];
ALTER TABLE [dbo].[Detailed_Invoices] WITH CHECK ADD CONSTRAINT [CK__Detailed___unit___498EEC8D] CHECK ([unit_price]>=(0));
ALTER TABLE [dbo].[Detailed_Invoices] CHECK CONSTRAINT [CK__Detailed___unit___498EEC8D];
ALTER TABLE [dbo].[Feedback] WITH CHECK ADD CONSTRAINT [CK__Feedback__status__00DF2177] CHECK ([status]=(2) OR [status]=(1) OR [status]=(0));
ALTER TABLE [dbo].[Feedback] CHECK CONSTRAINT [CK__Feedback__status__00DF2177];
ALTER TABLE [dbo].[Inventory_Transactions] WITH CHECK ADD CONSTRAINT [CK__Inventory__chang__65370702] CHECK ([change_qty]<>(0));
ALTER TABLE [dbo].[Inventory_Transactions] CHECK CONSTRAINT [CK__Inventory__chang__65370702];
ALTER TABLE [dbo].[Inventory_Transactions] WITH CHECK ADD CONSTRAINT [CK__Inventory__reaso__662B2B3B] CHECK ([reason]='ADJUST' OR [reason]='RETURN' OR [reason]='CANCEL' OR [reason]='SALE' OR [reason]='RECEIPT');
ALTER TABLE [dbo].[Inventory_Transactions] CHECK CONSTRAINT [CK__Inventory__reaso__662B2B3B];
ALTER TABLE [dbo].[Invoice_Status_History] WITH CHECK ADD CONSTRAINT [CK_StatusHistory_Status] CHECK ([status]='RETURNED' OR [status]='CANCELLED' OR [status]='DELIVERED' OR [status]='SHIPPING' OR [status]='CONFIRMED' OR [status]='PENDING');
ALTER TABLE [dbo].[Invoice_Status_History] CHECK CONSTRAINT [CK_StatusHistory_Status];
ALTER TABLE [dbo].[Invoices] WITH CHECK ADD CONSTRAINT [CK__Invoices__discou__3D2915A8] CHECK ([discount_amount]>=(0));
ALTER TABLE [dbo].[Invoices] CHECK CONSTRAINT [CK__Invoices__discou__3D2915A8];
ALTER TABLE [dbo].[Invoices] WITH CHECK ADD CONSTRAINT [CK__Invoices__shippi__3F115E1A] CHECK ([shipping_fee]>=(0));
ALTER TABLE [dbo].[Invoices] CHECK CONSTRAINT [CK__Invoices__shippi__3F115E1A];
ALTER TABLE [dbo].[Invoices] WITH CHECK ADD CONSTRAINT [CK__Invoices__status__395884C4] CHECK ([status]='RETURNED' OR [status]='CANCELLED' OR [status]='DELIVERED' OR [status]='SHIPPING' OR [status]='CONFIRMED' OR [status]='PENDING');
ALTER TABLE [dbo].[Invoices] CHECK CONSTRAINT [CK__Invoices__status__395884C4];
ALTER TABLE [dbo].[Invoices] WITH CHECK ADD CONSTRAINT [CK__Invoices__subtot__3B40CD36] CHECK ([subtotal]>=(0));
ALTER TABLE [dbo].[Invoices] CHECK CONSTRAINT [CK__Invoices__subtot__3B40CD36];
ALTER TABLE [dbo].[Invoices] WITH CHECK ADD CONSTRAINT [CK_Invoices_Discount] CHECK ([discount_amount]<=[subtotal]);
ALTER TABLE [dbo].[Invoices] CHECK CONSTRAINT [CK_Invoices_Discount];
ALTER TABLE [dbo].[Invoices] WITH CHECK ADD CONSTRAINT [CK_Invoices_PaymentStatus] CHECK ([payment_status]='REFUNDED' OR [payment_status]='EXPIRED' OR [payment_status]='FAILED' OR [payment_status]='PAID' OR [payment_status]='PENDING' OR [payment_status]='UNPAID');
ALTER TABLE [dbo].[Invoices] CHECK CONSTRAINT [CK_Invoices_PaymentStatus];
ALTER TABLE [dbo].[Product_Variants] WITH CHECK ADD CONSTRAINT [CK__Product_V__price__0B91BA14] CHECK ([price]>=(0));
ALTER TABLE [dbo].[Product_Variants] CHECK CONSTRAINT [CK__Product_V__price__0B91BA14];
ALTER TABLE [dbo].[Product_Variants] WITH CHECK ADD CONSTRAINT [CK__Product_V__stock__0E6E26BF] CHECK ([stock_quantity]>=(0));
ALTER TABLE [dbo].[Product_Variants] CHECK CONSTRAINT [CK__Product_V__stock__0E6E26BF];
ALTER TABLE [dbo].[Product_Variants] WITH CHECK ADD CONSTRAINT [CK_Product_Variants_CompareAtPrice] CHECK ([compare_at_price] IS NULL OR [compare_at_price]>=(0));
ALTER TABLE [dbo].[Product_Variants] CHECK CONSTRAINT [CK_Product_Variants_CompareAtPrice];
ALTER TABLE [dbo].[Products] WITH CHECK ADD CONSTRAINT [CK__Products__status__7B5B524B] CHECK ([status]='ARCHIVED' OR [status]='ACTIVE' OR [status]='DRAFT');
ALTER TABLE [dbo].[Products] CHECK CONSTRAINT [CK__Products__status__7B5B524B];
ALTER TABLE [dbo].[Receipt_Products] WITH CHECK ADD CONSTRAINT [CK__Receipt_P__price__6166761E] CHECK ([price]>=(0));
ALTER TABLE [dbo].[Receipt_Products] CHECK CONSTRAINT [CK__Receipt_P__price__6166761E];
ALTER TABLE [dbo].[Receipt_Products] WITH CHECK ADD CONSTRAINT [CK__Receipt_P__quant__607251E5] CHECK ([quantity]>(0));
ALTER TABLE [dbo].[Receipt_Products] CHECK CONSTRAINT [CK__Receipt_P__quant__607251E5];
ALTER TABLE [dbo].[Hero_Slides] WITH CHECK ADD CONSTRAINT [CK_Hero_Slides_FocalPoint] CHECK ([focal_point] IN ('CENTER', 'TOP', 'BOTTOM', 'LEFT', 'RIGHT'));
ALTER TABLE [dbo].[Hero_Slides] CHECK CONSTRAINT [CK_Hero_Slides_FocalPoint];
ALTER TABLE [dbo].[Hero_Slides] WITH CHECK ADD CONSTRAINT [CK_Hero_Slides_TextAlign] CHECK ([text_align] IN ('LEFT', 'CENTER', 'RIGHT'));
ALTER TABLE [dbo].[Hero_Slides] CHECK CONSTRAINT [CK_Hero_Slides_TextAlign];
ALTER TABLE [dbo].[Hero_Slides] WITH CHECK ADD CONSTRAINT [CK_Hero_Slides_Overlay] CHECK ([overlay_style] IN ('DARK_GRADIENT', 'CRIMSON_GLOW', 'NAVY_BLUE', 'SOFT_LIGHT', 'NONE'));
ALTER TABLE [dbo].[Hero_Slides] CHECK CONSTRAINT [CK_Hero_Slides_Overlay];
ALTER TABLE [dbo].[Hero_Slides] WITH CHECK ADD CONSTRAINT [CK_Hero_Slides_Opacity] CHECK ([overlay_opacity] BETWEEN 0 AND 95);
ALTER TABLE [dbo].[Hero_Slides] CHECK CONSTRAINT [CK_Hero_Slides_Opacity];
ALTER TABLE [dbo].[Hero_Slides] WITH CHECK ADD CONSTRAINT [CK_Hero_Slides_TextTheme] CHECK ([text_theme] IN ('LIGHT', 'DARK'));
ALTER TABLE [dbo].[Hero_Slides] CHECK CONSTRAINT [CK_Hero_Slides_TextTheme];
ALTER TABLE [dbo].[Hero_Slides] WITH CHECK ADD CONSTRAINT [CK_Hero_Slides_Transition] CHECK ([transition_effect] IN ('KEN_BURNS', 'FADE', 'SLIDE_LEFT', 'ZOOM_OUT'));
ALTER TABLE [dbo].[Hero_Slides] CHECK CONSTRAINT [CK_Hero_Slides_Transition];
ALTER TABLE [dbo].[Hero_Slides] WITH CHECK ADD CONSTRAINT [CK_Hero_Slides_Duration] CHECK ([autoplay_duration_ms] BETWEEN 2500 AND 15000);
ALTER TABLE [dbo].[Hero_Slides] CHECK CONSTRAINT [CK_Hero_Slides_Duration];
ALTER TABLE [dbo].[Hero_Slides] WITH CHECK ADD CONSTRAINT [CK_Hero_Slides_Time] CHECK ([starts_at] IS NULL OR [ends_at] IS NULL OR [ends_at] > [starts_at]);
ALTER TABLE [dbo].[Hero_Slides] CHECK CONSTRAINT [CK_Hero_Slides_Time];
ALTER TABLE [dbo].[Site_Announcements] WITH CHECK ADD CONSTRAINT [CK_Site_Announcements_DisplayType] CHECK ([display_type] IN ('POPUP', 'TOP_BAR'));
ALTER TABLE [dbo].[Site_Announcements] CHECK CONSTRAINT [CK_Site_Announcements_DisplayType];
ALTER TABLE [dbo].[Site_Announcements] WITH CHECK ADD CONSTRAINT [CK_Site_Announcements_TickerAnim] CHECK ([ticker_animation] IN ('FADE', 'SLIDE', 'MARQUEE'));
ALTER TABLE [dbo].[Site_Announcements] CHECK CONSTRAINT [CK_Site_Announcements_TickerAnim];
ALTER TABLE [dbo].[Motion_Showcase_Items] WITH CHECK ADD CONSTRAINT [CK_Motion_Showcase_Tab] CHECK ([tab_group] IN ('ALL', 'RUNNING', 'APPAREL', 'DEALS'));
ALTER TABLE [dbo].[Motion_Showcase_Items] CHECK CONSTRAINT [CK_Motion_Showcase_Tab];
ALTER TABLE [dbo].[Motion_Showcase_Items] WITH CHECK ADD CONSTRAINT [CK_Motion_Showcase_Aura] CHECK ([aura_theme] IN ('AUTO', 'AMBER', 'CRIMSON', 'SLATE'));
ALTER TABLE [dbo].[Motion_Showcase_Items] CHECK CONSTRAINT [CK_Motion_Showcase_Aura];
ALTER TABLE [dbo].[Site_Announcements] WITH CHECK ADD CONSTRAINT [CK_Site_Announcements_Freq] CHECK ([display_frequency]='EVERY_VISIT' OR [display_frequency]='ONCE_PER_DAY' OR [display_frequency]='ONCE_PER_SESSION');
ALTER TABLE [dbo].[Site_Announcements] CHECK CONSTRAINT [CK_Site_Announcements_Freq];
ALTER TABLE [dbo].[Site_Announcements] WITH CHECK ADD CONSTRAINT [CK_Site_Announcements_Mode] CHECK ([render_mode]='CUSTOM_CODE' OR [render_mode]='TEMPLATE');
ALTER TABLE [dbo].[Site_Announcements] CHECK CONSTRAINT [CK_Site_Announcements_Mode];
ALTER TABLE [dbo].[Site_Announcements] WITH CHECK ADD CONSTRAINT [CK_Site_Announcements_Scope] CHECK ([display_scope]='ALL_STOREFRONT' OR [display_scope]='HOME_ONLY');
ALTER TABLE [dbo].[Site_Announcements] CHECK CONSTRAINT [CK_Site_Announcements_Scope];
ALTER TABLE [dbo].[Site_Announcements] WITH CHECK ADD CONSTRAINT [CK_Site_Announcements_Size] CHECK ([popup_size]='FULLSCREEN' OR [popup_size]='XLARGE' OR [popup_size]='LARGE' OR [popup_size]='MEDIUM');
ALTER TABLE [dbo].[Site_Announcements] CHECK CONSTRAINT [CK_Site_Announcements_Size];
ALTER TABLE [dbo].[Site_Announcements] WITH CHECK ADD CONSTRAINT [CK_Site_Announcements_Time] CHECK ([starts_at] IS NULL OR [ends_at] IS NULL OR [ends_at]>[starts_at]);
ALTER TABLE [dbo].[Site_Announcements] CHECK CONSTRAINT [CK_Site_Announcements_Time];
ALTER TABLE [dbo].[Verification] WITH CHECK ADD CONSTRAINT [CK_Verification_Purpose] CHECK ([purpose]='LOGIN_OTP' OR [purpose]='RESET_PASSWORD' OR [purpose]='VERIFY_EMAIL');
ALTER TABLE [dbo].[Verification] CHECK CONSTRAINT [CK_Verification_Purpose];
ALTER TABLE [dbo].[Vouchers] WITH CHECK ADD CONSTRAINT [CK__Vouchers__discou__2A164134] CHECK ([discount_type]='AMOUNT' OR [discount_type]='PERCENT');
ALTER TABLE [dbo].[Vouchers] CHECK CONSTRAINT [CK__Vouchers__discou__2A164134];
ALTER TABLE [dbo].[Vouchers] WITH CHECK ADD CONSTRAINT [CK__Vouchers__discou__2B0A656D] CHECK ([discount_value]>(0));
ALTER TABLE [dbo].[Vouchers] CHECK CONSTRAINT [CK__Vouchers__discou__2B0A656D];
ALTER TABLE [dbo].[Vouchers] WITH CHECK ADD CONSTRAINT [CK__Vouchers__max_di__2BFE89A6] CHECK ([max_discount]>=(0));
ALTER TABLE [dbo].[Vouchers] CHECK CONSTRAINT [CK__Vouchers__max_di__2BFE89A6];
ALTER TABLE [dbo].[Vouchers] WITH CHECK ADD CONSTRAINT [CK__Vouchers__used_c__2EDAF651] CHECK ([used_count]>=(0));
ALTER TABLE [dbo].[Vouchers] CHECK CONSTRAINT [CK__Vouchers__used_c__2EDAF651];
ALTER TABLE [dbo].[Vouchers] WITH CHECK ADD CONSTRAINT [CK_Vouchers_Percent] CHECK ([discount_type]<>'PERCENT' OR [discount_value]<=(100));
ALTER TABLE [dbo].[Vouchers] CHECK CONSTRAINT [CK_Vouchers_Percent];
ALTER TABLE [dbo].[Vouchers] WITH CHECK ADD CONSTRAINT [CK_Vouchers_Time] CHECK ([ends_at]>[starts_at]);
ALTER TABLE [dbo].[Vouchers] CHECK CONSTRAINT [CK_Vouchers_Time];
GO

/* ===================== 5. FOREIGN KEYS ===================== */
ALTER TABLE [dbo].[Account_Addresses] WITH CHECK ADD CONSTRAINT [FK__Account_A__accou__5AEE82B9] FOREIGN KEY ([account_id]) REFERENCES [dbo].[Accounts] ([id]) ON DELETE CASCADE;
ALTER TABLE [dbo].[Account_Addresses] CHECK CONSTRAINT [FK__Account_A__accou__5AEE82B9];
ALTER TABLE [dbo].[Accounts_Roles] WITH CHECK ADD CONSTRAINT [FK__Accounts___accou__571DF1D5] FOREIGN KEY ([account_id]) REFERENCES [dbo].[Accounts] ([id]) ON DELETE CASCADE;
ALTER TABLE [dbo].[Accounts_Roles] CHECK CONSTRAINT [FK__Accounts___accou__571DF1D5];
ALTER TABLE [dbo].[Accounts_Roles] WITH CHECK ADD CONSTRAINT [FK__Accounts___role___5812160E] FOREIGN KEY ([role_id]) REFERENCES [dbo].[Roles] ([id]);
ALTER TABLE [dbo].[Accounts_Roles] CHECK CONSTRAINT [FK__Accounts___role___5812160E];
ALTER TABLE [dbo].[Categories] WITH CHECK ADD CONSTRAINT [FK__Categorie__paren__6E01572D] FOREIGN KEY ([parent_id]) REFERENCES [dbo].[Categories] ([id]);
ALTER TABLE [dbo].[Categories] CHECK CONSTRAINT [FK__Categorie__paren__6E01572D];
ALTER TABLE [dbo].[Comments] WITH CHECK ADD CONSTRAINT [FK__Comments__detail__6EC0713C] FOREIGN KEY ([detailed_invoice_id]) REFERENCES [dbo].[Detailed_Invoices] ([id]);
ALTER TABLE [dbo].[Comments] CHECK CONSTRAINT [FK__Comments__detail__6EC0713C];
ALTER TABLE [dbo].[Comments] WITH CHECK ADD CONSTRAINT [FK__Comments__parent__6DCC4D03] FOREIGN KEY ([parent_id]) REFERENCES [dbo].[Comments] ([id]);
ALTER TABLE [dbo].[Comments] CHECK CONSTRAINT [FK__Comments__parent__6DCC4D03];
ALTER TABLE [dbo].[Comments] WITH CHECK ADD CONSTRAINT [FK__Comments__produc__6BE40491] FOREIGN KEY ([product_id]) REFERENCES [dbo].[Products] ([id]);
ALTER TABLE [dbo].[Comments] CHECK CONSTRAINT [FK__Comments__produc__6BE40491];
ALTER TABLE [dbo].[Comments] WITH CHECK ADD CONSTRAINT [FK__Comments__user_i__6CD828CA] FOREIGN KEY ([user_id]) REFERENCES [dbo].[Accounts] ([id]);
ALTER TABLE [dbo].[Comments] CHECK CONSTRAINT [FK__Comments__user_i__6CD828CA];
ALTER TABLE [dbo].[Detailed_Invoices] WITH CHECK ADD CONSTRAINT [FK__Detailed___invoi__46B27FE2] FOREIGN KEY ([invoice_id]) REFERENCES [dbo].[Invoices] ([id]);
ALTER TABLE [dbo].[Detailed_Invoices] CHECK CONSTRAINT [FK__Detailed___invoi__46B27FE2];
ALTER TABLE [dbo].[Detailed_Invoices] WITH CHECK ADD CONSTRAINT [FK__Detailed___varia__47A6A41B] FOREIGN KEY ([variant_id]) REFERENCES [dbo].[Product_Variants] ([id]);
ALTER TABLE [dbo].[Detailed_Invoices] CHECK CONSTRAINT [FK__Detailed___varia__47A6A41B];
ALTER TABLE [dbo].[Inventory_Transactions] WITH CHECK ADD CONSTRAINT [FK__Inventory__invoi__681373AD] FOREIGN KEY ([invoice_id]) REFERENCES [dbo].[Invoices] ([id]);
ALTER TABLE [dbo].[Inventory_Transactions] CHECK CONSTRAINT [FK__Inventory__invoi__681373AD];
ALTER TABLE [dbo].[Inventory_Transactions] WITH CHECK ADD CONSTRAINT [FK__Inventory__recei__671F4F74] FOREIGN KEY ([receipt_id]) REFERENCES [dbo].[Stock_Receipts] ([id]);
ALTER TABLE [dbo].[Inventory_Transactions] CHECK CONSTRAINT [FK__Inventory__recei__671F4F74];
ALTER TABLE [dbo].[Inventory_Transactions] WITH CHECK ADD CONSTRAINT [FK__Inventory__varia__6442E2C9] FOREIGN KEY ([variant_id]) REFERENCES [dbo].[Product_Variants] ([id]);
ALTER TABLE [dbo].[Inventory_Transactions] CHECK CONSTRAINT [FK__Inventory__varia__6442E2C9];
ALTER TABLE [dbo].[Invoice_Status_History] WITH CHECK ADD CONSTRAINT [FK__Invoice_S__chang__55F4C372] FOREIGN KEY ([changed_by]) REFERENCES [dbo].[Accounts] ([id]);
ALTER TABLE [dbo].[Invoice_Status_History] CHECK CONSTRAINT [FK__Invoice_S__chang__55F4C372];
ALTER TABLE [dbo].[Invoice_Status_History] WITH CHECK ADD CONSTRAINT [FK__Invoice_S__invoi__540C7B00] FOREIGN KEY ([invoice_id]) REFERENCES [dbo].[Invoices] ([id]);
ALTER TABLE [dbo].[Invoice_Status_History] CHECK CONSTRAINT [FK__Invoice_S__invoi__540C7B00];
ALTER TABLE [dbo].[Invoices] WITH CHECK ADD CONSTRAINT [FK__Invoices__cancel__40058253] FOREIGN KEY ([cancel_reason_id]) REFERENCES [dbo].[cancel_reasons] ([id]);
ALTER TABLE [dbo].[Invoices] CHECK CONSTRAINT [FK__Invoices__cancel__40058253];
ALTER TABLE [dbo].[Invoices] WITH CHECK ADD CONSTRAINT [FK__Invoices__user_i__37703C52] FOREIGN KEY ([user_id]) REFERENCES [dbo].[Accounts] ([id]);
ALTER TABLE [dbo].[Invoices] CHECK CONSTRAINT [FK__Invoices__user_i__37703C52];
ALTER TABLE [dbo].[Invoices] WITH CHECK ADD CONSTRAINT [FK__Invoices__vouche__3A4CA8FD] FOREIGN KEY ([voucher_id]) REFERENCES [dbo].[Vouchers] ([id]);
ALTER TABLE [dbo].[Invoices] CHECK CONSTRAINT [FK__Invoices__vouche__3A4CA8FD];
ALTER TABLE [dbo].[lock_reasons] WITH CHECK ADD CONSTRAINT [FK__lock_reas__accou__5EBF139D] FOREIGN KEY ([account_id]) REFERENCES [dbo].[Accounts] ([id]);
ALTER TABLE [dbo].[lock_reasons] CHECK CONSTRAINT [FK__lock_reas__accou__5EBF139D];
ALTER TABLE [dbo].[Product_Attribute_Mappings] WITH CHECK ADD CONSTRAINT [FK__Product_A__attri__1BC821DD] FOREIGN KEY ([attribute_id]) REFERENCES [dbo].[Product_Attributes] ([id]);
ALTER TABLE [dbo].[Product_Attribute_Mappings] CHECK CONSTRAINT [FK__Product_A__attri__1BC821DD];
ALTER TABLE [dbo].[Product_Attribute_Mappings] WITH CHECK ADD CONSTRAINT [FK__Product_A__produ__1AD3FDA4] FOREIGN KEY ([product_id]) REFERENCES [dbo].[Products] ([id]) ON DELETE CASCADE;
ALTER TABLE [dbo].[Product_Attribute_Mappings] CHECK CONSTRAINT [FK__Product_A__produ__1AD3FDA4];
ALTER TABLE [dbo].[Product_Images] WITH CHECK ADD CONSTRAINT [FK__Product_I__color__1332DBDC] FOREIGN KEY ([color_id]) REFERENCES [dbo].[Colors] ([id]);
ALTER TABLE [dbo].[Product_Images] CHECK CONSTRAINT [FK__Product_I__color__1332DBDC];
ALTER TABLE [dbo].[Product_Images] WITH CHECK ADD CONSTRAINT [FK__Product_I__produ__123EB7A3] FOREIGN KEY ([product_id]) REFERENCES [dbo].[Products] ([id]) ON DELETE CASCADE;
ALTER TABLE [dbo].[Product_Images] CHECK CONSTRAINT [FK__Product_I__produ__123EB7A3];
ALTER TABLE [dbo].[Product_Variants] WITH CHECK ADD CONSTRAINT [FK__Product_V__color__0A9D95DB] FOREIGN KEY ([color_id]) REFERENCES [dbo].[Colors] ([id]);
ALTER TABLE [dbo].[Product_Variants] CHECK CONSTRAINT [FK__Product_V__color__0A9D95DB];
ALTER TABLE [dbo].[Product_Variants] WITH CHECK ADD CONSTRAINT [FK__Product_V__produ__08B54D69] FOREIGN KEY ([product_id]) REFERENCES [dbo].[Products] ([id]);
ALTER TABLE [dbo].[Product_Variants] CHECK CONSTRAINT [FK__Product_V__produ__08B54D69];
ALTER TABLE [dbo].[Product_Variants] WITH CHECK ADD CONSTRAINT [FK__Product_V__size___09A971A2] FOREIGN KEY ([size_id]) REFERENCES [dbo].[Sizes] ([id]);
ALTER TABLE [dbo].[Product_Variants] CHECK CONSTRAINT [FK__Product_V__size___09A971A2];
ALTER TABLE [dbo].[Products] WITH CHECK ADD CONSTRAINT [FK__Products__brand___797309D9] FOREIGN KEY ([brand_id]) REFERENCES [dbo].[Brands] ([id]);
ALTER TABLE [dbo].[Products] CHECK CONSTRAINT [FK__Products__brand___797309D9];
ALTER TABLE [dbo].[Products] WITH CHECK ADD CONSTRAINT [FK__Products__catego__787EE5A0] FOREIGN KEY ([category_id]) REFERENCES [dbo].[Categories] ([id]);
ALTER TABLE [dbo].[Products] CHECK CONSTRAINT [FK__Products__catego__787EE5A0];
ALTER TABLE [dbo].[Receipt_Products] WITH CHECK ADD CONSTRAINT [FK__Receipt_P__recei__5E8A0973] FOREIGN KEY ([receipt_id]) REFERENCES [dbo].[Stock_Receipts] ([id]);
ALTER TABLE [dbo].[Receipt_Products] CHECK CONSTRAINT [FK__Receipt_P__recei__5E8A0973];
ALTER TABLE [dbo].[Receipt_Products] WITH CHECK ADD CONSTRAINT [FK__Receipt_P__varia__5F7E2DAC] FOREIGN KEY ([variant_id]) REFERENCES [dbo].[Product_Variants] ([id]);
ALTER TABLE [dbo].[Receipt_Products] CHECK CONSTRAINT [FK__Receipt_P__varia__5F7E2DAC];
ALTER TABLE [dbo].[RefreshToken] WITH CHECK ADD CONSTRAINT [FK__RefreshTo__user___693CA210] FOREIGN KEY ([user_id]) REFERENCES [dbo].[Accounts] ([id]) ON DELETE CASCADE;
ALTER TABLE [dbo].[RefreshToken] CHECK CONSTRAINT [FK__RefreshTo__user___693CA210];
ALTER TABLE [dbo].[Stock_Receipts] WITH CHECK ADD CONSTRAINT [FK__Stock_Rec__creat__5AB9788F] FOREIGN KEY ([created_by]) REFERENCES [dbo].[Accounts] ([id]);
ALTER TABLE [dbo].[Stock_Receipts] CHECK CONSTRAINT [FK__Stock_Rec__creat__5AB9788F];
ALTER TABLE [dbo].[Stock_Receipts] WITH CHECK ADD CONSTRAINT [FK__Stock_Rec__suppl__59C55456] FOREIGN KEY ([supplier_id]) REFERENCES [dbo].[Suppliers] ([id]);
ALTER TABLE [dbo].[Stock_Receipts] CHECK CONSTRAINT [FK__Stock_Rec__suppl__59C55456];
ALTER TABLE [dbo].[UserHistory] WITH CHECK ADD CONSTRAINT [FK__UserHisto__user___7A3223E8] FOREIGN KEY ([user_id]) REFERENCES [dbo].[Accounts] ([id]);
ALTER TABLE [dbo].[UserHistory] CHECK CONSTRAINT [FK__UserHisto__user___7A3223E8];
ALTER TABLE [dbo].[Verification] WITH CHECK ADD CONSTRAINT [FK__Verificat__accou__628FA481] FOREIGN KEY ([account_id]) REFERENCES [dbo].[Accounts] ([id]) ON DELETE CASCADE;
ALTER TABLE [dbo].[Verification] CHECK CONSTRAINT [FK__Verificat__accou__628FA481];
ALTER TABLE [dbo].[wards] WITH CHECK ADD CONSTRAINT [wards_province_code_fkey] FOREIGN KEY ([province_code]) REFERENCES [dbo].[provinces] ([code]);
ALTER TABLE [dbo].[wards] CHECK CONSTRAINT [wards_province_code_fkey];
GO

/* ===================== 6. INDEXES ===================== */
CREATE NONCLUSTERED INDEX [IX_Addresses_Account] ON [dbo].[Account_Addresses] ([account_id]);
CREATE UNIQUE NONCLUSTERED INDEX [UX_Addresses_Default] ON [dbo].[Account_Addresses] ([account_id]) WHERE ([is_default]=(1));
CREATE NONCLUSTERED INDEX [IX_Accounts_DeletedAt] ON [dbo].[Accounts] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Accounts_Status_Created] ON [dbo].[Accounts] ([status], [created_at] DESC);
CREATE UNIQUE NONCLUSTERED INDEX [UQ_Accounts_GoogleId] ON [dbo].[Accounts] ([google_id]) WHERE ([google_id] IS NOT NULL);
CREATE UNIQUE NONCLUSTERED INDEX [UX_Accounts_Phone] ON [dbo].[Accounts] ([phone]) WHERE ([phone] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_AccountsRoles_Role] ON [dbo].[Accounts_Roles] ([role_id]);
CREATE NONCLUSTERED INDEX [IX_Brands_DeletedAt] ON [dbo].[Brands] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Categories_DeletedAt] ON [dbo].[Categories] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Categories_Parent] ON [dbo].[Categories] ([parent_id]) WHERE ([parent_id] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Comments_DeletedAt] ON [dbo].[Comments] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Comments_Parent] ON [dbo].[Comments] ([parent_id]) WHERE ([parent_id] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Comments_Product] ON [dbo].[Comments] ([product_id], [created_at] DESC) INCLUDE ([rating]) WHERE ([is_hidden]=(0));
CREATE NONCLUSTERED INDEX [IX_Comments_User] ON [dbo].[Comments] ([user_id], [created_at] DESC);
CREATE UNIQUE NONCLUSTERED INDEX [UX_Comments_OneReview] ON [dbo].[Comments] ([detailed_invoice_id]) WHERE ([detailed_invoice_id] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Detail_Variant] ON [dbo].[Detailed_Invoices] ([variant_id]) INCLUDE ([quantity], [unit_price]);
CREATE NONCLUSTERED INDEX [IX_Feedback_Email] ON [dbo].[Feedback] ([email]);
CREATE NONCLUSTERED INDEX [IX_Feedback_Status] ON [dbo].[Feedback] ([status], [created_at] DESC);
CREATE NONCLUSTERED INDEX [IX_InventoryTx_Variant] ON [dbo].[Inventory_Transactions] ([variant_id], [created_at] DESC);
CREATE NONCLUSTERED INDEX [IX_StatusHistory_Invoice] ON [dbo].[Invoice_Status_History] ([invoice_id], [changed_at]);
CREATE NONCLUSTERED INDEX [IX_Invoices_Status] ON [dbo].[Invoices] ([status], [order_date] DESC);
CREATE NONCLUSTERED INDEX [IX_Invoices_User] ON [dbo].[Invoices] ([user_id], [order_date] DESC) INCLUDE ([status], [total_amount]);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_User_Voucher' AND object_id = OBJECT_ID(N'dbo.Invoices'))
    CREATE NONCLUSTERED INDEX [IX_Invoices_User_Voucher] ON [dbo].[Invoices] ([user_id], [voucher_id], [status]) WHERE ([voucher_id] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_LockReasons_Account] ON [dbo].[lock_reasons] ([account_id], [created_at] DESC);
CREATE NONCLUSTERED INDEX [IX_AttrMap_Attribute] ON [dbo].[Product_Attribute_Mappings] ([attribute_id], [value]);
CREATE NONCLUSTERED INDEX [IX_Product_Attributes_DeletedAt] ON [dbo].[Product_Attributes] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_ProductImages_Product] ON [dbo].[Product_Images] ([product_id], [sort_order]);
CREATE UNIQUE NONCLUSTERED INDEX [UX_ProductImages_Primary] ON [dbo].[Product_Images] ([product_id]) WHERE ([is_primary]=(1));
CREATE NONCLUSTERED INDEX [IX_Product_Variants_DeletedAt] ON [dbo].[Product_Variants] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Variants_Listing] ON [dbo].[Product_Variants] ([product_id]) INCLUDE ([price], [compare_at_price], [stock_quantity], [size_id], [color_id]) WHERE ([is_active]=(1));
CREATE NONCLUSTERED INDEX [IX_Variants_Size] ON [dbo].[Product_Variants] ([size_id]);
CREATE NONCLUSTERED INDEX [IX_Products_Brand] ON [dbo].[Products] ([brand_id]);
CREATE NONCLUSTERED INDEX [IX_Products_Category] ON [dbo].[Products] ([category_id], [created_at] DESC) INCLUDE ([name], [slug], [brand_id]) WHERE ([status]='ACTIVE');
CREATE NONCLUSTERED INDEX [IX_Products_DeletedAt] ON [dbo].[Products] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [idx_provinces_code_name] ON [dbo].[provinces] ([code_name]);
CREATE NONCLUSTERED INDEX [idx_provinces_unit] ON [dbo].[provinces] ([administrative_unit_id]);
CREATE NONCLUSTERED INDEX [IX_ReceiptProducts_Variant] ON [dbo].[Receipt_Products] ([variant_id]);
CREATE NONCLUSTERED INDEX [IX_RefreshToken_User] ON [dbo].[RefreshToken] ([user_id]);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshToken_UserId_Revoked' AND object_id = OBJECT_ID(N'dbo.RefreshToken'))
    CREATE NONCLUSTERED INDEX [IX_RefreshToken_UserId_Revoked] ON [dbo].[RefreshToken] ([user_id], [revoked_at]);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshToken_Family' AND object_id = OBJECT_ID(N'dbo.RefreshToken'))
    CREATE NONCLUSTERED INDEX [IX_RefreshToken_Family] ON [dbo].[RefreshToken] ([token_family]) WHERE ([token_family] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Hero_Slides_Active] ON [dbo].[Hero_Slides] ([is_active], [sort_order] ASC, [id] ASC);
CREATE NONCLUSTERED INDEX [IX_Motion_Showcase_Active] ON [dbo].[Motion_Showcase_Items] ([is_active], [sort_order] ASC, [id] ASC);
CREATE NONCLUSTERED INDEX [IX_Site_Announcements_Active] ON [dbo].[Site_Announcements] ([is_active], [priority] DESC, [id] DESC);
CREATE NONCLUSTERED INDEX [IX_Site_Announcements_Type_Active] ON [dbo].[Site_Announcements] ([display_type], [is_active], [priority] DESC, [id] DESC);
CREATE NONCLUSTERED INDEX [IX_Sizes_DeletedAt] ON [dbo].[Sizes] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Receipts_CreatedBy] ON [dbo].[Stock_Receipts] ([created_by]);
CREATE NONCLUSTERED INDEX [IX_Receipts_OrderDate] ON [dbo].[Stock_Receipts] ([order_date] DESC);
CREATE NONCLUSTERED INDEX [IX_Receipts_Supplier] ON [dbo].[Stock_Receipts] ([supplier_id], [order_date] DESC);
CREATE NONCLUSTERED INDEX [IX_Stock_Receipts_DeletedAt] ON [dbo].[Stock_Receipts] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_Suppliers_DeletedAt] ON [dbo].[Suppliers] ([deleted_at]) WHERE ([deleted_at] IS NOT NULL);
CREATE NONCLUSTERED INDEX [IX_UserHistory_Unread] ON [dbo].[UserHistory] ([actionType], [history_datetime] DESC) WHERE ([read_status]=(0));
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserHistory_Action_Date' AND object_id = OBJECT_ID(N'dbo.UserHistory'))
    CREATE NONCLUSTERED INDEX [IX_UserHistory_Action_Date] ON [dbo].[UserHistory] ([actionType], [history_datetime] DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserHistory_HistoryDate' AND object_id = OBJECT_ID(N'dbo.UserHistory'))
    CREATE NONCLUSTERED INDEX [IX_UserHistory_HistoryDate] ON [dbo].[UserHistory] ([history_datetime] DESC, [id_history] DESC);
CREATE NONCLUSTERED INDEX [IX_UserHistory_User] ON [dbo].[UserHistory] ([user_id], [history_datetime] DESC);
CREATE NONCLUSTERED INDEX [IX_Verification_Account] ON [dbo].[Verification] ([account_id], [purpose], [created_at] DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Verification_Account_Purpose_Used' AND object_id = OBJECT_ID(N'dbo.Verification'))
    CREATE NONCLUSTERED INDEX [IX_Verification_Account_Purpose_Used] ON [dbo].[Verification] ([account_id], [purpose], [used_at], [created_at] DESC);
CREATE NONCLUSTERED INDEX [IX_Verification_CodeHash] ON [dbo].[Verification] ([code_hash], [purpose]) WHERE ([used_at] IS NULL);
CREATE NONCLUSTERED INDEX [IX_Vouchers_ActiveWindow] ON [dbo].[Vouchers] ([starts_at], [ends_at]) INCLUDE ([code], [discount_type], [discount_value], [max_discount], [min_order_amount], [usage_limit], [used_count]);
CREATE NONCLUSTERED INDEX [idx_wards_postal_code] ON [dbo].[wards] ([postal_code]);
CREATE NONCLUSTERED INDEX [idx_wards_province] ON [dbo].[wards] ([province_code]);
CREATE NONCLUSTERED INDEX [idx_wards_province_code_name] ON [dbo].[wards] ([province_code], [code_name]);
CREATE NONCLUSTERED INDEX [idx_wards_unit] ON [dbo].[wards] ([administrative_unit_id]);
GO

/* ===================== 6.1 PAYMENT MODULE TABLES (SYNCED WITH migration_payment_v3.sql) ===================== */
IF OBJECT_ID(N'dbo.Payments', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Payments] (
        [id] BIGINT IDENTITY(1, 1) NOT NULL,
        [invoice_id] INT NOT NULL,
        [user_id] NVARCHAR(100) NOT NULL,
        [payment_code] VARCHAR(32) NOT NULL,
        [provider] VARCHAR(30) NOT NULL,
        [method] VARCHAR(30) NOT NULL,
        [amount] DECIMAL(18, 2) NOT NULL,
        [currency] VARCHAR(10) NOT NULL CONSTRAINT [DF_Payments_Currency] DEFAULT ('VND'),
        [status] VARCHAR(20) NOT NULL CONSTRAINT [DF_Payments_Status] DEFAULT ('PENDING'),
        [provider_tx_id] VARCHAR(120) NULL,
        [provider_reference] VARCHAR(120) NULL,
        [payment_url] NVARCHAR(1000) NULL,
        [qr_url] NVARCHAR(1000) NULL,
        [bank_code] VARCHAR(40) NULL,
        [account_number] VARCHAR(50) NULL,
        [account_name] NVARCHAR(120) NULL,
        [transfer_content] NVARCHAR(200) NULL,
        [failure_reason] NVARCHAR(300) NULL,
        [expires_at] DATETIME2(0) NULL,
        [paid_at] DATETIME2(0) NULL,
        [raw_payload] NVARCHAR(MAX) NULL,
        [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF_Payments_CreatedAt] DEFAULT (SYSUTCDATETIME()),
        [updated_at] DATETIME2(0) NOT NULL CONSTRAINT [DF_Payments_UpdatedAt] DEFAULT (SYSUTCDATETIME()),
        [row_version] TIMESTAMP NOT NULL,
        CONSTRAINT [PK_Payments] PRIMARY KEY CLUSTERED ([id]),
        CONSTRAINT [UQ_Payments_Code] UNIQUE NONCLUSTERED ([payment_code]),
        CONSTRAINT [CK_Payments_Amount] CHECK ([amount] >= (0)),
        CONSTRAINT [CK_Payments_Status] CHECK ([status] IN ('PENDING', 'PROCESSING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELLED', 'REFUNDED')),
        CONSTRAINT [FK_Payments_Invoice] FOREIGN KEY ([invoice_id]) REFERENCES [dbo].[Invoices] ([id]),
        CONSTRAINT [FK_Payments_User] FOREIGN KEY ([user_id]) REFERENCES [dbo].[Accounts] ([id])
    );
END
GO

IF OBJECT_ID(N'dbo.Payment_Events', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Payment_Events] (
        [id] BIGINT IDENTITY(1, 1) NOT NULL,
        [payment_id] BIGINT NULL,
        [invoice_id] INT NULL,
        [provider] VARCHAR(30) NOT NULL,
        [provider_event_id] VARCHAR(120) NULL,
        [event_type] VARCHAR(40) NOT NULL,
        [old_status] VARCHAR(20) NULL,
        [new_status] VARCHAR(20) NULL,
        [amount] DECIMAL(18, 2) NULL,
        [signature_valid] BIT NULL,
        [message] NVARCHAR(500) NULL,
        [actor_id] NVARCHAR(100) NULL,
        [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF_PaymentEvents_CreatedAt] DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT [PK_Payment_Events] PRIMARY KEY CLUSTERED ([id]),
        CONSTRAINT [FK_PaymentEvents_Payment] FOREIGN KEY ([payment_id]) REFERENCES [dbo].[Payments] ([id]),
        CONSTRAINT [FK_PaymentEvents_Invoice] FOREIGN KEY ([invoice_id]) REFERENCES [dbo].[Invoices] ([id])
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_Payments_ProviderTx' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_Payments_ProviderTx]
        ON [dbo].[Payments] ([provider], [provider_tx_id])
        WHERE ([provider_tx_id] IS NOT NULL);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_PaymentEvents_ProviderEvent' AND object_id = OBJECT_ID(N'dbo.Payment_Events'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_PaymentEvents_ProviderEvent]
        ON [dbo].[Payment_Events] ([provider], [provider_event_id])
        WHERE ([provider_event_id] IS NOT NULL);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_InvoiceId' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE NONCLUSTERED INDEX [IX_Payments_InvoiceId]
        ON [dbo].[Payments] ([invoice_id], [created_at] DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_Status_Expires' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE NONCLUSTERED INDEX [IX_Payments_Status_Expires]
        ON [dbo].[Payments] ([status], [expires_at])
        WHERE ([status] IN ('PENDING', 'PROCESSING'));
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_Status_Created' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE NONCLUSTERED INDEX [IX_Payments_Status_Created]
        ON [dbo].[Payments] ([status], [created_at] DESC, [id] DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_CreatedAt' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE NONCLUSTERED INDEX [IX_Payments_CreatedAt]
        ON [dbo].[Payments] ([created_at] DESC, [id] DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PaymentEvents_PaymentId' AND object_id = OBJECT_ID(N'dbo.Payment_Events'))
    CREATE NONCLUSTERED INDEX [IX_PaymentEvents_PaymentId]
        ON [dbo].[Payment_Events] ([payment_id], [created_at] DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PaymentEvents_InvoiceId' AND object_id = OBJECT_ID(N'dbo.Payment_Events'))
    CREATE NONCLUSTERED INDEX [IX_PaymentEvents_InvoiceId]
        ON [dbo].[Payment_Events] ([invoice_id], [created_at] DESC);
GO

/* ===================== 7. VIEWS, STORED PROCEDURES & TRIGGERS ===================== */
-- VIEW : [dbo].[vw_ProductList]
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
CREATE   VIEW dbo.vw_ProductList
AS
SELECT p.id,
       p.name,
       p.slug,
       p.category_id,
       p.brand_id,
       p.created_at,
       v.min_price,
       v.max_price,
       v.total_stock,
       img.image_url,
       r.avg_rating,
       r.review_count
FROM   dbo.Products AS p
       CROSS APPLY (SELECT MIN(price) AS min_price,
                           MAX(price) AS max_price,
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

-- SQL_STORED_PROCEDURE : [dbo].[usp_CancelOrder]
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
-- 4. Sync usp_CancelOrder with current schema
CREATE   PROCEDURE dbo.usp_CancelOrder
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

-- SQL_STORED_PROCEDURE : [dbo].[usp_PlaceOrder]
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
-- 5. Sync usp_PlaceOrder with current schema (voucher window uses Asia/Ho_Chi_Minh UTC+7 to match VoucherAPI.nowVn())
CREATE   PROCEDURE dbo.usp_PlaceOrder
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
            -- Voucher starts_at/ends_at are stored in Vietnam local time (UTC+7, no DST), matching VoucherAPI.nowVn()
            DECLARE @now_vn DATETIME2(0) = DATEADD(HOUR, 7, CAST(SYSUTCDATETIME() AS DATETIME2(0)));
            DECLARE @type VARCHAR (20), @value DECIMAL (18, 2), @max DECIMAL (18, 2);
            UPDATE dbo.Vouchers
            SET    used_count  = used_count + 1,
                   @voucher_id = id,
                   @type       = discount_type,
                   @value      = discount_value,
                   @max        = max_discount
            WHERE  code = UPPER(LTRIM(RTRIM(@voucher_code)))
                   AND @now_vn >= starts_at
                   AND @now_vn < ends_at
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
            CASE WHEN @normalized_method = 'COD' THEN 'UNPAID' ELSE 'PENDING' END,
            NULL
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

-- SQL_STORED_PROCEDURE : [dbo].[usp_ReceiveStock]
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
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

-- SQL_TRIGGER : [dbo].[trg_Accounts_UpdatedAt]
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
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

-- SQL_TRIGGER : [dbo].[trg_Invoices_UpdatedAt]
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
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

-- SQL_TRIGGER : [dbo].[trg_Products_UpdatedAt]
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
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

PRINT N'Hoàn tất khởi tạo schema ProductShop (SQLDUAN.sql - 36 bảng). Tiếp theo chạy DIA_GIOI_VN.sql (và DULIEU.sql nếu cần dữ liệu mẫu).';
GO
SET NOEXEC OFF;
GO
