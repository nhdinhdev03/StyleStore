package com.shopethethao.modules.motionshowcase;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ensures dbo.Motion_Showcase_Items exists on startup even when Hibernate ddl-auto=none.
 * Intentionally leaves the table empty until Admin pins products so Storefront cleanly
 * falls back to automatic selection with zero stale placeholder IDs.
 */
@Component
public class MotionShowcaseSchemaInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(MotionShowcaseSchemaInitializer.class);

    @Autowired(required = false)
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        if (jdbcTemplate == null) {
            return;
        }
        try {
            jdbcTemplate.execute(
                    "IF OBJECT_ID('dbo.Motion_Showcase_Items', 'U') IS NULL "
                    + "BEGIN "
                    + "CREATE TABLE dbo.Motion_Showcase_Items ("
                    + "id INT IDENTITY(1,1) PRIMARY KEY, "
                    + "product_id INT NOT NULL, "
                    + "tab_group VARCHAR(20) NOT NULL CONSTRAINT DF_Motion_Showcase_Tab DEFAULT 'ALL', "
                    + "custom_tag NVARCHAR(40) NULL, "
                    + "custom_title NVARCHAR(120) NULL, "
                    + "aura_theme VARCHAR(20) NOT NULL CONSTRAINT DF_Motion_Showcase_Aura DEFAULT 'AUTO', "
                    + "sort_order INT NOT NULL CONSTRAINT DF_Motion_Showcase_SortOrder DEFAULT 1, "
                    + "is_active BIT NOT NULL CONSTRAINT DF_Motion_Showcase_Active DEFAULT 1, "
                    + "created_at DATETIME2 NOT NULL CONSTRAINT DF_Motion_Showcase_CreatedAt DEFAULT SYSDATETIME(), "
                    + "updated_at DATETIME2 NOT NULL CONSTRAINT DF_Motion_Showcase_UpdatedAt DEFAULT SYSDATETIME(), "
                    + "CONSTRAINT UQ_Motion_Showcase_Product UNIQUE (product_id), "
                    + "CONSTRAINT CK_Motion_Showcase_Tab CHECK (tab_group IN ('ALL', 'RUNNING', 'APPAREL', 'DEALS')), "
                    + "CONSTRAINT CK_Motion_Showcase_Aura CHECK (aura_theme IN ('AUTO', 'AMBER', 'CRIMSON', 'SLATE'))"
                    + "); "
                    + "END");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Motion_Showcase_Active' "
                    + "AND object_id = OBJECT_ID('dbo.Motion_Showcase_Items')) "
                    + "CREATE INDEX IX_Motion_Showcase_Active ON dbo.Motion_Showcase_Items (is_active, sort_order ASC, id ASC)");

            log.info("Verified dbo.Motion_Showcase_Items schema.");
        } catch (Exception ex) {
            log.warn("Could not auto-initialize dbo.Motion_Showcase_Items: {}", ex.getMessage());
        }
    }
}
