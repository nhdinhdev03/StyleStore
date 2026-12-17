package com.shopethethao.dto;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import com.shopethethao.modules.account.AccountDAO;

@Service
public class AccountServiceDTO {

    @Autowired
    private AccountDAO accountDao;

    public void deleteAccount(String id) {
        try {
            accountDao.deleteById(id);
            accountDao.flush();
        } catch (DataIntegrityViolationException ex) {
            // Preserve historical invoices, receipts, and audit logs by marking status = 2 (deleted)
            accountDao.findById(id).ifPresent(acc -> {
                acc.setStatus(2);
                accountDao.save(acc);
            });
        }
    }
}
