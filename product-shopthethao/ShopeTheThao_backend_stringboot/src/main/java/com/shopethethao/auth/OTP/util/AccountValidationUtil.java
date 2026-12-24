package com.shopethethao.auth.otp.util;

import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;

import java.util.Optional;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;

public class AccountValidationUtil {

    public static final String ACCOUNT_RESTRICTED_CODE = "ACCOUNT_RESTRICTED";
    public static final String ACCOUNT_RESTRICTED_MESSAGE =
            "Hiện tại tài khoản đang bị hạn chế. Vui lòng liên hệ bộ phận hỗ trợ StyleStore (Hotline: 1900 6868 hoặc Email: support@stylestore.vn) để được kiểm tra và hỗ trợ.";

    public static boolean isAccountRestricted(Account account) {
        return account != null && (account.getDeletedAt() != null
                || (account.getStatus() != null && account.getStatus() == 2));
    }

    public static void validateAccount(Account account, String password, PasswordEncoder encoder) {
        if (isAccountRestricted(account)) {
            throw new AccountLockedException(ACCOUNT_RESTRICTED_MESSAGE, ACCOUNT_RESTRICTED_CODE);
        }

        if (account.getStatus() != null && account.getStatus() == 0) {
            throw new AccountLockedException(
                "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.");
        }

        if (!Boolean.TRUE.equals(account.getVerified())) {
            throw new AccountNotVerifiedException(
                "Tài khoản chưa được xác thực: Vui lòng thực hiện xác thực tài khoản để đăng nhập !.");
        }
        
        if (!account.getHasPassword()) {
            throw new InvalidCredentialsException(
                "Tài khoản này chưa thiết lập mật khẩu. Vui lòng đăng nhập nhanh bằng mã OTP qua email.");
        }

        if (!encoder.matches(password, account.getPassword())) {
            throw new InvalidCredentialsException(
                "Mật khẩu không chính xác. Vui lòng kiểm tra lại.");
        }
    }

    public static Account findAndValidateAccount(String loginValue, AccountDAO accountDAO) {
        if (loginValue == null || loginValue.trim().isEmpty()) {
            throw new IllegalArgumentException("ID hoặc email không được để trống");
        }

        String trimmedValue = loginValue.trim();
        
        // Tìm kiếm theo email trước
        Optional<Account> accountByEmail = accountDAO.findByEmail(trimmedValue);
        if (accountByEmail.isPresent()) {
            return accountByEmail.get();
        }

        // Nếu không tìm thấy bằng email, thử tìm theo ID và số điện thoại
        return accountDAO.findById(trimmedValue)
                .orElseGet(() -> accountDAO.findByPhone(trimmedValue)
                        .orElseThrow(() -> new UsernameNotFoundException(
                                "Không tìm thấy tài khoản với email hoặc ID này: " + trimmedValue)));
    }

    public static Authentication authenticateUser(Account account, String password, AuthenticationManager authenticationManager) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(account.getId(), password));

            if (!(authentication.getPrincipal() instanceof UserDetailsImpl)) {
                throw new RuntimeException("Lỗi hệ thống: Không thể xác thực người dùng");
            }

            return authentication;

        } catch (Exception e) {
            throw new InvalidCredentialsException("Thông tin đăng nhập không chính xác");
        }
    }
}
