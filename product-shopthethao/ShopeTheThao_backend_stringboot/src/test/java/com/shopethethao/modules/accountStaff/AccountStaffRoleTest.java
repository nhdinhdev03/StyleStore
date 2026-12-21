package com.shopethethao.modules.accountStaff;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import com.shopethethao.dto.UpdateAccountRolesRequest;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.role.RoleDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.UserHistoryService;

@ExtendWith(MockitoExtension.class)
class AccountStaffRoleTest {

    @Mock
    private AccountDAO accountDao;

    @Mock
    private RoleDAO roleDAO;

    @Mock
    private UserHistoryService userHistoryService;

    @InjectMocks
    private AccountStaffAPI accountStaffAPI;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private void authenticateAs(String userId, String... authorities) {
        List<SimpleGrantedAuthority> granted = java.util.Arrays.stream(authorities)
                .map(SimpleGrantedAuthority::new)
                .toList();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(userId, null, granted));
    }

    private Role role(long id, ERole name) {
        Role r = new Role();
        r.setId(id);
        r.setName(name);
        return r;
    }

    private Account account(String id, Role... roles) {
        Account a = new Account();
        a.setId(id);
        a.setFullname("User " + id);
        a.setStatus(1);
        a.setRoles(new HashSet<>(Set.of(roles)));
        return a;
    }

    @Test
    void adminCanPromoteStaffToManagerAndMultiRole() {
        authenticateAs("admin1", "ROLE_ADMIN");
        Role staffRole = role(3L, ERole.STAFF);
        Role managerRole = role(2L, ERole.MANAGER);
        Role sellerRole = role(6L, ERole.SELLER);
        Account target = account("staff1", staffRole);

        when(accountDao.findByIdWithRoles("staff1")).thenReturn(Optional.of(target));
        when(roleDAO.findById(2L)).thenReturn(Optional.of(managerRole));
        when(roleDAO.findById(6L)).thenReturn(Optional.of(sellerRole));
        when(accountDao.saveAndFlush(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdateAccountRolesRequest req = new UpdateAccountRolesRequest();
        req.setRoleIds(List.of(2L, 6L));
        req.setReason("Thăng chức Quản lý kiêm Bán hàng");

        ResponseEntity<?> res = accountStaffAPI.updateAccountRoles("staff1", req, new MockHttpServletRequest());

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertEquals(Set.of(managerRole, sellerRole), target.getRoles());
        verify(accountDao).saveAndFlush(target);
        verify(userHistoryService).logUserAction(
                eq("admin1"),
                eq(UserActionType.UPDATE_ROLE),
                contains("Thăng chức Quản lý kiêm Bán hàng"),
                any(),
                any());
    }

    @Test
    void nonAdminManagerGetsForbidden() {
        authenticateAs("mgr1", "ROLE_MANAGER");
        UpdateAccountRolesRequest req = new UpdateAccountRolesRequest();
        req.setRoleIds(List.of(1L));

        ResponseEntity<?> res = accountStaffAPI.updateAccountRoles("staff1", req, new MockHttpServletRequest());

        assertEquals(HttpStatus.FORBIDDEN, res.getStatusCode());
        verify(accountDao, never()).saveAndFlush(any());
    }

    @Test
    void adminCannotRemoveOwnAdminRole() {
        authenticateAs("admin1", "ROLE_ADMIN");
        Role adminRole = role(1L, ERole.ADMIN);
        Role staffRole = role(3L, ERole.STAFF);
        Account self = account("admin1", adminRole);

        when(accountDao.findByIdWithRoles("admin1")).thenReturn(Optional.of(self));
        when(roleDAO.findById(3L)).thenReturn(Optional.of(staffRole));

        UpdateAccountRolesRequest req = new UpdateAccountRolesRequest();
        req.setRoleIds(List.of(3L));

        ResponseEntity<?> res = accountStaffAPI.updateAccountRoles("admin1", req, new MockHttpServletRequest());

        assertEquals(HttpStatus.BAD_REQUEST, res.getStatusCode());
        assertTrue(self.getRoles().contains(adminRole));
        verify(accountDao, never()).saveAndFlush(any());
    }

    @Test
    void adminCannotDemoteLastActiveAdmin() {
        authenticateAs("admin1", "ROLE_ADMIN");
        Role adminRole = role(1L, ERole.ADMIN);
        Role managerRole = role(2L, ERole.MANAGER);
        Account target = account("admin2", adminRole);

        when(accountDao.findByIdWithRoles("admin2")).thenReturn(Optional.of(target));
        when(roleDAO.findById(2L)).thenReturn(Optional.of(managerRole));
        when(accountDao.countDistinctByRoleNameAndStatus(ERole.ADMIN, 1)).thenReturn(1L);

        UpdateAccountRolesRequest req = new UpdateAccountRolesRequest();
        req.setRoleIds(List.of(2L));

        ResponseEntity<?> res = accountStaffAPI.updateAccountRoles("admin2", req, new MockHttpServletRequest());

        assertEquals(HttpStatus.BAD_REQUEST, res.getStatusCode());
        verify(accountDao, never()).saveAndFlush(any());
    }

    @Test
    void rejectsEmptyRolesAndDeletedAccount() {
        authenticateAs("admin1", "ROLE_ADMIN");
        Account active = account("staff1", role(3L, ERole.STAFF));
        when(accountDao.findByIdWithRoles("staff1")).thenReturn(Optional.of(active));

        UpdateAccountRolesRequest emptyReq = new UpdateAccountRolesRequest();
        emptyReq.setRoleIds(List.of());
        assertEquals(HttpStatus.BAD_REQUEST,
                accountStaffAPI.updateAccountRoles("staff1", emptyReq, new MockHttpServletRequest()).getStatusCode());

        Account deleted = account("staff2", role(3L, ERole.STAFF));
        deleted.setDeletedAt(LocalDateTime.now());
        when(accountDao.findByIdWithRoles("staff2")).thenReturn(Optional.of(deleted));
        UpdateAccountRolesRequest validReq = new UpdateAccountRolesRequest();
        validReq.setRoleIds(List.of(2L));
        assertEquals(HttpStatus.BAD_REQUEST,
                accountStaffAPI.updateAccountRoles("staff2", validReq, new MockHttpServletRequest()).getStatusCode());
    }

    @Test
    void getAllUsersWithRoleAllQueriesDistinctStaffRoles() {
        Account mgr = account("mgr1", role(2L, ERole.MANAGER));
        when(accountDao.countDistinctByRoleNamesAndStatusExcludingRole(
                AccountStaffAPI.STAFF_ROLE_NAMES, 1, ERole.ADMIN)).thenReturn(1L);
        when(accountDao.findDistinctByRoleNamesAndStatusExcludingRole(
                eq(AccountStaffAPI.STAFF_ROLE_NAMES), eq(1), eq(ERole.ADMIN), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(mgr)));

        ResponseEntity<?> res = accountStaffAPI.getAllUsers(
                Optional.of(1), Optional.of(10), "ALL", null, "ALL", "DEFAULT");

        assertEquals(HttpStatus.OK, res.getStatusCode());
        verify(accountDao).findDistinctByRoleNamesAndStatusExcludingRole(
                eq(AccountStaffAPI.STAFF_ROLE_NAMES), eq(1), eq(ERole.ADMIN), any(Pageable.class));
        assertNotNull(res.getBody());
    }
}
