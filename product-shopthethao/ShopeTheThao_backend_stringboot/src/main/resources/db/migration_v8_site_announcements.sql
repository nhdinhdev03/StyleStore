-- ============================================================================
-- Migration v8: Global Holiday & Event Announcements (Site_Announcements)
-- Supports both visual Holiday Templates and sanitized Custom HTML/CSS Import
-- Idempotent & safe for existing ProductShop data
-- ============================================================================

IF OBJECT_ID('dbo.Site_Announcements', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Site_Announcements (
        id                INT IDENTITY(1,1) PRIMARY KEY,
        name              NVARCHAR(120) NOT NULL,
        render_mode       VARCHAR(20)   NOT NULL CONSTRAINT DF_Site_Announcements_Mode DEFAULT 'TEMPLATE',
        theme_preset      VARCHAR(40)   NOT NULL CONSTRAINT DF_Site_Announcements_Theme DEFAULT 'TET',
        badge_text        NVARCHAR(100) NULL,
        title             NVARCHAR(200) NOT NULL CONSTRAINT DF_Site_Announcements_Title DEFAULT N'',
        subtitle          NVARCHAR(260) NULL,
        message           NVARCHAR(MAX) NULL,
        image_url         NVARCHAR(500) NULL,
        cta_label         NVARCHAR(80)  NULL,
        cta_url           NVARCHAR(300) NULL,
        effect_type       VARCHAR(30)   NOT NULL CONSTRAINT DF_Site_Announcements_Effect DEFAULT 'BLOSSOM',
        custom_html       NVARCHAR(MAX) NULL,
        custom_css        NVARCHAR(MAX) NULL,
        display_scope     VARCHAR(30)   NOT NULL CONSTRAINT DF_Site_Announcements_Scope DEFAULT 'HOME_ONLY',
        display_frequency VARCHAR(30)   NOT NULL CONSTRAINT DF_Site_Announcements_Freq DEFAULT 'ONCE_PER_SESSION',
        is_active         BIT           NOT NULL CONSTRAINT DF_Site_Announcements_Active DEFAULT 0,
        priority          INT           NOT NULL CONSTRAINT DF_Site_Announcements_Priority DEFAULT 10,
        starts_at         DATETIME2     NULL,
        ends_at           DATETIME2     NULL,
        created_at        DATETIME2     NOT NULL CONSTRAINT DF_Site_Announcements_CreatedAt DEFAULT SYSDATETIME(),
        updated_at        DATETIME2     NOT NULL CONSTRAINT DF_Site_Announcements_UpdatedAt DEFAULT SYSDATETIME(),

        CONSTRAINT CK_Site_Announcements_Mode  CHECK (render_mode IN ('TEMPLATE', 'CUSTOM_CODE')),
        CONSTRAINT CK_Site_Announcements_Scope CHECK (display_scope IN ('HOME_ONLY', 'ALL_STOREFRONT')),
        CONSTRAINT CK_Site_Announcements_Freq  CHECK (display_frequency IN ('ONCE_PER_SESSION', 'ONCE_PER_DAY', 'EVERY_VISIT')),
        CONSTRAINT CK_Site_Announcements_Time  CHECK (starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at)
    );
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_Site_Announcements_Active'
      AND object_id = OBJECT_ID('dbo.Site_Announcements')
)
BEGIN
    CREATE INDEX IX_Site_Announcements_Active
        ON dbo.Site_Announcements (is_active, priority DESC, id DESC);
END;
