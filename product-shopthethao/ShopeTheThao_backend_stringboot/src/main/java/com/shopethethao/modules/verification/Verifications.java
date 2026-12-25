package com.shopethethao.modules.verification;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.shopethethao.modules.account.Account;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "Verification")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Verifications {

    public static final String PURPOSE_VERIFY_EMAIL = "VERIFY_EMAIL";
    public static final String PURPOSE_RESET_PASSWORD = "RESET_PASSWORD";
    public static final String PURPOSE_LOGIN_OTP = "LOGIN_OTP";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Long id;

    @Column(name = "account_id", insertable = false, updatable = false)
    private String accountId;

    @Column(name = "purpose", nullable = false, length = 20)
    private String purpose = PURPOSE_VERIFY_EMAIL;

    @JsonIgnore
    @Column(name = "code_hash", nullable = false, length = 32)
    private byte[] codeHash;

    @Column(name = "attempt_count", nullable = false)
    private Integer attemptCount = 0;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(10);

    @Column(name = "used_at")
    private LocalDateTime usedAt;

    @ManyToOne
    @JoinColumn(name = "account_id", nullable = false, foreignKey = @ForeignKey(name = "FK_Verification_User"))
    private Account account;

    @JsonProperty("active")
    public Boolean getActive() {
        return usedAt == null && (expiresAt == null || expiresAt.isAfter(LocalDateTime.now()));
    }
}
