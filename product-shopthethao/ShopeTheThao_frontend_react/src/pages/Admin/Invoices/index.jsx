import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getUploadImageUrl } from "config/env";
import { Table, Row, Space, Button, Tooltip, Tabs, Modal, Form, Input, Select, Image, Tag, Descriptions, Empty, Typography, Card, Col } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import {
  Truck,
  Eye,
  Check,
  XCircle,
  RotateCcw,
  Printer,
  Receipt,
  Clock,
  CheckCircle2,
  Phone,
  MapPin,
  CreditCard,
  Banknote,
  AlertTriangle,
} from "lucide-react";
import { StatusBadge } from "components/ui";
import { formatVND } from "context/ShopContext";
import PrintInvoiceModal from "components/Admin/Invoices/PrintInvoiceModal";
import AdminPaymentPanel from "components/Admin/Invoices/AdminPaymentPanel";

import { User as UserOutlined, Calendar as CalendarOutlined, Tag as TagOutlined, ShoppingBag as ShoppingOutlined } from "lucide-react";


import dayjs from "dayjs";
import { invoicesApi } from "api/Admin";
import cancelReasonApi from "api/Admin/cancelReason/CancelReasonApi";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import ResponsiveRowActions from "components/Admin/common/ResponsiveRowActions";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import "./invoices.scss";
const { Text } = Typography;


const formatOrderCode = (rawId) => {
  const num = parseInt(String(rawId ?? "").replace("#", ""), 10);
  if (Number.isNaN(num)) return String(rawId || "—");
  return `#INV-${String(num).padStart(5, "0")}`;
};

const getRelativeOrderAge = (orderDate) => {
  if (!orderDate) return { label: "", level: "normal" };
  const parsed = dayjs(orderDate);
  if (!parsed.isValid()) return { label: "", level: "normal" };
  const diffMins = Math.max(0, dayjs().diff(parsed, "minute"));
  if (diffMins < 5) return { label: "Vừa đặt", level: "new" };
  if (diffMins < 60) return { label: `${diffMins} phút trước`, level: "new" };
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return {
      label: `${diffHours} giờ trước`,
      level: diffHours >= 12 ? "warn" : "normal",
    };
  }
  const diffDays = Math.floor(diffHours / 24);
  return {
    label: `${diffDays} ngày trước`,
    level: diffDays >= 1 ? "urgent" : "normal",
  };
};

