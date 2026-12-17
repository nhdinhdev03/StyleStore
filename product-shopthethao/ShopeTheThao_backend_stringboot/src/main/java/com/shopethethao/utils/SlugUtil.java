package com.shopethethao.utils;

import java.text.Normalizer;
import java.util.Locale;

public final class SlugUtil {

    private SlugUtil() {
    }

    public static String toSlug(String input) {
        if (input == null || input.trim().isEmpty()) {
            return "item";
        }
        String normalized = input.trim()
                .replace('đ', 'd')
                .replace('Đ', 'D');
        normalized = Normalizer.normalize(normalized, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        String slug = normalized.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return slug.isEmpty() ? "item" : (slug.length() > 240 ? slug.substring(0, 240) : slug);
    }

    public static String buildVariantSku(Integer productId, String productSlug, String sizeName, String colorName) {
        String prodPart = (productId != null ? String.valueOf(productId) : toSlug(productSlug).toUpperCase(Locale.ROOT));
        if (prodPart.length() > 16) {
            prodPart = prodPart.substring(0, 16);
        }
        String sizePart = toSlug(sizeName != null ? sizeName : "STD").toUpperCase(Locale.ROOT);
        String colorPart = colorName != null && !colorName.trim().isEmpty()
                ? "-" + toSlug(colorName).toUpperCase(Locale.ROOT)
                : "";
        String candidate = ("SS-" + prodPart + "-" + sizePart + colorPart);
        return candidate.length() <= 64 ? candidate : candidate.substring(0, 64);
    }
}
