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
import { Truck, Eye, Check, XCircle, RotateCcw, Printer } from "lucide-react";
import { StatusBadge } from "components/ui";
import PrintInvoiceModal from "components/Admin/Invoices/PrintInvoiceModal";

import {
  UserOutlined,
  CalendarOutlined,
  TagOutlined,
  ShoppingOutlined,
  ClockCircleOutlined,
  SyncOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  SearchOutlined,
} from "@ant-design/icons";


import dayjs from "dayjs";
import { invoicesApi } from "api/Admin";
import cancelReasonApi from "api/Admin/cancelReason/CancelReasonApi";
import PaginationComponent from "components/User/PaginationComponent";
import "./invoices.scss";
const { Text } = Typography;


const Invoices = () => {
  const [searchParams] = useSearchParams();
  const openedOrderParamRef = useRef(null);
  const [pendingInvoices, setPendingInvoices] = useState([]);
  const [shippingInvoices, setShippingInvoices] = useState([]);
  const [deliveredInvoices, setDeliveredInvoices] = useState([]);
  const [cancelledInvoices, setCancelledInvoices] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [printModalVisible, setPrintModalVisible] = useState(false);
  const [invoiceDetails, setInvoiceDetails] = useState(null);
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
      title="Hủy đơn hàng"
      open={updateModal}
      onCancel={() => {
        setUpdateModal(false);
        setSelectedInvoice(null);
        updateForm.resetFields();
      }}
      footer={null}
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
              onClick={() => setUpdateModal(false)}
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

// Unified square action buttons matching all other Admin tables (.ss-action-btn)
const getActionButtons = (record, type) => {
  const viewDetailsButton = (
    <Tooltip key="view" title="Xem chi tiết hóa đơn">
      <button
        type="button"
        className="ss-action-btn"
        onClick={() => DetailedInvoices(record.invoiceId)}
        aria-label={`Xem chi tiết đơn hàng #${record.invoiceId}`}
      >
        <Eye size={15} strokeWidth={2} aria-hidden="true" />
      </button>
    </Tooltip>
  );

  const actionButtons = {
    pending: [
      viewDetailsButton,
      <Tooltip key="confirm" title="Xác nhận & chuyển giao hàng">
        <button
          type="button"
          className="ss-action-btn ss-action-btn--edit"
          onClick={() => handleStatusUpdate(record.invoiceId, "SHIPPING")}
          aria-label={`Xác nhận đơn hàng #${record.invoiceId}`}
        >
          <Check size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </Tooltip>,
      <Tooltip key="cancel" title="Hủy đơn hàng">
        <button
          type="button"
          className="ss-action-btn ss-action-btn--danger"
          onClick={() => handleStatusUpdate(record.invoiceId, "CANCELLED")}
          disabled={record.status === "CANCELLED"}
          aria-label={`Hủy đơn hàng #${record.invoiceId}`}
        >
          <XCircle size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </Tooltip>,
    ],
    shipping: [
      viewDetailsButton,
      <Tooltip key="deliver" title="Xác nhận đã giao hàng">
        <button
          type="button"
          className="ss-action-btn ss-action-btn--info"
          onClick={() => handleStatusUpdate(record.invoiceId, "DELIVERED")}
          aria-label={`Xác nhận đã giao đơn hàng #${record.invoiceId}`}
        >
          <Truck size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </Tooltip>,
    ],
    delivered: [viewDetailsButton],
    cancelled: [
      viewDetailsButton,
      <Tooltip key="restore" title="Khôi phục về Chờ xử lý">
        <button
          type="button"
          className="ss-action-btn ss-action-btn--accent"
          onClick={() => updateInvoiceStatus(record.invoiceId, "PENDING")}
          aria-label={`Khôi phục đơn hàng #${record.invoiceId}`}
        >
          <RotateCcw size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </Tooltip>,
    ],
  };

  return <Space size={8}>{actionButtons[type]}</Space>;
};

// Cột thao tác đồng nhất Design System
const getActionColumn = (type) => ({
  title: "Thao tác",
  key: "actions",
  align: "center",
  fixed: "right",
  width: type === 'pending' ? 156 : type === 'delivered' ? 88 : 116,
  render: (_, record) => getActionButtons(record, type)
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

  // Define tab items with the recommended format
  const items = [
    {
      key: "1",
      label: "Chờ xử lý",
      children: (
        <div className="tab-content">
          <Row gutter={[16, 16]} className="header-actions">
            <Col xs={24} sm={24} md={24} lg={24}>
              <Input
                placeholder="Tìm kiếm theo mã hóa đơn, tên khách hàng..."
                prefix={<SearchOutlined />}
                value={pendingSearchText}
                onChange={(e) => handleSearch(e.target.value)}
                className="search-input"
                allowClear
              />
            </Col>
          </Row>
          
          <Table
            loading={loading}
            columns={columnsPending}
            dataSource={getFilteredPendingInvoices().map((item, index) => ({
              ...item,
              key: item.id || index,
            }))}
            pagination={false}
          />
          <div style={{ display: "flex", justifyContent: "center", marginTop: 20, gap: 10 }}>
            <PaginationComponent
              totalPages={Math.ceil(pendingPagination.totalItems / pendingPagination.pageSize)}
              currentPage={pendingPagination.currentPage}
              setCurrentPage={(page) => setPendingPagination(prev => ({ ...prev, currentPage: page }))}
            />
            <Select
              value={pendingPagination.pageSize}
              style={{ width: 120 }}
              onChange={(value) => handlePageSizeChange(value, 'pending')}
            >
              <Select.Option value={5}>5 hàng</Select.Option>
              <Select.Option value={10}>10 hàng</Select.Option>
              <Select.Option value={20}>20 hàng</Select.Option>
              <Select.Option value={50}>50 hàng</Select.Option>
            </Select>
          </div>
        </div>
      ),
    },
    {
      key: "2",
      label: "Đang giao hàng",
      children: (
        <div className="tab-content">
          <Row gutter={[16, 16]} className="header-actions">
            <Col xs={24} sm={24} md={24} lg={24}>
              <Input
                placeholder="Tìm kiếm theo mã hóa đơn, tên khách hàng..."
                prefix={<SearchOutlined />}
                value={shippingSearchText}
                onChange={(e) => handleSearch(e.target.value)}
                className="search-input"
                allowClear
              />
            </Col>
          </Row>
          
          <Table
            loading={loading}
            columns={columnsShipping}
            dataSource={getFilteredShippingInvoices().map((item, index) => ({
              ...item,
              key: item.id || index,
            }))}
            pagination={false}
          />
          <div style={{ display: "flex", justifyContent: "center", marginTop: 20, gap: 10 }}>
            <PaginationComponent
              totalPages={Math.ceil(shippingPagination.totalItems / shippingPagination.pageSize)}
              currentPage={shippingPagination.currentPage}
              setCurrentPage={(page) => setShippingPagination(prev => ({ ...prev, currentPage: page }))}
            />
            <Select
              value={shippingPagination.pageSize}
              style={{ width: 120 }}
              onChange={(value) => handlePageSizeChange(value, 'shipping')}
            >
              <Select.Option value={5}>5 hàng</Select.Option>
              <Select.Option value={10}>10 hàng</Select.Option>
              <Select.Option value={20}>20 hàng</Select.Option>
              <Select.Option value={50}>50 hàng</Select.Option>
            </Select>
          </div>
        </div>
      ),
    },
    {
      key: "3",
      label: "Đã giao hàng",
      children: (
        <div className="tab-content">
          <Row gutter={[16, 16]} className="header-actions">
            <Col xs={24} sm={24} md={24} lg={24}>
              <Input
                placeholder="Tìm kiếm theo mã hóa đơn, tên khách hàng..."
                prefix={<SearchOutlined />}
                value={deliveredSearchText}
                onChange={(e) => handleSearch(e.target.value)}
                className="search-input"
                allowClear
              />
            </Col>
          </Row>
          
          <Table
            loading={loading}
            columns={columnsDelivered}
            dataSource={getFilteredDeliveredInvoices().map((item, index) => ({
              ...item,
              key: item.id || index,
            }))}
            pagination={false}
          />
          <div style={{ display: "flex", justifyContent: "center", marginTop: 20, gap: 10 }}>
            <PaginationComponent
              totalPages={Math.ceil(deliveredPagination.totalItems / deliveredPagination.pageSize)}
              currentPage={deliveredPagination.currentPage}
              setCurrentPage={(page) => setDeliveredPagination(prev => ({ ...prev, currentPage: page }))}
            />
            <Select
              value={deliveredPagination.pageSize}
              style={{ width: 120 }}
              onChange={(value) => handlePageSizeChange(value, 'delivered')}
            >
              <Select.Option value={5}>5 hàng</Select.Option>
              <Select.Option value={10}>10 hàng</Select.Option>
              <Select.Option value={20}>20 hàng</Select.Option>
              <Select.Option value={50}>50 hàng</Select.Option>
            </Select>
          </div>
        </div>
      ),
    },
    {
      key: "4",
      label: "Đã hủy",
      children: (
        <div className="tab-content">
          <Row gutter={[16, 16]} className="header-actions">
            <Col xs={24} sm={24} md={24} lg={24}>
              <Input
                placeholder="Tìm kiếm theo mã hóa đơn, tên khách hàng..."
                prefix={<SearchOutlined />}
                value={cancelledSearchText}
                onChange={(e) => handleSearch(e.target.value)}
                className="search-input"
                allowClear
              />
            </Col>
          </Row>
          
          <Table
            loading={loading}
            columns={columnsCancelled}
            dataSource={getFilteredCancelledInvoices().map((item, index) => ({
              ...item,
              key: item.id || index,
            }))}
            pagination={false}
          />
          <div style={{ display: "flex", justifyContent: "center", marginTop: 20, gap: 10 }}>
            <PaginationComponent
              totalPages={Math.ceil(cancelledPagination.totalItems / cancelledPagination.pageSize)}
              currentPage={cancelledPagination.currentPage}
              setCurrentPage={(page) => setCancelledPagination(prev => ({ ...prev, currentPage: page }))}
            />
            <Select
              value={cancelledPagination.pageSize}
              style={{ width: 120 }}
              onChange={(value) => handlePageSizeChange(value, 'cancelled')}
            >
              <Select.Option value={5}>5 hàng</Select.Option>
              <Select.Option value={10}>10 hàng</Select.Option>
              <Select.Option value={20}>20 hàng</Select.Option>
              <Select.Option value={50}>50 hàng</Select.Option>
            </Select>
          </div>
        </div>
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
          <Space align="center" className="modal-title">
            <TagOutlined />
            <span className="title-text">
              Chi tiết đơn hàng #{invoiceDetails.id}
            </span>
            {getStatusBadge(invoiceDetails.status)}
          </Space>
        }
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        width={1000}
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
            onClick={() => setPrintModalVisible(true)}
            className="inline-flex items-center gap-2"
            style={{ background: "#0b1324", borderColor: "#0b1324" }}
          >
            <Printer size={16} strokeWidth={2} aria-hidden="true" />
            <span>Xem & In hóa đơn (A4)</span>
          </Button>,
        ]}
      >
        <Row gutter={[24, 24]}>
          <Col span={12}>
            <Card
              title={
                <>
                  <CalendarOutlined /> Thông tin đơn hàng
                </>
              }
              bordered={false}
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

          <Col span={12}>
            <Card
              title={
                <>
                  <UserOutlined /> Thông tin khách hàng
                </>
              }
              bordered={false}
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
              bordered={false}
              className="invoice-card"
            >
              <Table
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
    <div className="size-page">
      <div className="content-wrapper">
        <h2 className="page-title">Quản lý Hóa Đơn</h2>
        <Tabs defaultActiveKey="1" items={items} onChange={handleTabChange} className="invoice-tabs" />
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
