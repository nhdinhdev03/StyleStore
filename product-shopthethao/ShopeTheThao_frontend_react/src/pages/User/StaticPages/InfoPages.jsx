import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  ShieldCheck,
  Truck,
  RotateCcw,
  Award,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { toast as message } from "components/ui/Toast";
import feedbackApi from "api/User/Feedback/feedbackApi";
import { ROUTES } from "constants/routeConstants";
import { Breadcrumb, Button, Input, TextArea } from "components/ui";

export const AboutPage = () => (
  <div className="bg-white pb-16">
    <div className="bg-white border-b border-[#E5E5E5]">
      <div className="ss-container py-10 sm:py-14">
        <Breadcrumb
          items={[{ label: "Trang chủ", to: ROUTES.HOME }, { label: "Giới thiệu" }]}
          className="pt-0 pb-3"
        />
        <p className="text-[12.5px] font-mono uppercase tracking-[0.2em] text-[#C8102E] font-bold m-0">
          Về StyleStore
        </p>
        <h1 className="ss-athletic-heading text-4xl sm:text-5xl font-extrabold text-[#0A0A0A] mt-2 max-w-2xl leading-[0.96] m-0">
          Trang Bị Thể Thao Chuẩn Mực Cho Thế Hệ Vận Động Hiện Đại.
        </h1>
        <p className="text-base text-ink-secondary mt-4 max-w-2xl leading-relaxed">
          StyleStore được xây dựng với mục tiêu đơn giản hóa hành trình chọn mua trang phục, giày chạy bộ và phụ kiện thể thao chính hãng tại Việt Nam — tập trung vào chất lượng thực tế, thông tin minh bạch và trải nghiệm mua sắm tinh gọn.
        </p>
      </div>
    </div>

    <div className="ss-container pt-12">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            Icon: Award,
            title: "Tuyển chọn khắt khe",
            desc: "Chỉ phân phối các dòng sản phẩm đạt chuẩn chất liệu, độ bền và công năng vận động.",
          },
          {
            Icon: Truck,
            title: "Giao nhận minh bạch",
            desc: "Cập nhật trạng thái đơn hàng theo thời gian thực từ kho đóng gói đến tay người nhận.",
          },
          {
            Icon: RotateCcw,
            title: "Đổi size không rào cản",
            desc: "Hỗ trợ đổi kích cỡ trong 30 ngày để bạn luôn tự tin khi đặt hàng trực tuyến.",
          },
          {
            Icon: ShieldCheck,
            title: "An toàn dữ liệu",
            desc: "Bảo vệ thông tin tài khoản và đơn hàng với xác thực hiện đại và kiểm tra tồn kho trực tiếp.",
          },
        ].map(({ Icon, title, desc }) => (
          <div key={title} className="p-6 bg-[#F5F5F5] border border-[#E5E5E5]">
            <div className="w-10 h-10 rounded-[2px] bg-[#0A0A0A] text-white flex items-center justify-center mb-4">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-display font-bold text-ink">{title}</h2>
            <p className="text-sm text-ink-secondary mt-1.5 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 p-8 sm:p-12 bg-[#0A0A0A] text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="ss-athletic-heading text-3xl font-extrabold text-white m-0 leading-none">
            Sẵn Sàng Nâng Cấp Trang Bị Tập Luyện?
          </h2>
          <p className="text-sm text-white/75 mt-2 m-0">
            Khám phá toàn bộ danh mục sản phẩm chính hãng đang sẵn kho.
          </p>
        </div>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 min-h-[46px] px-7 rounded-[2px] bg-white text-[#0A0A0A] text-[13.5px] font-bold uppercase tracking-[0.08em] hover:bg-[#E5E5E5] transition-colors w-fit shrink-0 no-underline"
        >
          <span>Khám phá cửa hàng</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  </div>
);

export const ContactPage = () => {
  const [email, setEmail] = useState("");
  const [content, setContent] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Vui lòng nhập email hợp lệ.";
    }
    if (!content.trim() || content.trim().length < 10) {
      next.content = "Vui lòng nhập nội dung tối thiểu 10 ký tự.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await feedbackApi.create({ email: email.trim(), message: content.trim() });
      setSent(true);
      setEmail("");
      setContent("");
      message.success("Đã gửi tin nhắn hỗ trợ thành công.");
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể gửi tin nhắn lúc này."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-canvas pb-16">
      <div className="bg-surface border-b border-line">
        <div className="ss-container py-8">
          <Breadcrumb
            items={[{ label: "Trang chủ", to: ROUTES.HOME }, { label: "Liên hệ" }]}
            className="pt-0 pb-2"
          />
          <h1 className="ss-athletic-heading text-4xl font-extrabold text-[#0A0A0A] leading-none m-0">
            Liên Hệ & Hỗ Trợ Khách Hàng
          </h1>
          <p className="text-sm text-ink-secondary mt-1.5">
            Đội ngũ tư vấn sản phẩm và hỗ trợ đơn hàng luôn sẵn sàng phản hồi.
          </p>
        </div>
      </div>

      <div className="ss-container pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 flex flex-col gap-4">
            {[
              {
                Icon: MapPin,
                label: "Cửa hàng chính",
                value: "128 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
              },
              { Icon: Phone, label: "Hotline hỗ trợ", value: "1900 6868" },
              { Icon: Mail, label: "Email chăm sóc khách hàng", value: "support@stylestore.vn" },
              { Icon: Clock, label: "Giờ làm việc", value: "Thứ 2 – Chủ nhật: 08:00 – 21:00" },
            ].map(({ Icon, label, value }) => (
              <div
                key={label}
                className="p-5 rounded-md bg-surface border border-line flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-sm bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.05em] text-ink-muted">
                    {label}
                  </p>
                  <p className="text-sm font-semibold text-ink mt-1">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 bg-surface border border-line rounded-md p-6 sm:p-8">
            <h2 className="text-xl font-display font-bold text-ink mb-1">
              Gửi yêu cầu trực tuyến
            </h2>
            <p className="text-xs text-ink-muted mb-6">
              Tin nhắn sẽ được chuyển thẳng đến hệ thống tiếp nhận của StyleStore.
            </p>

            {sent ? (
              <div className="py-8 text-center flex flex-col items-center gap-3">
                <CheckCircle2 className="w-10 h-10 text-[var(--ss-success)]" aria-hidden="true" />
                <h3 className="text-base font-display font-bold text-ink">
                  Đã ghi nhận yêu cầu của bạn
                </h3>
                <p className="text-sm text-ink-secondary max-w-md">
                  Cảm ơn bạn đã liên hệ. Đội ngũ StyleStore sẽ phản hồi qua email trong vòng 24 giờ làm việc.
                </p>
                <Button variant="secondary" size="sm" onClick={() => setSent(false)}>
                  Gửi yêu cầu khác
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <Input
                  label="Email của bạn"
                  type="email"
                  required
                  placeholder="ban@gmail.com"
                  value={email}
                  error={errors.email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: "" }));
                  }}
                />
                <TextArea
                  label="Nội dung cần hỗ trợ"
                  required
                  rows={5}
                  placeholder="Mô tả câu hỏi về sản phẩm, kích cỡ hoặc mã đơn hàng của bạn..."
                  value={content}
                  error={errors.content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    if (errors.content) setErrors((p) => ({ ...p, content: "" }));
                  }}
                />
                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    leftIcon={<Send className="w-4 h-4" />}
                  >
                    Gửi tin nhắn
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const POLICY_CONTENT = {
  shipping: {
    title: "Chính sách vận chuyển",
    sections: [
      {
        heading: "1. Biểu phí vận chuyển",
        body: "Miễn phí vận chuyển toàn quốc cho đơn hàng có giá trị sau giảm giá từ 500.000₫. Với đơn hàng dưới 500.000₫, phí giao hàng tiêu chuẩn đồng giá 30.000₫.",
      },
      {
        heading: "2. Thời gian giao hàng dự kiến",
        body: "Nội thành TP. Hồ Chí Minh và Hà Nội: 1–2 ngày làm việc. Các tỉnh thành khác: 2–4 ngày làm việc kể từ thời điểm đơn hàng được xác nhận.",
      },
      {
        heading: "3. Kiểm tra khi nhận hàng",
        body: "Khách hàng được kiểm tra ngoại quan hộp hàng, đúng mẫu mã và kích cỡ trước khi thanh toán đơn COD.",
      },
    ],
  },
  returns: {
    title: "Chính sách đổi trả & bảo hành",
    sections: [
      {
        heading: "1. Thời hạn đổi trả 30 ngày",
        body: "StyleStore hỗ trợ đổi kích cỡ hoặc hoàn trả trong vòng 30 ngày kể từ ngày giao hàng thành công.",
      },
      {
        heading: "2. Điều kiện sản phẩm",
        body: "Sản phẩm còn nguyên tem mác, hộp gốc, chưa qua sử dụng hoặc giặt tẩy và không bị hư hại do tác động bên ngoài.",
      },
      {
        heading: "3. Lỗi từ nhà sản xuất",
        body: "Miễn phí 100% chi phí vận chuyển hai chiều và đổi mới sản phẩm nếu phát hiện lỗi đường may, bung keo hoặc giao nhầm phân loại.",
      },
    ],
  },
  privacy: {
    title: "Chính sách bảo mật thông tin",
    sections: [
      {
        heading: "1. Mục đích thu thập thông tin",
        body: "StyleStore chỉ thu thập họ tên, email, số điện thoại và địa chỉ giao hàng nhằm xác nhận đơn hàng, giao nhận và hỗ trợ sau bán hàng.",
      },
      {
        heading: "2. Bảo vệ mật khẩu & phiên đăng nhập",
        body: "Mật khẩu người dùng được mã hóa một chiều bằng thuật toán BCrypt và không bao giờ hiển thị hoặc chia sẻ cho bên thứ ba.",
      },
      {
        heading: "3. Quyền kiểm soát của khách hàng",
        body: "Bạn có thể cập nhật thông tin cá nhân, đổi mật khẩu hoặc yêu cầu hỗ trợ bảo mật trực tiếp tại trang Hồ sơ cá nhân.",
      },
    ],
  },
};

export const PolicyPage = () => {
  const { type } = useParams();
  const policy = POLICY_CONTENT[type] || POLICY_CONTENT.shipping;

  return (
    <div className="bg-canvas pb-16">
      <div className="bg-surface border-b border-line">
        <div className="ss-container-narrow py-8">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: policy.title },
            ]}
            className="pt-0 pb-2"
          />
          <h1 className="ss-athletic-heading text-4xl font-extrabold text-[#0A0A0A] leading-none m-0">
            {policy.title}
          </h1>
        </div>
      </div>

      <div className="ss-container-narrow pt-8">
        <div className="bg-surface border border-line rounded-md p-6 sm:p-10 flex flex-col gap-6">
          {policy.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-lg font-display font-bold text-ink">{s.heading}</h2>
              <p className="text-sm sm:text-base text-ink-secondary mt-2 leading-relaxed">
                {s.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
