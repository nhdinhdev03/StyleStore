-- ============================================================================
-- StyleStore VN — Phase 2 Security & Database Optimization Migration (v2)
-- Idempotent SQL Server migration (safe to re-run).
-- Recommended: Take a FULL database backup prior to running in production.
-- ============================================================================
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- 1. Accounts.token_version (multi-instance / restart-safe JWT revocation)
IF COL_LENGTH('dbo.Accounts', 'token_version') IS NULL
BEGIN
    ALTER TABLE dbo.Accounts
        ADD token_version INT NOT NULL CONSTRAINT DF_Accounts_TokenVersion DEFAULT (0);
END
GO

-- 2. RefreshToken.token_family & replaced_by_hash (Rotation + Replay Detection)
IF COL_LENGTH('dbo.RefreshToken', 'token_family') IS NULL
BEGIN
    ALTER TABLE dbo.RefreshToken
        ADD token_family NVARCHAR(64) NULL;
END
GO

IF COL_LENGTH('dbo.RefreshToken', 'replaced_by_hash') IS NULL
BEGIN
    ALTER TABLE dbo.RefreshToken
        ADD replaced_by_hash VARBINARY(32) NULL;
END
GO

-- 3. UserHistory.actor_role_level (immutable audit visibility level; removes fullname regex dependency)
IF COL_LENGTH('dbo.UserHistory', 'actor_role_level') IS NULL
BEGIN
    ALTER TABLE dbo.UserHistory
        ADD actor_role_level INT NULL;
END
GO

-- 4. Update Verification.purpose CHECK constraint to allow separate LOGIN_OTP purpose
DECLARE @ckName NVARCHAR(256), @ckDef NVARCHAR(MAX);
SELECT TOP 1 @ckName = cc.name, @ckDef = cc.definition
FROM sys.check_constraints cc
INNER JOIN sys.columns c
    ON cc.parent_object_id = c.object_id
   AND cc.parent_column_id = c.column_id
WHERE cc.parent_object_id = OBJECT_ID('dbo.Verification')
  AND c.name = 'purpose';

IF @ckName IS NOT NULL AND (@ckDef IS NULL OR @ckDef NOT LIKE '%LOGIN_OTP%')
BEGIN
    EXEC('ALTER TABLE dbo.Verification DROP CONSTRAINT [' + @ckName + ']');
END

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE name = 'CK_Verification_Purpose'
      AND parent_object_id = OBJECT_ID('dbo.Verification')
      AND definition LIKE '%LOGIN_OTP%'
)
BEGIN
    ALTER TABLE dbo.Verification WITH CHECK
        ADD CONSTRAINT CK_Verification_Purpose
        CHECK (purpose IN ('VERIFY_EMAIL', 'RESET_PASSWORD', 'LOGIN_OTP'));
END
GO

-- 5. Targeted Performance & Security Indexes (justified by real DAO queries)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshToken_UserId_Revoked' AND object_id = OBJECT_ID('dbo.RefreshToken'))
    CREATE INDEX IX_RefreshToken_UserId_Revoked ON dbo.RefreshToken (user_id, revoked_at);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshToken_Family' AND object_id = OBJECT_ID('dbo.RefreshToken'))
    CREATE INDEX IX_RefreshToken_Family ON dbo.RefreshToken (token_family) WHERE token_family IS NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Verification_Account_Purpose_Used' AND object_id = OBJECT_ID('dbo.Verification'))
    CREATE INDEX IX_Verification_Account_Purpose_Used ON dbo.Verification (account_id, purpose, used_at, created_at DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_User_OrderDate' AND object_id = OBJECT_ID('dbo.Invoices'))
    CREATE INDEX IX_Invoices_User_OrderDate ON dbo.Invoices (user_id, order_date DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_User_Voucher' AND object_id = OBJECT_ID('dbo.Invoices'))
    CREATE INDEX IX_Invoices_User_Voucher ON dbo.Invoices (user_id, voucher_id, status) WHERE voucher_id IS NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DetailedInvoices_InvoiceId' AND object_id = OBJECT_ID('dbo.Detailed_Invoices'))
    CREATE INDEX IX_DetailedInvoices_InvoiceId ON dbo.Detailed_Invoices (invoice_id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserHistory_Action_Date' AND object_id = OBJECT_ID('dbo.UserHistory'))
    CREATE INDEX IX_UserHistory_Action_Date ON dbo.UserHistory (actionType, history_datetime DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserHistory_HistoryDate' AND object_id = OBJECT_ID('dbo.UserHistory'))
    CREATE INDEX IX_UserHistory_HistoryDate ON dbo.UserHistory (history_datetime DESC, id_history DESC);
GO

PRINT 'StyleStore security & index migration v2 completed successfully.';
