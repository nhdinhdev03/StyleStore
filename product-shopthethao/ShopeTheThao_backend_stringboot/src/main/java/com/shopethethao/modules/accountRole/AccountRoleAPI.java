package com.shopethethao.modules.accountRole;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.role.ERole;

@RestController
@RequestMapping("/api/accountRole")
public class AccountRoleAPI {

    @Autowired
    AccountRoleDAO accountRoleDao;

    @GetMapping("/get/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AccountRole>> findAll() {
        List<AccountRole> accountRoles = accountRoleDao.findAll().stream()
                .filter(ar -> ar.getRole() == null || ar.getRole().getName() != ERole.ADMIN)
                .filter(ar -> !isAdminAccount(ar.getAccount()))
                .toList();
        return ResponseEntity.ok(accountRoles);
    }

    private boolean isAdminAccount(Account account) {
        return account != null
                && account.getRoles() != null
                && account.getRoles().stream().anyMatch(r -> r != null && r.getName() == ERole.ADMIN);
    }
}
