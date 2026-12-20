package com.shopethethao.modules.accountRole;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.modules.role.ERole;

@RestController
@RequestMapping("/api/accountRole")
public class AccountRoleAPI {

    @Autowired
    AccountRoleDAO accountRoleDao;

    @GetMapping("/get/all")
    public ResponseEntity<List<AccountRole>> findAll() {
        List<AccountRole> accountRoles = accountRoleDao.findAll().stream()
                .filter(ar -> ar.getRole() == null || ar.getRole().getName() != ERole.ADMIN)
                .toList();
        return ResponseEntity.ok(accountRoles);
    }

}
