package com.shopethethao.auth.otp.util;

import java.io.UnsupportedEncodingException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import com.shopethethao.dto.DetailedInvoicesDTO;
import com.shopethethao.dto.InvoiceAllDTO;
import com.shopethethao.modules.products.Product;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;

@Component
public class EmailUtil {

  private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
  private static final DateTimeFormatter DATE_TIME_FMT = DateTimeFormatter.ofPattern("HH:mm - dd/MM/yyyy");
  private static final int OTP_EXPIRY_MINUTES = 10;

  public static final String STORE_HOTLINE = "1900 6868";
  public static final String STORE_HOURS = "08:00–21:00";
  public static final String STORE_ADDRESS = "128 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh";

  public enum OtpEmailType {
    REGISTER(
        "ĐĂNG KÝ TÀI KHOẢN",
        "[StyleStore] Mã xác thực đăng ký tài khoản",
        "Hoàn tất đăng ký tài khoản StyleStore",
        "Xác thực email & kích hoạt tài khoản mới",
        "Cảm ơn bạn đã lựa chọn StyleStore. Vui lòng nhập mã xác thực 6 chữ số bên dưới để hoàn tất đăng ký và truy cập ngay vào cửa hàng."),
    LOGIN(
        "ĐĂNG NHẬP NHANH OTP",
        "[StyleStore] Mã đăng nhập nhanh StyleStore",
        "Xác nhận đăng nhập tài khoản",
        "Đăng nhập nhanh không cần mật khẩu qua Email OTP",
        "Chúng tôi nhận được yêu cầu đăng nhập nhanh vào tài khoản StyleStore gắn với địa chỉ email này. Vui lòng nhập mã xác thực bên dưới để tiếp tục."),
    RESET_PASSWORD(
        "KHÔI PHỤC MẬT KHẨU",
        "[StyleStore] Yêu cầu đặt lại mật khẩu tài khoản",
        "Yêu cầu đặt lại mật khẩu",
        "Xác thực khôi phục & đặt lại mật khẩu",
        "Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản StyleStore của bạn. Vui lòng sử dụng mã OTP bên dưới để thiết lập mật khẩu mới."),
    VERIFY(
        "XÁC THỰC TÀI KHOẢN",
        "[StyleStore] Mã xác thực bảo mật tài khoản",
        "Mã xác thực OTP mới của bạn",
        "Xác thực bảo mật tài khoản StyleStore",
        "Dưới đây là mã xác thực OTP mới được cấp cho tài khoản StyleStore của bạn. Vui lòng nhập mã này trên trang xác thực.");

    private final String badge;
    private final String subjectPattern;
    private final String heading;
    private final String purposeLabel;
    private final String description;

    OtpEmailType(String badge, String subjectPattern, String heading, String purposeLabel, String description) {
      this.badge = badge;
      this.subjectPattern = subjectPattern;
      this.heading = heading;
      this.purposeLabel = purposeLabel;
      this.description = description;
    }

    public String getBadge() {
      return badge;
    }

    public String formatSubject(String otp) {
      // Never embed plaintext OTP codes inside email subject headers
      return subjectPattern;
    }

    public String getHeading() {
      return heading;
    }

    public String getPurposeLabel() {
      return purposeLabel;
    }

    public String getDescription() {
      return description;
    }
  }

  private final JavaMailSender javaMailSender;

  @Value("${spring.mail.username:}")
  private String senderEmail;

  @Value("${app.frontend.url:http://localhost:3000}")
  private String frontendUrl;

  public EmailUtil(JavaMailSender javaMailSender) {
    this.javaMailSender = javaMailSender;
  }

  private void applyBrandSender(MimeMessageHelper helper) throws MessagingException {
    if (senderEmail != null && !senderEmail.isBlank()) {
      try {
        helper.setFrom(new InternetAddress(senderEmail, "StyleStore Vietnam", "UTF-8"));
      } catch (UnsupportedEncodingException e) {
        helper.setFrom(senderEmail);
      }
    }
  }

  private String getSupportEmail() {
    return (senderEmail != null && !senderEmail.isBlank()) ? senderEmail : "cskh@stylestore.vn";
  }

  private String getFrontendBaseUrl() {
    if (frontendUrl == null || frontendUrl.isBlank()) {
      return "http://localhost:3000";
    }
    return frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
  }

