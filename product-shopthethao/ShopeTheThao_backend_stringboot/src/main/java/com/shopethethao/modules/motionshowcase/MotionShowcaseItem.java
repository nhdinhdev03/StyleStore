package com.shopethethao.modules.motionshowcase;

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
@Table(name = "Motion_Showcase_Items")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MotionShowcaseItem {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "product_id", nullable = false)
    private Integer productId;

    @Column(name = "tab_group", nullable = false, length = 20)
    private String tabGroup = "ALL"; // ALL | RUNNING | APPAREL | DEALS

    @Column(name = "custom_tag", length = 40)
    private String customTag;

    @Column(name = "custom_title", length = 120)
    private String customTitle;

    @Column(name = "aura_theme", nullable = false, length = 20)
    private String auraTheme = "AUTO"; // AUTO | AMBER | CRIMSON | SLATE

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 1;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        if (createdAt == null) createdAt = now;
        updatedAt = now;
        if (tabGroup == null || tabGroup.isBlank()) tabGroup = "ALL";
        if (auraTheme == null || auraTheme.isBlank()) auraTheme = "AUTO";
        if (sortOrder == null) sortOrder = 1;
        if (isActive == null) isActive = true;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now(VN_ZONE);
    }
}
