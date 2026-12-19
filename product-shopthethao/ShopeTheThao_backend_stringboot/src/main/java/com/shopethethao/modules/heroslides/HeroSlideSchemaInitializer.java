package com.shopethethao.modules.heroslides;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ensures dbo.Hero_Slides exists on startup even when Hibernate ddl-auto=none,
 * and seeds the 3 flagship StyleStore campaign slides when empty.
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

            Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM dbo.Hero_Slides", Integer.class);
            if (count != null && count == 0) {
                jdbcTemplate.update(
                        "INSERT INTO dbo.Hero_Slides "
                        + "(name, eyebrow, headline, accent_line, subtitle, image_url, image_alt, "
                        + "focal_point, text_align, overlay_style, overlay_opacity, accent_color, text_theme, "
                        + "primary_cta_label, primary_cta_url, secondary_cta_label, secondary_cta_url, "
                        + "show_spotlight, transition_effect, autoplay_duration_ms, sort_order, is_active) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        "Flagship Hiệu Suất 2026",
                        "BỘ SƯU TẬP HIỆU SUẤT 2026",
                        "Chuyển động chuẩn xác.",
                        "Phong cách bền bỉ.",
                        "Trang bị chạy bộ, tập luyện và thời trang thể thao tối giản — chất liệu thoáng khí, form chuẩn, sẵn sàng giao nhanh toàn quốc.",
                        "/images/hero-flagship.jpg",
                        "Vận động viên trong bộ sưu tập thể thao StyleStore 2026",
                        "CENTER", "LEFT", "DARK_GRADIENT", 74, "#E12D39", "LIGHT",
                        "Mua sắm bộ sưu tập", "/products",
                        "Hàng mới về", "/products?sort=newest",
                        true, "KEN_BURNS", 6500, 1, true);

                jdbcTemplate.update(
                        "INSERT INTO dbo.Hero_Slides "
                        + "(name, eyebrow, headline, accent_line, subtitle, image_url, image_alt, "
                        + "focal_point, text_align, overlay_style, overlay_opacity, accent_color, text_theme, "
                        + "primary_cta_label, primary_cta_url, secondary_cta_label, secondary_cta_url, "
                        + "show_spotlight, transition_effect, autoplay_duration_ms, sort_order, is_active) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        "Urban Running Studio",
                        "URBAN RUNNING · STUDIO DROP",
                        "Tối ưu từng bước chạy.",
                        "Nhẹ nhàng & bứt tốc.",
                        "Tuyển chọn giày chạy bộ đệm khí, áo Dri-FIT thấm hút tức thì và phụ kiện đồng hành từ phòng tập ra đường phố.",
                        "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=1600&q=85",
                        "Chạy bộ đường phố cùng trang bị hiệu suất StyleStore",
                        "CENTER", "LEFT", "CRIMSON_GLOW", 72, "#FB7185", "LIGHT",
                        "Khám phá ngay", "/products?sort=newest",
                        "Xem ưu đãi", "/products?sort=price-asc",
                        true, "SLIDE_LEFT", 6500, 2, true);

                jdbcTemplate.update(
                        "INSERT INTO dbo.Hero_Slides "
                        + "(name, eyebrow, headline, accent_line, subtitle, image_url, image_alt, "
                        + "focal_point, text_align, overlay_style, overlay_opacity, accent_color, text_theme, "
                        + "primary_cta_label, primary_cta_url, secondary_cta_label, secondary_cta_url, "
                        + "show_spotlight, transition_effect, autoplay_duration_ms, sort_order, is_active) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        "Training Essentials",
                        "TRAINING ESSENTIALS",
                        "Tinh gọn trong thiết kế.",
                        "Mạnh mẽ khi vận động.",
                        "Phom dáng hiện đại chuẩn thể hình người Việt — dễ phối đồ hàng ngày, bền màu sau hàng trăm buổi tập.",
                        "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fm=webp&fit=crop&w=1600&q=85",
                        "Không gian tập luyện chuyên nghiệp StyleStore Athletic",
                        "CENTER", "LEFT", "NAVY_BLUE", 74, "#60A5FA", "LIGHT",
                        "Xem toàn bộ sản phẩm", "/products",
                        "Về StyleStore", "/about",
                        true, "ZOOM_OUT", 6500, 3, true);
                log.info("Seeded 3 default StyleStore Hero Slides into dbo.Hero_Slides.");
            }
        } catch (Exception ex) {
            log.warn("Could not auto-initialize dbo.Hero_Slides: {}", ex.getMessage());
        }
    }
}
