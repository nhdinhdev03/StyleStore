package com.shopethethao.modules.products.services;

import java.util.List;
import java.util.concurrent.CompletableFuture;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import com.shopethethao.auth.otp.util.EmailUtil;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.role.Role;

@Service
public class ProductEmailService {

    private static final Logger logger = LoggerFactory.getLogger(ProductEmailService.class);
    private static final int BATCH_SIZE = 50;
    private static final int MAX_RETRIES = 3;
    private static final long RETRY_DELAY = 1000L;

    @Autowired
    private AccountDAO accountDAO;

    @Autowired
    private ProductsDAO productsDAO;

    @Autowired
    private EmailUtil emailUtil;

    @Autowired
    private TransactionTemplate transactionTemplate;

    @Value("${app.mail.support-inbox:}")
    private String supportInbox;

    @Async("asyncExecutor")
    public void notifyUsersAboutNewProduct(Product product) {
        try {
            // Render HTML inside a short read-only transaction to avoid LazyInitializationException
            // and release the DB connection before SMTP retries run on worker threads.
            TransactionTemplate readOnlyTx = new TransactionTemplate(transactionTemplate.getTransactionManager());
            readOnlyTx.setReadOnly(true);
            RenderedEmail rendered = readOnlyTx.execute(status -> {
                Product freshProduct = productsDAO.findById(product.getId())
                        .orElseThrow(() -> new RuntimeException("Product not found"));
                String subject = "[StyleStore] Sản phẩm mới ra mắt: "
                        + (freshProduct.getName() != null ? freshProduct.getName() : "");
                String html = emailUtil.createNewProductEmailContent(freshProduct);
                return new RenderedEmail(subject, html);
            });
            if (rendered == null) {
                return;
            }

            if (supportInbox != null && !supportInbox.isBlank()) {
                sendEmailWithRetry(supportInbox.trim(), rendered.subject(), rendered.html());
            }

            int offset = 0;
            while (true) {
                final int batchOffset = offset;
                List<String> recipients = readOnlyTx.execute(status ->
                        accountDAO.findActiveUsersWithVerifiedEmail(batchOffset, BATCH_SIZE).stream()
                                .filter(this::isValidEmailForNotification)
                                .map(Account::getEmail)
                                .toList());
                if (recipients == null || recipients.isEmpty()) {
                    break;
                }

                CompletableFuture<?>[] futures = recipients.stream()
                        .map(email -> CompletableFuture.runAsync(
                                () -> sendEmailWithRetry(email, rendered.subject(), rendered.html())))
                        .toArray(CompletableFuture[]::new);

                CompletableFuture.allOf(futures).join();

                offset += BATCH_SIZE;
                Thread.sleep(100);
            }

            logger.info("Completed sending notifications for new product ID: {}", product.getId());
        } catch (Exception e) {
            logger.error("Error in notifyUsersAboutNewProduct: {}", e.getMessage());
        }
    }

    private void sendEmailWithRetry(String email, String subject, String htmlContent) {
        int attempts = 0;
        while (attempts < MAX_RETRIES) {
            try {
                emailUtil.sendRenderedNewProductEmail(email, subject, htmlContent);
                logger.debug("Successfully sent product notification to: {}", email);
                return;
            } catch (Exception e) {
                attempts++;
                if (attempts == MAX_RETRIES) {
                    logger.error("Failed to send email to {} after {} attempts: {}",
                            email, MAX_RETRIES, e.getMessage());
                } else {
                    logger.warn("Retry {} for sending email to {}", attempts, email);
                    try {
                        Thread.sleep(RETRY_DELAY * attempts);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            }
        }
    }

    private boolean isValidEmailForNotification(Account user) {
        return user != null
                && user.getEmail() != null
                && !user.getEmail().isEmpty()
                && Boolean.TRUE.equals(user.getVerified())
                && Integer.valueOf(1).equals(user.getStatus())
                && !isAdminAccount(user);
    }

    private boolean isAdminAccount(Account user) {
        return user.getRoles().stream()
                .map(Role::getName)
                .anyMatch(roleName -> roleName == ERole.ADMIN || roleName == ERole.STAFF);
    }

    private record RenderedEmail(String subject, String html) {
    }
}
