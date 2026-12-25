package com.shopethethao.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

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
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.modules.userHistory.UserHistory;
import com.shopethethao.modules.userHistory.UserHistoryDAO;
import com.shopethethao.service.UserHistoryService.ViewerContext;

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

    private UserHistory adminLogin;
    private UserHistory managerLogin;
    private UserHistory manager2Login;
    private UserHistory staffLogin;
    private UserHistory staff2Login;
    private UserHistory customerLogin;
    private UserHistory productUpdateRecord;
    private UserHistory demotedHistoricalAdminLogin;

    private Account makeAccount(String id, String fullname, String email, ERole roleName) {
        Account acc = new Account();
        acc.setId(id);
        acc.setFullname(fullname);
        acc.setEmail(email);
        Role r = new Role();
        r.setName(roleName);
        acc.setRoles(Set.of(r));
        return acc;
    }

    private UserHistory makeHistory(Long id, Account acc, UserActionType type, String note) {
        UserHistory h = new UserHistory();
        h.setIdHistory(id);
        h.setAccount(acc);
        h.setActionType(type);
        h.setNote(note);
        h.setHistoryDateTime(LocalDateTime.now());
        h.setStatus(1);
        h.setReadStatus(0);
        return h;
    }

    @BeforeEach
    void setUp() {
        Account adminAcc = makeAccount("admin1", "Quản trị viên", "admin@stylestore.vn", ERole.ADMIN);
        Account managerAcc = makeAccount("mgr1", "Quản lý 1", "mgr1@stylestore.vn", ERole.MANAGER);
        Account manager2Acc = makeAccount("mgr2", "Quản lý 2", "mgr2@stylestore.vn", ERole.MANAGER);
        Account staffAcc = makeAccount("U6", "Nhân viên 1", "u6@stylestore.vn", ERole.STAFF);
        Account staff2Acc = makeAccount("U7", "Nhân viên 2", "u7@stylestore.vn", ERole.STAFF);
        Account userAcc = makeAccount("cust1", "Khách hàng 1", "cust1@gmail.com", ERole.USER);

        adminLogin = makeHistory(1L, adminAcc, UserActionType.LOGIN,
                "Đăng nhập thành công\nChi tiết:\n- Vai trò: ADMIN");
        managerLogin = makeHistory(2L, managerAcc, UserActionType.LOGIN,
                "Đăng nhập thành công\nChi tiết:\n- Vai trò: MANAGER");
        manager2Login = makeHistory(3L, manager2Acc, UserActionType.LOGIN,
                "Đăng nhập thành công\nChi tiết:\n- Vai trò: MANAGER");
        staffLogin = makeHistory(4L, staffAcc, UserActionType.LOGIN,
                "Đăng nhập thành công\nChi tiết:\n- Vai trò: STAFF");
        staff2Login = makeHistory(5L, staff2Acc, UserActionType.LOGIN,
                "Đăng nhập thành công\nChi tiết:\n- Vai trò: STAFF");
        customerLogin = makeHistory(6L, userAcc, UserActionType.LOGIN,
                "Đăng nhập thành công\nChi tiết:\n- Vai trò: USER");
        productUpdateRecord = makeHistory(7L, adminAcc, UserActionType.CREATE_PRODUCT,
                "Thêm sản phẩm mới");
        demotedHistoricalAdminLogin = makeHistory(8L, staffAcc, UserActionType.LOGIN,
                "Đăng nhập thành công\nChi tiết:\n- Vai trò: ADMIN");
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
    void roleHierarchy_staffCannotSeeHigherRolesPeersOrSystemActions() {
        ViewerContext staffViewer = new ViewerContext("U6", UserHistoryService.ROLE_LEVEL_STAFF);

        assertFalse(userHistoryService.canViewerSee(adminLogin, staffViewer));
        assertFalse(userHistoryService.canViewerSee(managerLogin, staffViewer));
        assertFalse(userHistoryService.canViewerSee(staff2Login, staffViewer));
        assertFalse(userHistoryService.canViewerSee(productUpdateRecord, staffViewer));
        assertFalse(userHistoryService.canViewerSee(demotedHistoricalAdminLogin, staffViewer));

        assertTrue(userHistoryService.canViewerSee(staffLogin, staffViewer));
        assertTrue(userHistoryService.canViewerSee(customerLogin, staffViewer));
    }

    @Test
    void roleHierarchy_managerCannotSeeAdminPeersOrSystemActions() {
        ViewerContext managerViewer = new ViewerContext("mgr1", UserHistoryService.ROLE_LEVEL_MANAGER);

        assertFalse(userHistoryService.canViewerSee(adminLogin, managerViewer));
        assertFalse(userHistoryService.canViewerSee(manager2Login, managerViewer));
        assertFalse(userHistoryService.canViewerSee(productUpdateRecord, managerViewer));
        assertFalse(userHistoryService.canViewerSee(demotedHistoricalAdminLogin, managerViewer));

        assertTrue(userHistoryService.canViewerSee(managerLogin, managerViewer));
        assertTrue(userHistoryService.canViewerSee(staffLogin, managerViewer));
        assertTrue(userHistoryService.canViewerSee(staff2Login, managerViewer));
        assertTrue(userHistoryService.canViewerSee(customerLogin, managerViewer));
    }

    @Test
    void roleHierarchy_adminSeesEverythingIncludingSystemOperations() {
        ViewerContext adminViewer = ViewerContext.admin("admin1");

        assertTrue(userHistoryService.canViewerSee(adminLogin, adminViewer));
        assertTrue(userHistoryService.canViewerSee(managerLogin, adminViewer));
        assertTrue(userHistoryService.canViewerSee(staffLogin, adminViewer));
        assertTrue(userHistoryService.canViewerSee(customerLogin, adminViewer));
        assertTrue(userHistoryService.canViewerSee(productUpdateRecord, adminViewer));
    }

    @Test
    void getAllHistories_filtersByRoleHierarchyAndEnrichesDto() {
        List<UserHistory> allAuth = List.of(adminLogin, managerLogin, staffLogin, staff2Login, customerLogin);
        List<Long> authIds = List.of(1L, 2L, 4L, 5L, 6L);
        List<Long> allIds = List.of(1L, 2L, 4L, 6L, 7L);
        when(userHistoryDAO.findLatestIdsByActionTypeIn(eq(UserActionType.AUTH_ACTION_TYPES), any()))
                .thenReturn(authIds);
        when(userHistoryDAO.findByIdsWithAccountOrderByDateDesc(authIds))
                .thenReturn(allAuth);
        when(userHistoryDAO.findLatestIds(any()))
                .thenReturn(allIds);
        when(userHistoryDAO.findByIdsWithAccountOrderByDateDesc(allIds))
                .thenReturn(List.of(adminLogin, managerLogin, staffLogin, customerLogin, productUpdateRecord));

        ViewerContext staffViewer = new ViewerContext("U6", UserHistoryService.ROLE_LEVEL_STAFF);
        List<UserHistoryDTO> staffList = userHistoryService.getAllHistories(staffViewer);
        assertEquals(2, staffList.size());
        assertTrue(staffList.stream().allMatch(d -> "U6".equals(d.getUserId()) || "cust1".equals(d.getUserId())));
        assertEquals("u6@stylestore.vn", staffList.get(0).getUserEmail());
        assertEquals("STAFF", staffList.get(0).getHighestRole());

        ViewerContext managerViewer = new ViewerContext("mgr1", UserHistoryService.ROLE_LEVEL_MANAGER);
        List<UserHistoryDTO> managerList = userHistoryService.getAllHistories(managerViewer);
        assertEquals(4, managerList.size());
        assertTrue(managerList.stream().noneMatch(d -> "admin1".equals(d.getUserId())));

        ViewerContext adminViewer = ViewerContext.admin("admin1");
        List<UserHistoryDTO> adminList = userHistoryService.getAllHistories(adminViewer);
        assertEquals(5, adminList.size());
    }

    @Test
    void getUnreadCounts_andMarkAllAuthAsRead_areScopedToViewerHierarchy() {
        List<UserHistory> allUnreadAuth = List.of(adminLogin, managerLogin, staffLogin, customerLogin);
        when(userHistoryDAO.findByActionTypeInAndReadStatusWithAccount(UserActionType.AUTH_ACTION_TYPES, 0))
                .thenReturn(allUnreadAuth);
        when(userHistoryDAO.countByActionTypeNotInAndReadStatus(UserActionType.AUTH_ACTION_TYPES, 0))
                .thenReturn(7);

        ViewerContext staffViewer = new ViewerContext("U6", UserHistoryService.ROLE_LEVEL_STAFF);
        Map<String, Integer> staffCounts = userHistoryService.getUnreadCounts(staffViewer);
        assertEquals(2, staffCounts.get("authCount"));
        assertEquals(0, staffCounts.get("adminCount"));
        assertEquals(2, staffCounts.get("totalCount"));

        ViewerContext adminViewer = ViewerContext.admin("admin1");
        Map<String, Integer> adminCounts = userHistoryService.getUnreadCounts(adminViewer);
        assertEquals(4, adminCounts.get("authCount"));
        assertEquals(7, adminCounts.get("adminCount"));
        assertEquals(11, adminCounts.get("totalCount"));

        // Marking all auth read as STAFF must NOT mark ADMIN or MANAGER logins as read
        userHistoryService.markAllAuthAsRead(staffViewer);
        assertEquals(0, adminLogin.getReadStatus());
        assertEquals(0, managerLogin.getReadStatus());
        assertEquals(1, staffLogin.getReadStatus());
        assertEquals(1, customerLogin.getReadStatus());
    }

    @Test
    void detailAndMarkAsRead_blockLowerRolesFromHigherRoleAndSystemRecords() {
        when(userHistoryDAO.findByIdWithAccount(1L)).thenReturn(Optional.of(adminLogin));
        when(userHistoryDAO.findByIdWithAccount(4L)).thenReturn(Optional.of(staffLogin));
        when(userHistoryDAO.findByIdWithAccount(7L)).thenReturn(Optional.of(productUpdateRecord));

        ViewerContext staffViewer = new ViewerContext("U6", UserHistoryService.ROLE_LEVEL_STAFF);
        ViewerContext adminViewer = ViewerContext.admin("admin1");

        assertThrows(AccessDeniedException.class, () -> userHistoryService.getHistoryById(1L, staffViewer));
        assertThrows(AccessDeniedException.class, () -> userHistoryService.markAsRead(1L, staffViewer));
        assertThrows(AccessDeniedException.class, () -> userHistoryService.getHistoryById(7L, staffViewer));
        assertThrows(AccessDeniedException.class, () -> userHistoryService.markAsRead(7L, staffViewer));
        verify(userHistoryDAO, never()).save(eq(adminLogin));
        verify(userHistoryDAO, never()).save(eq(productUpdateRecord));

        assertTrue(userHistoryService.getHistoryById(4L, staffViewer).isPresent());
        assertTrue(userHistoryService.markAsRead(4L, staffViewer));
        assertEquals(1, staffLogin.getReadStatus());

        assertTrue(userHistoryService.getHistoryById(7L, adminViewer).isPresent());
        assertTrue(userHistoryService.markAsRead(7L, adminViewer));
        verify(userHistoryDAO, atLeastOnce()).save(any(UserHistory.class));
    }
}
