-- ============================================================================
-- Migration v6: Google OAuth 2.0 Sign-In / Sign-Up support
-- Adds google_id (sub), auth_provider, last_login + filtered unique index
-- Idempotent and safe for all existing user accounts.
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
GO

IF COL_LENGTH(N'dbo.Accounts', N'google_id') IS NULL
BEGIN
    ALTER TABLE dbo.Accounts ADD google_id NVARCHAR(255) NULL;
END
GO

IF COL_LENGTH(N'dbo.Accounts', N'auth_provider') IS NULL
BEGIN
    ALTER TABLE dbo.Accounts
        ADD auth_provider NVARCHAR(30) NOT NULL
            CONSTRAINT DF_Accounts_AuthProvider DEFAULT N'LOCAL';
END
GO

IF COL_LENGTH(N'dbo.Accounts', N'last_login') IS NULL
BEGIN
    ALTER TABLE dbo.Accounts ADD last_login DATETIME2 NULL;
END
GO

-- Filtered unique index so multiple local/OTP accounts can keep google_id = NULL
-- while every linked Google account (sub) is strictly unique.
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'UQ_Accounts_GoogleId' AND object_id = OBJECT_ID(N'dbo.Accounts')
)
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX UQ_Accounts_GoogleId
        ON dbo.Accounts(google_id)
        WHERE google_id IS NOT NULL;
END
GO

-- ============================================================================
-- ROLLBACK (manual only — do NOT run unless reverting Google OAuth columns):
--   DROP INDEX IF EXISTS UQ_Accounts_GoogleId ON dbo.Accounts;
--   ALTER TABLE dbo.Accounts DROP CONSTRAINT IF EXISTS DF_Accounts_AuthProvider;
--   ALTER TABLE dbo.Accounts DROP COLUMN google_id, auth_provider, last_login;
-- ============================================================================
