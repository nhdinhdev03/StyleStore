package com.shopethethao.dto;

import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shopethethao.auth.security.token.RefreshTokenService;
import com.shopethethao.auth.security.token.TokenManager;
import com.shopethethao.modules.account.AccountDAO;

@Service
public class AccountServiceDTO {

    @Autowired
    private AccountDAO accountDao;

    @Autowired
    private TokenManager tokenManager;

    @Autowired
    private RefreshTokenService refreshTokenService;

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
            try {
                tokenManager.removeAllTokensForUser(id);
                refreshTokenService.deleteByAccountId(id);
            } catch (Exception ignored) {
                // Keep soft-delete atomic even if in-memory token cleanup throws
            }
        });
    }
}
