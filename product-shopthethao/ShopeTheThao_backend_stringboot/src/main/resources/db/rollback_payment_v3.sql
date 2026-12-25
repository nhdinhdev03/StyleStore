/* ============================================================================
   rollback_payment_v3.sql — Rollback script for migration_payment_v3.sql
   CAUTION: Drops Payment_Events and Payments tables (take a DB backup first!).
   Does NOT modify or drop existing dbo.Invoices rows.
   ============================================================================ */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF OBJECT_ID(N'dbo.Payment_Events', N'U') IS NOT NULL
    DROP TABLE [dbo].[Payment_Events];
GO

IF OBJECT_ID(N'dbo.Payments', N'U') IS NOT NULL
    DROP TABLE [dbo].[Payments];
GO
