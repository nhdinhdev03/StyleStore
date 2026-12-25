package com.shopethethao.dto;

import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shopethethao.auth.security.token.SessionRevocationService;
import com.shopethethao.modules.account.AccountDAO;

@Service
public class AccountServiceDTO {

    @Autowired
    private AccountDAO accountDao;

    @Autowired
    private SessionRevocationService sessionRevocationService;

    @Transactional
    public void deleteAccount(String id) {
        deleteAccount(id, null);
    }

    @Transactional
    public void deleteAccount(String id, String deletedBy) {
        accountDao.findById(id).ifPresent(acc -> {
            if (acc.getDeletedAt() == null) {
                Integer currentStatus = acc.getStatus() != null ? acc.getStatus() : 1;
                if (currentStatus != 2) {
                    acc.setPreviousStatus(String.valueOf(currentStatus));
                } else if (acc.getPreviousStatus() == null) {
                    acc.setPreviousStatus("1");
                }
                acc.setStatus(2);
                acc.setDeletedAt(LocalDateTime.now());
                acc.setDeletedBy(deletedBy);
                accountDao.save(acc);
            }
            // Immediately revoke JWTs (token_version++), RefreshTokens, SSE tickets, and live SSE streams
            sessionRevocationService.revokeAllSessions(id);
        });
    }
}