  private static String escapeHtml(String input) {
    if (input == null) {
      return "";
    }
    return input
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\"", "&quot;")
        .replace("'", "&#39;");
  }

  // Phương thức chung để gửi email HTML với tên hiển thị thương hiệu StyleStore Vietnam
  public void sendEmail(String to, String subject, String htmlContent) throws MessagingException {
    MimeMessage mimeMessage = javaMailSender.createMimeMessage();
    MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
    applyBrandSender(helper);
    helper.setTo(to);
    helper.setSubject(subject);
    helper.setText(htmlContent, true);

    javaMailSender.send(mimeMessage);
  }

  // Tương thích ngược với các lời gọi 2 tham số
  public void sendOtpEmail(String to, String otp) throws MessagingException {
    sendOtpEmail(to, otp, OtpEmailType.VERIFY);
  }

  // Gửi email OTP phân loại rõ mục đích (Đăng ký / Đăng nhập / Đặt lại mật khẩu / Xác thực)
  public void sendOtpEmail(String to, String otp, OtpEmailType type) throws MessagingException {
    OtpEmailType safeType = type != null ? type : OtpEmailType.VERIFY;
    String subject = safeType.formatSubject(otp);
    String htmlContent = createOtpEmailHtml(to, otp, safeType);
    sendEmail(to, subject, htmlContent);
  }

  // Phương thức gửi email góp ý từ khách hàng
  public void sendFeedbackEmail(String fromEmail, String feedbackMessage) throws MessagingException {
    String adminEmail = getSupportEmail();
    String[] parsed = parseFeedbackTopic(feedbackMessage);
    String topic = parsed[0];
    String subject = (topic != null && !topic.isBlank())
        ? String.format("[StyleStore · %s] Góp ý mới từ %s", topic, fromEmail)
        : "[StyleStore] Góp ý mới từ khách hàng: " + fromEmail;
    String htmlContent = createFeedbackHtmlContent(fromEmail, feedbackMessage);

    MimeMessage mimeMessage = javaMailSender.createMimeMessage();
    MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
    applyBrandSender(helper);
    helper.setTo(adminEmail);
    helper.setSubject(subject);
    helper.setText(htmlContent, true);
    helper.setReplyTo(fromEmail);

    javaMailSender.send(mimeMessage);
  }

  private static String[] parseFeedbackTopic(String feedbackMessage) {
    String clean = feedbackMessage != null ? feedbackMessage.trim() : "";
    if (clean.startsWith("[")) {
      int closeIdx = clean.indexOf(']');
      if (closeIdx > 1 && closeIdx <= 60) {
        String topic = clean.substring(1, closeIdx).replaceAll("[\\r\\n]+", " ").trim();
        String body = clean.substring(closeIdx + 1).trim();
        if (!topic.isEmpty() && !body.isEmpty()) {
          return new String[] { topic, body };
        }
      }
    }
    return new String[] { null, clean };
  }

  // Phương thức gửi email phản hồi góp ý
  public void sendFeedbackResponseEmail(String email, String originalMessage, String response)
      throws MessagingException {
    String subject = "[StyleStore] Phản hồi góp ý của quý khách";
    String safeOriginal = escapeHtml(originalMessage).replace("\n", "<br/>");
    String safeResponse = escapeHtml(response).replace("\n", "<br/>");
    String bodyHtml = """
        <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#1F1F1F;">Kính gửi quý khách,</p>
        <p style="margin:0 0 20px 0;font-size:14px;line-height:1.65;color:#4B5563;">
          Cảm ơn quý khách đã gửi góp ý cho <strong>StyleStore Vietnam</strong>. Đội ngũ Chăm sóc Khách hàng xin phản hồi như sau:
        </p>
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#F7F6F3;border:1px solid #E4E2DC;border-radius:8px;margin-bottom:16px;">
          <tr>
            <td style="padding:16px 18px;">
              <p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6B7280;">Nội dung góp ý của bạn</p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#374151;">%s</p>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid #E4E2DC;border-left:4px solid #B83B23;border-radius:8px;margin-bottom:20px;">
          <tr>
            <td style="padding:16px 18px;">
              <p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#B83B23;">Phản hồi từ StyleStore</p>
              <p style="margin:0;font-size:14px;line-height:1.65;color:#111111;">%s</p>
            </td>
          </tr>
        </table>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#6B7280;">
          Nếu quý khách cần hỗ trợ thêm, vui lòng phản hồi trực tiếp email này hoặc liên hệ hotline <strong>1900 6868</strong>.
        </p>
        """.formatted(safeOriginal, safeResponse);

    String html = wrapBrandEmailLayout(
        "PHẢN HỒI HỖ TRỢ KHÁCH HÀNG",
        "Phản hồi góp ý từ StyleStore Vietnam",
        "Đội ngũ StyleStore đã phản hồi góp ý của bạn.",
        bodyHtml);

    sendEmail(email, subject, html);
  }

  public void sendNewProductEmail(String to, Product product) throws MessagingException {
    String subject = "[StyleStore] Sản phẩm mới ra mắt: " + (product.getName() != null ? product.getName() : "");
    String htmlContent = createNewProductEmailContent(product);
    sendEmail(to, subject, htmlContent);
  }

  public void sendRenderedNewProductEmail(String to, String subject, String htmlContent) throws MessagingException {
    sendEmail(to, subject, htmlContent);
  }

  public void sendOrderConfirmationEmail(String to, InvoiceAllDTO order) throws MessagingException {
    if (to == null || to.isBlank() || order == null) {
      return;
    }
    String orderCode = order.getId() != null ? "#" + order.getId() : "Mới";
    String subject = String.format("[StyleStore] Xác nhận đơn hàng %s — Cảm ơn bạn đã đặt hàng", orderCode);
    String htmlContent = createOrderConfirmationHtml(order);
    sendEmail(to.trim(), subject, htmlContent);
  }

  public void sendOrderCancelledEmail(
      String to,
      InvoiceAllDTO order,
      String cancelReason,
      String note,
      boolean cancelledByAdmin) throws MessagingException {
    if (to == null || to.isBlank() || order == null) {
      return;
    }
    String orderCode = order.getId() != null
        ? String.format("#INV-%05d", order.getId())
        : "Đơn hàng";
    String subject = String.format(
        "[StyleStore] Thông báo hủy đơn hàng %s — Thư xin lỗi quý khách",
        orderCode);
    String htmlContent = createOrderCancelledHtml(order, orderCode, cancelReason, note, cancelledByAdmin);
    sendEmail(to.trim(), subject, htmlContent);
  }

  private String createOrderCancelledHtml(
      InvoiceAllDTO order,
      String orderCode,
      String cancelReason,
      String note,
      boolean cancelledByAdmin) {
    String cancelledAtStr = ZonedDateTime.now(VIETNAM_ZONE).format(DATE_TIME_FMT) + " (GMT+7)";
    String orderDateStr = order.getOrderDate() != null
        ? order.getOrderDate().format(DATE_TIME_FMT) + " (GMT+7)"
        : "—";

    String recipientName = escapeHtml(
        order.getRecipientName() != null && !order.getRecipientName().isBlank()
            ? order.getRecipientName()
            : (order.getFullnames() != null ? order.getFullnames() : "Quý khách"));
    String safeReason = escapeHtml(
        cancelReason != null && !cancelReason.isBlank()
            ? cancelReason.trim()
            : "Đơn hàng không thể tiếp tục xử lý tại thời điểm này.");
    String cleanNote = note != null ? note.trim() : "";
    String safeNote = escapeHtml(cleanNote).replace("\n", "<br/>");

    String payMethod = order.getPaymentMethod() != null
        ? order.getPaymentMethod().trim().toUpperCase(Locale.ROOT)
        : "COD";
    String payStatus = order.getPaymentStatus() != null
        ? order.getPaymentStatus().trim().toUpperCase(Locale.ROOT)
        : "PENDING";
    String paymentMethodLabel = formatPaymentMethodLabel(payMethod);
    boolean isPrepaid = !"COD".equals(payMethod)
        && ("PAID".equals(payStatus) || "REFUNDED".equals(payStatus)
            || "VNPAY".equals(payMethod) || "ZALOPAY".equals(payMethod) || "CARD".equals(payMethod)
            || "BANK_TRANSFER".equals(payMethod));

    String introParagraph = cancelledByAdmin
        ? String.format(
            "<strong>StyleStore Vietnam</strong> chân thành xin lỗi quý khách vì đơn hàng <strong>%s</strong> không thể tiếp tục thực hiện và đã buộc phải hủy. Chúng tôi rất tiếc vì sự bất tiện này và mong quý khách thông cảm.",
            escapeHtml(orderCode))
        : String.format(
            "Yêu cầu hủy đơn hàng <strong>%s</strong> của quý khách đã được ghi nhận và hoàn tất. StyleStore Vietnam rất tiếc nếu trải nghiệm lần này chưa đáp ứng trọn vẹn kỳ vọng của quý khách.",
            escapeHtml(orderCode));

    String noteBlock = cleanNote.isEmpty()
        ? ""
        : String.format("""
            <div style="margin-top:12px;padding-top:12px;border-top:1px solid #FECACA;">
              <p style="margin:0 0 4px 0;font-size:10.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#991B1B;">Lời nhắn từ cửa hàng</p>
              <p style="margin:0;font-size:13.5px;line-height:1.65;color:#1F2937;">%s</p>
            </div>
            """, safeNote);

    String refundBoxHtml = isPrepaid
        ? """
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #BAE6FD;border-collapse:collapse;margin:0 0 22px 0;">
              <tr>
                <td width="4" style="width:4px;background-color:#0284C7;font-size:0;line-height:0;">&nbsp;</td>
                <td style="background-color:#F0F9FF;padding:14px 18px;">
                  <p style="margin:0 0 4px 0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0369A1;">Thông tin hoàn tiền</p>
                  <p style="margin:0;font-size:13px;line-height:1.6;color:#0C4A6E;">
                    Nếu quý khách đã hoàn tất thanh toán cho đơn hàng này, đội ngũ CSKH của StyleStore sẽ kiểm tra và hỗ trợ hoàn tiền về phương thức thanh toán ban đầu trong vòng <strong>1–3 ngày làm việc</strong>. Vui lòng liên hệ hotline <strong>1900 6868</strong> để được ưu tiên đối soát nhanh.
                  </p>
                </td>
              </tr>
            </table>
            """
        : """
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #BBF7D0;border-collapse:collapse;margin:0 0 22px 0;">
              <tr>
                <td width="4" style="width:4px;background-color:#059669;font-size:0;line-height:0;">&nbsp;</td>
                <td style="background-color:#F0FDF4;padding:14px 18px;">
                  <p style="margin:0 0 4px 0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#047857;">Xác nhận thanh toán &amp; ưu đãi</p>
                  <p style="margin:0;font-size:13px;line-height:1.6;color:#065F46;">
                    Đơn hàng thanh toán khi nhận hàng (COD) <strong>chưa phát sinh bất kỳ khoản thu nào</strong>. Nếu đơn hàng có áp dụng mã giảm giá, lượt sử dụng mã đã được hệ thống hoàn lại vào tài khoản của quý khách.
                  </p>
                </td>
              </tr>
            </table>
            """;

    StringBuilder itemsRows = new StringBuilder();
    List<DetailedInvoicesDTO> items = order.getDetailedInvoices();
    if (items != null && !items.isEmpty()) {
      for (int i = 0; i < items.size(); i++) {
        DetailedInvoicesDTO item = items.get(i);
        boolean isLast = i == items.size() - 1;
        String borderBottom = isLast ? "" : "border-bottom:1px solid #F0F0F0;";
        String prodName = escapeHtml(item.getProductName() != null ? item.getProductName() : "Sản phẩm StyleStore");
        List<String> metaParts = new ArrayList<>();
        if (item.getSelectedSize() != null && !item.getSelectedSize().isBlank()) {
          metaParts.add("Size " + escapeHtml(item.getSelectedSize()));
        }
        if (item.getColorName() != null && !item.getColorName().isBlank()) {
          metaParts.add(escapeHtml(item.getColorName()));
        }
        String metaLine = metaParts.isEmpty() ? "" : String.join(" · ", metaParts);
        int qty = item.getQuantity();
        BigDecimal unitPrice = item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO;
        BigDecimal lineTotal = item.getLineTotal() != null
            ? item.getLineTotal()
            : unitPrice.multiply(BigDecimal.valueOf(qty));

        itemsRows.append(String.format("""
            <tr>
              <td style="padding:12px 14px;%svertical-align:top;">
                <div style="font-size:13.5px;font-weight:700;color:#0A0A0A;line-height:1.4;">%s</div>
                %s
              </td>
              <td style="padding:12px 10px;%stext-align:center;font-size:13px;font-weight:600;color:#525252;vertical-align:top;white-space:nowrap;">&times;%d</td>
              <td style="padding:12px 14px;%stext-align:right;font-size:13.5px;font-weight:700;color:#0A0A0A;vertical-align:top;white-space:nowrap;">%s₫</td>
            </tr>
            """,
            borderBottom,
            prodName,
            metaLine.isEmpty()
                ? ""
                : "<div style='font-size:11.5px;color:#71717A;margin-top:3px;'>" + metaLine + "</div>",
            borderBottom,
            qty,
            borderBottom,
            formatVnd(lineTotal)));
      }
    }

    BigDecimal totalAmount = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
    String productsUrl = getFrontendBaseUrl() + "/products";
    String ordersUrl = getFrontendBaseUrl() + "/account/orders";
    String preheader = String.format(
        "StyleStore xin lỗi quý khách: Đơn hàng %s đã bị hủy. Lý do: %s",
        orderCode,
        cancelReason != null ? cancelReason.trim() : "Cần kiểm tra lại");

    String itemsTableHtml = itemsRows.length() == 0
        ? ""
        : String.format("""
            <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#0A0A0A;">
              Sản phẩm trong đơn đã hủy
            </p>
            <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E5E5;border-collapse:collapse;margin:0 0 22px 0;">
              <tr style="background-color:#F5F5F5;">
                <th style="padding:10px 14px;text-align:left;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#525252;border-bottom:1px solid #E5E5E5;">Sản phẩm</th>
                <th style="padding:10px 10px;text-align:center;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#525252;border-bottom:1px solid #E5E5E5;">SL</th>
                <th style="padding:10px 14px;text-align:right;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#525252;border-bottom:1px solid #E5E5E5;">Thành tiền</th>
              </tr>
              %s
            </table>
            """, itemsRows.toString());

    String bodyHtml = String.format("""
        <p style="margin:0 0 8px 0;font-size:14.5px;line-height:1.6;color:#0A0A0A;">Kính gửi <strong>%s</strong>,</p>
        <p style="margin:0 0 20px 0;font-size:14px;line-height:1.7;color:#374151;">%s</p>

        <!-- Cancel Reason Callout Block -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid #FECACA;border-collapse:collapse;margin:0 0 20px 0;">
          <tr>
            <td width="4" style="width:4px;background-color:#C8102E;font-size:0;line-height:0;">&nbsp;</td>
            <td style="background-color:#FEF2F2;padding:16px 18px;">
              <p style="margin:0 0 5px 0;font-size:10.5px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#B91C1C;">Lý do hủy đơn hàng</p>
              <p style="margin:0;font-size:15px;font-weight:700;line-height:1.5;color:#7F1D1D;">%s</p>
              %s
            </td>
          </tr>
        </table>

        %s

        <!-- Order Summary -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#F5F5F5;border:1px solid #E5E5E5;margin:0 0 20px 0;">
          <tr>
            <td style="padding:15px 18px;">
              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:4px 0;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;">Mã đơn hàng</td>
                  <td style="padding:4px 0;font-size:14px;font-weight:800;color:#0A0A0A;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;">Ngày đặt</td>
                  <td style="padding:4px 0;font-size:13px;color:#0A0A0A;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;">Thời gian hủy</td>
                  <td style="padding:4px 0;font-size:13px;color:#0A0A0A;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;">Thanh toán</td>
                  <td style="padding:4px 0;font-size:13px;color:#0A0A0A;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:8px 0 2px 0;border-top:1px solid #E5E5E5;font-size:12px;text-transform:uppercase;letter-spacing:0.06em;font-weight:700;color:#0A0A0A;">Giá trị đơn hàng</td>
                  <td style="padding:8px 0 2px 0;border-top:1px solid #E5E5E5;font-size:17px;font-weight:800;color:#0A0A0A;text-align:right;">%s₫</td>
                </tr>
                <tr>
                  <td style="padding:6px 0 0 0;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;">Trạng thái</td>
                  <td style="padding:6px 0 0 0;text-align:right;">
                    <span style="display:inline-block;background-color:#FEF2F2;border:1px solid #FECACA;color:#B91C1C;font-size:11px;font-weight:700;padding:3px 9px;border-radius:2px;">Đã hủy</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        %s

        <!-- Sincere Closing Apology -->
        <p style="margin:0 0 20px 0;font-size:13.5px;line-height:1.7;color:#4B5563;">
          Một lần nữa, <strong>StyleStore Vietnam</strong> chân thành xin lỗi quý khách vì trải nghiệm chưa trọn vẹn này. Quý khách có thể phản hồi trực tiếp email này hoặc gọi hotline <strong>1900 6868</strong> để đội ngũ tư vấn hỗ trợ chọn sản phẩm thay thế phù hợp nhất.
        </p>

        <!-- Action Buttons -->
        <table role="presentation" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding-right:10px;padding-bottom:8px;">
              <a href="%s" style="display:inline-block;background-color:#0A0A0A;color:#FFFFFF;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:12px 22px;border-radius:2px;text-decoration:none;border:1px solid #0A0A0A;">
                Chọn sản phẩm khác &rarr;
              </a>
            </td>
            <td style="padding-bottom:8px;">
              <a href="%s" style="display:inline-block;background-color:#FFFFFF;color:#0A0A0A;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:12px 18px;border-radius:2px;text-decoration:none;border:1px solid #D4D4D4;">
                Lịch sử đơn hàng
              </a>
            </td>
          </tr>
        </table>
        """,
        recipientName,
        introParagraph,
        safeReason,
        noteBlock,
        refundBoxHtml,
        escapeHtml(orderCode),
        orderDateStr,
        cancelledAtStr,
        paymentMethodLabel,
        formatVnd(totalAmount),
        itemsTableHtml,
        escapeHtml(productsUrl),
        escapeHtml(ordersUrl));

    return wrapBrandEmailLayout(
        "THÔNG BÁO HỦY ĐƠN",
        "Thành thật xin lỗi vì đơn hàng đã bị hủy",
        preheader,
        bodyHtml,
        "Nếu quý khách cần hỗ trợ về hoàn tiền hoặc muốn đặt lại sản phẩm khác, vui lòng liên hệ CSKH StyleStore Vietnam qua hotline 1900 6868 hoặc phản hồi email hỗ trợ.");
  }

  private static String formatVnd(BigDecimal amount) {
    if (amount == null) {
      return "0";
    }
    return String.format(Locale.US, "%,.0f", amount.doubleValue()).replace(',', '.');
  }

  private static String formatPaymentMethodLabel(String method) {
    if (method == null || method.isBlank()) {
      return "Thanh toán khi nhận hàng (COD)";
    }
    return switch (method.trim().toUpperCase(Locale.ROOT)) {
      case "COD" -> "Thanh toán khi nhận hàng (COD)";
      case "CARD" -> "Thẻ tín dụng / Ghi nợ";
      case "PAYOS" -> "Chuyển khoản VietQR (payOS)";
      case "VNPAY" -> "Chuyển khoản VNPay QR";
      case "ZALOPAY" -> "Ví điện tử ZaloPay";
      case "BANK_TRANSFER" -> "Chuyển khoản ngân hàng VietQR";
      default -> escapeHtml(method);
    };
  }

  private static String formatPaymentStatusLabel(String status) {
    if (status == null || status.isBlank()) {
      return "Chờ thanh toán";
    }
    return switch (status.trim().toUpperCase(Locale.ROOT)) {
      case "PAID" -> "Đã thanh toán";
      case "UNPAID" -> "Thanh toán khi nhận hàng";
      case "PENDING" -> "Chờ thanh toán trực tuyến";
      case "FAILED", "CANCELLED" -> "Thanh toán thất bại / Đã hủy";
      case "EXPIRED" -> "Hết hạn thanh toán";
      case "REFUNDED" -> "Đã hoàn tiền";
      default -> escapeHtml(status);
    };
  }

  public void sendPaymentConfirmedEmail(String to, InvoiceAllDTO order, String paymentCode, String referenceCode)
      throws MessagingException {
    if (to == null || to.isBlank() || order == null) {
      return;
    }
    String orderCode = order.getId() != null ? String.format("#INV-%05d", order.getId()) : "Mới";
    String paidAtStr = ZonedDateTime.now(VIETNAM_ZONE).format(DATE_TIME_FMT) + " (GMT+7)";
    String recipientName = escapeHtml(
        order.getRecipientName() != null && !order.getRecipientName().isBlank()
            ? order.getRecipientName()
            : "Quý khách");
    String refDisplay = escapeHtml(referenceCode != null && !referenceCode.isBlank() ? referenceCode : "Đang đối chiếu");
    String trackUrl = getFrontendBaseUrl() + "/account/orders";
    String bodyHtml = String.format("""
        <p style="margin:0 0 10px 0;font-size:14.5px;color:#0A0A0A;">Xin chào <strong>%s</strong>,</p>
        <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#374151;">
          <strong>StyleStore Vietnam</strong> đã nhận được khoản thanh toán cho đơn hàng <strong>%s</strong>. Đơn hàng của bạn đã tự động chuyển sang trạng thái <strong>Đã xác nhận</strong> để chuẩn bị xuất kho.
        </p>
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#F0FDF4;border:1px solid #BBF7D0;margin:0 0 20px 0;">
          <tr>
            <td style="padding:16px 18px;">
              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:4px 0;font-size:12px;color:#065F46;font-weight:600;">Mã đơn hàng</td>
                  <td style="padding:4px 0;font-size:13.5px;color:#064E3B;font-weight:800;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:12px;color:#065F46;font-weight:600;">Mã thanh toán</td>
                  <td style="padding:4px 0;font-size:13px;color:#064E3B;font-weight:700;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:12px;color:#065F46;font-weight:600;">Mã tham chiếu NH</td>
                  <td style="padding:4px 0;font-size:13px;color:#064E3B;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:12px;color:#065F46;font-weight:600;">Thời gian ghi nhận</td>
                  <td style="padding:4px 0;font-size:13px;color:#064E3B;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:8px 0 0 0;border-top:1px solid #A7F3D0;font-size:12.5px;color:#065F46;font-weight:700;">Số tiền đã nhận</td>
                  <td style="padding:8px 0 0 0;border-top:1px solid #A7F3D0;font-size:18px;color:#047857;font-weight:800;text-align:right;">%s₫</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <table role="presentation" cellpadding="0" cellspacing="0">
          <tr>
            <td>
              <a href="%s" style="display:inline-block;background-color:#0A0A0A;color:#FFFFFF;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:12px 22px;text-decoration:none;">
                Theo dõi đơn hàng &rarr;
              </a>
            </td>
          </tr>
        </table>
        """,
        recipientName,
        escapeHtml(orderCode),
        escapeHtml(orderCode),
        escapeHtml(paymentCode != null ? paymentCode : "—"),
        refDisplay,
        paidAtStr,
        formatVnd(order.getTotalAmount()),
        escapeHtml(trackUrl));
    String html = wrapBrandEmailLayout(
        "XÁC NHẬN THANH TOÁN",
        "Thanh toán đơn hàng " + orderCode + " thành công",
        "StyleStore đã xác nhận nhận đủ " + formatVnd(order.getTotalAmount()) + "₫ cho đơn " + orderCode,
        bodyHtml);
    sendEmail(to.trim(), "[StyleStore] Xác nhận thanh toán thành công " + orderCode, html);
  }

  private static String renderPaymentStatusBadge(String status, String label) {
    String normalized = status != null ? status.trim().toUpperCase(Locale.ROOT) : "PENDING";
    String bg;
    String border;
    String color;
    switch (normalized) {
      case "PAID", "REFUNDED" -> {
        bg = "#ECFDF5";
        border = "#A7F3D0";
        color = "#047857";
      }
      case "CANCELLED" -> {
        bg = "#FEF2F2";
        border = "#FECACA";
        color = "#B91C1C";
      }
      default -> {
        bg = "#FFFBEB";
        border = "#FDE68A";
        color = "#B45309";
      }
    }
    return String.format(
        "<span style='display:inline-block;background-color:%s;border:1px solid %s;color:%s;font-size:11px;font-weight:700;letter-spacing:0.03em;padding:3px 9px;border-radius:2px;'>%s</span>",
        bg, border, color, label);
  }

  private String createOrderConfirmationHtml(InvoiceAllDTO order) {
    String orderCode = order.getId() != null ? "#" + order.getId() : "Mới";
    String orderDateStr = order.getOrderDate() != null
        ? order.getOrderDate().format(DATE_TIME_FMT) + " (GMT+7)"
        : ZonedDateTime.now(VIETNAM_ZONE).format(DATE_TIME_FMT) + " (GMT+7)";

    String recipientName = escapeHtml(
        order.getRecipientName() != null && !order.getRecipientName().isBlank()
            ? order.getRecipientName()
            : (order.getFullnames() != null ? order.getFullnames() : "Quý khách"));
    String recipientPhone = escapeHtml(
        order.getRecipientPhone() != null && !order.getRecipientPhone().isBlank()
            ? order.getRecipientPhone()
            : "Đang cập nhật");
    String shippingAddress = escapeHtml(
        order.getAddress() != null && !order.getAddress().isBlank()
            ? order.getAddress()
            : "Đang cập nhật");
    String paymentMethodLabel = formatPaymentMethodLabel(order.getPaymentMethod());
    String paymentStatusBadge = renderPaymentStatusBadge(
        order.getPaymentStatus(),
        formatPaymentStatusLabel(order.getPaymentStatus()));

    StringBuilder itemsRows = new StringBuilder();
    List<DetailedInvoicesDTO> items = order.getDetailedInvoices();
    if (items != null && !items.isEmpty()) {
      for (int i = 0; i < items.size(); i++) {
        DetailedInvoicesDTO item = items.get(i);
        boolean isLast = i == items.size() - 1;
        String borderBottom = isLast ? "" : "border-bottom:1px solid #F0F0F0;";
        String prodName = escapeHtml(item.getProductName() != null ? item.getProductName() : "Sản phẩm StyleStore");
        List<String> metaParts = new ArrayList<>();
        if (item.getSelectedSize() != null && !item.getSelectedSize().isBlank()) {
          metaParts.add("Size " + escapeHtml(item.getSelectedSize()));
        }
        if (item.getColorName() != null && !item.getColorName().isBlank()) {
          metaParts.add(escapeHtml(item.getColorName()));
        }
        if (item.getSku() != null && !item.getSku().isBlank()) {
          metaParts.add("SKU: " + escapeHtml(item.getSku()));
        }
        String metaLine = metaParts.isEmpty() ? "" : String.join(" · ", metaParts);

        int qty = item.getQuantity();
        BigDecimal unitPrice = item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO;
        BigDecimal lineTotal = item.getLineTotal() != null
            ? item.getLineTotal()
            : unitPrice.multiply(BigDecimal.valueOf(qty));

        itemsRows.append(String.format("""
            <tr>
              <td style="padding:13px 14px;%svertical-align:top;">
                <div style="font-size:13.5px;font-weight:700;color:#0A0A0A;line-height:1.4;">%s</div>
                %s
              </td>
              <td style="padding:13px 10px;%stext-align:center;font-size:13px;font-weight:600;color:#0A0A0A;vertical-align:top;white-space:nowrap;">&times;%d</td>
              <td style="padding:13px 10px;%stext-align:right;font-size:13px;color:#525252;vertical-align:top;white-space:nowrap;">%s₫</td>
              <td style="padding:13px 14px;%stext-align:right;font-size:13.5px;font-weight:700;color:#0A0A0A;vertical-align:top;white-space:nowrap;">%s₫</td>
            </tr>
            """,
            borderBottom,
            prodName,
            metaLine.isEmpty()
                ? ""
                : "<div style='font-size:11.5px;color:#71717A;margin-top:3px;line-height:1.4;'>" + metaLine + "</div>",
            borderBottom,
            qty,
            borderBottom,
            formatVnd(unitPrice),
            borderBottom,
            formatVnd(lineTotal)));
      }
    }

    BigDecimal subtotal = order.getSubtotal() != null ? order.getSubtotal() : BigDecimal.ZERO;
    BigDecimal discount = order.getDiscountAmount() != null ? order.getDiscountAmount() : BigDecimal.ZERO;
    BigDecimal shippingFee = order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO;
    BigDecimal totalAmount = order.getTotalAmount() != null ? order.getTotalAmount() : subtotal;

    String discountRow = "";
    if (discount.compareTo(BigDecimal.ZERO) > 0) {
      String voucherLabel = (order.getVoucherCode() != null && !order.getVoucherCode().isBlank())
          ? "Giảm giá (" + escapeHtml(order.getVoucherCode()) + ")"
          : "Giảm giá khuyến mãi";
      discountRow = String.format("""
          <tr>
            <td style="padding:5px 0;font-size:13px;color:#047857;">%s</td>
            <td style="padding:5px 0;font-size:13px;font-weight:700;color:#047857;text-align:right;white-space:nowrap;">-%s₫</td>
          </tr>
          """, voucherLabel, formatVnd(discount));
    }

    String shippingFeeStr = shippingFee.compareTo(BigDecimal.ZERO) == 0
        ? "<span style='color:#047857;font-weight:700;'>Miễn phí</span>"
        : formatVnd(shippingFee) + "₫";

    String noteRow = "";
    if (order.getNote() != null && !order.getNote().isBlank()) {
      noteRow = String.format("""
          <tr>
            <td style="padding:10px 16px;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;border-top:1px solid #F0F0F0;vertical-align:top;">Ghi chú</td>
            <td style="padding:10px 16px;font-size:13px;color:#0A0A0A;border-top:1px solid #F0F0F0;line-height:1.5;word-break:break-word;">%s</td>
          </tr>
          """, escapeHtml(order.getNote()));
    }

    String trackUrl = getFrontendBaseUrl() + "/account/orders";
    String preheader = String.format("StyleStore đã tiếp nhận đơn hàng %s trị giá %s₫.",
        orderCode, formatVnd(totalAmount));

    String bodyHtml = String.format("""
        <p style="margin:0 0 6px 0;font-size:14.5px;line-height:1.6;color:#0A0A0A;">Xin chào <strong>%s</strong>,</p>
        <p style="margin:0 0 22px 0;font-size:13.5px;line-height:1.65;color:#525252;">
          Cảm ơn bạn đã đặt hàng tại <strong>StyleStore Vietnam</strong>. Đơn hàng của bạn đã được tiếp nhận và sẽ sớm được đóng gói, bàn giao cho đơn vị vận chuyển.
        </p>

        <!-- Order Progress Stepper -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E5E5;background-color:#FAFAFA;margin:0 0 20px 0;">
          <tr>
            <td width="33%%" align="center" style="padding:13px 8px;border-right:1px solid #E5E5E5;">
              <div style="display:inline-block;width:22px;height:22px;line-height:22px;border-radius:999px;background-color:#0A0A0A;color:#FFFFFF;font-size:11px;font-weight:700;text-align:center;">&#10003;</div>
              <div style="font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#0A0A0A;margin-top:6px;">Tiếp nhận đơn</div>
            </td>
            <td width="34%%" align="center" style="padding:13px 8px;border-right:1px solid #E5E5E5;">
              <div style="display:inline-block;width:22px;height:22px;line-height:22px;border-radius:999px;background-color:#FFFFFF;border:1.5px solid #D4D4D4;color:#71717A;font-size:11px;font-weight:700;text-align:center;">2</div>
              <div style="font-size:11px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#71717A;margin-top:6px;">Đóng gói &amp; giao</div>
            </td>
            <td width="33%%" align="center" style="padding:13px 8px;">
              <div style="display:inline-block;width:22px;height:22px;line-height:22px;border-radius:999px;background-color:#FFFFFF;border:1.5px solid #D4D4D4;color:#71717A;font-size:11px;font-weight:700;text-align:center;">3</div>
              <div style="font-size:11px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#71717A;margin-top:6px;">Hoàn tất</div>
            </td>
          </tr>
        </table>

        <!-- Order Meta Summary -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#F5F5F5;border:1px solid #E5E5E5;margin:0 0 22px 0;">
          <tr>
            <td style="padding:16px 18px;">
              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:5px 0;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;">Mã đơn hàng</td>
                  <td style="padding:5px 0;font-size:14px;font-weight:800;color:#0A0A0A;text-align:right;letter-spacing:0.02em;">%s</td>
                </tr>
                <tr>
                  <td style="padding:5px 0;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;">Thời gian đặt</td>
                  <td style="padding:5px 0;font-size:13px;font-weight:500;color:#0A0A0A;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:5px 0;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;">Thanh toán</td>
                  <td style="padding:5px 0;font-size:13px;font-weight:600;color:#0A0A0A;text-align:right;">%s</td>
                </tr>
                <tr>
                  <td style="padding:6px 0 2px 0;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;">Trạng thái</td>
                  <td style="padding:6px 0 2px 0;text-align:right;">%s</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Product Items Table -->
        <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#0A0A0A;">
          Chi tiết sản phẩm
        </p>
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E5E5;border-collapse:collapse;margin:0 0 18px 0;">
          <tr style="background-color:#F5F5F5;">
            <th style="padding:10px 14px;text-align:left;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#525252;border-bottom:1px solid #E5E5E5;">Sản phẩm</th>
            <th style="padding:10px 10px;text-align:center;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#525252;border-bottom:1px solid #E5E5E5;">SL</th>
            <th style="padding:10px 10px;text-align:right;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#525252;border-bottom:1px solid #E5E5E5;">Đơn giá</th>
            <th style="padding:10px 14px;text-align:right;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#525252;border-bottom:1px solid #E5E5E5;">Thành tiền</th>
          </tr>
          %s
        </table>

        <!-- Financial Totals -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#FAFAFA;border:1px solid #E5E5E5;margin:0 0 22px 0;">
          <tr>
            <td style="padding:15px 18px;">
              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:5px 0;font-size:13px;color:#525252;">Tạm tính</td>
                  <td style="padding:5px 0;font-size:13px;font-weight:600;color:#0A0A0A;text-align:right;white-space:nowrap;">%s₫</td>
                </tr>
                %s
                <tr>
                  <td style="padding:5px 0;font-size:13px;color:#525252;">Phí vận chuyển</td>
                  <td style="padding:5px 0;font-size:13px;font-weight:600;color:#0A0A0A;text-align:right;white-space:nowrap;">%s</td>
                </tr>
                <tr>
                  <td style="padding:12px 0 2px 0;border-top:1px solid #E5E5E5;font-size:13.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#0A0A0A;">Tổng thanh toán</td>
                  <td style="padding:12px 0 2px 0;border-top:1px solid #E5E5E5;font-size:20px;font-weight:800;color:#0A0A0A;text-align:right;white-space:nowrap;letter-spacing:-0.01em;">%s₫</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Shipping Address Box -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E5E5;border-collapse:collapse;margin:0 0 24px 0;">
          <tr>
            <td colspan="2" style="background-color:#F5F5F5;padding:9px 16px;border-bottom:1px solid #E5E5E5;font-size:10.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#0A0A0A;">
              Thông tin giao hàng
            </td>
          </tr>
          <tr>
            <td style="padding:10px 16px;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;width:140px;border-bottom:1px solid #F0F0F0;">Người nhận</td>
            <td style="padding:10px 16px;font-size:13px;color:#0A0A0A;font-weight:700;border-bottom:1px solid #F0F0F0;">%s</td>
          </tr>
          <tr>
            <td style="padding:10px 16px;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;border-bottom:1px solid #F0F0F0;">Điện thoại</td>
            <td style="padding:10px 16px;font-size:13px;color:#0A0A0A;font-weight:700;border-bottom:1px solid #F0F0F0;">%s</td>
          </tr>
          <tr>
            <td style="padding:10px 16px;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;color:#71717A;vertical-align:top;">Địa chỉ</td>
            <td style="padding:10px 16px;font-size:13px;color:#0A0A0A;line-height:1.5;">%s</td>
          </tr>
          %s
        </table>

        <!-- Track Order CTA -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center" style="padding:2px 0 12px 0;">
              <a href="%s" style="display:inline-block;background-color:#0A0A0A;color:#FFFFFF;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:13px 28px;text-decoration:none;border-radius:2px;font-size:12.5px;">
                Theo dõi đơn hàng &rarr;
              </a>
            </td>
          </tr>
        </table>
        <p style="margin:0;text-align:center;font-size:12px;line-height:1.6;color:#71717A;">
          Dự kiến giao hàng trong 2 – 4 ngày làm việc. Cần hỗ trợ hoặc đổi địa chỉ? Gọi ngay <strong style="color:#0A0A0A;">1900 6868</strong>.
        </p>
        """,
        recipientName,
        orderCode,
        orderDateStr,
        paymentMethodLabel,
        paymentStatusBadge,
        itemsRows.toString(),
        formatVnd(subtotal),
        discountRow,
        shippingFeeStr,
        formatVnd(totalAmount),
        recipientName,
        recipientPhone,
        shippingAddress,
        noteRow,
        escapeHtml(trackUrl));

    return wrapBrandEmailLayout(
        "XÁC NHẬN ĐƠN HÀNG",
        "Đặt hàng thành công · " + orderCode,
        preheader,
        bodyHtml,
        "Cảm ơn bạn đã tin tưởng mua sắm tại StyleStore Vietnam. Email này được gửi tự động để xác nhận đơn hàng của bạn.");
  }

  private String createOtpEmailHtml(String recipientEmail, String otp, OtpEmailType type) {
    ZonedDateTime now = ZonedDateTime.now(VIETNAM_ZONE);
    ZonedDateTime expiresAt = now.plusMinutes(OTP_EXPIRY_MINUTES);
    String requestedAtStr = now.format(DATE_TIME_FMT) + " (GMT+7)";
    String expiresAtStr = expiresAt.format(DATE_TIME_FMT) + " (GMT+7)";

    String safeEmail = escapeHtml(recipientEmail);
    String safeOtp = escapeHtml(otp);
    String preheader = "Mã OTP StyleStore của bạn là " + safeOtp
        + " (hiệu lực " + OTP_EXPIRY_MINUTES + " phút). Tuyệt đối không chia sẻ mã này.";

    String bodyHtml = String.format("""
        <p style="margin:0 0 8px 0;font-size:15px;line-height:1.6;color:#111111;">Xin chào quý khách,</p>
        <p style="margin:0 0 22px 0;font-size:14px;line-height:1.65;color:#4B5563;">%s</p>

        <!-- OTP Highlight Card -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#F7F6F3;border:1px solid #E4E2DC;border-radius:10px;margin:0 0 22px 0;">
          <tr>
            <td align="center" style="padding:26px 20px;">
              <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#6B7280;">
                MÃ XÁC THỰC MỘT LẦN (OTP)
              </p>
              <div style="display:inline-block;background-color:#FFFFFF;border:1.5px dashed #111111;border-radius:8px;padding:14px 28px;margin:0 0 14px 0;">
                <span style="font-family:'Courier New',Consolas,Monaco,monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:#111111;padding-left:10px;">%s</span>
              </div>
              <p style="margin:0;font-size:13px;color:#B83B23;font-weight:600;">
                Có hiệu lực trong vòng %d phút (đến %s)
              </p>
            </td>
          </tr>
        </table>

        <!-- Request Verification Details -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E7EB;border-radius:8px;border-collapse:separate;margin:0 0 22px 0;">
          <tr>
            <td colspan="2" style="background-color:#FAFAFA;padding:10px 16px;border-bottom:1px solid #E5E7EB;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#374151;border-radius:8px 8px 0 0;">
              Thông tin yêu cầu xác thực
            </td>
          </tr>
          <tr>
            <td style="padding:10px 16px;font-size:13px;color:#6B7280;border-bottom:1px solid #F3F4F6;width:38%%;">Email áp dụng</td>
            <td style="padding:10px 16px;font-size:13px;color:#111111;font-weight:600;border-bottom:1px solid #F3F4F6;word-break:break-all;">%s</td>
          </tr>
          <tr>
            <td style="padding:10px 16px;font-size:13px;color:#6B7280;border-bottom:1px solid #F3F4F6;">Mục đích</td>
            <td style="padding:10px 16px;font-size:13px;color:#111111;font-weight:600;border-bottom:1px solid #F3F4F6;">%s</td>
          </tr>
          <tr>
            <td style="padding:10px 16px;font-size:13px;color:#6B7280;border-bottom:1px solid #F3F4F6;">Thời gian yêu cầu</td>
            <td style="padding:10px 16px;font-size:13px;color:#111111;border-bottom:1px solid #F3F4F6;">%s</td>
          </tr>
          <tr>
            <td style="padding:10px 16px;font-size:13px;color:#6B7280;">Giới hạn bảo mật</td>
            <td style="padding:10px 16px;font-size:13px;color:#111111;">Tối đa 5 lần nhập sai • Dùng 1 lần duy nhất</td>
          </tr>
        </table>

        <!-- Anti-phishing / Security Notice -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#FFF7ED;border:1px solid #FED7AA;border-left:4px solid #B83B23;border-radius:8px;">
          <tr>
            <td style="padding:14px 16px;">
              <p style="margin:0 0 6px 0;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#9A3412;">
                Lưu ý bảo mật quan trọng
              </p>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#7C2D12;">
                • <strong>Không chia sẻ mã OTP</strong> này cho bất kỳ ai, kể cả người tự xưng là nhân viên giao hàng hoặc bộ phận CSKH.<br/>
                • <strong>StyleStore Vietnam</strong> không bao giờ gọi điện hay nhắn tin yêu cầu cung cấp mã OTP hoặc mật khẩu.<br/>
                • Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email — tài khoản của bạn vẫn được bảo vệ an toàn.
              </p>
            </td>
          </tr>
        </table>
        """,
        escapeHtml(type.getDescription()),
        safeOtp,
        OTP_EXPIRY_MINUTES,
        expiresAtStr,
        safeEmail,
        escapeHtml(type.getPurposeLabel()),
        requestedAtStr);

    return wrapBrandEmailLayout(type.getBadge(), type.getHeading(), preheader, bodyHtml);
  }

  private String wrapBrandEmailLayout(String badge, String heading, String preheader, String bodyHtml) {
    return wrapBrandEmailLayout(
        badge,
        heading,
        preheader,
        bodyHtml,
        "Email này được gửi tự động từ hệ thống của StyleStore Vietnam. Vui lòng không trả lời email này.");
  }

  private String wrapBrandEmailLayout(String badge, String heading, String preheader, String bodyHtml,
      String footerNote) {
    int year = LocalDate.now(VIETNAM_ZONE).getYear();
    String siteUrl = getFrontendBaseUrl();
    String supportEmail = escapeHtml(getSupportEmail());
    String safeFooterNote = escapeHtml(
        footerNote != null && !footerNote.isBlank()
            ? footerNote
            : "Email này được gửi tự động từ hệ thống của StyleStore Vietnam.");

    return String.format("""
        <!DOCTYPE html>
        <html lang="vi">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>%s - StyleStore Vietnam</title>
        </head>
        <body style="margin:0;padding:0;background-color:#F5F5F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
          <!-- Hidden Preheader -->
          <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">%s</div>

          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#F5F5F5;padding:28px 12px;">
            <tr>
              <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%%;background-color:#FFFFFF;border:1px solid #E5E5E5;border-radius:4px;overflow:hidden;">
                  <!-- Brand Header -->
                  <tr>
                    <td style="background-color:#0A0A0A;padding:22px 28px;">
                      <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="vertical-align:middle;">
                            <table role="presentation" cellpadding="0" cellspacing="0">
                              <tr>
                                <td style="background-color:#FFFFFF;color:#0A0A0A;font-weight:900;font-size:13px;width:30px;height:30px;text-align:center;line-height:30px;border-radius:2px;font-family:Arial,sans-serif;">SS</td>
                                <td style="padding-left:10px;">
                                  <div style="font-size:17px;font-weight:900;letter-spacing:0.06em;color:#FFFFFF;line-height:1.1;">STYLE<span style="color:#E62B46;">STORE</span></div>
                                  <div style="font-size:9.5px;letter-spacing:0.14em;text-transform:uppercase;color:#A3A3A3;margin-top:2px;">THỜI TRANG &amp; THỂ THAO CHÍNH HÃNG</div>
                                </td>
                              </tr>
                            </table>
                          </td>
                          <td align="right" style="vertical-align:middle;">
                            <span style="display:inline-block;background-color:#1A1A1A;border:1px solid #333333;color:#F5F5F5;font-size:10px;font-weight:700;letter-spacing:0.1em;padding:5px 10px;border-radius:2px;">%s</span>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <!-- Flagship Crimson Accent Bar -->
                  <tr>
                    <td style="height:3px;background-color:#C8102E;font-size:0;line-height:0;">&nbsp;</td>
                  </tr>

                  <!-- Main Heading & Body -->
                  <tr>
                    <td style="padding:28px 28px 24px 28px;">
                      <h1 style="margin:0 0 12px 0;font-size:21px;font-weight:800;letter-spacing:-0.015em;line-height:1.25;color:#0A0A0A;">%s</h1>
                      %s
                    </td>
                  </tr>

                  <!-- Support & Trust Footer -->
                  <tr>
                    <td style="background-color:#FAFAFA;border-top:1px solid #E5E5E5;padding:20px 28px;">
                      <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="font-size:12px;line-height:1.75;color:#525252;">
                            <strong style="color:#0A0A0A;font-size:12.5px;">StyleStore Vietnam</strong> — Hệ thống bán lẻ Thời trang &amp; Dụng cụ Thể thao Chính hãng<br/>
                            Hotline CSKH: <strong style="color:#0A0A0A;">%s</strong> (%s hằng ngày)<br/>
                            Email hỗ trợ: <a href="mailto:%s" style="color:#C8102E;text-decoration:none;font-weight:600;">%s</a> &nbsp;|&nbsp;
                            Website: <a href="%s" style="color:#0A0A0A;text-decoration:none;font-weight:600;">StyleStore Vietnam</a><br/>
                            Địa chỉ: %s
                          </td>
                        </tr>
                        <tr>
                          <td style="padding-top:12px;border-top:1px solid #E5E5E5;font-size:11px;line-height:1.5;color:#8F8F8F;">
                            %s<br/>
                            © %d StyleStore Vietnam. Bảo lưu mọi quyền.
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
        """,
        escapeHtml(heading),
        escapeHtml(preheader),
        escapeHtml(badge),
        escapeHtml(heading),
        bodyHtml,
        STORE_HOTLINE,
        STORE_HOURS,
        supportEmail,
        supportEmail,
        escapeHtml(siteUrl),
        STORE_ADDRESS,
        safeFooterNote,
        year);
  }

  public String createNewProductEmailContent(Product product) {
    List<String> imageUrls = new ArrayList<>();
    if (product.getImages() != null && !product.getImages().isEmpty()) {
      product.getImages().stream()
          .limit(3)
          .filter(img -> img.getImageUrl() != null && !img.getImageUrl().trim().isEmpty())
          .forEach(img -> imageUrls.add(img.getImageUrl()));
    }

    String safeName = escapeHtml(product.getName() != null ? product.getName() : "Sản phẩm mới");
    String safeCategory = escapeHtml(
        product.getCategorie() != null && product.getCategorie().getName() != null
            ? product.getCategorie().getName()
            : "Sản phẩm mới");
    String safeDesc = escapeHtml(
        product.getDescription() != null && !product.getDescription().isBlank()
            ? product.getDescription()
            : "Sản phẩm thể thao chính hãng mới cập bến tại StyleStore.");

    String formattedPrice = product.getPrice() != null
        ? String.format("%,.0f", product.getPrice())
        : "Liên hệ";

    StringBuilder imageHtml = new StringBuilder();
    if (!imageUrls.isEmpty()) {
      imageHtml.append("<div style='text-align:center;margin:0 0 20px 0;'>");
      imageHtml.append(String.format(
          "<img src='%s' alt='%s' style='width:100%%;max-width:536px;height:auto;border-radius:8px;border:1px solid #E4E2DC;'>",
          escapeHtml(imageUrls.get(0)), safeName));
      imageHtml.append("</div>");
    }

    StringBuilder sizesInfo = new StringBuilder();
    if (product.getSizes() != null && !product.getSizes().isEmpty()) {
      sizesInfo.append("<table role='presentation' width='100%%' cellpadding='0' cellspacing='0' style='border-collapse:collapse;border:1px solid #E5E7EB;margin-top:12px;'>");
      sizesInfo.append("<tr style='background-color:#F7F6F3;'>");
      sizesInfo.append("<th style='padding:10px 12px;text-align:left;font-size:12px;color:#374151;border-bottom:1px solid #E5E7EB;'>Kích thước</th>");
      sizesInfo.append("<th style='padding:10px 12px;text-align:center;font-size:12px;color:#374151;border-bottom:1px solid #E5E7EB;'>Tồn kho</th>");
      sizesInfo.append("<th style='padding:10px 12px;text-align:right;font-size:12px;color:#374151;border-bottom:1px solid #E5E7EB;'>Giá bán</th>");
      sizesInfo.append("</tr>");

      product.getSizes().stream()
          .sorted((a, b) -> {
            if (a.getSize() == null || b.getSize() == null
                || a.getSize().getName() == null || b.getSize().getName() == null) {
              return 0;
            }
            return a.getSize().getName().compareTo(b.getSize().getName());
          })
          .forEach(size -> {
            String sizeName = size.getSize() != null && size.getSize().getName() != null
                ? escapeHtml(size.getSize().getName())
                : "Tiêu chuẩn";
            String sizePrice = size.getPrice() != null
                ? String.format("%,.0f ₫", size.getPrice().doubleValue())
                : formattedPrice + " ₫";
            sizesInfo.append(String.format(
                "<tr>"
                    + "<td style='padding:10px 12px;font-size:13px;color:#111111;border-bottom:1px solid #F3F4F6;'>%s</td>"
                    + "<td style='padding:10px 12px;font-size:13px;color:#4B5563;text-align:center;border-bottom:1px solid #F3F4F6;'>%d</td>"
                    + "<td style='padding:10px 12px;font-size:13px;color:#B83B23;font-weight:700;text-align:right;border-bottom:1px solid #F3F4F6;'>%s</td>"
                    + "</tr>",
                sizeName,
                size.getQuantity(),
                sizePrice));
          });
      sizesInfo.append("</table>");
    }

    String productUrl = getFrontendBaseUrl() + "/product/" + product.getId();

    String bodyHtml = String.format("""
        <div style="margin-bottom:14px;">
          <span style="display:inline-block;background-color:#F7F6F3;border:1px solid #E4E2DC;color:#374151;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">%s</span>
        </div>
        %s
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#F7F6F3;border-left:4px solid #B83B23;border-radius:6px;margin-bottom:18px;">
          <tr>
            <td style="padding:14px 16px;">
              <div style="font-size:12px;color:#6B7280;">Giá khởi điểm</div>
              <div style="font-size:24px;font-weight:800;color:#B83B23;">%s ₫</div>
            </td>
          </tr>
        </table>
        <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#4B5563;">%s</p>
        %s
        <div style="text-align:center;margin:26px 0 8px 0;">
          <a href="%s" style="display:inline-block;background-color:#111111;color:#FFFFFF;font-weight:700;padding:13px 28px;text-decoration:none;border-radius:6px;font-size:14px;">Xem chi tiết sản phẩm</a>
        </div>
        """,
        safeCategory,
        imageHtml.toString(),
        formattedPrice,
        safeDesc,
        sizesInfo.toString(),
        escapeHtml(productUrl));

    return wrapBrandEmailLayout(
        "SẢN PHẨM MỚI",
        safeName,
        "Khám phá sản phẩm thể thao chính hãng mới nhất tại StyleStore: " + safeName,
        bodyHtml);
  }

  private String createFeedbackHtmlContent(String fromEmail, String feedbackMessage) {
    String sentTime = ZonedDateTime.now(VIETNAM_ZONE).format(DATE_TIME_FMT) + " (GMT+7)";
    String[] parsed = parseFeedbackTopic(feedbackMessage);
    String topic = parsed[0];
    String messageBody = parsed[1];
    String safeEmail = escapeHtml(fromEmail);
    String safeMessage = escapeHtml(messageBody).replace("\n", "<br/>");
    String replySubject = java.net.URLEncoder.encode(
        "Re: [StyleStore] Phản hồi góp ý của bạn" + (topic != null ? " — " + topic : ""),
        java.nio.charset.StandardCharsets.UTF_8).replace("+", "%20");
    String replyHref = "mailto:" + fromEmail + "?subject=" + replySubject;

    String topicBadgeHtml = (topic != null && !topic.isBlank())
        ? String.format(
            "<div style='margin:0 0 14px 0;'><span style='display:inline-block;background-color:#0A0A0A;color:#FFFFFF;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;padding:4px 10px;border-radius:2px;'>%s</span></div>",
            escapeHtml(topic))
        : "";

    String topicRowHtml = (topic != null && !topic.isBlank())
        ? String.format(
            "<tr><td style='padding:10px 16px;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;color:#71717A;font-weight:600;border-bottom:1px solid #F0F0F0;width:130px;'>Chủ đề</td>"
                + "<td style='padding:10px 16px;font-size:13px;color:#0A0A0A;font-weight:700;border-bottom:1px solid #F0F0F0;'>%s</td></tr>",
            escapeHtml(topic))
        : "";

    String adminUrl = getFrontendBaseUrl() + "/admin";

    String bodyHtml = String.format("""
        <p style="margin:0 0 18px 0;font-size:13.5px;line-height:1.65;color:#525252;">
          Hệ thống vừa ghi nhận một góp ý mới từ khách hàng trên <strong>StyleStore Vietnam</strong>. Vui lòng xem chi tiết bên dưới và phản hồi sớm nhất.
        </p>
        %s
        <!-- Sharp Message Quote Block (zero border-radius avoids curved left bar in Gmail/Outlook) -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E5E5;border-collapse:collapse;margin:0 0 20px 0;">
          <tr>
            <td width="4" style="width:4px;background-color:#0A0A0A;font-size:0;line-height:0;">&nbsp;</td>
            <td style="background-color:#F5F5F5;padding:18px 20px;">
              <p style="margin:0 0 8px 0;font-size:10.5px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#71717A;">Nội dung góp ý</p>
              <p style="margin:0;font-size:14.5px;line-height:1.7;color:#0A0A0A;white-space:pre-wrap;word-break:break-word;">%s</p>
            </td>
          </tr>
        </table>

        <!-- Metadata Table -->
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E5E5;border-collapse:collapse;margin:0 0 22px 0;">
          <tr>
            <td colspan="2" style="background-color:#F5F5F5;padding:9px 16px;border-bottom:1px solid #E5E5E5;font-size:10.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#0A0A0A;">
              Thông tin người gửi
            </td>
          </tr>
          %s
          <tr>
            <td style="padding:10px 16px;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;color:#71717A;font-weight:600;border-bottom:1px solid #F0F0F0;width:130px;">Email</td>
            <td style="padding:10px 16px;font-size:13px;font-weight:700;border-bottom:1px solid #F0F0F0;word-break:break-all;">
              <a href="%s" style="color:#0A0A0A;text-decoration:none;">%s</a>
            </td>
          </tr>
          <tr>
            <td style="padding:10px 16px;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;color:#71717A;font-weight:600;width:130px;">Thời gian gửi</td>
            <td style="padding:10px 16px;font-size:13px;color:#0A0A0A;font-weight:500;">%s</td>
          </tr>
        </table>

        <!-- Action Buttons -->
        <table role="presentation" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding-right:10px;">
              <a href="%s" style="display:inline-block;background-color:#0A0A0A;color:#FFFFFF;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:12px 22px;border-radius:2px;text-decoration:none;border:1px solid #0A0A0A;">
                Trả lời khách hàng &rarr;
              </a>
            </td>
            <td>
              <a href="%s" style="display:inline-block;background-color:#FFFFFF;color:#0A0A0A;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:12px 18px;border-radius:2px;text-decoration:none;border:1px solid #D4D4D4;">
                Mở trang quản trị
              </a>
            </td>
          </tr>
        </table>
        """,
        topicBadgeHtml,
        safeMessage,
        topicRowHtml,
        escapeHtml(replyHref),
        safeEmail,
        sentTime,
        escapeHtml(replyHref),
        escapeHtml(adminUrl));

    return wrapBrandEmailLayout(
        "GÓP Ý KHÁCH HÀNG",
        "Góp ý mới từ khách hàng",
        "Khách hàng " + fromEmail + " vừa gửi góp ý tới StyleStore.",
        bodyHtml,
        "Bạn có thể nhấn Trả lời (Reply) trực tiếp email này để phản hồi khách hàng. Dữ liệu góp ý đã được lưu trong hệ thống quản trị StyleStore.");
  }
}
