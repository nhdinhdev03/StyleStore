package com.shopethethao.modules.announcements;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ensures dbo.Site_Announcements exists on startup even when Hibernate ddl-auto=none.
 * Intentionally does NOT seed sample announcements — all popups and top bars are managed by Admin.
 */
@Component
public class SiteAnnouncementSchemaInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SiteAnnouncementSchemaInitializer.class);

    @Autowired(required = false)
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        if (jdbcTemplate == null) {
            return;
        }
        try {
            jdbcTemplate.execute(
                    "IF OBJECT_ID('dbo.Site_Announcements', 'U') IS NULL "
                    + "BEGIN "
                    + "CREATE TABLE dbo.Site_Announcements ("
                    + "id INT IDENTITY(1,1) PRIMARY KEY, "
                    + "name NVARCHAR(120) NOT NULL, "
                    + "display_type VARCHAR(20) NOT NULL CONSTRAINT DF_Site_Announcements_DisplayType DEFAULT 'POPUP', "
                    + "render_mode VARCHAR(20) NOT NULL CONSTRAINT DF_Site_Announcements_Mode DEFAULT 'TEMPLATE', "
                    + "theme_preset VARCHAR(40) NOT NULL CONSTRAINT DF_Site_Announcements_Theme DEFAULT 'TET', "
                    + "badge_text NVARCHAR(100) NULL, "
                    + "title NVARCHAR(200) NOT NULL CONSTRAINT DF_Site_Announcements_Title DEFAULT N'', "
                    + "subtitle NVARCHAR(260) NULL, "
                    + "message NVARCHAR(MAX) NULL, "
                    + "image_url NVARCHAR(500) NULL, "
                    + "cta_label NVARCHAR(80) NULL, "
                    + "cta_url NVARCHAR(300) NULL, "
                    + "effect_type VARCHAR(30) NOT NULL CONSTRAINT DF_Site_Announcements_Effect DEFAULT 'BLOSSOM', "
                    + "custom_html NVARCHAR(MAX) NULL, "
                    + "custom_css NVARCHAR(MAX) NULL, "
                    + "custom_js NVARCHAR(MAX) NULL, "
                    + "popup_size VARCHAR(20) NOT NULL CONSTRAINT DF_Site_Announcements_Size DEFAULT 'LARGE', "
                    + "ticker_bg_color VARCHAR(30) NULL, "
                    + "ticker_text_color VARCHAR(30) NULL, "
                    + "ticker_accent_color VARCHAR(30) NULL, "
                    + "ticker_animation VARCHAR(20) NOT NULL CONSTRAINT DF_Site_Announcements_TickerAnim DEFAULT 'FADE', "
                    + "ticker_speed_ms INT NOT NULL CONSTRAINT DF_Site_Announcements_TickerSpeed DEFAULT 4500, "
                    + "display_scope VARCHAR(30) NOT NULL CONSTRAINT DF_Site_Announcements_Scope DEFAULT 'HOME_ONLY', "
                    + "display_frequency VARCHAR(30) NOT NULL CONSTRAINT DF_Site_Announcements_Freq DEFAULT 'ONCE_PER_SESSION', "
                    + "is_active BIT NOT NULL CONSTRAINT DF_Site_Announcements_Active DEFAULT 0, "
                    + "priority INT NOT NULL CONSTRAINT DF_Site_Announcements_Priority DEFAULT 10, "
                    + "starts_at DATETIME2 NULL, "
                    + "ends_at DATETIME2 NULL, "
                    + "created_at DATETIME2 NOT NULL CONSTRAINT DF_Site_Announcements_CreatedAt DEFAULT SYSDATETIME(), "
                    + "updated_at DATETIME2 NOT NULL CONSTRAINT DF_Site_Announcements_UpdatedAt DEFAULT SYSDATETIME(), "
                    + "CONSTRAINT CK_Site_Announcements_DisplayType CHECK (display_type IN ('POPUP', 'TOP_BAR')), "
                    + "CONSTRAINT CK_Site_Announcements_Mode CHECK (render_mode IN ('TEMPLATE', 'CUSTOM_CODE')), "
                    + "CONSTRAINT CK_Site_Announcements_Size CHECK (popup_size IN ('MEDIUM', 'LARGE', 'XLARGE', 'FULLSCREEN')), "
                    + "CONSTRAINT CK_Site_Announcements_TickerAnim CHECK (ticker_animation IN ('FADE', 'SLIDE', 'MARQUEE')), "
                    + "CONSTRAINT CK_Site_Announcements_Scope CHECK (display_scope IN ('HOME_ONLY', 'ALL_STOREFRONT')), "
                    + "CONSTRAINT CK_Site_Announcements_Freq CHECK (display_frequency IN ('ONCE_PER_SESSION', 'ONCE_PER_DAY', 'EVERY_VISIT')), "
                    + "CONSTRAINT CK_Site_Announcements_Time CHECK (starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at)"
                    + "); "
                    + "END");

            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.Site_Announcements', 'custom_js') IS NULL "
                    + "ALTER TABLE dbo.Site_Announcements ADD custom_js NVARCHAR(MAX) NULL");

            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.Site_Announcements', 'popup_size') IS NULL "
                    + "ALTER TABLE dbo.Site_Announcements ADD popup_size VARCHAR(20) NOT NULL "
                    + "CONSTRAINT DF_Site_Announcements_Size DEFAULT 'LARGE'");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Site_Announcements_Size' "
                    + "AND parent_object_id = OBJECT_ID('dbo.Site_Announcements')) "
                    + "ALTER TABLE dbo.Site_Announcements ADD CONSTRAINT CK_Site_Announcements_Size "
                    + "CHECK (popup_size IN ('MEDIUM', 'LARGE', 'XLARGE', 'FULLSCREEN'))");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Site_Announcements_Active' "
                    + "AND object_id = OBJECT_ID('dbo.Site_Announcements')) "
                    + "CREATE INDEX IX_Site_Announcements_Active ON dbo.Site_Announcements (is_active, priority DESC, id DESC)");

            // Idempotent migration for Top-Bar customizable ticker announcements
            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.Site_Announcements', 'display_type') IS NULL "
                    + "ALTER TABLE dbo.Site_Announcements ADD display_type VARCHAR(20) NOT NULL "
                    + "CONSTRAINT DF_Site_Announcements_DisplayType DEFAULT 'POPUP'");
            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.Site_Announcements', 'ticker_bg_color') IS NULL "
                    + "ALTER TABLE dbo.Site_Announcements ADD ticker_bg_color VARCHAR(30) NULL");
            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.Site_Announcements', 'ticker_text_color') IS NULL "
                    + "ALTER TABLE dbo.Site_Announcements ADD ticker_text_color VARCHAR(30) NULL");
            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.Site_Announcements', 'ticker_accent_color') IS NULL "
                    + "ALTER TABLE dbo.Site_Announcements ADD ticker_accent_color VARCHAR(30) NULL");
            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.Site_Announcements', 'ticker_animation') IS NULL "
                    + "ALTER TABLE dbo.Site_Announcements ADD ticker_animation VARCHAR(20) NOT NULL "
                    + "CONSTRAINT DF_Site_Announcements_TickerAnim DEFAULT 'FADE'");
            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.Site_Announcements', 'ticker_speed_ms') IS NULL "
                    + "ALTER TABLE dbo.Site_Announcements ADD ticker_speed_ms INT NOT NULL "
                    + "CONSTRAINT DF_Site_Announcements_TickerSpeed DEFAULT 4500");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Site_Announcements_DisplayType' "
                    + "AND parent_object_id = OBJECT_ID('dbo.Site_Announcements')) "
                    + "ALTER TABLE dbo.Site_Announcements ADD CONSTRAINT CK_Site_Announcements_DisplayType "
                    + "CHECK (display_type IN ('POPUP', 'TOP_BAR'))");
            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Site_Announcements_TickerAnim' "
                    + "AND parent_object_id = OBJECT_ID('dbo.Site_Announcements')) "
                    + "ALTER TABLE dbo.Site_Announcements ADD CONSTRAINT CK_Site_Announcements_TickerAnim "
                    + "CHECK (ticker_animation IN ('FADE', 'SLIDE', 'MARQUEE'))");
            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Site_Announcements_Type_Active' "
                    + "AND object_id = OBJECT_ID('dbo.Site_Announcements')) "
                    + "CREATE INDEX IX_Site_Announcements_Type_Active ON dbo.Site_Announcements (display_type, is_active, priority DESC, id DESC)");

            log.info("Verified dbo.Site_Announcements schema.");
        } catch (Exception ex) {
            log.warn("Could not auto-initialize dbo.Site_Announcements: {}", ex.getMessage());
        }
    }
}
