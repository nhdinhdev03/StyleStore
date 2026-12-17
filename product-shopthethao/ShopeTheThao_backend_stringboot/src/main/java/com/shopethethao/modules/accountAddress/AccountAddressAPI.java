package com.shopethethao.modules.accountAddress;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;

@RestController
@RequestMapping("/api/account-addresses")
public class AccountAddressAPI {

    @Autowired
    private AccountAddressDAO addressDAO;

    @Autowired
    private AccountDAO accountDAO;

    @GetMapping("/me")
    public ResponseEntity<?> getMyAddresses() {
        String userId = currentUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }
        return ResponseEntity.ok(addressDAO.findByAccount_IdOrderByIsDefaultDescIdDesc(userId));
    }

    @Transactional
    @PostMapping("/me")
    public ResponseEntity<?> addMyAddress(@RequestBody AccountAddress req) {
        String userId = currentUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }
        Account account = accountDAO.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản."));

        if (isBlank(req.getRecipientName()) || isBlank(req.getPhone())
                || isBlank(req.getProvince()) || isBlank(req.getWard()) || isBlank(req.getStreet())) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Vui lòng nhập đầy đủ người nhận, SĐT, tỉnh/thành, phường/xã và số nhà."));
        }

        List<AccountAddress> existing = addressDAO.findByAccount_IdOrderByIsDefaultDescIdDesc(userId);
        boolean makeDefault = existing.isEmpty() || Boolean.TRUE.equals(req.getIsDefault());
        if (makeDefault) {
            addressDAO.clearDefaultForAccount(userId);
        }

        AccountAddress addr = new AccountAddress();
        addr.setAccount(account);
        addr.setRecipientName(req.getRecipientName().trim());
        addr.setPhone(req.getPhone().trim());
        addr.setProvince(req.getProvince().trim());
        addr.setWard(req.getWard().trim());
        addr.setStreet(req.getStreet().trim());
        addr.setIsDefault(makeDefault);

        return ResponseEntity.status(HttpStatus.CREATED).body(addressDAO.save(addr));
    }

    @Transactional
    @PutMapping("/me/{id}")
    public ResponseEntity<?> updateMyAddress(@PathVariable Integer id, @RequestBody AccountAddress req) {
        String userId = currentUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }
        AccountAddress addr = addressDAO.findByIdAndAccount_Id(id, userId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy địa chỉ."));

        if (!isBlank(req.getRecipientName())) addr.setRecipientName(req.getRecipientName().trim());
        if (!isBlank(req.getPhone())) addr.setPhone(req.getPhone().trim());
        if (!isBlank(req.getProvince())) addr.setProvince(req.getProvince().trim());
        if (!isBlank(req.getWard())) addr.setWard(req.getWard().trim());
        if (!isBlank(req.getStreet())) addr.setStreet(req.getStreet().trim());

        if (Boolean.TRUE.equals(req.getIsDefault()) && !Boolean.TRUE.equals(addr.getIsDefault())) {
            addressDAO.clearDefaultForAccount(userId);
            addr.setIsDefault(true);
        }

        return ResponseEntity.ok(addressDAO.save(addr));
    }

    @Transactional
    @PutMapping("/me/{id}/default")
    public ResponseEntity<?> setDefaultAddress(@PathVariable Integer id) {
        String userId = currentUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }
        AccountAddress addr = addressDAO.findByIdAndAccount_Id(id, userId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy địa chỉ."));

        addressDAO.clearDefaultForAccount(userId);
        addr = addressDAO.findByIdAndAccount_Id(id, userId).orElse(addr);
        addr.setIsDefault(true);
        return ResponseEntity.ok(addressDAO.save(addr));
    }

    @Transactional
    @DeleteMapping("/me/{id}")
    public ResponseEntity<?> deleteMyAddress(@PathVariable Integer id) {
        String userId = currentUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }
        AccountAddress addr = addressDAO.findByIdAndAccount_Id(id, userId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy địa chỉ."));

        boolean wasDefault = Boolean.TRUE.equals(addr.getIsDefault());
        addressDAO.delete(addr);
        addressDAO.flush();

        if (wasDefault) {
            List<AccountAddress> remaining = addressDAO.findByAccount_IdOrderByIsDefaultDescIdDesc(userId);
            if (!remaining.isEmpty()) {
                AccountAddress next = remaining.get(0);
                next.setIsDefault(true);
                addressDAO.save(next);
            }
        }
        return ResponseEntity.ok(new MessageResponse("Đã xóa địa chỉ."));
    }

    private String currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return null;
        }
        return auth.getName();
    }

    private boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }
}
