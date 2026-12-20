import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getUploadImageUrl } from "config/env";
import { matchesVietnamese } from "utils/vietnameseSearch";
import {
  Table,
  message,
  Row,
  Space,
  Button,
  Tooltip,
  Tabs,
  Modal,
  Form,
  Input,
  Select,
  Image,
  Tag,
  Descriptions,
  Empty,
  Typography,
  Card,
  Col,
} from "antd";
import { Truck, Eye, Check, XCircle, RotateCcw, Printer, Receipt } from "lucide-react";
import { StatusBadge } from "components/ui";
import PrintInvoiceModal from "components/Admin/Invoices/PrintInvoiceModal";

import {
  UserOutlined,
  CalendarOutlined,
  TagOutlined,
  ShoppingOutlined,
} from "@ant-design/icons";


import dayjs from "dayjs";
import { invoicesApi } from "api/Admin";
import cancelReasonApi from "api/Admin/cancelReason/CancelReasonApi";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import ResponsiveRowActions from "components/Admin/common/ResponsiveRowActions";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import "./invoices.scss";
const { Text } = Typography;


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
  const [cancelReasons, setCancelReasons] = useState([]); // Add this state
  const [activeTab, setActiveTab] = useState("1");

  // Search states for each tab
  const [pendingSearchText, setPendingSearchText] = useState("");
  const [shippingSearchText, setShippingSearchText] = useState("");
  const [deliveredSearchText, setDeliveredSearchText] = useState("");
  const [cancelledSearchText, setCancelledSearchText] = useState("");

  // Separate pagination states for each tab
  const [pendingPagination, setPendingPagination] = useState({
    currentPage: 1,
    pageSize: 5,
    totalItems: 0
  });

  const [shippingPagination, setShippingPagination] = useState({
    currentPage: 1,
    pageSize: 5,
    totalItems: 0
  });

  const [deliveredPagination, setDeliveredPagination] = useState({
    currentPage: 1,
    pageSize: 5,
    totalItems: 0
  });

  const [cancelledPagination, setCancelledPagination] = useState({
    currentPage: 1,
    pageSize: 5,
    totalItems: 0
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

  useEffect(() => {
    fetchInvoices();
    fetchCancelReasons(); // Add this call
  }, []);

  useEffect(() => {
    const fetchPendingInvoices = async () => {
      setLoading(true);
      try {
        const response = await invoicesApi.getPending(
          pendingPagination.currentPage,
          pendingPagination.pageSize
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
  }, [pendingPagination.currentPage, pendingPagination.pageSize]);

  // Similar useEffects for other statuses
  useEffect(() => {
    const fetchShippingInvoices = async () => {
      setLoading(true);
      try {
        const response = await invoicesApi.getShipping(
          shippingPagination.currentPage,
          shippingPagination.pageSize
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
  }, [shippingPagination.currentPage, shippingPagination.pageSize]);

  useEffect(() => {
    const fetchDeliveredInvoices = async () => {
      setLoading(true);
      try {
        const response = await invoicesApi.getDelivered(
          deliveredPagination.currentPage,
          deliveredPagination.pageSize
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
  }, [deliveredPagination.currentPage, deliveredPagination.pageSize]);

  useEffect(() => {
    const fetchCancelledInvoices = async () => {
      setLoading(true);
      try {
        const response = await invoicesApi.getCancelled(
          cancelledPagination.currentPage,
          cancelledPagination.pageSize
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
  }, [cancelledPagination.currentPage, cancelledPagination.pageSize]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const pendingResponse = await invoicesApi.getPending();
      const shippingResponse = await invoicesApi.getShipping();
      const deliveredResponse = await invoicesApi.getDelivered();
      const cancelledResponse = await invoicesApi.getCancelled();
      setPendingInvoices(pendingResponse.data);
      setShippingInvoices(shippingResponse.data);
      setDeliveredInvoices(deliveredResponse.data);
      setCancelledInvoices(cancelledResponse.data);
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
      if (tabKey === "1") setPendingSearchText(orderIdParam);
      else if (tabKey === "2") setShippingSearchText(orderIdParam);
      else if (tabKey === "3") setDeliveredSearchText(orderIdParam);
      else setCancelledSearchText(orderIdParam);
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

      message.success("Đã hủy đơn hàng thành công");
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
        selectedInvoice
          ? `Hủy đơn hàng #${selectedInvoice}`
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
        <Form.Item
          name="cancelReasonId"
          label="Lý do hủy"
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

        <Form.Item name="note" label="Ghi chú thêm">
          <Input.TextArea
            rows={4}
            placeholder="Nhập ghi chú thêm (nếu có)"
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

  // Common column configurations
const commonColumns = {
  invoiceId: {
    title: "Mã hóa đơn",
    dataIndex: "invoiceId",
    key: "invoiceId",
    width: 150,
    render: (id) => (
      <Tag color="blue" style={{ fontSize: '14px', padding: '4px 8px' }}>
        {id}
      </Tag>
    ),
  },
  orderDate: {
    title: "Ngày đặt hàng",
    dataIndex: "orderDate",
    key: "orderDate",
    width: 180,
    render: (date) => (
      <span>
        <CalendarOutlined style={{ marginRight: 8 }} />
        {dayjs(date).format("DD/MM/YYYY HH:mm")}
      </span>
    ),
  },
  status: {
    title: "Trạng thái",
    dataIndex: "status",
    key: "status",
    width: 150,
    render: (status) => <StatusBadge status={status} size="xs" />,
  },
  customerName: {
    title: "Tên khách hàng",
    dataIndex: "customerName",
    key: "customerName",
    width: 200,
    render: (name) => (
      <span className="inline-flex items-center gap-2 text-ink">
        <UserOutlined className="text-ink-muted" />
        <span>{name || "—"}</span>
      </span>
    ),
  },
  totalAmount: {
    title: "Giá đơn hàng",
    dataIndex: "totalAmount",
    key: "totalAmount",
    width: 170,
    align: 'right',
    render: (value) => (
      <span className="font-mono font-bold ss-price text-accent">
        {`${new Intl.NumberFormat("vi-VN").format(Math.round(Number(value || 0)))}₫`}
      </span>
    ),
  },
};

// Unified responsive row actions (inline on desktop / <=2 actions, primary + menu on mobile)
const getActionButtons = (record, type) => {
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
      viewAction,
      {
        key: "confirm",
        label: "Xác nhận & chuyển giao hàng",
        ariaLabel: `Xác nhận đơn hàng #${record.invoiceId}`,
        tone: "edit",
        icon: <Check size={15} strokeWidth={2} aria-hidden="true" />,
        onClick: () => handleStatusUpdate(record.invoiceId, "SHIPPING"),
      },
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
      viewAction,
      {
        key: "deliver",
        label: "Xác nhận đã giao hàng",
        ariaLabel: `Xác nhận đã giao đơn hàng #${record.invoiceId}`,
        tone: "info",
        icon: <Truck size={15} strokeWidth={2} aria-hidden="true" />,
        onClick: () => handleStatusUpdate(record.invoiceId, "DELIVERED"),
      },
    ],
    delivered: [viewAction],
    cancelled: [
      viewAction,
      {
        key: "restore",
        label: "Khôi phục về Chờ xử lý",
        ariaLabel: `Khôi phục đơn hàng #${record.invoiceId}`,
        tone: "accent",
        icon: <RotateCcw size={15} strokeWidth={2} aria-hidden="true" />,
        confirm: {
          title: `Khôi phục đơn hàng #${record.invoiceId}?`,
          description: "Đơn hàng sẽ quay về trạng thái Chờ xử lý để tiếp tục duyệt giao.",
          okText: "Khôi phục",
          cancelText: "Hủy",
        },
        onClick: () => updateInvoiceStatus(record.invoiceId, "PENDING"),
      },
    ],
  };

  return <ResponsiveRowActions actions={actionsByType[type] || [viewAction]} />;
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
    ? 140
    : type === "delivered"
    ? 84
    : 108,
  render: (_, record) => getActionButtons(record, type),
});

// Updated column definitions
const columnsPending = [
  commonColumns.invoiceId,
  commonColumns.orderDate,
  commonColumns.status,
  commonColumns.customerName,
  commonColumns.totalAmount,
  getActionColumn('pending'),
];

const columnsShipping = [
  commonColumns.invoiceId,
  commonColumns.orderDate,
  commonColumns.status,
  commonColumns.customerName,
  commonColumns.totalAmount,
  getActionColumn('shipping'),
];

const columnsDelivered = [
  commonColumns.invoiceId,
  commonColumns.orderDate,
  commonColumns.status,
  commonColumns.customerName,
  commonColumns.totalAmount,
  getActionColumn('delivered'),
];

const columnsCancelled = [
  commonColumns.invoiceId,
  commonColumns.orderDate,
  commonColumns.status,
  commonColumns.customerName,
  commonColumns.totalAmount,
  getActionColumn('cancelled'),
];

  // Filter functions for each tab (supports Vietnamese accent-insensitive search)
  const filterInvoicesByQuery = (list, query) => {
    if (!query || !query.trim()) return list;
    return list.filter((invoice) =>
      matchesVietnamese(
        query,
        invoice.invoiceId,
        invoice.id,
        invoice.customerName,
        invoice.address,
        invoice.recipientPhone
      )
    );
  };

  const getFilteredPendingInvoices = () =>
    filterInvoicesByQuery(pendingInvoices, pendingSearchText);

  const getFilteredShippingInvoices = () =>
    filterInvoicesByQuery(shippingInvoices, shippingSearchText);

  const getFilteredDeliveredInvoices = () =>
    filterInvoicesByQuery(deliveredInvoices, deliveredSearchText);

  const getFilteredCancelledInvoices = () =>
    filterInvoicesByQuery(cancelledInvoices, cancelledSearchText);

  // Handle search for the active tab
  const handleSearch = (value) => {
    switch (activeTab) {
      case "1":
        setPendingSearchText(value);
        break;
      case "2":
        setShippingSearchText(value);
        break;
      case "3":
        setDeliveredSearchText(value);
        break;
      case "4":
        setCancelledSearchText(value);
        break;
      default:
        break;
    }
  };

  // Clear search when changing tabs
  const handleTabChange = (activeKey) => {
    setActiveTab(activeKey);
  };

  const renderTabBody = (type, list, columns, searchVal, pagination, setPagination) => {
    const mapped = list.map((item, index) => ({
      ...item,
      key: item.id || index,
    }));

    return (
      <div className="tab-content">
        <AdminPageToolbar
          searchValue={searchVal}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm theo mã hóa đơn, tên khách hàng, SĐT..."
        />

        {isMobile ? (
          <AdminMobileList
            items={mapped}
            loading={loading}
            emptyText="Không có đơn hàng nào phù hợp."
            hint="Chạm vào đơn hàng để xem chi tiết, in hóa đơn hoặc cập nhật trạng thái."
            onItemClick={(record) => setMobileDetailOrder({ record, type })}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4 text-[#0B1324]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(item) => `${item.invoiceId || `#${item.id}`} · ${item.customerName || "Khách hàng"}`}
            renderSubtitle={(item) =>
              item.orderDate ? dayjs(item.orderDate).format("DD/MM/YYYY HH:mm") : "—"
            }
            renderMeta={(item) => (
              <>
                <span className="text-[12px] font-mono font-bold text-[#b83b23] tabular-nums">
                  {`${new Intl.NumberFormat("vi-VN").format(Math.round(Number(item.totalAmount || 0)))}₫`}
                </span>
                <StatusBadge status={item.status} size="xs" />
              </>
            )}
          />
        ) : (
          <div className="table-container">
            <Table
              loading={loading}
              columns={columns}
              dataSource={mapped}
              scroll={{ x: 1000 }}
              pagination={false}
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

  // Define tab items with the recommended format
  const items = [
    {
      key: "1",
      label: "Chờ xử lý",
      children: renderTabBody(
        "pending",
        getFilteredPendingInvoices(),
        columnsPending,
        pendingSearchText,
        pendingPagination,
        setPendingPagination
      ),
    },
    {
      key: "2",
      label: "Đang giao hàng",
      children: renderTabBody(
        "shipping",
        getFilteredShippingInvoices(),
        columnsShipping,
        shippingSearchText,
        shippingPagination,
        setShippingPagination
      ),
    },
    {
      key: "3",
      label: "Đã giao hàng",
      children: renderTabBody(
        "delivered",
        getFilteredDeliveredInvoices(),
        columnsDelivered,
        deliveredSearchText,
        deliveredPagination,
        setDeliveredPagination
      ),
    },
    {
      key: "4",
      label: "Đã hủy",
      children: renderTabBody(
        "cancelled",
        getFilteredCancelledInvoices(),
        columnsCancelled,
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

    const getStatusBadge = (status) => {
      const statusConfig = {
        "Chờ xử lý": { color: "#faad14", text: "Chờ xử lý" },
        "Đã xác nhận": { color: "#13c2c2", text: "Đã xác nhận" },
        "Đang giao hàng": { color: "#1890ff", text: "Đang giao hàng" },
        "Đã giao hàng": { color: "#52c41a", text: "Đã giao hàng" },
        "Đã hủy": { color: "#ff4d4f", text: "Đã hủy" },
        "Đã hoàn trả": { color: "#71717a", text: "Đã hoàn trả" },
      };
      const config = statusConfig[status] || { color: "default", text: status };
      return <Tag color={config.color}>{config.text}</Tag>;
    };

    return (
      <Modal
        title={
          <Space align="center" className="modal-title" wrap>
            <TagOutlined />
            <span className="title-text">
              Chi tiết đơn hàng #{invoiceDetails.id}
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
        footer={[
          <Button
            key="close"
            onClick={() => setIsModalVisible(false)}
            size="large"
          >
            Đóng
          </Button>,
          <Button
            key="print"
            type="primary"
            size="large"
            onClick={() => {
              setIsModalVisible(false);
              setPrintModalVisible(true);
            }}
            className="inline-flex items-center gap-2"
            style={{ background: "#0b1324", borderColor: "#0b1324" }}
          >
            <Printer size={16} strokeWidth={2} aria-hidden="true" />
            <span>Xem & In hóa đơn (A4)</span>
          </Button>,
        ]}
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
        </Row>
      </Modal>
    );
  };

  return (
    <div className="invoices-page">
      <div className="content-wrapper">
        <h2 className="page-title">Quản lý Hóa Đơn</h2>
        <Tabs activeKey={activeTab} items={items} onChange={handleTabChange} className="invoice-tabs" />
        <AdminMobileSheet
          open={Boolean(mobileDetailOrder)}
          onClose={() => setMobileDetailOrder(null)}
          code={mobileDetailOrder?.record?.invoiceId || mobileDetailOrder?.record?.id}
          badge={
            mobileDetailOrder?.record ? (
              <StatusBadge status={mobileDetailOrder.record.status} size="xs" />
            ) : null
          }
          title={mobileDetailOrder?.record?.customerName || "Khách hàng"}
          subtitle={
            mobileDetailOrder?.record?.orderDate
              ? `Đặt lúc: ${dayjs(mobileDetailOrder.record.orderDate).format("DD/MM/YYYY HH:mm")}`
              : undefined
          }
          fields={[
            {
              label: "Tổng đơn hàng",
              value: mobileDetailOrder?.record
                ? `${new Intl.NumberFormat("vi-VN").format(Math.round(Number(mobileDetailOrder.record.totalAmount || 0)))}₫`
                : "—",
              mono: true,
              valueClassName: "text-[#b83b23]",
            },
            {
              label: "Số điện thoại",
              value: mobileDetailOrder?.record?.recipientPhone || "—",
              mono: true,
            },
            {
              label: "Địa chỉ giao hàng",
              value: mobileDetailOrder?.record?.address || "—",
              fullWidth: true,
              hidden: !mobileDetailOrder?.record?.address,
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
                      icon={<Check size={15} />}
                      onClick={() => {
                        const id = mobileDetailOrder.record.invoiceId;
                        setMobileDetailOrder(null);
                        handleStatusUpdate(id, "SHIPPING");
                      }}
                      className="flex-1 min-w-[110px] !h-[42px] !rounded-lg !font-semibold !bg-[#0B1324] !border-[#0B1324]"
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
                    className="flex-1 min-w-[110px] !h-[42px] !rounded-lg !font-semibold !bg-[#0B1324] !border-[#0B1324]"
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
                    className="flex-1 min-w-[110px] !h-[42px] !rounded-lg !font-semibold !bg-[#0B1324] !border-[#0B1324]"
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
