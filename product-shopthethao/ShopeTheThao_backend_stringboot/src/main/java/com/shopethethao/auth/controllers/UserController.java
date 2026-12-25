package com.shopethethao.auth.controllers;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;

@RequestMapping("/users")
@RestController
public class UserController {

    private static final Logger logger = LoggerFactory.getLogger(UserController.class);

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> authenticatedUser() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()
                    || !(authentication.getPrincipal() instanceof UserDetailsImpl userDetails)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new MessageResponse("Người dùng chưa được xác thực."));
            }

            List<String> roles = userDetails.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .map(r -> r.replaceFirst("^ROLE_", ""))
                    .collect(Collectors.toList());

            Map<String, Object> profile = new LinkedHashMap<>();
            profile.put("id", userDetails.getId());
            profile.put("fullname", userDetails.getFullname());
            profile.put("email", userDetails.getEmail());
            profile.put("phone", userDetails.getPhone());
            profile.put("image", userDetails.getImage());
            profile.put("address", userDetails.getAddress());
            profile.put("birthday", userDetails.getBirthday());
            profile.put("gender", userDetails.getGender());
            profile.put("roles", roles);
            return ResponseEntity.ok(profile);
        } catch (Exception e) {
            logger.error("Error in /users/me endpoint", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể tải thông tin tài khoản lúc này."));
        }
    }
}
