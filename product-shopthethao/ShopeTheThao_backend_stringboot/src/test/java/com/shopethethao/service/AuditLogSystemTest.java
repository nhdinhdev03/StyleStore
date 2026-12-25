package com.shopethethao.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;

import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.utils.AuditLogBuilder;

@ExtendWith(MockitoExtension.class)
class AuditLogSystemTest {

    @Mock
    private UserHistoryService userHistoryService;

    @InjectMocks
    private AdminLogService adminLogService;

    @Test
    void determineActionTypeHandlesNaturalVietnameseAndFailures() {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("127.0.0.1");
        req.addHeader("User-Agent", "Mozilla/5.0 Chrome/126.0");

        adminLogService.logAdminAction("dinh123321", req, "Thêm thương hiệu mới #5: Nike", "BRAND");
        verify(userHistoryService).logUserActionSafely(
                eq("dinh123321"), eq(UserActionType.CREATE_BRAND),
                eq("Thêm thương hiệu mới #5: Nike"), eq("127.0.0.1"), eq("Mozilla/5.0 Chrome/126.0"), eq(1));

        adminLogService.logAdminAction("dinh123321", req, "ADMIN: dinh123321 đã cập nhật danh mục #2", "CATEGORIE");
        verify(userHistoryService).logUserActionSafely(
                eq("dinh123321"), eq(UserActionType.UPDATE_CATEGORIE),
                eq("ADMIN: dinh123321 đã cập nhật danh mục #2"), eq("127.0.0.1"), eq("Mozilla/5.0 Chrome/126.0"), eq(1));

        adminLogService.logAdminAction("dinh123321", req, "Chuyển nhà cung cấp #9 vào Thùng rác", "SUPPLIER");
        verify(userHistoryService).logUserActionSafely(
                eq("dinh123321"), eq(UserActionType.DELETE_SUPPLIER),
                eq("Chuyển nhà cung cấp #9 vào Thùng rác"), eq("127.0.0.1"), eq("Mozilla/5.0 Chrome/126.0"), eq(1));

        adminLogService.logAdminAction("dinh123321", req, "THÊM THẤT BẠI: Tên thuộc tính trống", "PRODUCTATTRIBUTES");
        verify(userHistoryService).logUserActionSafely(
                eq("dinh123321"), eq(UserActionType.CREATE_PRODUCTATTRIBUTES),
                eq("THÊM THẤT BẠI: Tên thuộc tính trống"), eq("127.0.0.1"), eq("Mozilla/5.0 Chrome/126.0"), eq(0));
    }

    @Test
    void auditLogBuilderFormatsStructuredDiffsWithinColumnLimit() {
        String note = AuditLogBuilder.format(
                "Cập nhật sản phẩm #184: Áo Real Madrid",
                "Sản phẩm",
                "Chỉnh sửa",
                "#184 — Áo Real Madrid",
                List.of(AuditLogBuilder.kv("Giá hiện tại", AuditLogBuilder.formatMoney(new BigDecimal("1500000")))),
                List.of(
                        AuditLogBuilder.diff("Tên sản phẩm", "Áo cũ", "Áo Real Madrid 26/27"),
                        AuditLogBuilder.diff("Mô tả", "A".repeat(300), "B".repeat(300))));

        assertTrue(note.contains("- Trang: Sản phẩm"));
        assertTrue(note.contains("- Thao tác: Chỉnh sửa"));
        assertTrue(note.contains("- Đối tượng: #184 — Áo Real Madrid"));
        assertTrue(note.contains("1.500.000₫"));
        assertTrue(note.contains("+ Tên sản phẩm: 'Áo cũ' -> 'Áo Real Madrid 26/27'"));
        assertTrue(note.length() <= 1000, "Must fit SQL UserHistory.note NVARCHAR(1000)");
    }
}
