package com.shopethethao.modules.heroslides;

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
@Table(name = "Hero_Slides")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class HeroSlide {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "eyebrow", length = 120)
    private String eyebrow;

    @Column(name = "headline", nullable = false, length = 200)
    private String headline = "";

    @Column(name = "accent_line", length = 200)
    private String accentLine;

    @Column(name = "subtitle", length = 500)
    private String subtitle;

    @Column(name = "image_url", nullable = false, length = 500)
    private String imageUrl = "";

    @Column(name = "mobile_image_url", length = 500)
    private String mobileImageUrl;

    @Column(name = "image_alt", length = 220)
    private String imageAlt;

    @Column(name = "focal_point", nullable = false, length = 20)
    private String focalPoint = "CENTER";

    @Column(name = "text_align", nullable = false, length = 12)
    private String textAlign = "LEFT";

    @Column(name = "overlay_style", nullable = false, length = 20)
    private String overlayStyle = "DARK_GRADIENT";

    @Column(name = "overlay_opacity", nullable = false)
    private Integer overlayOpacity = 72;

    @Column(name = "accent_color", nullable = false, length = 20)
    private String accentColor = "#E12D39";

    @Column(name = "text_theme", nullable = false, length = 10)
    private String textTheme = "LIGHT";

    @Column(name = "primary_cta_label", length = 80)
    private String primaryCtaLabel;

    @Column(name = "primary_cta_url", length = 300)
    private String primaryCtaUrl;

    @Column(name = "secondary_cta_label", length = 80)
    private String secondaryCtaLabel;

    @Column(name = "secondary_cta_url", length = 300)
    private String secondaryCtaUrl;

    @Column(name = "show_spotlight", nullable = false)
    private Boolean showSpotlight = true;

    @Column(name = "spotlight_product_id")
    private Integer spotlightProductId;

    @Column(name = "transition_effect", nullable = false, length = 20)
    private String transitionEffect = "KEN_BURNS";

    @Column(name = "autoplay_duration_ms", nullable = false)
    private Integer autoplayDurationMs = 6500;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 1;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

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
        if (focalPoint == null) focalPoint = "CENTER";
        if (textAlign == null) textAlign = "LEFT";
        if (overlayStyle == null) overlayStyle = "DARK_GRADIENT";
        if (overlayOpacity == null) overlayOpacity = 72;
        if (accentColor == null) accentColor = "#E12D39";
        if (textTheme == null) textTheme = "LIGHT";
        if (showSpotlight == null) showSpotlight = true;
        if (transitionEffect == null) transitionEffect = "KEN_BURNS";
        if (autoplayDurationMs == null) autoplayDurationMs = 6500;
        if (sortOrder == null) sortOrder = 1;
        if (isActive == null) isActive = true;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now(VN_ZONE);
    }
}
