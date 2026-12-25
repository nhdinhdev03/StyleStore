package com.shopethethao.auth.payload.password.request;

import lombok.Data;

@Data
public class ForgotPassword {
    private String email;
    private String code;
    private String newPassword;
}
