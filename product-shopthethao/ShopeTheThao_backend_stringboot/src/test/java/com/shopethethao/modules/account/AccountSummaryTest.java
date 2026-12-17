package com.shopethethao.modules.account;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.verification.VerificationsDAO;

@ExtendWith(MockitoExtension.class)
class AccountSummaryTest {

    @Mock
    private AccountDAO accountDao;

    @Mock
    private VerificationsDAO verificationDAO;

    @InjectMocks
    private AccountAPI accountAPI;

    @Test
    void getAccountSummaryReturnsWholeDatabaseCounts() {
        when(accountDao.countByDeletedAtIsNull()).thenReturn(15L);
        when(accountDao.countByStatus(1)).thenReturn(14L);
        when(accountDao.countByStatus(0)).thenReturn(1L);
        when(accountDao.countByVerifiedTrue()).thenReturn(12L);
        when(accountDao.countByVerifiedFalse()).thenReturn(3L);

        when(accountDao.countDistinctByRoleNameAndStatus(ERole.USER, 1)).thenReturn(10L);
        when(accountDao.countDistinctByRoleNameAndStatus(ERole.USER, 0)).thenReturn(1L);
        when(accountDao.countDistinctByRoleNameAndStatusAndVerified(ERole.USER, 1, true)).thenReturn(8L);

        when(accountDao.countDistinctByRoleNameAndStatus(ERole.STAFF, 1)).thenReturn(3L);
        when(accountDao.countDistinctByRoleNameAndStatus(ERole.STAFF, 0)).thenReturn(0L);
        when(accountDao.countDistinctByRoleNameAndStatusAndVerified(ERole.STAFF, 1, true)).thenReturn(3L);

        when(verificationDAO.count()).thenReturn(5L);
        when(verificationDAO.countByUsedAtIsNotNull()).thenReturn(4L);
        when(verificationDAO.countByUsedAtIsNull()).thenReturn(1L);
        when(verificationDAO.countByUsedAtIsNullAndExpiresAtAfter(any(LocalDateTime.class))).thenReturn(0L);
        when(verificationDAO.countByUsedAtIsNullAndExpiresAtLessThanEqual(any(LocalDateTime.class))).thenReturn(1L);

        ResponseEntity<?> response = accountAPI.getAccountSummary();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertInstanceOf(Map.class, response.getBody());

        @SuppressWarnings("unchecked")
        Map<String, Long> body = (Map<String, Long>) response.getBody();
        assertEquals(15L, body.get("totalAccounts"));
        assertEquals(14L, body.get("activeAccounts"));
        assertEquals(1L, body.get("lockedAccounts"));
        assertEquals(12L, body.get("verifiedAccounts"));
        assertEquals(3L, body.get("unverifiedAccounts"));
        assertEquals(10L, body.get("activeCustomers"));
        assertEquals(1L, body.get("lockedCustomers"));
        assertEquals(8L, body.get("verifiedCustomers"));
        assertEquals(3L, body.get("activeStaff"));
        assertEquals(0L, body.get("lockedStaff"));
        assertEquals(3L, body.get("verifiedStaff"));
        assertEquals(5L, body.get("totalVerifications"));
        assertEquals(4L, body.get("usedVerifications"));
        assertEquals(1L, body.get("pendingVerifications"));
        assertEquals(0L, body.get("activeVerifications"));
        assertEquals(1L, body.get("expiredVerifications"));

        verify(accountDao).countByStatus(0);
        verify(accountDao, never()).findByStatus(eq(0), any());
    }
}
