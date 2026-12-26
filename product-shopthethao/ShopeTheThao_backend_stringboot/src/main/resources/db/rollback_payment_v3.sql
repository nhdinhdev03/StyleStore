/* ============================================================================
   rollback_payment_v3.sql — Rollback script for migration_payment_v3.sql
   CAUTION: Drops Payment_Events and Payments tables (take a DB backup first!).
   Does NOT modify or drop existing dbo.Invoices rows.
   ============================================================================ */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- Safety guard: refuse to drop non-empty payment tables to prevent accidental data loss.
-- Back up and archive/truncate rows explicitly before running a destructive rollback.
DECLARE @hasPaymentData BIT = 0;
IF OBJECT_ID(N'dbo.Payment_Events', N'U') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM [dbo].[Payment_Events])
        SET @hasPaymentData = 1;
END
IF OBJECT_ID(N'dbo.Payments', N'U') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM [dbo].[Payments])
        SET @hasPaymentData = 1;
END
IF @hasPaymentData = 1
BEGIN
    RAISERROR(N'Rollback aborted: dbo.Payments or dbo.Payment_Events contains data. Back up and clear rows explicitly before dropping.', 16, 1);
    SET NOEXEC ON;
END
GO

IF OBJECT_ID(N'dbo.Payment_Events', N'U') IS NOT NULL
    DROP TABLE [dbo].[Payment_Events];
GO

IF OBJECT_ID(N'dbo.Payments', N'U') IS NOT NULL
    DROP TABLE [dbo].[Payments];
GO

SET NOEXEC OFF;
GO
