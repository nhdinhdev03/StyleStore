package com.shopethethao.modules.account;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.shopethethao.modules.accountAddress.AccountAddress;
import com.shopethethao.modules.accountRole.AccountRole;
import com.shopethethao.modules.comments.Comment;
import com.shopethethao.modules.lock_reasons.LockReasons;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.userHistory.UserHistory;
import com.shopethethao.modules.verification.Verifications;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Temporal;
import jakarta.persistence.TemporalType;
import jakarta.persistence.Transient;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Table(name = "Accounts")
@Getter
@Setter
@EqualsAndHashCode(of = "id")
@ToString(exclude = {"password", "addresses", "accountRoles", "comments", "verifications", "roles", "lockReasons", "userHistories"})
@NoArgsConstructor
@AllArgsConstructor
public class Account {

    @Id
    @Column(length = 100, columnDefinition = "NVARCHAR(100)")
    private String id;

    @Column(length = 15)
    private String phone;

    @Column(length = 100)
    private String fullname;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    public static final String OTP_ONLY_PASSWORD_PREFIX = "OTP_ONLY:";
    public static final String OAUTH_ONLY_PASSWORD_PREFIX = "OAUTH_ONLY:";

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(name = "password_hash", nullable = false, length = 255)
    private String password;

    @JsonProperty("hasPassword")
    public boolean getHasPassword() {
        return password != null
                && !password.isBlank()
                && !password.startsWith(OTP_ONLY_PASSWORD_PREFIX)
                && !password.startsWith(OAUTH_ONLY_PASSWORD_PREFIX);
    }

    @Temporal(TemporalType.DATE)
    private Date birthday;

    @Enumerated(EnumType.STRING)
    @Column(length = 1)
    private Gender gender;

    @Column(name = "image_url", length = 1000)
    private String image;

    @Column(nullable = false)
    private Integer status = 1;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @Column(name = "deleted_by", length = 100)
    private String deletedBy;

    @Column(name = "previous_status", length = 30)
    private String previousStatus;

    @Column(name = "google_id", length = 255)
    private String googleId;

    @Column(name = "auth_provider", nullable = false, length = 30)
    private String authProvider = "LOCAL";

    @Column(name = "last_login")
    private LocalDateTime lastLogin;

    @Temporal(TemporalType.TIMESTAMP)
    @Column(name = "created_at", nullable = false)
    private Date createdDate = new Date();

    @Temporal(TemporalType.TIMESTAMP)
    @Column(name = "updated_at", nullable = false)
    private Date updatedDate = new Date();

    @Column(nullable = false)
    private Boolean verified = false;

    @Column(nullable = false)
    private int points = 0;

    @JsonIgnore
    @Column(name = "token_version", nullable = false)
    private Integer tokenVersion = 0;

    @OneToMany(mappedBy = "account", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JsonManagedReference("account-addresses")
    private List<AccountAddress> addresses = new ArrayList<>();

    @Transient
    private String transientAddress;

    @OneToMany(mappedBy = "account", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<AccountRole> accountRoles;

    @JsonIgnore
    @OneToMany(mappedBy = "account")
    private List<Comment> comments;

    @OneToMany(mappedBy = "account", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonIgnore
    private List<Verifications> verifications;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "Accounts_Roles",
            joinColumns = @JoinColumn(name = "account_id"),
            inverseJoinColumns = @JoinColumn(name = "role_id"))
    private Set<Role> roles = new HashSet<>();

    @OneToMany(mappedBy = "account")
    @JsonManagedReference
    private List<LockReasons> lockReasons;

    @OneToMany(mappedBy = "account")
    @JsonIgnore
    private List<UserHistory> userHistories = new ArrayList<>();

    public Account(String id, String phone, String fullname, String email, String password) {
        this.id = id;
        this.phone = phone;
        this.fullname = fullname;
        this.email = email;
        this.password = password;
    }

    @PrePersist
    protected void onCreate() {
        Date now = new Date();
        if (createdDate == null) createdDate = now;
        updatedDate = now;
        syncAddressToDefaultEntity();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedDate = new Date();
        syncAddressToDefaultEntity();
    }

    @JsonProperty("address")
    public String getAddress() {
        if (transientAddress != null) {
            return transientAddress;
        }
        if (addresses != null && !addresses.isEmpty()) {
            AccountAddress def = addresses.stream()
                    .filter(a -> Boolean.TRUE.equals(a.getIsDefault()))
                    .findFirst()
                    .orElse(addresses.get(0));
            return def.getFullAddress();
        }
        return null;
    }

    @JsonProperty("address")
    public void setAddress(String rawAddress) {
        this.transientAddress = rawAddress;
        syncAddressToDefaultEntity();
    }

    public void syncAddressToDefaultEntity() {
        if (transientAddress == null || transientAddress.trim().isEmpty()) {
            return;
        }
        String trimmed = transientAddress.trim();
        if (addresses == null) {
            addresses = new ArrayList<>();
        }
        AccountAddress target = addresses.stream()
                .filter(a -> Boolean.TRUE.equals(a.getIsDefault()))
                .findFirst()
                .orElse(addresses.isEmpty() ? null : addresses.get(0));

        // If target already has this exact formatted address, keep its structured codes intact
        if (target != null && trimmed.equalsIgnoreCase(target.getFullAddress())) {
            return;
        }

        String[] rawParts = trimmed.split(",");
        List<String> cleanParts = new ArrayList<>();
        for (String p : rawParts) {
            String t = p.trim();
            if (!t.isEmpty() && !AccountAddress.isPlaceholderValue(t)) {
                cleanParts.add(t);
            }
        }
        if (cleanParts.isEmpty()) {
            return;
        }

        String street;
        String ward;
        String province;
        if (cleanParts.size() >= 3) {
            province = cleanParts.get(cleanParts.size() - 1);
            ward = cleanParts.get(cleanParts.size() - 2);
            street = String.join(", ", cleanParts.subList(0, cleanParts.size() - 2));
        } else if (cleanParts.size() == 2) {
            street = cleanParts.get(0);
            ward = "Chưa cập nhật";
            province = cleanParts.get(1);
        } else {
            street = cleanParts.get(0);
            ward = "Chưa cập nhật";
            province = "Việt Nam";
        }

        if (target == null) {
            target = new AccountAddress();
            target.setAccount(this);
            target.setIsDefault(true);
            addresses.add(target);
        }
        target.setRecipientName(fullname != null && !fullname.trim().isEmpty() ? fullname.trim() : (id != null ? id : "Khách hàng"));
        target.setPhone(phone != null && !phone.trim().isEmpty() ? phone.trim() : "0900000000");
        target.setStreet(street.length() > 255 ? street.substring(0, 255) : street);
        target.setWard(ward.length() > 100 ? ward.substring(0, 100) : ward);
        target.setProvince(province.length() > 100 ? province.substring(0, 100) : province);
    }
}
