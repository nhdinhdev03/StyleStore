package com.shopethethao.modules.accountAddress;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.shopethethao.modules.account.Account;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Table(name = "Account_Addresses")
@Getter
@Setter
@EqualsAndHashCode(of = "id")
@ToString(exclude = {"account"})
@NoArgsConstructor
@AllArgsConstructor
public class AccountAddress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id", nullable = false)
    @JsonBackReference("account-addresses")
    private Account account;

    @Column(name = "recipient_name", nullable = false, length = 100)
    private String recipientName;

    @Column(name = "phone", nullable = false, length = 15)
    private String phone;

    @Column(name = "province", nullable = false, length = 100)
    private String province;

    @Column(name = "province_code", length = 20)
    private String provinceCode;

    @Column(name = "ward", nullable = false, length = 100)
    private String ward;

    @Column(name = "ward_code", length = 20)
    private String wardCode;

    @Column(name = "postal_code", length = 20)
    private String postalCode;

    @Column(name = "street", nullable = false, length = 255)
    private String street;

    @Column(name = "is_default", nullable = false)
    private Boolean isDefault = false;

    public static boolean isPlaceholderValue(String value) {
        if (value == null) return true;
        String trimmed = value.trim();
        return trimmed.isEmpty()
                || "chưa cập nhật".equalsIgnoreCase(trimmed)
                || "chua cap nhat".equalsIgnoreCase(trimmed)
                || "việt nam".equalsIgnoreCase(trimmed)
                || "viet nam".equalsIgnoreCase(trimmed);
    }

    @JsonProperty("needsLocationUpdate")
    public boolean isNeedsLocationUpdate() {
        return isPlaceholderValue(province) || isPlaceholderValue(ward);
    }

    public String getFullAddress() {
        StringBuilder sb = new StringBuilder();
        if (street != null && !street.trim().isEmpty()) {
            sb.append(street.trim());
        }
        if (!isPlaceholderValue(ward)) {
            if (sb.length() > 0) sb.append(", ");
            sb.append(ward.trim());
        }
        if (!isPlaceholderValue(province)) {
            if (sb.length() > 0) sb.append(", ");
            sb.append(province.trim());
        }
        return sb.toString();
    }
}
