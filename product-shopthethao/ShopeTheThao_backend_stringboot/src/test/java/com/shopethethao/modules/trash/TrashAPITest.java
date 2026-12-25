package com.shopethethao.modules.trash;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;
import com.shopethethao.modules.receipt_Products.ReceiptProduct;
import com.shopethethao.modules.stock_receipts.StockReceipt;
import com.shopethethao.modules.stock_receipts.StockReceiptsDAO;
import com.shopethethao.service.UserHistoryService;

@ExtendWith(MockitoExtension.class)
class TrashAPITest {

    @Mock
    private ProductsDAO productsDAO;

    @Mock
    private AccountDAO accountDAO;

    @Mock
    private StockReceiptsDAO stockReceiptsDAO;

    @Mock
    private ProductSizeDAO productSizeDAO;

    @Mock
    private UserHistoryService userHistoryService;

    @InjectMocks
    private TrashAPI trashAPI;

    @BeforeEach
    void setAdminSecurityContext() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "admin1",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void restoreProductRestoresExactPreviousStatus() {
        Product product = new Product();
        product.setId(42);
        product.setName("Áo chạy bộ Pro");
        product.setProductStatus("ARCHIVED");
        product.setPreviousStatus("DRAFT");
        product.setDeletedAt(LocalDateTime.now().minusMinutes(5));
        product.setDeletedBy("admin1");

        when(productsDAO.findById(42)).thenReturn(Optional.of(product));

        ResponseEntity<?> res = trashAPI.restoreItem("PRODUCTS", "42", null);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertEquals("DRAFT", product.getProductStatus());
        assertNull(product.getDeletedAt());
        assertNull(product.getDeletedBy());
        assertNull(product.getPreviousStatus());
        verify(productsDAO).save(product);
    }

    @Test
    void restoreAccountRestoresExactPreviousStatus() {
        Account acc = new Account();
        acc.setId("U9");
        acc.setFullname("Võ Minh Khôi");
        acc.setStatus(2);
        acc.setPreviousStatus("0");
        acc.setDeletedAt(LocalDateTime.now().minusMinutes(2));
        acc.setDeletedBy("admin1");

        when(accountDAO.findById("U9")).thenReturn(Optional.of(acc));

        ResponseEntity<?> res = trashAPI.restoreItem("ACCOUNTS", "U9", null);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertEquals(0, acc.getStatus());
        assertNull(acc.getDeletedAt());
        assertNull(acc.getPreviousStatus());
        verify(accountDAO).save(acc);
    }

    @Test
    void restoreStockReceiptReAddsVariantInventory() {
        ProductSize variant = new ProductSize();
        variant.setId(7);
        variant.setSku("SS-NK-42");
        variant.setQuantity(15);

        ReceiptProduct rp = new ReceiptProduct();
        rp.setVariant(variant);
        rp.setQuantity(20);

        StockReceipt receipt = new StockReceipt();
        receipt.setId(8);
        receipt.setDeletedAt(LocalDateTime.now().minusMinutes(1));
        receipt.setDeletedBy("admin1");
        receipt.setReceiptProducts(List.of(rp));

        when(stockReceiptsDAO.findByIdForUpdate(8)).thenReturn(Optional.of(receipt));
        when(productSizeDAO.findByIdForUpdate(7)).thenReturn(Optional.of(variant));

        ResponseEntity<?> res = trashAPI.restoreItem("STOCK_RECEIPTS", "8", null);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertEquals(35, variant.getQuantity());
        assertNull(receipt.getDeletedAt());
        verify(productSizeDAO).save(variant);
        verify(stockReceiptsDAO).save(receipt);
    }

    @Test
    void nonAdminIsForbiddenFromTrashEndpoints() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "manager1",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_MANAGER"))));

        assertEquals(HttpStatus.FORBIDDEN, trashAPI.listTrash("ALL", "").getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, trashAPI.restoreItem("PRODUCTS", "42", null).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, trashAPI.permanentDeleteItem("PRODUCTS", "42", null).getStatusCode());

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "staff1",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_STAFF"))));

        assertEquals(HttpStatus.FORBIDDEN, trashAPI.listTrash("ALL", "").getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, trashAPI.restoreItem("PRODUCTS", "42", null).getStatusCode());
    }
}
