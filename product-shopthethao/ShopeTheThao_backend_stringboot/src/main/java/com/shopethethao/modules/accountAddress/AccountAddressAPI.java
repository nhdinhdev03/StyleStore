package com.shopethethao.modules.accountAddress;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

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
import com.shopethethao.modules.locations.VnLocationService;
import com.shopethethao.modules.locations.VnProvince;
import com.shopethethao.modules.locations.VnWard;

@RestController
@RequestMapping("/api/account-addresses")
public class AccountAddressAPI {

    @Autowired
    private AccountAddressDAO addressDAO;

    @Autowired
    private AccountDAO accountDAO;

    @Autowired
    private VnLocationService locationService;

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

        String recipientName = trimOrNull(req.getRecipientName());
        String phone = normalizePhone(req.getPhone());
        String street = trimOrNull(req.getStreet());

        if (isBlank(recipientName) || isBlank(phone) || isBlank(street)) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Vui lòng nhập đầy đủ họ tên người nhận, số điện thoại và địa chỉ cụ thể."));
        }
        if (!phone.matches("^0[0-9]{9,10}$") && !phone.matches("^[0-9+]{9,15}$")) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Số điện thoại không hợp lệ (cần 10–11 chữ số, bắt đầu bằng 0)."));
        }

        ResolvedLocation loc;
        try {
            loc = resolveLocation(req.getProvinceCode(), req.getProvince(), req.getWardCode(), req.getWard(), req.getPostalCode(), true);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(new MessageResponse(ex.getMessage()));
        }

        List<AccountAddress> existing = addressDAO.findByAccount_IdOrderByIsDefaultDescIdDesc(userId);
        boolean makeDefault = existing.isEmpty() || Boolean.TRUE.equals(req.getIsDefault());
        if (makeDefault) {
            addressDAO.clearDefaultForAccount(userId);
        }

        AccountAddress addr = new AccountAddress();
        addr.setAccount(account);
        addr.setRecipientName(truncate(recipientName, 100));
        addr.setPhone(truncate(phone, 15));
        addr.setProvince(truncate(loc.provinceName, 100));
        addr.setProvinceCode(loc.provinceCode);
        addr.setWard(truncate(loc.wardName, 100));
        addr.setWardCode(loc.wardCode);
        addr.setPostalCode(loc.postalCode);
        addr.setStreet(truncate(street, 255));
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

        if (!isBlank(req.getRecipientName())) {
            addr.setRecipientName(truncate(req.getRecipientName().trim(), 100));
        }
        if (!isBlank(req.getPhone())) {
            String phone = normalizePhone(req.getPhone());
            if (!phone.matches("^0[0-9]{9,10}$") && !phone.matches("^[0-9+]{9,15}$")) {
                return ResponseEntity.badRequest()
                        .body(new MessageResponse("Số điện thoại không hợp lệ (cần 10–11 chữ số, bắt đầu bằng 0)."));
            }
            addr.setPhone(truncate(phone, 15));
        }
        if (!isBlank(req.getStreet())) {
            addr.setStreet(truncate(req.getStreet().trim(), 255));
        }

        boolean locationTouched = !isBlank(req.getProvinceCode()) || !isBlank(req.getProvince())
                || !isBlank(req.getWardCode()) || !isBlank(req.getWard());
        if (locationTouched) {
            try {
                ResolvedLocation loc = resolveLocation(
                        !isBlank(req.getProvinceCode()) ? req.getProvinceCode() : addr.getProvinceCode(),
                        !isBlank(req.getProvince()) ? req.getProvince() : addr.getProvince(),
                        req.getWardCode(),
                        !isBlank(req.getWard()) ? req.getWard() : addr.getWard(),
                        req.getPostalCode(),
                        true);
                addr.setProvince(truncate(loc.provinceName, 100));
                addr.setProvinceCode(loc.provinceCode);
                addr.setWard(truncate(loc.wardName, 100));
                addr.setWardCode(loc.wardCode);
                addr.setPostalCode(loc.postalCode);
            } catch (IllegalArgumentException ex) {
                return ResponseEntity.badRequest().body(new MessageResponse(ex.getMessage()));
            }
        }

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

    private ResolvedLocation resolveLocation(
            String provinceCodeInput,
            String provinceNameInput,
            String wardCodeInput,
            String wardNameInput,
            String postalCodeInput,
            boolean requireBoth) {

        Optional<VnProvince> matchedProvince = Optional.empty();
        if (!isBlank(provinceCodeInput)) {
            matchedProvince = locationService.findProvinceByCode(provinceCodeInput.trim());
        }
        if (matchedProvince.isEmpty() && !isBlank(provinceNameInput)) {
            matchedProvince = locationService.findProvinceByCodeOrName(provinceNameInput.trim());
        }

        String finalProvinceName = matchedProvince
                .map(VnProvince::getFullName)
                .orElseGet(() -> trimOrNull(provinceNameInput));
        String finalProvinceCode = matchedProvince.map(VnProvince::getCode).orElse(null);

        if (requireBoth && (isBlank(finalProvinceName) || AccountAddress.isPlaceholderValue(finalProvinceName))) {
            throw new IllegalArgumentException("Vui lòng chọn Tỉnh / Thành phố hợp lệ.");
        }

        Optional<VnWard> matchedWard = Optional.empty();
        if (finalProvinceCode != null) {
            if (!isBlank(wardCodeInput)) {
                matchedWard = locationService.findWardByCodeOrName(finalProvinceCode, wardCodeInput.trim());
                if (matchedWard.isEmpty()) {
                    throw new IllegalArgumentException("Phường / Xã đã chọn không thuộc Tỉnh / Thành phố này.");
                }
            } else if (!isBlank(wardNameInput)) {
                matchedWard = locationService.findWardByCodeOrName(finalProvinceCode, wardNameInput.trim());
            }
        }

        String finalWardName = matchedWard
                .map(VnWard::getFullName)
                .orElseGet(() -> trimOrNull(wardNameInput));
        String finalWardCode = matchedWard.map(VnWard::getCode).orElse(null);
        String finalPostalCode = matchedWard
                .map(VnWard::getPostalCode)
                .orElseGet(() -> trimOrNull(postalCodeInput));

        if (requireBoth && (isBlank(finalWardName) || AccountAddress.isPlaceholderValue(finalWardName))) {
            throw new IllegalArgumentException("Vui lòng chọn Phường / Xã hợp lệ.");
        }

        return new ResolvedLocation(finalProvinceCode, finalProvinceName, finalWardCode, finalWardName, finalPostalCode);
    }

    private record ResolvedLocation(
            String provinceCode,
            String provinceName,
            String wardCode,
            String wardName,
            String postalCode) {}

    private String currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return null;
        }
        return auth.getName();
    }

    private String normalizePhone(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("[\\s\\-().]", "").trim();
    }

    private String trimOrNull(String val) {
        if (val == null) return null;
        String t = val.trim();
        return t.isEmpty() ? null : t;
    }

    private String truncate(String val, int max) {
        if (val == null) return null;
        return val.length() <= max ? val : val.substring(0, max);
    }

    private boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }
}
