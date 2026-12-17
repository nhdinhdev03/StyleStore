package com.shopethethao.auth.security.oauth2google;

public record VerifiedGoogleUser(
        String googleId,
        String email,
        String fullName,
        String avatarUrl,
        boolean emailVerified) {
}