const renderPaymentMeta = (record) => {
  const method = String(record?.paymentMethod || "COD").toUpperCase();
  const status = String(record?.paymentStatus || "").toUpperCase();
  const isCod = method === "COD" || method === "TIỀN MẶT" || method === "CASH";
  const statusMetaMap = {
    PAID: { label: "Đã thanh toán", dot: "bg-[#10B981]", text: "text-[#047857]" },
    COMPLETED: { label: "Đã thanh toán", dot: "bg-[#10B981]", text: "text-[#047857]" },
    SUCCESS: { label: "Đã thanh toán", dot: "bg-[#10B981]", text: "text-[#047857]" },
    REFUNDED: { label: "Đã hoàn tiền", dot: "bg-[#7C3AED]", text: "text-[#6D28D9]" },
    FAILED: { label: "Thất bại / Hủy", dot: "bg-[#DC2626]", text: "text-[#B91C1C]" },
    EXPIRED: { label: "Hết hạn TT", dot: "bg-[#EA580C]", text: "text-[#C2410C]" },
    PENDING: { label: isCod ? "Thu khi giao" : "Chờ chuyển khoản", dot: "bg-[#D97706]", text: "text-[#B45309]" },
    UNPAID: { label: isCod ? "Thu khi giao" : "Chưa thanh toán", dot: "bg-[#94A3B8]", text: "text-[#71717a]" },
  };
  const statusMeta = statusMetaMap[status] || statusMetaMap.UNPAID;

  return (
    <div className="flex flex-col gap-1 items-start">
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${
          isCod
            ? "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
            : "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]"
        }`}
      >
        {isCod ? <Banknote size={12} /> : <CreditCard size={12} />}
        {isCod ? "COD" : record?.paymentMethod === "BANK_TRANSFER" ? "VietQR" : record?.paymentMethod || "Online"}
      </span>
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-medium ${statusMeta.text}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
        {statusMeta.label}
      </span>
    </div>
  );
};

const Invoices = () => {
  const isMobile = useIsMobileViewport(768);
  const [searchParams] = useSearchParams();
  const openedOrderParamRef = useRef(null);
  const [pendingInvoices, setPendingInvoices] = useState([]);
  const [shippingInvoices, setShippingInvoices] = useState([]);
  const [deliveredInvoices, setDeliveredInvoices] = useState([]);
  const [cancelledInvoices, setCancelledInvoices] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [printModalVisible, setPrintModalVisible] = useState(false);
  const [invoiceDetails, setInvoiceDetails] = useState(null);
  const [mobileDetailOrder, setMobileDetailOrder] = useState(null); // { record, type }
  const [loading, setLoading] = useState(false);
  const [updateModal, setUpdateModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [cancelReasons, setCancelReasons] = useState([]);
  const [activeTab, setActiveTab] = useState("1");

  // Search, filter & sort states (server-side across ALL invoices in each status)
  const [pendingSearchInput, setPendingSearchInput] = useState("");
  const [shippingSearchInput, setShippingSearchInput] = useState("");
  const [deliveredSearchInput, setDeliveredSearchInput] = useState("");
  const [cancelledSearchInput, setCancelledSearchInput] = useState("");
  const [pendingSearchText, setPendingSearchText] = useState("");
  const [shippingSearchText, setShippingSearchText] = useState("");
  const [deliveredSearchText, setDeliveredSearchText] = useState("");
  const [cancelledSearchText, setCancelledSearchText] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("NEWEST");
  const [statusCounts, setStatusCounts] = useState({
    pending: 0,
    shipping: 0,
    delivered: 0,
    cancelled: 0,
  });
  const searchTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  // Separate pagination states for each tab (default 10 rows for clearer scanning)
  const [pendingPagination, setPendingPagination] = useState({
    currentPage: 1,
    pageSize: 10,
    totalItems: 0,
  });

  const [shippingPagination, setShippingPagination] = useState({
    currentPage: 1,
    pageSize: 10,
    totalItems: 0,
  });

  const [deliveredPagination, setDeliveredPagination] = useState({
    currentPage: 1,
    pageSize: 10,
    totalItems: 0,
  });

  const [cancelledPagination, setCancelledPagination] = useState({
    currentPage: 1,
    pageSize: 10,
    totalItems: 0,
  });

  // Handle page size change for each tab
  const handlePageSizeChange = (value, type) => {
    switch (type) {
      case 'pending':
        setPendingPagination(prev => ({ ...prev, pageSize: value, currentPage: 1 }));
        break;
      case 'shipping':
        setShippingPagination(prev => ({ ...prev, pageSize: value, currentPage: 1 }));
        break;
      case 'delivered':
        setDeliveredPagination(prev => ({ ...prev, pageSize: value, currentPage: 1 }));
        break;
      case 'cancelled':
        setCancelledPagination(prev => ({ ...prev, pageSize: value, currentPage: 1 }));
        break;
      default:
        break;
    }
  };

  // Form instances
  const [updateForm] = Form.useForm();

  const refreshStatusCounts = async () => {
    const counts = await invoicesApi.getStatusCounts();
    if (counts) {
      setStatusCounts({
        pending: Number(counts.pending || 0),
        shipping: Number(counts.shipping || 0),
        delivered: Number(counts.delivered || 0),
        cancelled: Number(counts.cancelled || 0),
      });
    }
  };

  useEffect(() => {
    fetchCancelReasons();
    refreshStatusCounts();
  }, []);

  useEffect(() => {
    const fetchPendingInvoices = async () => {
      setLoading(true);
      try {
        const response = await invoicesApi.getPending(
          pendingPagination.currentPage,
          pendingPagination.pageSize,
          { search: pendingSearchText, payment: paymentFilter, sortBy }
        );
        setPendingInvoices(response.data);
        setPendingPagination(prev => ({ ...prev, totalItems: response.totalItems }));
      } catch (error) {
        message.error("Không thể tải dữ liệu hóa đơn chờ xử lý!");
      } finally {
        setLoading(false);
      }
    };

    fetchPendingInvoices();
  }, [pendingPagination.currentPage, pendingPagination.pageSize, pendingSearchText, paymentFilter, sortBy]);

  useEffect(() => {
    const fetchShippingInvoices = async () => {
      setLoading(true);
      try {
        const response = await invoicesApi.getShipping(
          shippingPagination.currentPage,
          shippingPagination.pageSize,
          { search: shippingSearchText, payment: paymentFilter, sortBy }
        );
        setShippingInvoices(response.data);
        setShippingPagination(prev => ({ ...prev, totalItems: response.totalItems }));
      } catch (error) {
        message.error("Không thể tải dữ liệu hóa đơn đang giao!");
      } finally {
        setLoading(false);
      }
    };

    fetchShippingInvoices();
  }, [shippingPagination.currentPage, shippingPagination.pageSize, shippingSearchText, paymentFilter, sortBy]);

  useEffect(() => {
    const fetchDeliveredInvoices = async () => {
      setLoading(true);
      try {
        const response = await invoicesApi.getDelivered(
          deliveredPagination.currentPage,
          deliveredPagination.pageSize,
          { search: deliveredSearchText, payment: paymentFilter, sortBy }
        );
        setDeliveredInvoices(response.data);
        setDeliveredPagination(prev => ({ ...prev, totalItems: response.totalItems }));
      } catch (error) {
        message.error("Không thể tải dữ liệu hóa đơn đã giao!");
      } finally {
        setLoading(false);
      }
    };

    fetchDeliveredInvoices();
  }, [deliveredPagination.currentPage, deliveredPagination.pageSize, deliveredSearchText, paymentFilter, sortBy]);

  useEffect(() => {
    const fetchCancelledInvoices = async () => {
      setLoading(true);
      try {
        const response = await invoicesApi.getCancelled(
          cancelledPagination.currentPage,
          cancelledPagination.pageSize,
          { search: cancelledSearchText, payment: paymentFilter, sortBy }
        );
        setCancelledInvoices(response.data);
        setCancelledPagination(prev => ({ ...prev, totalItems: response.totalItems }));
      } catch (error) {
        message.error("Không thể tải dữ liệu hóa đơn đã hủy!");
      } finally {
        setLoading(false);
      }
    };

    fetchCancelledInvoices();
  }, [cancelledPagination.currentPage, cancelledPagination.pageSize, cancelledSearchText, paymentFilter, sortBy]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const [pendingRes, shippingRes, deliveredRes, cancelledRes, countsRes] =
        await Promise.all([
          invoicesApi.getPending(
            pendingPagination.currentPage,
            pendingPagination.pageSize,
            { search: pendingSearchText, payment: paymentFilter, sortBy }
          ),
          invoicesApi.getShipping(
            shippingPagination.currentPage,
            shippingPagination.pageSize,
            { search: shippingSearchText, payment: paymentFilter, sortBy }
          ),
          invoicesApi.getDelivered(
            deliveredPagination.currentPage,
            deliveredPagination.pageSize,
            { search: deliveredSearchText, payment: paymentFilter, sortBy }
          ),
          invoicesApi.getCancelled(
            cancelledPagination.currentPage,
            cancelledPagination.pageSize,
            { search: cancelledSearchText, payment: paymentFilter, sortBy }
          ),
          invoicesApi.getStatusCounts(),
        ]);
      setPendingInvoices(pendingRes.data);
      setPendingPagination((prev) => ({
        ...prev,
        totalItems: pendingRes.totalItems,
      }));
      setShippingInvoices(shippingRes.data);
      setShippingPagination((prev) => ({
        ...prev,
        totalItems: shippingRes.totalItems,
      }));
      setDeliveredInvoices(deliveredRes.data);
      setDeliveredPagination((prev) => ({
        ...prev,
        totalItems: deliveredRes.totalItems,
      }));
      setCancelledInvoices(cancelledRes.data);
      setCancelledPagination((prev) => ({
        ...prev,
        totalItems: cancelledRes.totalItems,
      }));
      if (countsRes) {
        setStatusCounts({
          pending: Number(countsRes.pending || 0),
          shipping: Number(countsRes.shipping || 0),
          delivered: Number(countsRes.delivered || 0),
          cancelled: Number(countsRes.cancelled || 0),
        });
      }
    } catch (error) {
      message.error("Không thể lấy danh sách hóa đơn!");
    } finally {
      setLoading(false);
    }
  };

  const fetchCancelReasons = async () => {
    try {
      const response = await cancelReasonApi.getList();
      setCancelReasons(response.data);
    } catch (error) {
      console.error("Error fetching cancel reasons:", error); // Debug log
      message.error("Không thể lấy danh sách lý do hủy");
    }
  };

  // Helper function to extract numeric ID from invoiceId string
  const getNumericId = (invoiceId) => {
    if (invoiceId === null || invoiceId === undefined) return null;
    const parsed = parseInt(String(invoiceId).replace("#", ""), 10);
    return Number.isNaN(parsed) ? null : parsed;
  };

  const mapStatusToTabKey = (statusValue) => {
    const normalized = String(statusValue || "").toUpperCase();
    if (normalized === "SHIPPING") return "2";
    if (normalized === "DELIVERED") return "3";
    if (normalized === "CANCELLED" || normalized === "RETURNED") return "4";
    return "1";
  };

  const DetailedInvoices = async (invoiceId) => {
    try {
      const numericId = getNumericId(invoiceId);
      if (!numericId) {
        message.error("ID hóa đơn không hợp lệ!");
        return;
      }
      const response = await invoicesApi.getById(numericId);
      setInvoiceDetails({
        ...response.data,
        orderDate: dayjs(response.data.orderDate),
      });
      setIsModalVisible(true);
      return response.data;
    } catch (error) {
      message.error("Không thể lấy chi tiết hóa đơn!");
      return null;
    }
  };

  useEffect(() => {
    const orderIdParam = searchParams.get("orderId");
    if (!orderIdParam || openedOrderParamRef.current === orderIdParam) return;
    openedOrderParamRef.current = orderIdParam;

    (async () => {
      const data = await DetailedInvoices(orderIdParam);
      const tabKey = mapStatusToTabKey(data?.status);
      setActiveTab(tabKey);
      if (tabKey === "1") {
        setPendingSearchInput(orderIdParam);
        setPendingSearchText(orderIdParam);
      } else if (tabKey === "2") {
        setShippingSearchInput(orderIdParam);
        setShippingSearchText(orderIdParam);
      } else if (tabKey === "3") {
        setDeliveredSearchInput(orderIdParam);
        setDeliveredSearchText(orderIdParam);
      } else {
        setCancelledSearchInput(orderIdParam);
        setCancelledSearchText(orderIdParam);
      }
    })();
  }, [searchParams]);
  const updateInvoiceStatus = async (invoiceId, newStatus) => {
    try {
      const numericId = getNumericId(invoiceId);
      if (!numericId) {
        message.error("ID hóa đơn không hợp lệ!");
        return;
      }
      await invoicesApi.updateStatus(numericId, {
        status: newStatus,
        cancelReasonId: null,
        note: null,
      });
      message.success("Cập nhật trạng thái thành công!");
      fetchInvoices(); // Cập nhật lại dữ liệu
    } catch (error) {
      message.error("Cập nhật trạng thái thất bại!");
    }
  };

  // Handle status update with confirmation
  const handleStatusUpdate = async (invoiceId, newStatus) => {
    try {
      if (newStatus === "CANCELLED") {
        setSelectedInvoice({ id: invoiceId });
        setUpdateModal(true);
        return;
      }

      Modal.confirm({
        title: "Xác nhận thay đổi trạng thái",
        content: `Bạn có chắc muốn ${
          newStatus === "SHIPPING" ? "xác nhận" : "giao"
        } đơn hàng này?`,
        okText: "Xác nhận",
        cancelText: "Hủy",
        onOk: async () => {
          try {
            const numericId = getNumericId(invoiceId);
            await invoicesApi.updateStatus(numericId, {
              status: newStatus,
              cancelReasonId: null,
              note: null,
            });
            message.success("Cập nhật trạng thái thành công!");
            await fetchInvoices();
          } catch (error) {
            message.error("Cập nhật trạng thái thất bại: " + error.message);
          }
        },
      });
    } catch (error) {
      message.error("Có lỗi xảy ra: " + error.message);
    }
  };

  // Handle cancellation with reason
  const handleCancellation = async (values) => {
    try {
      setUpdateLoading(true);
      const { cancelReasonId, note } = values;

      if (!cancelReasonId) {
        message.error("Vui lòng chọn lý do hủy");
        return;
      }

      await invoicesApi.updateStatus(getNumericId(selectedInvoice.id), {
        status: "CANCELLED",
        cancelReasonId: cancelReasonId,
        note: note || null,
      });

      message.success("Đã hủy đơn hàng và gửi email xin lỗi kèm lý do tới khách hàng.");
      setUpdateModal(false);
      updateForm.resetFields();
      fetchInvoices();
    } catch (error) {
      message.error(
        "Hủy đơn hàng thất bại: " + (error.response?.data || error.message)
      );
    } finally {
      setUpdateLoading(false);
    }
  };

  const generateUniqueId = (() => {
    let counter = 0;
    return () => `row-${counter++}`;
  })();

  // Cancel reason modal
  const renderCancelModal = () => (
    <Modal
      title={
        selectedInvoice?.id
          ? `Hủy đơn hàng ${formatOrderCode(selectedInvoice.id)}`
          : "Hủy đơn hàng"
      }
      open={updateModal}
      onCancel={() => {
        if (updateLoading) return;
        setUpdateModal(false);
        setSelectedInvoice(null);
        updateForm.resetFields();
      }}
      footer={null}
      centered
      destroyOnClose
      maskClosable={!updateLoading}
    >
      <Form
        form={updateForm}
        name="cancelForm"
        onFinish={handleCancellation}
        layout="vertical"
      >
        <div className="mb-4 px-3.5 py-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[12.5px] text-[#7F1D1D] leading-relaxed">
          Khi xác nhận hủy, hệ thống sẽ tự động gửi{" "}
          <strong>email xin lỗi kèm lý do hủy và ghi chú bên dưới</strong> tới
          khách hàng, đồng thời hoàn lại tồn kho và mã giảm giá (nếu có).
        </div>

        <Form.Item
          name="cancelReasonId"
          label="Lý do hủy (sẽ gửi cho khách hàng)"
          rules={[{ required: true, message: "Vui lòng chọn lý do hủy" }]}
        >
          <Select placeholder="Chọn lý do hủy">
            {cancelReasons.map((reason) => (
              <Select.Option key={reason.id} value={reason.id}>
                {reason.reason}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item name="note" label="Ghi chú / Lời xin lỗi gửi kèm email">
          <Input.TextArea
            rows={4}
            placeholder="Ví dụ: Rất xin lỗi quý khách vì mẫu giày tạm hết size, CSKH đã hoàn tiền / gợi ý mẫu tương đương..."
            disabled={updateLoading}
          />
        </Form.Item>

        <Form.Item>
          <Space>
            <Button
              type="primary"
              danger
              htmlType="submit"
              loading={updateLoading}
            >
              Xác nhận hủy
            </Button>
            <Button
              onClick={() => {
                setUpdateModal(false);
                setSelectedInvoice(null);
                updateForm.resetFields();
              }}
              disabled={updateLoading}
            >
              Đóng
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );

  // Common column configurations (high-contrast, scannable for fast confirmation)
  const commonColumns = {
    invoiceId: {
      title: "Mã đơn",
      dataIndex: "invoiceId",
      key: "invoiceId",
      width: 132,
      render: (id, record) => {
        const isPending =
          record.status === "PENDING" ||
          record.status === "CONFIRMED" ||
          record.status === "Chờ xử lý";
        const age = getRelativeOrderAge(record.orderDate);
        return (
          <div className="flex flex-col items-start gap-1">
            <button
              type="button"
              onClick={() => DetailedInvoices(id)}
              className="px-2.5 py-1 rounded-md bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] font-mono text-[12.5px] font-bold text-[#1D4ED8] cursor-pointer transition-colors whitespace-nowrap"
              title="Bấm để xem chi tiết đơn hàng"
            >
              {formatOrderCode(id)}
            </button>
            {isPending && age.level === "new" && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#047857] text-[10px] font-bold uppercase tracking-wide">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                Mới
              </span>
            )}
            {isPending && (age.level === "warn" || age.level === "urgent") && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold uppercase tracking-wide">
                <AlertTriangle size={10} />
                {age.level === "urgent" ? "Chờ lâu" : "Cần duyệt"}
              </span>
            )}
          </div>
        );
      },
    },
    orderDate: {
      title: "Ngày đặt hàng",
      dataIndex: "orderDate",
      key: "orderDate",
      width: 158,
      render: (date, record) => {
        const age = getRelativeOrderAge(date);
        const isPending =
          record.status === "PENDING" ||
          record.status === "CONFIRMED" ||
          record.status === "Chờ xử lý";
        return (
          <div className="flex flex-col gap-0.5">
            <span className="text-[12.5px] font-semibold text-[#09090b] whitespace-nowrap">
              <CalendarOutlined className="mr-1.5 text-[#71717a]" />
              {date ? dayjs(date).format("DD/MM/YYYY HH:mm") : "—"}
            </span>
            {age.label && (
              <span
                className={`text-[11px] font-medium pl-5 ${
                  isPending && (age.level === "warn" || age.level === "urgent")
                    ? "text-[#B45309] font-semibold"
                    : isPending && age.level === "new"
                    ? "text-[#047857]"
                    : "text-[#71717a]"
                }`}
              >
                {age.label}
              </span>
            )}
          </div>
        );
      },
    },
    status: {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 155,
      render: (status, record) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={status} size="xs" />
          {record.cancelReason && (
            <Tooltip title={record.cancelReason}>
              <span className="text-[11px] text-[#B91C1C] max-w-[140px] truncate">
                Lý do: {record.cancelReason}
              </span>
            </Tooltip>
          )}
        </div>
      ),
    },
    customerName: {
      title: "Khách hàng & Giao nhận",
      dataIndex: "customerName",
      key: "customerName",
      width: 245,
      render: (name, record) => {
        const displayName = record.recipientName || name || "Khách hàng";
        return (
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-bold text-[13px] text-[#09090b] truncate">
              <UserOutlined className="text-[#71717a] shrink-0" />
              <span className="truncate">{displayName}</span>
            </span>
            {record.recipientPhone && (
              <a
                href={`tel:${record.recipientPhone}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 text-[11.5px] font-mono text-[#52525b] hover:text-[#1D4ED8] hover:underline"
              >
                <Phone size={11} className="text-[#71717a] shrink-0" />
                {record.recipientPhone}
              </a>
            )}
            {record.address && (
              <Tooltip title={record.address}>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#71717a] max-w-[230px] truncate">
                  <MapPin size={11} className="text-[#94A3B8] shrink-0" />
                  <span className="truncate">{record.address}</span>
                </span>
              </Tooltip>
            )}
          </div>
        );
      },
    },
    payment: {
      title: "Thanh toán",
      key: "payment",
      width: 136,
      render: (_, record) => renderPaymentMeta(record),
    },
    totalAmount: {
      title: "Tổng thanh toán",
      dataIndex: "totalAmount",
      key: "totalAmount",
      width: 155,
      align: "right",
      render: (value, record) => {
        const discount = Number(record.discountAmount || 0);
        const ship = Number(record.shippingFee || 0);
        return (
          <div className="flex flex-col items-end gap-0.5">
            <span className="font-mono font-extrabold text-[14px] text-[#B83B23] tabular-nums whitespace-nowrap">
              {formatVND(value)}
            </span>
            {discount > 0 && (
              <span className="text-[10.5px] font-mono font-semibold text-[#047857] whitespace-nowrap">
                Giảm -{formatVND(discount)}
              </span>
            )}
            {ship > 0 ? (
              <span className="text-[10.5px] font-mono text-[#71717a] whitespace-nowrap">
                Ship +{formatVND(ship)}
              </span>
            ) : (
              <span className="text-[10.5px] font-medium text-[#71717a]">
                Freeship
              </span>
            )}
          </div>
        );
      },
    },
  };

  // Clear labeled primary workflow action on desktop + compact overflow on mobile
  const getActionButtons = (record, type) => {
    if (isMobile) {
      const viewAction = {
        key: "view",
        label: "Xem chi tiết hóa đơn",
        ariaLabel: `Xem chi tiết đơn hàng #${record.invoiceId}`,
        tone: "default",
        icon: <Eye size={15} strokeWidth={2} aria-hidden="true" />,
        onClick: () => DetailedInvoices(record.invoiceId),
      };
      const actionsByType = {
        pending: [
          {
            key: "confirm",
            label: "Xác nhận & chuyển giao hàng",
            ariaLabel: `Xác nhận đơn hàng #${record.invoiceId}`,
            tone: "edit",
            icon: <Check size={15} strokeWidth={2.4} aria-hidden="true" />,
            onClick: () => handleStatusUpdate(record.invoiceId, "SHIPPING"),
          },
          viewAction,
          {
            key: "cancel",
            label: "Hủy đơn hàng",
            ariaLabel: `Hủy đơn hàng #${record.invoiceId}`,
            tone: "danger",
            disabled: record.status === "CANCELLED",
            icon: <XCircle size={15} strokeWidth={2} aria-hidden="true" />,
            onClick: () => handleStatusUpdate(record.invoiceId, "CANCELLED"),
          },
        ],
        shipping: [
          {
            key: "deliver",
            label: "Xác nhận đã giao hàng",
            ariaLabel: `Xác nhận đã giao đơn hàng #${record.invoiceId}`,
            tone: "info",
            icon: <Truck size={15} strokeWidth={2} aria-hidden="true" />,
            onClick: () => handleStatusUpdate(record.invoiceId, "DELIVERED"),
          },
          viewAction,
        ],
        delivered: [viewAction],
        cancelled: [
          {
            key: "restore",
            label: "Khôi phục về Chờ xử lý",
            ariaLabel: `Khôi phục đơn hàng #${record.invoiceId}`,
            tone: "accent",
            icon: <RotateCcw size={15} strokeWidth={2} aria-hidden="true" />,
            confirm: {
              title: `Khôi phục đơn hàng ${formatOrderCode(record.invoiceId)}?`,
              description:
                "Đơn hàng sẽ quay về trạng thái Chờ xử lý để tiếp tục duyệt giao.",
              okText: "Khôi phục",
              cancelText: "Hủy",
            },
            onClick: () => updateInvoiceStatus(record.invoiceId, "PENDING"),
          },
          viewAction,
        ],
      };
      return (
        <ResponsiveRowActions actions={actionsByType[type] || [viewAction]} />
      );
    }

    return (
      <div
        className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        onClick={(e) => e.stopPropagation()}
      >
        {type === "pending" && (
          <>
            <Tooltip title="Xác nhận đơn & chuyển sang Đang giao">
              <Button
                type="primary"
                size="small"
                icon={<Check size={14} strokeWidth={2.5} />}
                onClick={() => handleStatusUpdate(record.invoiceId, "SHIPPING")}
                className="!h-[32px] !px-2.5 !rounded-lg !font-bold !text-[12px] !bg-[#059669] hover:!bg-[#047857] !border-[#059669] inline-flex items-center gap-1"
              >
                Xác nhận
              </Button>
            </Tooltip>
            <Tooltip title="Xem chi tiết / In A4">
              <button
                type="button"
                className="ss-action-btn"
                onClick={() => DetailedInvoices(record.invoiceId)}
                aria-label={`Xem chi tiết ${formatOrderCode(record.invoiceId)}`}
              >
                <Eye size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </Tooltip>
            <Tooltip title="Hủy đơn hàng">
              <button
                type="button"
                className="ss-action-btn ss-action-btn--danger"
                onClick={() => handleStatusUpdate(record.invoiceId, "CANCELLED")}
                aria-label={`Hủy ${formatOrderCode(record.invoiceId)}`}
              >
                <XCircle size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </Tooltip>
          </>
        )}

        {type === "shipping" && (
          <>
            <Tooltip title="Xác nhận khách đã nhận hàng">
              <Button
                type="primary"
                size="small"
                icon={<Truck size={14} strokeWidth={2.2} />}
                onClick={() => handleStatusUpdate(record.invoiceId, "DELIVERED")}
                className="!h-[32px] !px-2.5 !rounded-lg !font-bold !text-[12px] !bg-[#18181b] hover:!bg-[#27272a] !border-[#18181b] inline-flex items-center gap-1"
              >
                Đã giao
              </Button>
            </Tooltip>
            <Tooltip title="Xem chi tiết / In A4">
              <button
                type="button"
                className="ss-action-btn"
                onClick={() => DetailedInvoices(record.invoiceId)}
                aria-label={`Xem chi tiết ${formatOrderCode(record.invoiceId)}`}
              >
                <Eye size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </Tooltip>
          </>
        )}

        {type === "delivered" && (
          <Tooltip title="Xem chi tiết & In hóa đơn A4">
            <Button
              size="small"
              icon={<Eye size={14} strokeWidth={2} />}
              onClick={() => DetailedInvoices(record.invoiceId)}
              className="!h-[32px] !px-2.5 !rounded-lg !font-semibold !text-[12px] inline-flex items-center gap-1"
            >
              Xem / In
            </Button>
          </Tooltip>
        )}

        {type === "cancelled" && (
          <>
            <Tooltip title="Khôi phục đơn về Chờ xử lý">
              <Button
                size="small"
                icon={<RotateCcw size={13} strokeWidth={2.2} />}
                onClick={() =>
                  Modal.confirm({
                    title: `Khôi phục đơn hàng ${formatOrderCode(record.invoiceId)}?`,
                    content:
                      "Đơn hàng sẽ quay về trạng thái Chờ xử lý để tiếp tục duyệt giao.",
                    okText: "Khôi phục",
                    cancelText: "Hủy",
                    centered: true,
                    onOk: () => updateInvoiceStatus(record.invoiceId, "PENDING"),
                  })
                }
                className="!h-[32px] !px-2.5 !rounded-lg !font-semibold !text-[12px] !text-[#B83B23] !border-[#FECACA] !bg-[#FEF2F2] hover:!bg-[#FEE2E2] inline-flex items-center gap-1"
              >
                Khôi phục
              </Button>
            </Tooltip>
            <Tooltip title="Xem chi tiết đơn đã hủy">
              <button
                type="button"
                className="ss-action-btn"
                onClick={() => DetailedInvoices(record.invoiceId)}
                aria-label={`Xem chi tiết ${formatOrderCode(record.invoiceId)}`}
              >
                <Eye size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </Tooltip>
          </>
        )}
      </div>
    );
  };

  // Cột thao tác đồng nhất Design System
  const getActionColumn = (type) => ({
    title: "Thao tác",
    key: "actions",
    align: "center",
    fixed: "right",
    width: isMobile
      ? type === "delivered"
        ? 68
        : 92
      : type === "pending"
      ? 192
      : type === "delivered"
      ? 112
      : 148,
    render: (_, record) => getActionButtons(record, type),
  });

  // Updated column definitions
  const columnsPending = [
    commonColumns.invoiceId,
    commonColumns.customerName,
    commonColumns.orderDate,
    commonColumns.payment,
    commonColumns.totalAmount,
    commonColumns.status,
    getActionColumn("pending"),
  ];

  const columnsShipping = [
    commonColumns.invoiceId,
    commonColumns.customerName,
    commonColumns.orderDate,
    commonColumns.payment,
    commonColumns.totalAmount,
    commonColumns.status,
    getActionColumn("shipping"),
  ];

  const columnsDelivered = [
    commonColumns.invoiceId,
    commonColumns.customerName,
    commonColumns.orderDate,
    commonColumns.payment,
    commonColumns.totalAmount,
    commonColumns.status,
    getActionColumn("delivered"),
  ];

  const columnsCancelled = [
    commonColumns.invoiceId,
    commonColumns.customerName,
    commonColumns.orderDate,
    commonColumns.payment,
    commonColumns.totalAmount,
    commonColumns.status,
    getActionColumn("cancelled"),
  ];

  const resetAllTabPages = () => {
    setPendingPagination((prev) => ({ ...prev, currentPage: 1 }));
    setShippingPagination((prev) => ({ ...prev, currentPage: 1 }));
    setDeliveredPagination((prev) => ({ ...prev, currentPage: 1 }));
    setCancelledPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  const invoiceFilterCount =
    (paymentFilter !== "ALL" ? 1 : 0) + (sortBy !== "NEWEST" ? 1 : 0);

  const handleResetInvoiceFilters = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    switch (activeTab) {
      case "1":
        setPendingSearchInput("");
        setPendingSearchText("");
        setPendingPagination((prev) => ({ ...prev, currentPage: 1 }));
        break;
      case "2":
        setShippingSearchInput("");
        setShippingSearchText("");
        setShippingPagination((prev) => ({ ...prev, currentPage: 1 }));
        break;
      case "3":
        setDeliveredSearchInput("");
        setDeliveredSearchText("");
        setDeliveredPagination((prev) => ({ ...prev, currentPage: 1 }));
        break;
      case "4":
        setCancelledSearchInput("");
        setCancelledSearchText("");
        setCancelledPagination((prev) => ({ ...prev, currentPage: 1 }));
        break;
      default:
        break;
    }
    setPaymentFilter("ALL");
    setSortBy("NEWEST");
    resetAllTabPages();
  };

  // Handle debounced server-side search for the active tab
  const handleSearch = (value) => {
    const raw = String(value ?? "");
    const targetTab = activeTab;
    if (targetTab === "1") setPendingSearchInput(raw);
    else if (targetTab === "2") setShippingSearchInput(raw);
    else if (targetTab === "3") setDeliveredSearchInput(raw);
    else if (targetTab === "4") setCancelledSearchInput(raw);

    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      const trimmed = raw.trim();
      if (targetTab === "1") {
        setPendingSearchText(trimmed);
        setPendingPagination((prev) => ({ ...prev, currentPage: 1 }));
      } else if (targetTab === "2") {
        setShippingSearchText(trimmed);
        setShippingPagination((prev) => ({ ...prev, currentPage: 1 }));
      } else if (targetTab === "3") {
        setDeliveredSearchText(trimmed);
        setDeliveredPagination((prev) => ({ ...prev, currentPage: 1 }));
      } else if (targetTab === "4") {
        setCancelledSearchText(trimmed);
        setCancelledPagination((prev) => ({ ...prev, currentPage: 1 }));
      }
    }, 250);
  };

  const handleTabChange = (activeKey) => {
    setActiveTab(activeKey);
  };

  const renderTabBody = (type, rawList, columns, searchInputVal, searchVal, pagination, setPagination) => {
    const mapped = rawList.map((item, index) => ({
      ...item,
      key: item.id || index,
    }));
    const globalStatusTotal = statusCounts[type] ?? pagination.totalItems;

    return (
      <div className="tab-content">
        <AdminPageToolbar
          searchValue={searchInputVal}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm theo mã đơn (#INV...), tên khách, SĐT, địa chỉ..."
          extra={
            <Select
              value={paymentFilter}
              onChange={(val) => {
                setPaymentFilter(val);
                resetAllTabPages();
              }}
              className="w-full sm:w-[175px] !h-[42px]"
              aria-label="Lọc phương thức thanh toán"
              options={[
                { value: "ALL", label: "Tất cả thanh toán" },
                { value: "COD", label: "COD / Tiền mặt" },
                { value: "ONLINE", label: "Online / Chuyển khoản" },
              ]}
            />
          }
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            resetAllTabPages();
          }}
          sortOptions={[
            { value: "NEWEST", label: "Mới nhất" },
            { value: "OLDEST", label: "Cũ nhất" },
            { value: "TOTAL_DESC", label: "Giá trị cao → thấp" },
            { value: "TOTAL_ASC", label: "Giá trị thấp → cao" },
          ]}
          activeFilterCount={invoiceFilterCount}
          onResetFilters={handleResetInvoiceFilters}
          resultText={
            invoiceFilterCount > 0 || searchVal?.trim()
              ? `Tìm thấy ${pagination.totalItems} / ${globalStatusTotal} đơn hàng phù hợp`
              : null
          }
          onRefresh={fetchInvoices}
          refreshLoading={loading}
        />

        {isMobile ? (
          <AdminMobileList
            items={mapped}
            loading={loading}
            emptyText="Không có đơn hàng nào phù hợp."
            hint="Chạm vào đơn hàng để xem chi tiết, in hóa đơn hoặc xác nhận nhanh."
            onItemClick={(record) => setMobileDetailOrder({ record, type })}
            renderLeading={(item) => {
              const isPending =
                item.status === "PENDING" || item.status === "CONFIRMED";
              const age = getRelativeOrderAge(item.orderDate);
              return (
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                    isPending && (age.level === "warn" || age.level === "urgent")
                      ? "bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]"
                      : isPending
                      ? "bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]"
                      : "bg-[#f4f4f5] border-[#e4e4e7] text-[#09090b]"
                  }`}
                >
                  <Receipt className="w-4 h-4" aria-hidden="true" />
                </div>
              );
            }}
            renderTitle={(item) =>
              `${formatOrderCode(item.invoiceId || item.id)} · ${
                item.recipientName || item.customerName || "Khách hàng"
              }`
            }
            renderSubtitle={(item) => {
              const age = getRelativeOrderAge(item.orderDate);
              const parts = [];
              if (item.recipientPhone) parts.push(item.recipientPhone);
              if (item.orderDate) {
                parts.push(dayjs(item.orderDate).format("DD/MM HH:mm"));
              }
              if (age.label) parts.push(age.label);
              return parts.join(" · ") || "—";
            }}
            renderMeta={(item) => {
              const isCod = ["COD", "TIỀN MẶT", "CASH"].includes(
                String(item.paymentMethod || "COD").toUpperCase()
              );
              return (
                <>
                  <span className="text-[12.5px] font-mono font-extrabold text-[#b83b23] tabular-nums">
                    {formatVND(item.totalAmount)}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                      isCod
                        ? "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
                        : "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]"
                    }`}
                  >
                    {isCod ? "COD" : item.paymentMethod || "Online"}
                  </span>
                  <StatusBadge status={item.status} size="xs" />
                </>
              );
            }}
          />
        ) : (
          <div className="table-container">
            <Table
              loading={loading}
              columns={columns}
              dataSource={mapped}
              scroll={{ x: 1120 }}
              pagination={false}
              rowClassName={(record) => {
                if (type !== "pending") return "";
                const age = getRelativeOrderAge(record.orderDate);
                if (age.level === "warn" || age.level === "urgent") {
                  return "bg-[#FFFBEB]/40";
                }
                return "";
              }}
            />
          </div>
        )}

        <AdminPaginationBar
          totalItems={pagination.totalItems}
          currentPage={pagination.currentPage}
          setCurrentPage={(page) => setPagination((prev) => ({ ...prev, currentPage: page }))}
          pageSize={pagination.pageSize}
          handlePageSizeChange={(value) => handlePageSizeChange(value, type)}
          itemLabel="đơn hàng"
        />
      </div>
    );
  };

  const renderTabLabel = (label, count, tone) => {
    const badgeClass =
      tone === "pending" && count > 0
        ? "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]"
        : tone === "shipping" && count > 0
        ? "bg-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE]"
        : tone === "delivered" && count > 0
        ? "bg-[#D1FAE5] text-[#047857] border-[#A7F3D0]"
        : "bg-[#f4f4f5] text-[#52525b] border-[#e4e4e7]";

    return (
      <span className="inline-flex items-center gap-2">
        <span>{label}</span>
        <span
          className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono font-bold leading-none border tabular-nums ${badgeClass}`}
        >
          {count}
        </span>
      </span>
    );
  };

  // Define tab items with global unfiltered count pills
  const items = [
    {
      key: "1",
      label: renderTabLabel("Chờ xử lý", statusCounts.pending, "pending"),
      children: renderTabBody(
        "pending",
        pendingInvoices,
        columnsPending,
        pendingSearchInput,
        pendingSearchText,
        pendingPagination,
        setPendingPagination
      ),
    },
    {
      key: "2",
      label: renderTabLabel("Đang giao hàng", statusCounts.shipping, "shipping"),
      children: renderTabBody(
        "shipping",
        shippingInvoices,
        columnsShipping,
        shippingSearchInput,
        shippingSearchText,
        shippingPagination,
        setShippingPagination
      ),
    },
    {
      key: "3",
      label: renderTabLabel("Đã giao hàng", statusCounts.delivered, "delivered"),
      children: renderTabBody(
        "delivered",
        deliveredInvoices,
        columnsDelivered,
        deliveredSearchInput,
        deliveredSearchText,
        deliveredPagination,
        setDeliveredPagination
      ),
    },
    {
      key: "4",
      label: renderTabLabel("Đã hủy", statusCounts.cancelled, "cancelled"),
      children: renderTabBody(
        "cancelled",
        cancelledInvoices,
        columnsCancelled,
        cancelledSearchInput,
        cancelledSearchText,
        cancelledPagination,
        setCancelledPagination
      ),
    },
  ];

  // Replace renderInvoiceDetails with optimized version
  const renderInvoiceDetails = () => {
    if (!invoiceDetails) return null;

    const itemsSubtotal =
      invoiceDetails.detailedInvoices?.reduce(
        (sum, item) => sum + Number(item.unitPrice || 0) * Number(item.quantity || 0),
        0
      ) || 0;
    const authoritativeTotal =
      Number(invoiceDetails.totalAmount) > 0
        ? Number(invoiceDetails.totalAmount)
        : itemsSubtotal;
    const fmtVnd = (val) =>
      `${new Intl.NumberFormat("vi-VN").format(Math.round(Number(val || 0)))}₫`;

    const normalizedDetailStatus = String(invoiceDetails.status || "").toUpperCase();
    const isDetailPending =
      normalizedDetailStatus === "PENDING" ||
      normalizedDetailStatus === "CONFIRMED" ||
      invoiceDetails.status === "Chờ xử lý" ||
      invoiceDetails.status === "Đã xác nhận";
    const isDetailShipping =
      normalizedDetailStatus === "SHIPPING" ||
      invoiceDetails.status === "Đang giao hàng";
    const isDetailCancelled =
      normalizedDetailStatus === "CANCELLED" ||
      normalizedDetailStatus === "RETURNED" ||
      invoiceDetails.status === "Đã hủy";

    const detailFooter = [
      <Button
        key="close"
        onClick={() => setIsModalVisible(false)}
        size="large"
      >
        Đóng
      </Button>,
      <Button
        key="print"
        size="large"
        onClick={() => {
          setIsModalVisible(false);
          setPrintModalVisible(true);
        }}
        className="inline-flex items-center gap-2"
      >
        <Printer size={16} strokeWidth={2} aria-hidden="true" />
        <span>In hóa đơn (A4)</span>
      </Button>,
    ];

    if (isDetailPending) {
      detailFooter.push(
        <Button
          key="cancel"
          danger
          size="large"
          onClick={() => {
            const targetId = invoiceDetails.id;
            setIsModalVisible(false);
            handleStatusUpdate(targetId, "CANCELLED");
          }}
          className="inline-flex items-center gap-1.5"
        >
          <XCircle size={15} />
          <span>Hủy đơn</span>
        </Button>,
        <Button
          key="confirm"
          type="primary"
          size="large"
          onClick={() => {
            const targetId = invoiceDetails.id;
            setIsModalVisible(false);
            handleStatusUpdate(targetId, "SHIPPING");
          }}
          className="inline-flex items-center gap-1.5 !bg-[#059669] hover:!bg-[#047857] !border-[#059669]"
        >
          <Check size={16} strokeWidth={2.5} />
          <span>Xác nhận & Giao hàng</span>
        </Button>
      );
    } else if (isDetailShipping) {
      detailFooter.push(
        <Button
          key="deliver"
          type="primary"
          size="large"
          onClick={() => {
            const targetId = invoiceDetails.id;
            setIsModalVisible(false);
            handleStatusUpdate(targetId, "DELIVERED");
          }}
          className="inline-flex items-center gap-1.5 !bg-[#18181b] !border-[#18181b]"
        >
          <Truck size={16} />
          <span>Xác nhận đã giao</span>
        </Button>
      );
    } else if (isDetailCancelled) {
      detailFooter.push(
        <Button
          key="restore"
          type="primary"
          size="large"
          onClick={() => {
            const targetId = invoiceDetails.id;
            setIsModalVisible(false);
            Modal.confirm({
              title: `Khôi phục đơn hàng ${formatOrderCode(targetId)}?`,
              content:
                "Đơn hàng sẽ quay về trạng thái Chờ xử lý để tiếp tục duyệt giao.",
              okText: "Khôi phục",
              cancelText: "Hủy",
              centered: true,
              onOk: () => updateInvoiceStatus(targetId, "PENDING"),
            });
          }}
          className="inline-flex items-center gap-1.5 !bg-[#B83B23] !border-[#B83B23]"
        >
          <RotateCcw size={15} />
          <span>Khôi phục đơn</span>
        </Button>
      );
    }

    return (
      <Modal
        title={
          <Space align="center" className="modal-title" wrap>
            <TagOutlined />
            <span className="title-text">
              Chi tiết đơn hàng {formatOrderCode(invoiceDetails.id)}
            </span>
            <StatusBadge status={invoiceDetails.status} size="xs" />
          </Space>
        }
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        width={1000}
        centered
        destroyOnClose
        className="invoice-detail-modal"
        footer={detailFooter}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Card
              title={
                <>
                  <CalendarOutlined /> Thông tin đơn hàng
                </>
              }
              variant="borderless"
              className="invoice-card"
            >
              <Descriptions
                column={1}
                styles={{ label: { fontWeight: "bold" } }}
              >
                <Descriptions.Item label="Mã đơn hàng">
                  #{invoiceDetails.id}
                </Descriptions.Item>
                <Descriptions.Item label="Ngày đặt">
                  {dayjs(invoiceDetails.orderDate).format("DD/MM/YYYY HH:mm")}
                </Descriptions.Item>
                <Descriptions.Item label="Ghi chú">
                  {invoiceDetails.note || "Không có ghi chú"}
                </Descriptions.Item>
              </Descriptions>
            </Card>
          </Col>

          <Col xs={24} md={12}>
            <Card
              title={
                <>
                  <UserOutlined /> Thông tin khách hàng
                </>
              }
              variant="borderless"
              className="invoice-card"
            >
              <Descriptions
                column={1}
                styles={{ label: { fontWeight: "bold" } }}
              >
                <Descriptions.Item label="Người nhận">
                  {invoiceDetails.recipientName || invoiceDetails.fullnames}
                  {invoiceDetails.recipientPhone ? ` · ${invoiceDetails.recipientPhone}` : ""}
                </Descriptions.Item>
                <Descriptions.Item label="Mã khách hàng">
                  {invoiceDetails.userId}
                </Descriptions.Item>
                <Descriptions.Item label="Địa chỉ">
                  {invoiceDetails.address}
                </Descriptions.Item>
                {invoiceDetails.paymentMethod && (
                  <Descriptions.Item label="Thanh toán">
                    {invoiceDetails.paymentMethod}
                    {invoiceDetails.paymentStatus ? ` (${invoiceDetails.paymentStatus})` : ""}
                  </Descriptions.Item>
                )}
              </Descriptions>
            </Card>
          </Col>

          <Col span={24}>
            <Card
              title={
                <>
                  <ShoppingOutlined /> Chi tiết sản phẩm
                </>
              }
              variant="borderless"
              className="invoice-card"
            >
              <Table
                scroll={{ x: 640 }}
                dataSource={invoiceDetails.detailedInvoices}
                rowKey={(record) => {
                  // First try to use existing IDs
                  if (record.invoice_id && record.product_id) {
                    return `${record.invoice_id}_${record.product_id}`;
                  }
                  // If either ID is missing, use generated ID
                  return record.id || generateUniqueId();
                }}
                pagination={false}
                columns={[
                  {
                    title: "Hình ảnh",
                    dataIndex: "productImages",
                    width: 120,
                    render: (images) => (
                      <Image.PreviewGroup>
                        {images && images.length > 0 ? (
                          <Image
                            width={80}
                            height={80}
                            style={{ objectFit: "contain" }}
                            src={getUploadImageUrl(images[0])}
                            preview={{
                              mask: "Xem",
                            }}
                          />
                        ) : (
                          <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Không có ảnh"
                          />
                        )}
                      </Image.PreviewGroup>
                    ),
                  },
                  {
                    title: "Sản phẩm",
                    dataIndex: "productName",
                    key: "productName",
                    render: (name) => <Text strong>{name || "Sản phẩm"}</Text>,
                  },
                  {
                    title: "Kích thước",
                    dataIndex: "productSizes",
                    render: (sizes, record) => {
                      if (record.selectedSize) {
                        return <Tag color="blue">{record.selectedSize}</Tag>;
                      }
                      if (!sizes || sizes.length === 0) {
                        return "Tiêu chuẩn";
                      }

                      const selectedSize = sizes.find(
                        (size) =>
                          Number(size.price) === Number(record.unitPrice)
                      );

                      if (selectedSize) {
                        return (
                          <Tooltip title={`Giá: ${fmtVnd(selectedSize.price)}`}>
                            <Tag color="blue">{selectedSize.name}</Tag>
                          </Tooltip>
                        );
                      }

                      return (
                        <Tooltip title="Kích thước có sẵn">
                          <span>
                            {sizes.map((size) => (
                              <Tag key={size.id} style={{ marginRight: 4 }}>
                                {size.name}
                              </Tag>
                            ))}
                          </span>
                        </Tooltip>
                      );
                    },
                  },
                  {
                    title: "Số lượng",
                    dataIndex: "quantity",
                    align: "center",
                  },
                  {
                    title: "Đơn giá",
                    dataIndex: "unitPrice",
                    align: "right",
                    render: (value) => fmtVnd(value),
                  },
                  {
                    title: "Thành tiền",
                    align: "right",
                    render: (_, record) =>
                      fmtVnd(Number(record.unitPrice || 0) * Number(record.quantity || 0)),
                  },
                ]}
                summary={() => (
                  <Table.Summary fixed>
                    {itemsSubtotal !== authoritativeTotal && (
                      <>
                        <Table.Summary.Row>
                          <Table.Summary.Cell index={0} colSpan={5} align="right">
                            <Text type="secondary">Tạm tính hàng hóa:</Text>
                          </Table.Summary.Cell>
                          <Table.Summary.Cell index={1} align="right">
                            <Text>{fmtVnd(invoiceDetails.subtotal || itemsSubtotal)}</Text>
                          </Table.Summary.Cell>
                        </Table.Summary.Row>
                        {Number(invoiceDetails.discountAmount) > 0 && (
                          <Table.Summary.Row>
                            <Table.Summary.Cell index={0} colSpan={5} align="right">
                              <Text type="secondary">Giảm giá voucher:</Text>
                            </Table.Summary.Cell>
                            <Table.Summary.Cell index={1} align="right">
                              <Text type="success">-{fmtVnd(invoiceDetails.discountAmount)}</Text>
                            </Table.Summary.Cell>
                          </Table.Summary.Row>
                        )}
                        {Number(invoiceDetails.shippingFee) > 0 && (
                          <Table.Summary.Row>
                            <Table.Summary.Cell index={0} colSpan={5} align="right">
                              <Text type="secondary">Phí vận chuyển:</Text>
                            </Table.Summary.Cell>
                            <Table.Summary.Cell index={1} align="right">
                              <Text>{fmtVnd(invoiceDetails.shippingFee)}</Text>
                            </Table.Summary.Cell>
                          </Table.Summary.Row>
                        )}
                      </>
                    )}
                    <Table.Summary.Row>
                      <Table.Summary.Cell index={0} colSpan={5} align="right">
                        <Text strong>Tổng thanh toán:</Text>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={1} align="right">
                        <Text strong type="danger">
                          {fmtVnd(authoritativeTotal)}
                        </Text>
                      </Table.Summary.Cell>
                    </Table.Summary.Row>
                  </Table.Summary>
                )}
              />
            </Card>
          </Col>

          <Col span={24}>
            <Card
              title={
                <>
                  <CreditCard size={15} /> Lịch sử thanh toán &amp; Đối soát
                </>
              }
              variant="borderless"
              className="invoice-card"
            >
              <AdminPaymentPanel
                invoiceId={invoiceDetails.id}
                onPaymentUpdated={() => {
                  refreshStatusCounts();
                  if (invoiceDetails.id) {
                    DetailedInvoices(invoiceDetails.id);
                  }
                }}
              />
            </Card>
          </Col>
        </Row>
      </Modal>
    );
  };

  const orderStatsItems = [
    {
      key: "1",
      label: "Chờ xác nhận",
      value: statusCounts.pending,
      hint:
        statusCounts.pending > 0
          ? "Cần kiểm tra & duyệt giao ngay"
          : "Không còn đơn chờ duyệt",
      icon: Clock,
      tone: "amber",
      dot: statusCounts.pending > 0,
      pulse: statusCounts.pending > 0,
      highlightValue: statusCounts.pending > 0,
      onClick: () => setActiveTab("1"),
    },
    {
      key: "2",
      label: "Đang giao hàng",
      value: statusCounts.shipping,
      hint: "Theo dõi vận chuyển",
      icon: Truck,
      tone: "blue",
      onClick: () => setActiveTab("2"),
    },
    {
      key: "3",
      label: "Đã giao thành công",
      value: statusCounts.delivered,
      hint: "Đơn hoàn tất",
      icon: CheckCircle2,
      tone: "green",
      onClick: () => setActiveTab("3"),
    },
    {
      key: "4",
      label: "Đã hủy / Hoàn trả",
      value: statusCounts.cancelled,
      hint: "Có thể xem lý do hoặc khôi phục",
      icon: XCircle,
      tone: "red",
      onClick: () => setActiveTab("4"),
    },
  ];

  return (
    <div className="invoices-page">
      <div className="content-wrapper">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
          <div>
            <h2 className="page-title !mb-1">Quản lý Hóa Đơn</h2>
            <p className="text-[12.5px] text-[#71717a] m-0">
              Kiểm tra nhanh thông tin người nhận, hình thức thanh toán và xác nhận đơn chỉ với 1 chạm
            </p>
          </div>
          {statusCounts.pending > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab("1")}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] text-[12px] font-bold cursor-pointer hover:bg-[#FDE68A]/70 transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-[#D97706] ss-live-dot" />
              {statusCounts.pending} đơn đang chờ xác nhận
            </button>
          )}
        </div>

        {/* Clickable Order Status KPI Strip */}
        <AdminStatStrip
          items={orderStatsItems}
          activeKey={activeTab}
          loading={loading && statusCounts.pending === 0 && statusCounts.shipping === 0}
        />

        <Tabs activeKey={activeTab} items={items} onChange={handleTabChange} className="invoice-tabs" />
        <AdminMobileSheet
          open={Boolean(mobileDetailOrder)}
          onClose={() => setMobileDetailOrder(null)}
          code={
            mobileDetailOrder?.record
              ? formatOrderCode(
                  mobileDetailOrder.record.invoiceId || mobileDetailOrder.record.id
                )
              : ""
          }
          badge={
            mobileDetailOrder?.record ? (
              <StatusBadge status={mobileDetailOrder.record.status} size="xs" />
            ) : null
          }
          title={
            mobileDetailOrder?.record?.recipientName ||
            mobileDetailOrder?.record?.customerName ||
            "Khách hàng"
          }
          subtitle={
            mobileDetailOrder?.record?.orderDate
              ? `Đặt lúc: ${dayjs(mobileDetailOrder.record.orderDate).format("DD/MM/YYYY HH:mm")} · ${
                  getRelativeOrderAge(mobileDetailOrder.record.orderDate).label
                }`
              : undefined
          }
          fields={[
            {
              label: "Tổng thanh toán",
              value: mobileDetailOrder?.record
                ? formatVND(mobileDetailOrder.record.totalAmount)
                : "—",
              mono: true,
              valueClassName: "text-[#b83b23]",
            },
            {
              label: "Số điện thoại",
              value: mobileDetailOrder?.record?.recipientPhone ? (
                <a
                  href={`tel:${mobileDetailOrder.record.recipientPhone}`}
                  className="text-[#1D4ED8] hover:underline"
                >
                  {mobileDetailOrder.record.recipientPhone}
                </a>
              ) : (
                "—"
              ),
              mono: true,
            },
            {
              label: "Thanh toán",
              value: mobileDetailOrder?.record
                ? renderPaymentMeta(mobileDetailOrder.record)
                : "—",
              fullWidth: true,
            },
            {
              label: "Địa chỉ giao hàng",
              value: mobileDetailOrder?.record?.address || "—",
              fullWidth: true,
              hidden: !mobileDetailOrder?.record?.address,
            },
            {
              label: "Lý do hủy",
              value: mobileDetailOrder?.record?.cancelReason || "—",
              fullWidth: true,
              valueClassName: "text-[#B91C1C]",
              hidden: !mobileDetailOrder?.record?.cancelReason,
            },
          ]}
          footerContent={
            mobileDetailOrder ? (
              <div className="flex flex-wrap items-center gap-2 w-full">
                <Button
                  icon={<Eye size={15} />}
                  onClick={() => {
                    const id = mobileDetailOrder.record.invoiceId;
                    setMobileDetailOrder(null);
                    DetailedInvoices(id);
                  }}
                  className="flex-1 min-w-[110px] !h-[42px] !rounded-lg !font-semibold"
                >
                  Chi tiết / In
                </Button>
                {mobileDetailOrder.type === "pending" && (
                  <>
                    <Button
                      type="primary"
                      icon={<Check size={15} strokeWidth={2.5} />}
                      onClick={() => {
                        const id = mobileDetailOrder.record.invoiceId;
                        setMobileDetailOrder(null);
                        handleStatusUpdate(id, "SHIPPING");
                      }}
                      className="flex-1 min-w-[110px] !h-[42px] !rounded-lg !font-bold !bg-[#059669] hover:!bg-[#047857] !border-[#059669]"
                    >
                      Xác nhận giao
                    </Button>
                    <Button
                      danger
                      icon={<XCircle size={15} />}
                      onClick={() => {
                        const id = mobileDetailOrder.record.invoiceId;
                        setMobileDetailOrder(null);
                        handleStatusUpdate(id, "CANCELLED");
                      }}
                      className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
                    >
                      Hủy
                    </Button>
                  </>
                )}
                {mobileDetailOrder.type === "shipping" && (
                  <Button
                    type="primary"
                    icon={<Truck size={15} />}
                    onClick={() => {
                      const id = mobileDetailOrder.record.invoiceId;
                      setMobileDetailOrder(null);
                      handleStatusUpdate(id, "DELIVERED");
                    }}
                    className="flex-1 min-w-[110px] !h-[42px] !rounded-lg !font-semibold !bg-[#18181b] !border-[#18181b]"
                  >
                    Đã giao hàng
                  </Button>
                )}
                {mobileDetailOrder.type === "cancelled" && (
                  <Button
                    type="primary"
                    icon={<RotateCcw size={15} />}
                    onClick={() => {
                      const id = mobileDetailOrder.record.invoiceId;
                      setMobileDetailOrder(null);
                      Modal.confirm({
                        title: `Khôi phục đơn hàng #${id}?`,
                        content:
                          "Đơn hàng sẽ quay về trạng thái Chờ xử lý để tiếp tục duyệt giao.",
                        okText: "Khôi phục",
                        cancelText: "Hủy",
                        centered: true,
                        onOk: () => updateInvoiceStatus(id, "PENDING"),
                      });
                    }}
                    className="flex-1 min-w-[110px] !h-[42px] !rounded-lg !font-semibold !bg-[#18181b] !border-[#18181b]"
                  >
                    Khôi phục
                  </Button>
                )}
              </div>
            ) : null
          }
        />
        {renderInvoiceDetails()}
        {renderCancelModal()}
        <PrintInvoiceModal
          visible={printModalVisible}
          invoice={invoiceDetails}
          onClose={() => setPrintModalVisible(false)}
        />
      </div>
    </div>
  );
};

export default Invoices;
