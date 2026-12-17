package com.shopethethao.utils;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

class VietnameseSearchUtilTest {

    @Test
    void matchesAccentInsensitiveAndVietnameseD() {
        assertTrue(VietnameseSearchUtil.matchesAny("vo co cao", "Vớ Cổ Cao Adidas Cushioned 3S"));
        assertTrue(VietnameseSearchUtil.matchesAny("VO CO", "Vớ Cổ Cao Adidas Cushioned 3S"));
        assertTrue(VietnameseSearchUtil.matchesAny("vớ cổ", "Vớ Cổ Cao Adidas Cushioned 3S"));
        assertTrue(VietnameseSearchUtil.matchesAny("dong nai", "Công ty TNHH Thể Thao Đồng Nai"));
        assertTrue(VietnameseSearchUtil.matchesAny("DONG NAI", "Công ty TNHH Thể Thao Đồng Nai"));
        assertTrue(VietnameseSearchUtil.matchesAny("dat hang thanh cong", "Đặt hàng thành công"));
        assertFalse(VietnameseSearchUtil.matchesAny("ha noi", "Công ty TNHH Thể Thao Đồng Nai"));
    }

    @Test
    void toPage_slicesSafely() {
        List<String> items = List.of("a", "b", "c", "d", "e");
        Page<String> p0 = VietnameseSearchUtil.toPage(items, PageRequest.of(0, 2));
        assertEquals(List.of("a", "b"), p0.getContent());
        assertEquals(5, p0.getTotalElements());
        assertEquals(3, p0.getTotalPages());

        Page<String> outOfRange = VietnameseSearchUtil.toPage(items, PageRequest.of(5, 2));
        assertTrue(outOfRange.getContent().isEmpty());
        assertEquals(5, outOfRange.getTotalElements());

        Page<String> empty = VietnameseSearchUtil.toPage(List.of(), PageRequest.of(0, 10));
        assertTrue(empty.getContent().isEmpty());
        assertEquals(0, empty.getTotalElements());
    }
}
