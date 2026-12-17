package com.shopethethao.utils;

import java.text.Normalizer;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

public final class VietnameseSearchUtil {

    private static final Pattern COMBINING_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern MULTI_SPACE = Pattern.compile("\\s+");

    private VietnameseSearchUtil() {
    }

    public static String normalize(String input) {
        if (input == null || input.isBlank()) {
            return "";
        }
        String decomposed = Normalizer.normalize(input, Normalizer.Form.NFD);
        String stripped = COMBINING_DIACRITICS.matcher(decomposed).replaceAll("");
        String replaced = stripped.replace('đ', 'd').replace('Đ', 'd');
        return MULTI_SPACE.matcher(replaced.toLowerCase(Locale.ROOT).trim()).replaceAll(" ");
    }

    public static boolean contains(String haystack, String needle) {
        String normalizedNeedle = normalize(needle);
        if (normalizedNeedle.isEmpty()) {
            return true;
        }
        if (haystack == null || haystack.isBlank()) {
            return false;
        }
        return normalize(haystack).contains(normalizedNeedle);
    }

    public static boolean matchesAny(String query, String... fields) {
        String normalizedQuery = normalize(query);
        if (normalizedQuery.isEmpty()) {
            return true;
        }
        if (fields == null || fields.length == 0) {
            return false;
        }
        for (String field : fields) {
            if (field != null && !field.isBlank() && normalize(field).contains(normalizedQuery)) {
                return true;
            }
        }
        return false;
    }

    public static <T> Page<T> toPage(List<T> items, Pageable pageable) {
        if (items == null || items.isEmpty()) {
            return new PageImpl<>(Collections.emptyList(), pageable, 0);
        }
        int start = (int) pageable.getOffset();
        if (start >= items.size()) {
            return new PageImpl<>(Collections.emptyList(), pageable, items.size());
        }
        int end = Math.min(start + pageable.getPageSize(), items.size());
        return new PageImpl<>(items.subList(start, end), pageable, items.size());
    }
}
