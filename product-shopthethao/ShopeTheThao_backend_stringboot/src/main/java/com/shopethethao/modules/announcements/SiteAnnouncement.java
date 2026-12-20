package com.shopethethao.modules.announcements;

import java.time.LocalDateTime;
import java.time.ZoneId;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "Site_Announcements")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SiteAnnouncement {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "display_type", nullable = false, length = 20)
    private String displayType = "POPUP";

    @Column(name = "render_mode", nullable = false, length = 20)
    private String renderMode = "TEMPLATE";

    @Column(name = "theme_preset", nullable = false, length = 40)
    private String themePreset = "TET";

    @Column(name = "badge_text", length = 100)
    private String badgeText;

    @Column(name = "title", nullable = false, length = 200)
    private String title = "";

    @Column(name = "subtitle", length = 260)
    private String subtitle;

    @Column(name = "message", columnDefinition = "NVARCHAR(MAX)")
    private String message;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "cta_label", length = 80)
    private String ctaLabel;

    @Column(name = "cta_url", length = 300)
    private String ctaUrl;

    @Column(name = "effect_type", nullable = false, length = 30)
    private String effectType = "BLOSSOM";

    @Column(name = "custom_html", columnDefinition = "NVARCHAR(MAX)")
    private String customHtml;

    @Column(name = "custom_css", columnDefinition = "NVARCHAR(MAX)")
    private String customCss;

    @Column(name = "custom_js", columnDefinition = "NVARCHAR(MAX)")
    private String customJs;

    @Column(name = "popup_size", nullable = false, length = 20)
    private String popupSize = "LARGE";

    @Column(name = "ticker_bg_color", length = 30)
    private String tickerBgColor;

    @Column(name = "ticker_text_color", length = 30)
    private String tickerTextColor;

    @Column(name = "ticker_accent_color", length = 30)
    private String tickerAccentColor;

    @Column(name = "ticker_animation", nullable = false, length = 20)
    private String tickerAnimation = "FADE";

    @Column(name = "ticker_speed_ms", nullable = false)
    private Integer tickerSpeedMs = 4500;

    @Column(name = "display_scope", nullable = false, length = 30)
    private String displayScope = "HOME_ONLY";

    @Column(name = "display_frequency", nullable = false, length = 30)
    private String displayFrequency = "ONCE_PER_SESSION";

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = false;

    @Column(name = "priority", nullable = false)
    private Integer priority = 10;

    @Column(name = "starts_at")
    private LocalDateTime startsAt;

    @Column(name = "ends_at")
    private LocalDateTime endsAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        if (createdAt == null) createdAt = now;
        updatedAt = now;
        if (displayType == null) displayType = "POPUP";
        if (renderMode == null) renderMode = "TEMPLATE";
        if (themePreset == null) themePreset = "TET";
        if (title == null) title = "";
        if (effectType == null) effectType = "NONE";
        if (popupSize == null) popupSize = "LARGE";
        if (tickerAnimation == null) tickerAnimation = "FADE";
        if (tickerSpeedMs == null) tickerSpeedMs = 4500;
        if (displayScope == null) displayScope = "HOME_ONLY";
        if (displayFrequency == null) displayFrequency = "ONCE_PER_SESSION";
        if (isActive == null) isActive = false;
        if (priority == null) priority = 10;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now(VN_ZONE);
    }

    public boolean isCurrentlyActive(LocalDateTime now) {
        if (!Boolean.TRUE.equals(isActive)) {
            return false;
        }
        LocalDateTime check = now != null ? now : LocalDateTime.now(VN_ZONE);
        if (startsAt != null && check.isBefore(startsAt)) {
            return false;
        }
        if (endsAt != null && !check.isBefore(endsAt)) {
            return false;
        }
        return true;
    }
}
