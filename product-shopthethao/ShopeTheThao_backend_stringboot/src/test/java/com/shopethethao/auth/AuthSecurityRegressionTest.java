package com.shopethethao.auth;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.product_Images.ProductImages;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.role.ERoleConverter;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.size.Size;

class AuthSecurityRegressionTest {

    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

    @Test
    void userDetailsImpl_prefixesRolesAndEnforcesLockAndVerification() {
        Role adminRole = new Role();
        adminRole.setId(1L);
        adminRole.setName(ERole.ADMIN);

        Account lockedAccount = new Account();
        lockedAccount.setId("admin1");
        lockedAccount.setStatus(0);
        lockedAccount.setVerified(false);
        lockedAccount.setRoles(Set.of(adminRole));

        UserDetailsImpl details = UserDetailsImpl.build(lockedAccount);
        assertTrue(details.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority())));
        assertFalse(details.isAccountNonLocked());
        assertFalse(details.isEnabled());
    }

    @Test
    void roleConverter_mapsMixedCaseLegacyRoleNames() {
        ERoleConverter converter = new ERoleConverter();
        assertEquals(ERole.CUSTOMER, converter.convertToEntityAttribute("Customer"));
        assertEquals(ERole.SELLER, converter.convertToEntityAttribute("Seller"));
        assertEquals(ERole.ADMIN, converter.convertToEntityAttribute("ADMIN"));
    }

    @Test
    void productSerialization_supportsBothSizesAndImagesManagedReferences() throws Exception {
        Product product = new Product();
        product.setId(1);
        product.setName("Giay Running");
        product.setPrice(new BigDecimal("1500000"));
        product.setQuantity(10);
        product.setStatus(true);

        Size size = new Size();
        size.setId(1);
        size.setName("42");

        ProductSize ps = new ProductSize();
        ps.setId(1);
        ps.setPrice(new BigDecimal("1500000"));
        ps.setQuantity(10);
        ps.setSize(size);
        ps.setProduct(product);

        ProductImages img = new ProductImages();
        img.setId(1L);
        img.setImageUrl("shoe.jpg");
        img.setProduct(product);

        product.setSizes(List.of(ps));
        product.setImages(List.of(img));

        String json = objectMapper.writeValueAsString(product);
        assertTrue(json.contains("\"sizes\""));
        assertTrue(json.contains("\"images\""));
        assertTrue(json.contains("shoe.jpg"));
    }

    @Test
    void accountSerialization_neverExposesPasswordHash() throws Exception {
        Account acc = new Account();
        acc.setId("u1");
        acc.setFullname("Test User");
        acc.setEmail("u1@test.local");
        acc.setPassword("$2a$10$secretHashValueShouldNeverSerialize");

        String json = objectMapper.writeValueAsString(acc);
        assertFalse(json.contains("secretHashValueShouldNeverSerialize"));
        assertFalse(json.contains("\"password\""));
    }
}
