package com.shopethethao.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import com.shopethethao.dto.UserHistoryDTO;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.modules.userHistory.UserHistory;
import com.shopethethao.modules.userHistory.UserHistoryDAO;

@ExtendWith(MockitoExtension.class)
class UserHistoryRoleAccessTest {

    @Mock
    private UserHistoryDAO userHistoryDAO;

    @Mock
    private AccountDAO accountDAO;

    @Mock
    private UserHistorySSEService sseService;

    @InjectMocks
    private UserHistoryService userHistoryService;

    private UserHistory loginRecord;
    private UserHistory productUpdateRecord;

    @BeforeEach
    void setUp() {
        Account acc = new Account();
        acc.setId("admin1");
        acc.setFullname("Admin StyleStore");

        loginRecord = new UserHistory();
        loginRecord.setIdHistory(1L);
        loginRecord.setAccount(acc);
        loginRecord.setActionType(UserActionType.LOGIN);
        loginRecord.setNote("Đăng nhập thành công");
        loginRecord.setHistoryDateTime(LocalDateTime.now());
        loginRecord.setStatus(1);
        loginRecord.setReadStatus(0);

        productUpdateRecord = new UserHistory();
        productUpdateRecord.setIdHistory(2L);
        productUpdateRecord.setAccount(acc);
        productUpdateRecord.setActionType(UserActionType.CREATE_PRODUCT);
        productUpdateRecord.setNote("Thêm sản phẩm mới");
        productUpdateRecord.setHistoryDateTime(LocalDateTime.now());
        productUpdateRecord.setStatus(1);
        productUpdateRecord.setReadStatus(0);
    }

    @Test
    void actionTypes_separateAuthFromSystemOperations() {
        assertTrue(UserActionType.LOGIN.isAuthAction());
        assertTrue(UserActionType.LOGOUT.isAuthAction());
        assertTrue(UserActionType.LOGIN_FAILED.isAuthAction());
        assertTrue(UserActionType.SIGNUP.isAuthAction());

        assertFalse(UserActionType.CREATE_ORDER.isAuthAction());
        assertFalse(UserActionType.UPDATE_PRODUCT.isAuthAction());
        assertFalse(UserActionType.UPDATE_PROFILE.isAuthAction());
        assertFalse(UserActionType.CHANGE_PASSWORD.isAuthAction());
        assertTrue(UserActionType.CREATE_ORDER.isAdminAction());
    }

    @Test
    void getAllHistories_nonAdminOnlyReceivesAuthLogs_adminReceivesAll() {
        when(userHistoryDAO.findByActionTypeInWithAccountOrderByDateDesc(UserActionType.AUTH_ACTION_TYPES))
                .thenReturn(List.of(loginRecord));
        when(userHistoryDAO.findAllWithAccountOrderByDateDesc())
                .thenReturn(List.of(loginRecord, productUpdateRecord));

        List<UserHistoryDTO> nonAdminList = userHistoryService.getAllHistories(false);
        assertEquals(1, nonAdminList.size());
        assertEquals(UserActionType.LOGIN, nonAdminList.get(0).getActionType());
        verify(userHistoryDAO, never()).findAllWithAccountOrderByDateDesc();

        List<UserHistoryDTO> adminList = userHistoryService.getAllHistories(true);
        assertEquals(2, adminList.size());
        verify(userHistoryDAO, times(1)).findAllWithAccountOrderByDateDesc();
    }

    @Test
    void getUnreadCounts_nonAdminHidesSystemAdminCount() {
        when(userHistoryDAO.countByActionTypeInAndReadStatus(UserActionType.AUTH_ACTION_TYPES, 0))
                .thenReturn(3);
        when(userHistoryDAO.countByActionTypeNotInAndReadStatus(UserActionType.AUTH_ACTION_TYPES, 0))
                .thenReturn(7);

        Map<String, Integer> nonAdminCounts = userHistoryService.getUnreadCounts(false);
        assertEquals(3, nonAdminCounts.get("authCount"));
        assertEquals(0, nonAdminCounts.get("adminCount"));
        assertEquals(3, nonAdminCounts.get("totalCount"));

        Map<String, Integer> adminCounts = userHistoryService.getUnreadCounts(true);
        assertEquals(3, adminCounts.get("authCount"));
        assertEquals(7, adminCounts.get("adminCount"));
        assertEquals(10, adminCounts.get("totalCount"));
    }

    @Test
    void detailAndMarkAsRead_blockNonAdminFromSystemRecords() {
        when(userHistoryDAO.findByIdWithAccount(2L)).thenReturn(Optional.of(productUpdateRecord));
        when(userHistoryDAO.findByIdWithAccount(1L)).thenReturn(Optional.of(loginRecord));
        when(userHistoryDAO.findById(2L)).thenReturn(Optional.of(productUpdateRecord));
        when(userHistoryDAO.findById(1L)).thenReturn(Optional.of(loginRecord));

        assertThrows(AccessDeniedException.class, () -> userHistoryService.getHistoryById(2L, false));
        assertThrows(AccessDeniedException.class, () -> userHistoryService.markAsRead(2L, false));
        verify(userHistoryDAO, never()).save(eq(productUpdateRecord));

        assertTrue(userHistoryService.getHistoryById(1L, false).isPresent());
        assertTrue(userHistoryService.markAsRead(1L, false));
        assertEquals(1, loginRecord.getReadStatus());

        assertTrue(userHistoryService.getHistoryById(2L, true).isPresent());
        assertTrue(userHistoryService.markAsRead(2L, true));
        verify(userHistoryDAO, atLeastOnce()).save(any(UserHistory.class));
    }
}
