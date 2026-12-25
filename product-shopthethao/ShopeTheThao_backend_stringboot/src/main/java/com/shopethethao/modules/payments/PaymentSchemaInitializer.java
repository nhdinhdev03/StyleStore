package com.shopethethao.modules.payments;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ensures dbo.Payments and dbo.Payment_Events exist idempotently on startup when ddl-auto=none,
 * staying 100% synced with db/migration_payment_v3.sql.
 */
@Component
public class PaymentSchemaInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(PaymentSchemaInitializer.class);

    @Autowired(required = false)
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        if (jdbcTemplate == null) {
            return;
        }
        try {
            jdbcTemplate.execute(
                    "IF OBJECT_ID(N'dbo.Payments', N'U') IS NULL "
                    + "BEGIN "
                    + "CREATE TABLE [dbo].[Payments] ("
                    + "[id] BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT [PK_Payments] PRIMARY KEY CLUSTERED, "
                    + "[invoice_id] INT NOT NULL, "
                    + "[user_id] NVARCHAR(100) NOT NULL, "
                    + "[payment_code] VARCHAR(32) NOT NULL CONSTRAINT [UQ_Payments_Code] UNIQUE NONCLUSTERED, "
                    + "[provider] VARCHAR(30) NOT NULL, "
                    + "[method] VARCHAR(30) NOT NULL, "
                    + "[amount] DECIMAL(18,2) NOT NULL CONSTRAINT [CK_Payments_Amount] CHECK ([amount] >= 0), "
                    + "[currency] VARCHAR(10) NOT NULL CONSTRAINT [DF_Payments_Currency] DEFAULT ('VND'), "
                    + "[status] VARCHAR(20) NOT NULL CONSTRAINT [DF_Payments_Status] DEFAULT ('PENDING') "
                    + "CONSTRAINT [CK_Payments_Status] CHECK ([status] IN ('PENDING','PROCESSING','PAID','FAILED','EXPIRED','CANCELLED','REFUNDED')), "
                    + "[provider_tx_id] VARCHAR(120) NULL, "
                    + "[provider_reference] VARCHAR(120) NULL, "
                    + "[payment_url] NVARCHAR(1000) NULL, "
                    + "[qr_url] NVARCHAR(1000) NULL, "
                    + "[bank_code] VARCHAR(40) NULL, "
                    + "[account_number] VARCHAR(50) NULL, "
                    + "[account_name] NVARCHAR(120) NULL, "
                    + "[transfer_content] NVARCHAR(200) NULL, "
                    + "[failure_reason] NVARCHAR(300) NULL, "
                    + "[expires_at] DATETIME2(0) NULL, "
                    + "[paid_at] DATETIME2(0) NULL, "
                    + "[raw_payload] NVARCHAR(MAX) NULL, "
                    + "[created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF_Payments_CreatedAt] DEFAULT (SYSUTCDATETIME()), "
                    + "[updated_at] DATETIME2(0) NOT NULL CONSTRAINT [DF_Payments_UpdatedAt] DEFAULT (SYSUTCDATETIME()), "
                    + "[row_version] TIMESTAMP NOT NULL, "
                    + "CONSTRAINT [FK_Payments_Invoice] FOREIGN KEY ([invoice_id]) REFERENCES [dbo].[Invoices]([id]), "
                    + "CONSTRAINT [FK_Payments_User] FOREIGN KEY ([user_id]) REFERENCES [dbo].[Accounts]([id])"
                    + "); "
                    + "END");

            jdbcTemplate.execute(
                    "IF OBJECT_ID(N'dbo.Payment_Events', N'U') IS NULL "
                    + "BEGIN "
                    + "CREATE TABLE [dbo].[Payment_Events] ("
                    + "[id] BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT [PK_Payment_Events] PRIMARY KEY CLUSTERED, "
                    + "[payment_id] BIGINT NULL, "
                    + "[invoice_id] INT NULL, "
                    + "[provider] VARCHAR(30) NOT NULL, "
                    + "[provider_event_id] VARCHAR(120) NULL, "
                    + "[event_type] VARCHAR(40) NOT NULL, "
                    + "[old_status] VARCHAR(20) NULL, "
                    + "[new_status] VARCHAR(20) NULL, "
                    + "[amount] DECIMAL(18,2) NULL, "
                    + "[signature_valid] BIT NULL, "
                    + "[message] NVARCHAR(500) NULL, "
                    + "[actor_id] NVARCHAR(100) NULL, "
                    + "[created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF_PaymentEvents_CreatedAt] DEFAULT (SYSUTCDATETIME()), "
                    + "CONSTRAINT [FK_PaymentEvents_Payment] FOREIGN KEY ([payment_id]) REFERENCES [dbo].[Payments]([id]), "
                    + "CONSTRAINT [FK_PaymentEvents_Invoice] FOREIGN KEY ([invoice_id]) REFERENCES [dbo].[Invoices]([id])"
                    + "); "
                    + "END");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_Payments_ProviderTx' AND object_id = OBJECT_ID(N'dbo.Payments')) "
                    + "CREATE UNIQUE NONCLUSTERED INDEX [UX_Payments_ProviderTx] ON [dbo].[Payments] ([provider], [provider_tx_id]) WHERE ([provider_tx_id] IS NOT NULL)");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_PaymentEvents_ProviderEvent' AND object_id = OBJECT_ID(N'dbo.Payment_Events')) "
                    + "CREATE UNIQUE NONCLUSTERED INDEX [UX_PaymentEvents_ProviderEvent] ON [dbo].[Payment_Events] ([provider], [provider_event_id]) WHERE ([provider_event_id] IS NOT NULL)");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_InvoiceId' AND object_id = OBJECT_ID(N'dbo.Payments')) "
                    + "CREATE NONCLUSTERED INDEX [IX_Payments_InvoiceId] ON [dbo].[Payments] ([invoice_id], [created_at] DESC)");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_Status_Expires' AND object_id = OBJECT_ID(N'dbo.Payments')) "
                    + "CREATE NONCLUSTERED INDEX [IX_Payments_Status_Expires] ON [dbo].[Payments] ([status], [expires_at]) WHERE ([status] IN ('PENDING','PROCESSING'))");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PaymentEvents_PaymentId' AND object_id = OBJECT_ID(N'dbo.Payment_Events')) "
                    + "CREATE NONCLUSTERED INDEX [IX_PaymentEvents_PaymentId] ON [dbo].[Payment_Events] ([payment_id], [created_at] DESC)");

            jdbcTemplate.execute(
                    "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PaymentEvents_InvoiceId' AND object_id = OBJECT_ID(N'dbo.Payment_Events')) "
                    + "CREATE NONCLUSTERED INDEX [IX_PaymentEvents_InvoiceId] ON [dbo].[Payment_Events] ([invoice_id], [created_at] DESC)");

            log.info("Verified dbo.Payments and dbo.Payment_Events schema.");
        } catch (Exception ex) {
            log.warn("Could not auto-initialize payment schema: {}", ex.getMessage());
        }
    }
}
