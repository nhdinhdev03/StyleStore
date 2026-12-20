import React, { useState } from "react";
import { MessageSquare, Send, CheckCircle2 } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import feedbackApi from "api/User/Feedback/feedbackApi";
import { Modal, Input, TextArea, Button } from "components/ui";

const FeedbackModal = ({ triggerButton = null }) => {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [content, setContent] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) {
      next.email = "Vui lòng nhập email để nhận phản hồi.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Địa chỉ email không hợp lệ.";
    }
    if (!content.trim() || content.trim().length < 10) {
      next.content = "Vui lòng nhập nội dung góp ý ít nhất 10 ký tự.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await feedbackApi.create({
        email: email.trim(),
        message: content.trim(),
      });
      setSubmitted(true);
      message.success("Cảm ơn bạn! Góp ý đã được gửi đến đội ngũ StyleStore.");
    } catch (err) {
      const serverMsg =
        err?.response?.data?.message ||
        (typeof err?.response?.data === "string" ? err.response.data : null) ||
        "Không thể gửi góp ý lúc này. Vui lòng thử lại sau.";
      message.error(serverMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setTimeout(() => {
      setSubmitted(false);
      setErrors({});
    }, 200);
  };

  return (
    <>
      {triggerButton ? (
        React.cloneElement(triggerButton, { onClick: () => setOpen(true) })
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Gửi góp ý cho StyleStore"
          className="fixed bottom-5 left-5 z-sticky inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-[2px] bg-white text-[#0A0A0A] text-[12.5px] font-bold uppercase tracking-[0.06em] border border-[#0A0A0A]/25 hover:border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white transition-colors duration-fast cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Góp ý</span>
        </button>
      )}

      <Modal
        open={open}
        onClose={handleClose}
        title="Gửi góp ý & Hỗ trợ"
        subtitle="Mọi phản hồi của bạn giúp StyleStore hoàn thiện dịch vụ mỗi ngày."
        size="sm"
      >
        {submitted ? (
          <div className="flex flex-col items-center text-center py-6">
            <div className="w-12 h-12 rounded-full bg-[var(--ss-success-bg)] text-[var(--ss-success)] flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="text-base font-display font-bold text-ink">
              Đã tiếp nhận góp ý
            </h3>
            <p className="text-sm text-ink-secondary mt-1.5">
              Chúng tôi sẽ phản hồi qua email <strong>{email}</strong> trong thời gian sớm nhất.
            </p>
            <Button
              variant="primary"
              className="mt-5"
              onClick={() => {
                setEmail("");
                setContent("");
                handleClose();
              }}
            >
              Đóng
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <Input
              label="Email nhận phản hồi"
              type="email"
              required
              autoComplete="email"
              placeholder="ban@gmail.com"
              value={email}
              error={errors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: "" }));
              }}
            />
            <TextArea
              label="Nội dung góp ý"
              required
              rows={4}
              placeholder="Chia sẻ trải nghiệm mua sắm, câu hỏi sản phẩm hoặc đề xuất cải thiện..."
              value={content}
              error={errors.content}
              onChange={(e) => {
                setContent(e.target.value);
                if (errors.content) setErrors((p) => ({ ...p, content: "" }));
              }}
            />
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="secondary" onClick={handleClose} disabled={submitting}>
                Hủy
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={submitting}
                leftIcon={<Send className="w-4 h-4" />}
              >
                Gửi góp ý
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
};

export default FeedbackModal;
