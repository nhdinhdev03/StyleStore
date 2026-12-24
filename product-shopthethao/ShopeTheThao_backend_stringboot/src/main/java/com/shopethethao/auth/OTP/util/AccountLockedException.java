package com.shopethethao.auth.otp.util;

public class AccountLockedException extends RuntimeException {
    private final String code;

    public AccountLockedException(String message) {
        this(message, "ACCOUNT_LOCKED");
    }

    public AccountLockedException(String message, String code) {
        super(message);
        this.code = (code != null && !code.isBlank()) ? code : "ACCOUNT_LOCKED";
    }

    public String getCode() {
        return code;
    }
}