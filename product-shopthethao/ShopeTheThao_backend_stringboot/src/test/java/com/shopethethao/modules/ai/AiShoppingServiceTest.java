package com.shopethethao.modules.ai;

import com.shopethethao.auth.otp.util.EmailUtil;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;

import static org.junit.jupiter.api.Assertions.assertTrue;

class AiShoppingServiceTest {

    @Test
    void storePoliciesBlockInitializesWithCanonicalStoreInfo() throws Exception {
        Field field = AiShoppingService.class.getDeclaredField("STORE_POLICIES_BLOCK");
        field.setAccessible(true);
        String block = (String) field.get(null);

        assertTrue(block.contains("100%."));
        assertTrue(block.contains(EmailUtil.STORE_HOTLINE));
        assertTrue(block.contains(EmailUtil.STORE_HOURS));
        assertTrue(block.contains(EmailUtil.STORE_ADDRESS));
    }
}
