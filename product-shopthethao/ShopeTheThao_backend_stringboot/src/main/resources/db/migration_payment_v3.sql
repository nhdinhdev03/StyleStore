/* ============================================================================
   migration_payment_v3.sql — StyleStore VN Payment Module Migration (SQL Server)
   Idempotent & non-destructive: creates dbo.Payments and dbo.Payment_Events
   with strict constraints, unique webhook deduplication, and query indexes.
   Existing dbo.Invoices data is untouched.
   ============================================================================ */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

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

-- Filtered unique indexes for DB-level idempotency & replay prevention
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_Payments_ProviderTx' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_Payments_ProviderTx]
        ON [dbo].[Payments] ([provider], [provider_tx_id])
        WHERE ([provider_tx_id] IS NOT NULL);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_PaymentEvents_ProviderEvent' AND object_id = OBJECT_ID(N'dbo.Payment_Events'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_PaymentEvents_ProviderEvent]
        ON [dbo].[Payment_Events] ([provider], [provider_event_id])
        WHERE ([provider_event_id] IS NOT NULL);
GO

-- Operational query indexes
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_InvoiceId' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE NONCLUSTERED INDEX [IX_Payments_InvoiceId]
        ON [dbo].[Payments] ([invoice_id], [created_at] DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_Status_Expires' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE NONCLUSTERED INDEX [IX_Payments_Status_Expires]
        ON [dbo].[Payments] ([status], [expires_at])
        WHERE ([status] IN ('PENDING', 'PROCESSING'));
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_Status_Created' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE NONCLUSTERED INDEX [IX_Payments_Status_Created]
        ON [dbo].[Payments] ([status], [created_at] DESC, [id] DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_CreatedAt' AND object_id = OBJECT_ID(N'dbo.Payments'))
    CREATE NONCLUSTERED INDEX [IX_Payments_CreatedAt]
        ON [dbo].[Payments] ([created_at] DESC, [id] DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PaymentEvents_PaymentId' AND object_id = OBJECT_ID(N'dbo.Payment_Events'))
    CREATE NONCLUSTERED INDEX [IX_PaymentEvents_PaymentId]
        ON [dbo].[Payment_Events] ([payment_id], [created_at] DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PaymentEvents_InvoiceId' AND object_id = OBJECT_ID(N'dbo.Payment_Events'))
    CREATE NONCLUSTERED INDEX [IX_PaymentEvents_InvoiceId]
        ON [dbo].[Payment_Events] ([invoice_id], [created_at] DESC);
GO
