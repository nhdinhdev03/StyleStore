package com.shopethethao.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;

/**
 * Idempotently applies v2 security schema columns, constraints, and indexes on startup
 * when Hibernate ddl-auto=none, keeping live databases synced with migration_security_upgrade_v2.sql.
 */
@Component
public class SecuritySchemaInitializer {

    private static final Logger log = LoggerFactory.getLogger(SecuritySchemaInitializer.class);

    @Autowired(required = false)
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void ensureSecuritySchema() {
        if (jdbcTemplate == null) {
            return;
        }
        try {
            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.Accounts', 'token_version') IS NULL "
                    + "ALTER TABLE dbo.Accounts ADD token_version INT NOT NULL CONSTRAINT DF_Accounts_TokenVersion DEFAULT (0)");

            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.RefreshToken', 'token_family') IS NULL "
                    + "ALTER TABLE dbo.RefreshToken ADD token_family NVARCHAR(64) NULL");

            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.RefreshToken', 'replaced_by_hash') IS NULL "
                    + "ALTER TABLE dbo.RefreshToken ADD replaced_by_hash VARBINARY(32) NULL");

            jdbcTemplate.execute(
                    "IF COL_LENGTH('dbo.UserHistory', 'actor_role_level') IS NULL "
                    + "ALTER TABLE dbo.UserHistory ADD actor_role_level INT NULL");

            jdbcTemplate.execute(
                    "DECLARE @ckName NVARCHAR(256), @ckDef NVARCHAR(MAX); "
                    + "SELECT TOP 1 @ckName = cc.name, @ckDef = cc.definition "
                    + "FROM sys.check_constraints cc "
                    + "INNER JOIN sys.columns c ON cc.parent_object_id = c.object_id AND cc.parent_column_id = c.column_id "
                    + "WHERE cc.parent_object_id = OBJECT_ID('dbo.Verification') AND c.name = 'purpose'; "
                    + "IF @ckName IS NOT NULL AND (@ckDef IS NULL OR @ckDef NOT LIKE '%LOGIN_OTP%') "
                    + "EXEC('ALTER TABLE dbo.Verification DROP CONSTRAINT [' + @ckName + ']'); "
                    + "IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Verification_Purpose' AND parent_object_id = OBJECT_ID('dbo.Verification') AND definition LIKE '%LOGIN_OTP%') "
                    + "ALTER TABLE dbo.Verification WITH CHECK ADD CONSTRAINT CK_Verification_Purpose CHECK (purpose IN ('VERIFY_EMAIL', 'RESET_PASSWORD', 'LOGIN_OTP'))");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshToken_UserId_Revoked' AND object_id = OBJECT_ID('dbo.RefreshToken')) "
                    + "CREATE INDEX IX_RefreshToken_UserId_Revoked ON dbo.RefreshToken (user_id, revoked_at)");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshToken_Family' AND object_id = OBJECT_ID('dbo.RefreshToken')) "
                    + "CREATE INDEX IX_RefreshToken_Family ON dbo.RefreshToken (token_family) WHERE token_family IS NOT NULL");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Verification_Account_Purpose_Used' AND object_id = OBJECT_ID('dbo.Verification')) "
                    + "CREATE INDEX IX_Verification_Account_Purpose_Used ON dbo.Verification (account_id, purpose, used_at, created_at DESC)");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Invoices_User_OrderDate' AND object_id = OBJECT_ID('dbo.Invoices')) "
                    + "CREATE INDEX IX_Invoices_User_OrderDate ON dbo.Invoices (user_id, order_date DESC)");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DetailedInvoices_InvoiceId' AND object_id = OBJECT_ID('dbo.Detailed_Invoices')) "
                    + "CREATE INDEX IX_DetailedInvoices_InvoiceId ON dbo.Detailed_Invoices (invoice_id)");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserHistory_Action_Date' AND object_id = OBJECT_ID('dbo.UserHistory')) "
                    + "CREATE INDEX IX_UserHistory_Action_Date ON dbo.UserHistory (actionType, history_datetime DESC)");

            log.info("Verified v2 security schema columns, constraints, and indexes.");
        } catch (Exception ex) {
            log.warn("Could not auto-verify v2 security schema: {}", ex.getMessage());
        }
    }
}
