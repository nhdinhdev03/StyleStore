-- ============================================================================
-- Migration v5: Soft Delete & Restore support (Thùng rác)
-- Adds deleted_at, deleted_by, previous_status + filtered indexes idempotently
-- Safe for existing data; preserves all foreign keys and audit/order history.
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
GO

DECLARE @tables TABLE (TableName SYSNAME);
INSERT INTO @tables (TableName) VALUES
    ('Products'),
    ('Categories'),
    ('Brands'),
    ('Suppliers'),
    ('Sizes'),
    ('Product_Attributes'),
    ('Product_Variants'),
    ('Accounts'),
    ('Comments'),
    ('Stock_Receipts');

DECLARE @tbl SYSNAME;
DECLARE @sql NVARCHAR(MAX);

DECLARE cur CURSOR LOCAL FAST_FORWARD FOR SELECT TableName FROM @tables;
OPEN cur;
FETCH NEXT FROM cur INTO @tbl;

WHILE @@FETCH_STATUS = 0
BEGIN
    IF OBJECT_ID(N'dbo.' + QUOTENAME(@tbl), N'U') IS NOT NULL
    BEGIN
        IF COL_LENGTH(N'dbo.' + @tbl, N'deleted_at') IS NULL
        BEGIN
            SET @sql = N'ALTER TABLE dbo.' + QUOTENAME(@tbl) + N' ADD deleted_at DATETIME2 NULL;';
            EXEC sp_executesql @sql;
        END

        IF COL_LENGTH(N'dbo.' + @tbl, N'deleted_by') IS NULL
        BEGIN
            SET @sql = N'ALTER TABLE dbo.' + QUOTENAME(@tbl) + N' ADD deleted_by NVARCHAR(100) NULL;';
            EXEC sp_executesql @sql;
        END

        IF COL_LENGTH(N'dbo.' + @tbl, N'previous_status') IS NULL
        BEGIN
            SET @sql = N'ALTER TABLE dbo.' + QUOTENAME(@tbl) + N' ADD previous_status NVARCHAR(30) NULL;';
            EXEC sp_executesql @sql;
        END

        DECLARE @idxName SYSNAME = N'IX_' + @tbl + N'_DeletedAt';
        IF NOT EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = @idxName AND object_id = OBJECT_ID(N'dbo.' + QUOTENAME(@tbl))
        )
        BEGIN
            SET @sql = N'CREATE NONCLUSTERED INDEX ' + QUOTENAME(@idxName)
                     + N' ON dbo.' + QUOTENAME(@tbl) + N'(deleted_at) WHERE deleted_at IS NOT NULL;';
            EXEC sp_executesql @sql;
        END
    END

    FETCH NEXT FROM cur INTO @tbl;
END

CLOSE cur;
DEALLOCATE cur;
GO

-- Backfill any pre-existing soft-deleted accounts (status = 2 without deleted_at)
IF COL_LENGTH(N'dbo.Accounts', N'deleted_at') IS NOT NULL
BEGIN
    UPDATE dbo.Accounts
    SET deleted_at = ISNULL(updated_at, SYSDATETIME()),
        previous_status = ISNULL(previous_status, '1')
    WHERE status = 2 AND deleted_at IS NULL;
END
GO

-- ============================================================================
-- ROLLBACK (manual only — do NOT run unless reverting soft-delete feature):
-- For each table above:
--   DROP INDEX IF EXISTS IX_<Table>_DeletedAt ON dbo.<Table>;
--   ALTER TABLE dbo.<Table> DROP COLUMN deleted_at, deleted_by, previous_status;
-- ============================================================================
