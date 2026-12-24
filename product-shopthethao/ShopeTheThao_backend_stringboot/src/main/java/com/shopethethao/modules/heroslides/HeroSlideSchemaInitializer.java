package com.shopethethao.modules.heroslides;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ensures dbo.Hero_Slides exists on startup even when Hibernate ddl-auto=none.
 * Intentionally does NOT seed sample slides — all banners are managed by Admin.
 */
@Component
public class HeroSlideSchemaInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(HeroSlideSchemaInitializer.class);

    @Autowired(required = false)
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        if (jdbcTemplate == null) {
            return;
        }
        try {
            jdbcTemplate.execute(
                    "IF OBJECT_ID('dbo.Hero_Slides', 'U') IS NULL "
                    + "BEGIN "
                    + "CREATE TABLE dbo.Hero_Slides ("
                    + "id INT IDENTITY(1,1) PRIMARY KEY, "
                    + "name NVARCHAR(120) NOT NULL, "
                    + "eyebrow NVARCHAR(120) NULL, "
                    + "headline NVARCHAR(200) NOT NULL, "
                    + "accent_line NVARCHAR(200) NULL, "
                    + "subtitle NVARCHAR(500) NULL, "
                    + "image_url NVARCHAR(500) NOT NULL, "
                    + "mobile_image_url NVARCHAR(500) NULL, "
                    + "image_alt NVARCHAR(220) NULL, "
                    + "focal_point VARCHAR(20) NOT NULL CONSTRAINT DF_Hero_Slides_FocalPoint DEFAULT 'CENTER', "
                    + "text_align VARCHAR(12) NOT NULL CONSTRAINT DF_Hero_Slides_TextAlign DEFAULT 'LEFT', "
                    + "overlay_style VARCHAR(20) NOT NULL CONSTRAINT DF_Hero_Slides_Overlay DEFAULT 'DARK_GRADIENT', "
                    + "overlay_opacity INT NOT NULL CONSTRAINT DF_Hero_Slides_Opacity DEFAULT 72, "
                    + "accent_color VARCHAR(20) NOT NULL CONSTRAINT DF_Hero_Slides_Accent DEFAULT '#E12D39', "
                    + "text_theme VARCHAR(10) NOT NULL CONSTRAINT DF_Hero_Slides_TextTheme DEFAULT 'LIGHT', "
                    + "primary_cta_label NVARCHAR(80) NULL, "
                    + "primary_cta_url NVARCHAR(300) NULL, "
                    + "secondary_cta_label NVARCHAR(80) NULL, "
                    + "secondary_cta_url NVARCHAR(300) NULL, "
                    + "show_spotlight BIT NOT NULL CONSTRAINT DF_Hero_Slides_Spotlight DEFAULT 1, "
                    + "spotlight_product_id INT NULL, "
                    + "transition_effect VARCHAR(20) NOT NULL CONSTRAINT DF_Hero_Slides_Transition DEFAULT 'KEN_BURNS', "
                    + "autoplay_duration_ms INT NOT NULL CONSTRAINT DF_Hero_Slides_Duration DEFAULT 6500, "
                    + "sort_order INT NOT NULL CONSTRAINT DF_Hero_Slides_SortOrder DEFAULT 1, "
                    + "is_active BIT NOT NULL CONSTRAINT DF_Hero_Slides_Active DEFAULT 1, "
                    + "starts_at DATETIME2 NULL, "
                    + "ends_at DATETIME2 NULL, "
                    + "created_at DATETIME2 NOT NULL CONSTRAINT DF_Hero_Slides_CreatedAt DEFAULT SYSDATETIME(), "
                    + "updated_at DATETIME2 NOT NULL CONSTRAINT DF_Hero_Slides_UpdatedAt DEFAULT SYSDATETIME(), "
                    + "CONSTRAINT CK_Hero_Slides_FocalPoint CHECK (focal_point IN ('CENTER', 'TOP', 'BOTTOM', 'LEFT', 'RIGHT')), "
                    + "CONSTRAINT CK_Hero_Slides_TextAlign CHECK (text_align IN ('LEFT', 'CENTER', 'RIGHT')), "
                    + "CONSTRAINT CK_Hero_Slides_Overlay CHECK (overlay_style IN ('DARK_GRADIENT', 'CRIMSON_GLOW', 'NAVY_BLUE', 'SOFT_LIGHT', 'NONE')), "
                    + "CONSTRAINT CK_Hero_Slides_Opacity CHECK (overlay_opacity BETWEEN 0 AND 95), "
                    + "CONSTRAINT CK_Hero_Slides_TextTheme CHECK (text_theme IN ('LIGHT', 'DARK')), "
                    + "CONSTRAINT CK_Hero_Slides_Transition CHECK (transition_effect IN ('KEN_BURNS', 'FADE', 'SLIDE_LEFT', 'ZOOM_OUT')), "
                    + "CONSTRAINT CK_Hero_Slides_Duration CHECK (autoplay_duration_ms BETWEEN 2500 AND 15000), "
                    + "CONSTRAINT CK_Hero_Slides_Time CHECK (starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at)"
                    + "); "
                    + "END");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Hero_Slides_Active' "
                    + "AND object_id = OBJECT_ID('dbo.Hero_Slides')) "
                    + "CREATE INDEX IX_Hero_Slides_Active ON dbo.Hero_Slides (is_active, sort_order ASC, id ASC)");

            log.info("Verified dbo.Hero_Slides schema.");
        } catch (Exception ex) {
            log.warn("Could not auto-initialize dbo.Hero_Slides: {}", ex.getMessage());
        }
    }
}
