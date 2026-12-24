import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, Table, Tag, Select, Space, Tooltip } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { Eye, Printer, ShoppingBag, Receipt, Banknote, CreditCard, Wallet } from "lucide-react";
import dayjs from "dayjs";
import { getUploadImageUrl } from "config/env";
import { formatVND } from "context/ShopContext";
import { ADMIN_ROUTES } from "constants/routeConstants";
import detailedInvoicesAPI from "api/Admin/DetailedInvoices/detailedInvoicesAPI";
import invoicesApi from "api/Admin/invoices/InvoicesApi";
import "./detailedInvoices.scss";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import PrintInvoiceModal from "components/Admin/Invoices/PrintInvoiceModal";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";

const ORDER_STATUS_TAG = {
  PENDING: { label: "Chờ xác nhận", color: "gold" },
  SHIPPING: { label: "Đang giao", color: "blue" },
  DELIVERED: { label: "Đã giao", color: "green" },
  CANCELLED: { label: "Đã hủy", color: "red" },
};

const Detailed_Invoices = () => {
  const isMobile = useIsMobileViewport(768);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [detailedInvoices, setDetailedInvoices] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [refreshTick, setRefreshTick] = useState(0);
  const [globalStats, setGlobalStats] = useState({
    total: 0,
    totalValue: 0,
    totalQty: 0,
    codCount: 0,
    onlineCount: 0,
  });
  const [statsLoading, setStatsLoading] = useState(false);
  const [searchInput, setSearchInput] = useState(() => searchParams.get("orderId") || "");
  const [searchText, setSearchText] = useState(() => searchParams.get("orderId") || "");
  const searchTimerRef = useRef(null);
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("NEWEST");
  const [mobileDetailLine, setMobileDetailLine] = useState(null);

  // Full invoice view / print modal state
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalLoading, setInvoiceModalLoading] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [autoPrint, setAutoPrint] = useState(false);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const orderIdParam = searchParams.get("orderId");
    if (orderIdParam) {
      setSearchInput(orderIdParam);
      setSearchText(orderIdParam);
      setCurrentPage(1);
    }
  }, [searchParams]);

  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  useEffect(() => {
    let isMounted = true;
    const getList = async () => {
      setLoading(true);
      try {
        const res = await detailedInvoicesAPI.getByPage(
          currentPage,
          pageSize,
          searchText,
          {
            payment: paymentFilter,
            status: orderStatusFilter,
            sortBy,
          }
        );
        if (isMounted) {
          setDetailedInvoices(Array.isArray(res?.data) ? res.data : []);
          setTotalItems(Number(res?.totalItems) || 0);
        }
      } catch (error) {
        message.error("Không thể lấy danh sách hóa đơn chi tiết. Vui lòng thử lại!");
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    getList();
    return () => {
      isMounted = false;
    };
  }, [currentPage, pageSize, searchText, paymentFilter, orderStatusFilter, sortBy, refreshTick]);

  useEffect(() => {
    let active = true;
    setStatsLoading(true);
    detailedInvoicesAPI
      .getAll()
      .then((res) => {
        if (!active) return;
        const all = Array.isArray(res?.data) ? res.data : [];
        let totalValue = 0;
        let totalQty = 0;
        let codCount = 0;
        let onlineCount = 0;
        all.forEach((d) => {
          const qty = Number(d?.quantity || 0);
          totalQty += qty;
          totalValue += Number(d?.unitPrice || 0) * qty;
          const pm = String(d?.paymentMethod || d?.invoice?.paymentMethod || "COD").toUpperCase();
          if (pm === "COD" || pm === "TIỀN MẶT" || pm === "CASH") codCount += 1;
          else onlineCount += 1;
        });
        setGlobalStats({
          total: all.length,
          totalValue,
          totalQty,
          codCount,
          onlineCount,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const openInvoicePreview = useCallback(async (record, triggerPrint = false) => {
    const targetInvoiceId = record?.invoiceId || record?.invoice?.id;
    if (!targetInvoiceId) {
      message.warning("Không tìm thấy mã hóa đơn tương ứng cho dòng sản phẩm này.");
      return;
    }
    setInvoiceModalOpen(true);
    setInvoiceModalLoading(true);
    setSelectedInvoice(null);
    setAutoPrint(triggerPrint);

    try {
      const res = await invoicesApi.getById(targetInvoiceId);
      const data = res?.data || res;
      setSelectedInvoice(data);
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể tải chi tiết hóa đơn để xem/in."
      );
      setInvoiceModalOpen(false);
      setAutoPrint(false);
    } finally {
      setInvoiceModalLoading(false);
    }
  }, []);

  const handleCloseModal = () => {
    setInvoiceModalOpen(false);
    setAutoPrint(false);
  };

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const handleSearch = (value) => {
    setSearchInput(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setSearchText(String(value || "").trim());
      setCurrentPage(1);
    }, 250);
  };

  const activeFilterCount =
    (paymentFilter !== "ALL" ? 1 : 0) +
    (orderStatusFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "NEWEST" ? 1 : 0);

  // Server already filters and sorts across ALL invoice line items
  const filteredInvoiceDetails = detailedInvoices;

  const handleResetFilters = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setSearchInput("");
    setSearchText("");
    setPaymentFilter("ALL");
    setOrderStatusFilter("ALL");
    setSortBy("NEWEST");
    setCurrentPage(1);
  };

  const columns = [
    {
      title: "Mã đơn",
      dataIndex: "invoiceId",
      key: "invoiceId",
      width: 118,
      render: (invoiceId, record) => {
        const idVal = invoiceId || record.invoice?.id;
        const statusMeta = ORDER_STATUS_TAG[record.orderStatus];
        return (
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => openInvoicePreview(record, false)}
              className="text-left font-mono text-xs font-bold text-ink hover:text-accent bg-transparent border-0 p-0 cursor-pointer underline-offset-2 hover:underline"
              title="Bấm để xem & in hóa đơn chi tiết"
            >
              {idVal ? `#INV-${String(idVal).padStart(5, "0")}` : `#${record.id}`}
            </button>
            {statusMeta && (
              <Tag color={statusMeta.color} style={{ margin: 0, width: "fit-content", fontSize: 11 }}>
                {statusMeta.label}
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: "Khách hàng",
      key: "customer",
      width: 185,
      render: (_, record) => (
        <div className="min-w-0">
          <div className="text-xs font-semibold text-ink truncate">
            {record.customerName || "Khách hàng"}
          </div>
          {record.customerPhone && (
            <div className="text-[11px] font-mono text-ink-muted mt-0.5">
              {record.customerPhone}
            </div>
          )}
          {record.orderDate && (
            <div className="text-[11px] text-ink-muted mt-0.5">
              {dayjs(record.orderDate).format("DD/MM/YYYY HH:mm")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Sản phẩm",
      dataIndex: "product",
      key: "product",
      width: 280,
      render: (product, record) => (
        <div className="product-info-cell">
          <div className="product-image">
            {product?.images && product.images.length > 0 ? (
              <img
                src={getUploadImageUrl(product.images[0].imageUrl)}
                alt={record.productName || product?.name}
                width={48}
                height={48}
                loading="lazy"
              />
            ) : (
              <div className="image-placeholder">N/A</div>
            )}
          </div>
          <div className="product-details">
            <div className="product-name">
              {record.productName || product?.name || "—"}
            </div>
            <div className="product-category">
              {record.productSku || record.sku
                ? `${record.productSku || record.sku} · `
                : ""}
              {product?.categorie?.name || ""}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Biến thể",
      dataIndex: "size",
      key: "size",
      width: 135,
      render: (size, record) => {
        const sName = record.sizeName || size?.name || "—";
        const cName = record.colorName;
        return (
          <Tag color="blue" style={{ margin: 0 }}>
            {cName ? `${sName} · ${cName}` : sName}
          </Tag>
        );
      },
    },
    {
      title: "SL",
      dataIndex: "quantity",
      key: "quantity",
      width: 72,
      align: "center",
      render: (quantity) => (
        <Tag color="green" style={{ margin: 0, fontFamily: "monospace" }}>
          {quantity}
        </Tag>
      ),
    },
    {
      title: "Đơn giá",
      dataIndex: "unitPrice",
      key: "unitPrice",
      width: 130,
      align: "right",
      render: (price) => (
        <span className="price-tag font-mono font-semibold tabular-nums">
          {formatVND(price)}
        </span>
      ),
    },
    {
      title: "Thành tiền",
      key: "lineTotal",
      width: 135,
      align: "right",
      render: (_, record) => (
        <span className="price-tag font-mono font-bold tabular-nums">
          {formatVND(Number(record.unitPrice || 0) * Number(record.quantity || 0))}
        </span>
      ),
    },
    {
      title: "Thanh toán",
      dataIndex: "paymentMethod",
      key: "paymentMethod",
      width: 120,
      align: "center",
      render: (method, record) => {
        const displayMethod = method || record.invoice?.paymentMethod || "COD";
        return (
          <Tag
            color={
              displayMethod === "Tiền mặt" || displayMethod === "COD"
                ? "orange"
                : "purple"
            }
            style={{ margin: 0 }}
          >
            {displayMethod}
          </Tag>
        );
      },
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 112,
      align: "center",
      fixed: "right",
      render: (_, record) => (
        <Space size={8}>
          <Tooltip title="Xem hóa đơn chi tiết">
            <button
              type="button"
              className="ss-action-btn ss-action-btn--view"
              onClick={() => openInvoicePreview(record, false)}
              aria-label={`Xem hóa đơn #${record.invoiceId || record.id}`}
            >
              <Eye size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          </Tooltip>
          <Tooltip title="In hóa đơn cho khách hàng (A4)">
            <button
              type="button"
              className="ss-action-btn ss-action-btn--primary"
              onClick={() => openInvoicePreview(record, true)}
              aria-label={`In hóa đơn #${record.invoiceId || record.id}`}
            >
              <Printer size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div className="detailed-invoices-page">
      <div className="content-wrapper">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="page-title" style={{ marginBottom: 4 }}>
              Quản Lý Hóa Đơn Chi Tiết
            </h2>
            <p className="text-xs text-ink-muted m-0">
              Tra cứu dòng sản phẩm theo đơn hàng, xem toàn bộ hóa đơn chi tiết và in khổ A4 cho khách hàng.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              size="small"
              onClick={() => navigate(ADMIN_ROUTES.ORDERS.INVOICES)}
              className="!rounded-md"
            >
              Mở Quản lý đơn hàng
            </Button>
            <Tag color="geekblue" style={{ margin: 0, padding: "4px 10px", fontSize: 12 }}>
              Tổng cộng: <strong className="font-mono">{totalItems}</strong> dòng hóa đơn
            </Tag>
          </div>
        </div>

        <AdminStatStrip
          activeKey={paymentFilter === "ALL" ? null : paymentFilter}
          loading={statsLoading && globalStats.total === 0}
          items={[
            {
              key: "ALL",
              label: "Tổng dòng hóa đơn",
              value: globalStats.total || totalItems,
              hint: "Toàn bộ hệ thống",
              icon: Receipt,
              tone: "neutral",
              onClick: () => {
                setPaymentFilter("ALL");
                setCurrentPage(1);
              },
            },
            {
              key: "REVENUE",
              label: "Tổng giá trị dòng",
              value: formatVND(globalStats.totalValue),
              valueSize: "md",
              hint: `${globalStats.totalQty.toLocaleString("vi-VN")} SP trên toàn hệ thống`,
              icon: Wallet,
              tone: "amber",
            },
            {
              key: "COD",
              label: "COD / Tiền mặt",
              value: globalStats.codCount,
              hint: "Toàn bộ hệ thống · Bấm để lọc",
              icon: Banknote,
              tone: "green",
              onClick: () => {
                setPaymentFilter("COD");
                setCurrentPage(1);
              },
            },
            {
              key: "ONLINE",
              label: "Online / Chuyển khoản",
              value: globalStats.onlineCount,
              hint: "Toàn bộ hệ thống · Bấm để lọc",
              icon: CreditCard,
              tone: "blue",
              onClick: () => {
                setPaymentFilter("ONLINE");
                setCurrentPage(1);
              },
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchInput}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm theo mã đơn (#INV...), khách hàng, SĐT, sản phẩm, SKU, size..."
          onRefresh={() => setRefreshTick((t) => t + 1)}
          refreshLoading={loading}
          extra={
            <>
              <Select
                value={orderStatusFilter}
                onChange={(val) => {
                  setOrderStatusFilter(val);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-[165px] !h-[42px]"
                aria-label="Lọc trạng thái đơn hàng"
                options={[
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "PENDING", label: "Chờ xác nhận" },
                  { value: "SHIPPING", label: "Đang giao" },
                  { value: "DELIVERED", label: "Đã giao" },
                  { value: "CANCELLED", label: "Đã hủy" },
                ]}
              />
              <Select
                value={paymentFilter}
                onChange={(val) => {
                  setPaymentFilter(val);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-[180px] !h-[42px]"
                aria-label="Lọc phương thức thanh toán"
                options={[
                  { value: "ALL", label: "Tất cả thanh toán" },
                  { value: "COD", label: "COD / Tiền mặt" },
                  { value: "ONLINE", label: "Online / Chuyển khoản" },
                ]}
              />
            </>
          }
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            setCurrentPage(1);
          }}
          sortOptions={[
            { value: "NEWEST", label: "Mới nhất" },
            { value: "TOTAL_DESC", label: "Thành tiền cao → thấp" },
            { value: "TOTAL_ASC", label: "Thành tiền thấp → cao" },
            { value: "QTY_DESC", label: "Số lượng nhiều nhất" },
          ]}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          resultText={
            activeFilterCount > 0 || searchText
              ? `Tìm thấy ${totalItems} / ${globalStats.total || totalItems} dòng hóa đơn phù hợp`
              : null
          }
        />

        {isMobile ? (
          <AdminMobileList
            items={filteredInvoiceDetails}
            loading={loading}
            emptyText="Không có dòng hóa đơn nào phù hợp."
            hint="Chạm vào dòng sản phẩm để xem đầy đủ thông tin và in hóa đơn A4."
            onItemClick={setMobileDetailLine}
            renderLeading={(record) => {
              const imgUrl = record.product?.images?.[0]?.imageUrl;
              return (
                <div className="w-11 h-12 rounded-lg overflow-hidden bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-center shrink-0">
                  {imgUrl ? (
                    <img
                      src={getUploadImageUrl(imgUrl)}
                      alt={record.productName || "SP"}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <ShoppingBag className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
                  )}
                </div>
              );
            }}
            renderTitle={(record) => record.productName || record.product?.name || "Sản phẩm"}
            renderSubtitle={(record) => {
              const idVal = record.invoiceId || record.invoice?.id;
              return `${idVal ? `#INV-${String(idVal).padStart(5, "0")}` : `#${record.id}`} · ${record.customerName || "Khách hàng"}`;
            }}
            renderMeta={(record) => {
              const statusMeta = ORDER_STATUS_TAG[record.orderStatus];
              const lineTotal = Math.round(Number(record.unitPrice || 0) * Number(record.quantity || 0));
              return (
                <>
                  <span className="text-[12px] font-mono font-bold text-[#09090b] tabular-nums">
                    {`${new Intl.NumberFormat("vi-VN").format(lineTotal)}₫`}
                  </span>
                  <Tag color="green" className="!m-0 !text-[10.5px] !font-mono">
                    ×{record.quantity}
                  </Tag>
                  {statusMeta && (
                    <Tag color={statusMeta.color} className="!m-0 !text-[10.5px]">
                      {statusMeta.label}
                    </Tag>
                  )}
                </>
              );
            }}
          />
        ) : (
          <div className="table-container">
            <Table
              columns={columns}
              dataSource={filteredInvoiceDetails}
              rowKey="id"
              loading={loading}
              pagination={false}
              scroll={{ x: 1320 }}
              className="detailed-invoices-table"
            />
          </div>
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailLine)}
          onClose={() => setMobileDetailLine(null)}
          code={
            mobileDetailLine
              ? mobileDetailLine.invoiceId || mobileDetailLine.invoice?.id
                ? `INV-${String(mobileDetailLine.invoiceId || mobileDetailLine.invoice?.id).padStart(5, "0")}`
                : `${mobileDetailLine.id}`
              : ""
          }
          badge={
            mobileDetailLine && ORDER_STATUS_TAG[mobileDetailLine.orderStatus]
              ? ORDER_STATUS_TAG[mobileDetailLine.orderStatus]
              : undefined
          }
          title={mobileDetailLine?.productName || mobileDetailLine?.product?.name}
          subtitle={
            mobileDetailLine
              ? `${mobileDetailLine.customerName || "Khách hàng"}${mobileDetailLine.customerPhone ? ` · ${mobileDetailLine.customerPhone}` : ""}`
              : undefined
          }
          fields={[
            {
              label: "Biến thể",
              value: mobileDetailLine
                ? [mobileDetailLine.sizeName || mobileDetailLine.size?.name, mobileDetailLine.colorName]
                    .filter(Boolean)
                    .join(" · ") || "Tiêu chuẩn"
                : "—",
            },
            {
              label: "Số lượng",
              value: mobileDetailLine ? `×${mobileDetailLine.quantity}` : "—",
              mono: true,
            },
            {
              label: "Đơn giá",
              value: mobileDetailLine
                ? `${new Intl.NumberFormat("vi-VN").format(Math.round(Number(mobileDetailLine.unitPrice || 0)))}₫`
                : "—",
              mono: true,
            },
            {
              label: "Thành tiền",
              value: mobileDetailLine
                ? `${new Intl.NumberFormat("vi-VN").format(
                    Math.round(Number(mobileDetailLine.unitPrice || 0) * Number(mobileDetailLine.quantity || 0))
                  )}₫`
                : "—",
              mono: true,
              valueClassName: "text-[#b83b23]",
            },
            {
              label: "Thanh toán",
              value:
                mobileDetailLine?.paymentMethod ||
                mobileDetailLine?.invoice?.paymentMethod ||
                "COD",
            },
            {
              label: "Ngày đặt",
              value: mobileDetailLine?.orderDate
                ? dayjs(mobileDetailLine.orderDate).format("DD/MM/YYYY HH:mm")
                : "—",
            },
          ]}
          footerContent={
            mobileDetailLine ? (
              <div className="flex items-center gap-2 w-full">
                <Button
                  icon={<Eye size={15} />}
                  onClick={() => {
                    const target = mobileDetailLine;
                    setMobileDetailLine(null);
                    openInvoicePreview(target, false);
                  }}
                  className="flex-1 !h-[42px] !rounded-lg !font-semibold"
                >
                  Xem hóa đơn
                </Button>
                <Button
                  type="primary"
                  icon={<Printer size={15} />}
                  onClick={() => {
                    const target = mobileDetailLine;
                    setMobileDetailLine(null);
                    openInvoicePreview(target, true);
                  }}
                  className="flex-1 !h-[42px] !rounded-lg !font-semibold !bg-[#18181b] !border-[#18181b]"
                >
                  In A4
                </Button>
              </div>
            ) : null
          }
        />

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="dòng hóa đơn"
        />
      </div>

      <PrintInvoiceModal
        visible={invoiceModalOpen}
        loading={invoiceModalLoading}
        invoice={selectedInvoice}
        autoPrint={autoPrint}
        onAutoPrintDone={() => setAutoPrint(false)}
        onClose={handleCloseModal}
      />
    </div>
  );
};

export default Detailed_Invoices;
