import React, { useEffect, useRef, useState } from "react";
import { MessageSquare, Send, Check, AlertCircle } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import feedbackApi from "api/User/Feedback/feedbackApi";
import { useAuth } from "hooks/useAuth";
import { Modal, Input, TextArea, Button } from "components/ui";

const FEEDBACK_TOPICS = [
  "Tư vấn sản phẩm",
  "Hỗ trợ đơn hàng",
  "Báo lỗi website",
  "Góp ý dịch vụ",
];

const MAX_EMAIL_LENGTH = 350;
const MAX_MESSAGE_LENGTH = 1000;
const MIN_MESSAGE_LENGTH = 10;

const FeedbackModal = ({ triggerButton = null }) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [email, setEmail] = useState("");
  const [content, setContent] = useState("");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [syncState, setSyncState] = useState("idle"); // idle | syncing | synced
  const [submittedData, setSubmittedData] = useState(null);
  const prevOpenRef = useRef(false);
  const emailRef = useRef(null);
  const contentRef = useRef(null);
  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const syncStateRef = useRef("idle");

  useEffect(() => {
    syncStateRef.current = syncState;
  }, [syncState]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Only auto-fill email once on open transition so users can freely clear/replace it
  useEffect(() => {
    if (open && !prevOpenRef.current && !email && user?.email) {
      setEmail(user.email);
    }
    prevOpenRef.current = open;
  }, [open, email, user?.email]);

  const validate = () => {
    const next = {};
    const trimmedEmail = email.trim();
    const trimmedContent = content.trim();

    if (!trimmedEmail) {
      next.email = "Vui lòng nhập email để nhận phản hồi.";
    } else if (trimmedEmail.length > MAX_EMAIL_LENGTH) {
      next.email = `Email không được vượt quá ${MAX_EMAIL_LENGTH} ký tự.`;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = "Địa chỉ email không hợp lệ.";
    }

    if (!trimmedContent || trimmedContent.length < MIN_MESSAGE_LENGTH) {
      next.content = `Vui lòng nhập nội dung góp ý tối thiểu ${MIN_MESSAGE_LENGTH} ký tự.`;
    }

    setErrors(next);
    if (next.email) {
      emailRef.current?.focus();
    } else if (next.content) {
      contentRef.current?.focus();
    }
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError("");
    if (!validate()) return;

    const trimmedEmail = email.trim();
    const cleanedContent = content
      .replace(/\r\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    const formattedMessage = topic
      ? `[${topic}] ${cleanedContent}`
      : cleanedContent;

    const reqId = ++requestIdRef.current;

    // Instant optimistic confirmation while syncing in background
    setSubmittedData({
      email: trimmedEmail,
      topic: topic || null,
    });
    setSyncState("syncing");
    setSubmitting(true);

    try {
      await feedbackApi.create({
        email: trimmedEmail,
        message: formattedMessage,
      });
      if (!isMountedRef.current || requestIdRef.current !== reqId) return;
      setSyncState("synced");
      setTopic("");
      setContent("");
      message.success("Cảm ơn bạn! Góp ý đã được gửi đến đội ngũ StyleStore.");
    } catch (err) {
      if (!isMountedRef.current || requestIdRef.current !== reqId) return;
      const serverMsg =
        err?.response?.data?.message ||
        (typeof err?.response?.data === "string" ? err.response.data : null) ||
        "Không thể gửi góp ý lúc này. Vui lòng thử lại sau.";
      // Roll back cleanly so user input is preserved and never silently lost
      setSubmittedData(null);
      setSyncState("idle");
      setSubmitError(serverMsg);
      setOpen(true);
      message.error(serverMsg);
    } finally {
      if (isMountedRef.current && requestIdRef.current === reqId) {
        setSubmitting(false);
      }
    }
  };

  const handleClose = () => {
    setOpen(false);
    setTimeout(() => {
      if (syncStateRef.current !== "syncing") {
        setSubmittedData(null);
        setSyncState("idle");
      }
      setErrors({});
      setSubmitError("");
    }, 200);
  };

  const handleSendAnother = () => {
    requestIdRef.current += 1;
    setSubmittedData(null);
    setSyncState("idle");
    setSubmitting(false);
    setTopic("");
    setContent("");
    setErrors({});
    setSubmitError("");
  };

  const trimmedLength = content.trim().length;
  const remainingToMin = Math.max(0, MIN_MESSAGE_LENGTH - trimmedLength);
  const isMessageReady = trimmedLength >= MIN_MESSAGE_LENGTH;
  const displayedCount =
    content.length > 0 && trimmedLength === 0 ? 0 : content.length;

  return (
    <>
      {triggerButton ? (
        React.cloneElement(triggerButton, { onClick: () => setOpen(true) })
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Gửi góp ý cho StyleStore"
          className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] left-4 sm:left-5 z-sticky inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full bg-[#0C0D10]/90 backdrop-blur-md text-white text-[12px] font-bold uppercase tracking-[0.08em] border border-white/20 hover:bg-[#E07A2F] hover:border-[#E07A2F] transition-all duration-200 cursor-pointer shadow-lg"
        >
          <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Góp ý</span>
        </button>
      )}

      <Modal
        open={open}
        onClose={handleClose}
        showClose={true}
        theme="store"
        title="Góp ý & Hỗ trợ"
        subtitle="Phản hồi của bạn giúp StyleStore phục vụ tốt hơn mỗi ngày."
        size="sm"
        className="border-[#0A0A0A]/15"
      >
        {submittedData ? (
          <div className="flex flex-col items-center text-center py-5">
            <div className="w-14 h-14 rounded-[2px] bg-[#0A0A0A] text-white flex items-center justify-center mb-4">
              <Check className="w-7 h-7 stroke-[2.5]" aria-hidden="true" />
            </div>
            <h3 className="ss-athletic-heading text-[26px] text-[#0A0A0A] tracking-[0.01em]">
              Đã tiếp nhận góp ý
            </h3>
            {submittedData.topic && (
              <span className="mt-2 inline-flex items-center px-2.5 py-1 rounded-[2px] bg-[#F5F5F5] border border-[#E5E5E5] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#0A0A0A]">
                {submittedData.topic}
              </span>
            )}
            <p className="text-[13.5px] text-[#525252] mt-3 leading-relaxed max-w-[340px]">
              Đội ngũ StyleStore sẽ phản hồi qua email{" "}
              <strong className="text-[#0A0A0A] font-semibold break-all">
                {submittedData.email}
              </strong>{" "}
              trong thời gian sớm nhất.
            </p>
            <div
              className="mt-3 inline-flex items-center gap-2 text-[12px] text-[#71717A]"
              aria-live="polite"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  syncState === "syncing"
                    ? "bg-[#0A0A0A] animate-pulse"
                    : "bg-[#047857]"
                }`}
                aria-hidden="true"
              />
              <span>
                {syncState === "syncing"
                  ? "Đang đồng bộ tới hệ thống trong nền..."
                  : "Đã lưu và gửi tới đội ngũ StyleStore"}
              </span>
            </div>
            <div className="mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full">
              <Button
                variant="secondary"
                className="w-full sm:w-auto min-h-[44px]"
                onClick={handleSendAnother}
              >
                Gửi góp ý khác
              </Button>
              <Button
                variant="primary"
                className="w-full sm:w-auto min-h-[44px]"
                onClick={() => {
                  setTopic("");
                  setContent("");
                  setSubmittedData(null);
                  setSyncState("idle");
                  handleClose();
                }}
              >
                Đóng
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            noValidate
          >
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.05em] text-[#525252]">
                Chủ đề{" "}
                <span className="font-normal normal-case tracking-normal text-[#71717A]">
                  (không bắt buộc)
                </span>
              </span>
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Chọn chủ đề góp ý"
              >
                {FEEDBACK_TOPICS.map((item) => {
                  const active = topic === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={submitting}
                      aria-pressed={active}
                      onClick={() => setTopic(active ? "" : item)}
                      className={[
                        "min-h-[34px] px-3 rounded-[2px] border text-[12.5px] font-medium transition-colors duration-fast cursor-pointer whitespace-nowrap",
                        "disabled:opacity-50 disabled:cursor-not-allowed",
                        active
                          ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                          : "bg-[#F5F5F5] border-[#E5E5E5] text-[#0A0A0A] hover:border-[#0A0A0A]",
                      ].join(" ")}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <Input
              ref={emailRef}
              label="Email nhận phản hồi"
              type="email"
              inputMode="email"
              required
              maxLength={MAX_EMAIL_LENGTH}
              autoComplete="email"
              placeholder="ban@gmail.com"
              value={email}
              error={errors.email}
              disabled={submitting}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: "" }));
                if (submitError) setSubmitError("");
              }}
            />

            <div className="flex flex-col gap-1.5">
              <TextArea
                ref={contentRef}
                label="Nội dung góp ý"
                required
                rows={4}
                maxLength={MAX_MESSAGE_LENGTH}
                placeholder="câu hỏi sản phẩm hoặc đề xuất cải thiện..."
                value={content}
                error={errors.content}
                disabled={submitting}
                textareaClassName="resize-none leading-relaxed"
                onChange={(e) => {
                  setContent(e.target.value);
                  if (errors.content) setErrors((p) => ({ ...p, content: "" }));
                  if (submitError) setSubmitError("");
                }}
              />
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span
                  className={
                    isMessageReady ? "text-[#047857] " : "text-[#71717A]"
                  }
                >
                  {isMessageReady
                    ? "Đã đủ độ dài tối thiểu"
                    : trimmedLength > 0
                      ? `Còn thiếu ${remainingToMin} ký tự (tối thiểu ${MIN_MESSAGE_LENGTH})`
                      : `Tối thiểu ${MIN_MESSAGE_LENGTH} ký tự`}
                </span>
                <span
                  className={`tabular-nums ${
                    content.length >= MAX_MESSAGE_LENGTH - 100
                      ? "text-[#B45309] font-medium"
                      : "text-[#71717A]"
                  }`}
                >
                  {displayedCount}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 px-3 py-2.5 rounded-[2px] bg-[#FEF2F2] border border-[#FECACA] text-[12.5px] text-[#B91C1C]"
              >
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2 border-t border-[#F0F0F0]">
              <Button
                variant="secondary"
                className="w-full sm:w-auto min-h-[44px]"
                onClick={handleClose}
                disabled={submitting}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="w-full sm:w-auto min-h-[44px] uppercase tracking-[0.04em]"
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
