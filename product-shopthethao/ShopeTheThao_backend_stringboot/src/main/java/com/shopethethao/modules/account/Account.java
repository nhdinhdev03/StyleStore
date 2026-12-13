package com.shopethethao.modules.account;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.fasterxml.jackson.annotation.JsonProperty;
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
import jakarta.persistence.Table;
import jakarta.persistence.Temporal;
import jakarta.persistence.TemporalType;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;
import java.util.ArrayList;


@Entity
@Table(name = "Accounts")
@Getter
@Setter
@EqualsAndHashCode(of = "id")
@ToString(exclude = {"password", "accountRoles", "comments", "verifications", "roles", "lockReasons", "userHistories"})
@NoArgsConstructor
@AllArgsConstructor
public class Account {

    @Id
    @Column(length = 100, columnDefinition = "NVARCHAR(100)")
    private String id;

    @Column(unique = true, length = 15)
    private String phone;

    @Column(length = 100)
    private String fullname;

    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String address;

    @Column(nullable = false, unique = true, length = 350)
    private String email;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(nullable = false, length = 255)
    private String password;

    @Temporal(TemporalType.DATE)
    private Date birthday;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private Gender gender;

    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String image;

    @Column(nullable = false, columnDefinition = "INT DEFAULT 1")
    private Integer status = 1;

    @Temporal(TemporalType.TIMESTAMP)
    @Column(name = "created_date", nullable = false, columnDefinition = "DATETIME DEFAULT GETDATE()")
    private Date createdDate = new Date();

    @Column(nullable = false, columnDefinition = "BIT DEFAULT 0")
    private Boolean verified = false;

    @Column(nullable = false, columnDefinition = "INT DEFAULT 0")
    private int points = 0;

    @OneToMany(mappedBy = "account", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<AccountRole> accountRoles;

    @JsonIgnore
    @OneToMany(mappedBy = "account", cascade = CascadeType.ALL)
    private List<Comment> comments;

    @OneToMany(mappedBy = "account", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonIgnore
    private List<Verifications> verifications;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "Accounts_Roles", joinColumns = @JoinColumn(name = "account_id"), inverseJoinColumns = @JoinColumn(name = "role_id"))
    private Set<Role> roles = new HashSet<>();

    @OneToMany(mappedBy = "account", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<LockReasons> lockReasons;

    @OneToMany(mappedBy = "account", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<UserHistory> userHistories = new ArrayList<>();

    public Account(String id, String phone, String fullname, String email, String password) {
        this.id = id;
        this.phone = phone;
        this.fullname = fullname;
        this.email = email;
        this.password = password;

    }

}
