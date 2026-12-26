-- ============================================================================
-- StyleStore VN — Rollback Script for Security & DB Migration (v2)
-- Run ONLY if rolling back application binaries to pre-v2 release.
-- ============================================================================
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;

-- Safety guard: refuse to delete LOGIN_OTP rows silently during rollback.
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Verification_Purpose' AND parent_object_id = OBJECT_ID('dbo.Verification'))
   AND EXISTS (SELECT 1 FROM dbo.Verification WHERE purpose = 'LOGIN_OTP')
BEGIN
    RAISERROR(N'Rollback aborted: dbo.Verification contains LOGIN_OTP rows. Back up or remove them explicitly before reverting CK_Verification_Purpose.', 16, 1);
    RETURN;
END

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserHistory_HistoryDate' AND object_id = OBJECT_ID('dbo.UserHistory'))
    DROP INDEX IX_UserHistory_HistoryDate ON dbo.UserHistory;

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserHistory_Action_Date' AND object_id = OBJECT_ID('dbo.UserHistory'))
    DROP INDEX IX_UserHistory_Action_Date ON dbo.UserHistory;

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DetailedInvoices_InvoiceId' AND object_id = OBJECT_ID('dbo.Detailed_Invoices'))
    DROP INDEX IX_DetailedInvoices_InvoiceId ON dbo.Detailed_Invoices;

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_User_Voucher' AND object_id = OBJECT_ID('dbo.Invoices'))
    DROP INDEX IX_Invoices_User_Voucher ON dbo.Invoices;

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_User_OrderDate' AND object_id = OBJECT_ID('dbo.Invoices'))
    DROP INDEX IX_Invoices_User_OrderDate ON dbo.Invoices;

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Verification_Account_Purpose_Used' AND object_id = OBJECT_ID('dbo.Verification'))
    DROP INDEX IX_Verification_Account_Purpose_Used ON dbo.Verification;

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshToken_Family' AND object_id = OBJECT_ID('dbo.RefreshToken'))
    DROP INDEX IX_RefreshToken_Family ON dbo.RefreshToken;

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshToken_UserId_Revoked' AND object_id = OBJECT_ID('dbo.RefreshToken'))
    DROP INDEX IX_RefreshToken_UserId_Revoked ON dbo.RefreshToken;

IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Verification_Purpose' AND parent_object_id = OBJECT_ID('dbo.Verification'))
BEGIN
    ALTER TABLE dbo.Verification DROP CONSTRAINT CK_Verification_Purpose;
    ALTER TABLE dbo.Verification WITH CHECK
        ADD CONSTRAINT CK_Verification_Purpose CHECK (purpose IN ('VERIFY_EMAIL', 'RESET_PASSWORD'));
END

IF COL_LENGTH('dbo.UserHistory', 'actor_role_level') IS NOT NULL
    ALTER TABLE dbo.UserHistory DROP COLUMN actor_role_level;

IF COL_LENGTH('dbo.RefreshToken', 'replaced_by_hash') IS NOT NULL
    ALTER TABLE dbo.RefreshToken DROP COLUMN replaced_by_hash;

IF COL_LENGTH('dbo.RefreshToken', 'token_family') IS NOT NULL
    ALTER TABLE dbo.RefreshToken DROP COLUMN token_family;

IF COL_LENGTH('dbo.Accounts', 'token_version') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = 'DF_Accounts_TokenVersion' AND parent_object_id = OBJECT_ID('dbo.Accounts'))
        ALTER TABLE dbo.Accounts DROP CONSTRAINT DF_Accounts_TokenVersion;
    ALTER TABLE dbo.Accounts DROP COLUMN token_version;
END

PRINT 'StyleStore security & index migration v2 rolled back.';
