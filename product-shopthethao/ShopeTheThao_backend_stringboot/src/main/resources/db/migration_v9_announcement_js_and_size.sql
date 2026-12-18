-- ============================================================================
-- Migration v9: Add custom_js and popup_size to dbo.Site_Announcements
-- Enables rich interactive HTML + CSS + JS celebration cards & flexible sizing
-- Idempotent & safe for existing ProductShop data
-- ============================================================================

IF OBJECT_ID('dbo.Site_Announcements', 'U') IS NOT NULL
BEGIN
    IF COL_LENGTH('dbo.Site_Announcements', 'custom_js') IS NULL
    BEGIN
        ALTER TABLE dbo.Site_Announcements
            ADD custom_js NVARCHAR(MAX) NULL;
    END;

    IF COL_LENGTH('dbo.Site_Announcements', 'popup_size') IS NULL
    BEGIN
        ALTER TABLE dbo.Site_Announcements
            ADD popup_size VARCHAR(20) NOT NULL
                CONSTRAINT DF_Site_Announcements_Size DEFAULT 'LARGE';
    END;

    IF NOT EXISTS (
        SELECT 1
        FROM sys.check_constraints
        WHERE name = 'CK_Site_Announcements_Size'
          AND parent_object_id = OBJECT_ID('dbo.Site_Announcements')
    )
    BEGIN
        ALTER TABLE dbo.Site_Announcements
            ADD CONSTRAINT CK_Site_Announcements_Size
                CHECK (popup_size IN ('MEDIUM', 'LARGE', 'XLARGE', 'FULLSCREEN'));
    END;
END;
