import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Table, Tag, Select, message, Input, Row, Col } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { getUploadImageUrl } from 'config/env';
import detailedInvoicesAPI from 'api/Admin/DetailedInvoices/detailedInvoicesAPI';
import './detailedInvoices.scss';
import PaginationComponent from 'components/User/PaginationComponent';
import { matchesVietnamese } from 'utils/vietnameseSearch';

const Detailed_Invoices = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [detailedInvoices, setDetailedInvoices] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [searchText, setSearchText] = useState(() => searchParams.get('orderId') || '');

  useEffect(() => {
    const orderIdParam = searchParams.get('orderId');
    if (orderIdParam) {
      setSearchText(orderIdParam);
    }
  }, [searchParams]);

  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  useEffect(() => {
    let isMounted = true;
    const getList = async () => {
      setLoading(true);
      try {
        const res = await detailedInvoicesAPI.getByPage(currentPage, pageSize);
        if (isMounted) {
          setDetailedInvoices(res.data);
          setTotalItems(res.totalItems);
          setLoading(false);
        }
      } catch (error) {
        message.error("Không thể lấy danh sách hóa đơn chi tiết. Vui lòng thử lại!");
        setLoading(false);
      }
    };
    getList();
    return () => {
      isMounted = false;
    };
  }, [currentPage, pageSize]);

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1); // Reset page to 1 when page size changes
  };

  const handleSearch = (value) => {
    setSearchText(value);
  };

  const getFilteredInvoiceDetails = () => {
    if (!searchText) return detailedInvoices;

    return detailedInvoices.filter((detail) =>
      matchesVietnamese(
        searchText,
        detail.productName,
        detail.product?.name,
        detail.productSku,
        detail.sizeName,
        detail.size?.name,
        detail.product?.categorie?.name,
        detail.id,
        detail.invoiceId,
        detail.invoice?.id,
        detail.quantity,
        detail.unitPrice
      )
    );
  };

  const columns = [
    {
      title: "ID",
      dataIndex: 'id',
      key: 'id',
      width: 80,
      className: 'column-id',
    },
    {
      title: "Sản phẩm",
      dataIndex: 'product',
      key: 'product',
      width: 300,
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
            <div className="product-name">{record.productName || product?.name || "—"}</div>
            <div className="product-category">
              {record.productSku ? `${record.productSku} · ` : ""}
              {product?.categorie?.name || ""}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Biến thể",
      dataIndex: 'size',
      key: 'size',
      width: 140,
      render: (size, record) => {
        const sName = record.sizeName || size?.name || "—";
        const cName = record.colorName;
        return (
          <Tag color="blue">
            {cName ? `${sName} · ${cName}` : sName}
          </Tag>
        );
      },
    },
    {
      title: "Số lượng",
      dataIndex: 'quantity',
      key: 'quantity',
      width: 100,
      render: (quantity) => (
        <Tag color="green">{quantity}</Tag>
      ),
    },
    {
      title: "Đơn giá",
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      width: 140,
      align: 'right',
      render: (price) => (
        <span className="price-tag font-mono font-semibold tabular-nums">
          {`${new Intl.NumberFormat('vi-VN').format(Math.round(Number(price || 0)))}₫`}
        </span>
      ),
    },
    {
      title: "Thành tiền",
      key: 'lineTotal',
      width: 150,
      align: 'right',
      render: (_, record) => (
        <span className="price-tag font-mono font-bold tabular-nums">
          {`${new Intl.NumberFormat('vi-VN').format(
            Math.round(Number(record.unitPrice || 0) * Number(record.quantity || 0))
          )}₫`}
        </span>
      ),
    },
    {
      title: "Phương thức thanh toán",
      dataIndex: 'paymentMethod',
      key: 'paymentMethod',
      width: 200,
      render: (method, record) => {
        const displayMethod = method || record.invoice?.paymentMethod || "COD";
        return (
          <Tag color={displayMethod === 'Tiền mặt' || displayMethod === 'COD' ? 'orange' : 'purple'}>
            {displayMethod}
          </Tag>
        );
      },
    },
  ];

  return (
    <div className="size-page">
      <div className="content-wrapper">
        <h2 className="page-title">Quản Lý Hóa Đơn Chi Tiết</h2>
        
        <Row gutter={[16, 16]} className="header-actions">
          <Col xs={24} sm={24} md={24} lg={24}>
            <Input
              placeholder="Tìm kiếm theo tên sản phẩm, kích thước, danh mục..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => handleSearch(e.target.value)}
              className="search-input"
              allowClear
            />
          </Col>
        </Row>
        
        <Table
          columns={columns}
          dataSource={getFilteredInvoiceDetails()}
          rowKey="id"
          loading={loading}
          pagination={false}
          className="detailed-invoices-table"
        />

        <div style={{ display: "flex", justifyContent: "center", marginTop: 20, gap: 10 }}>
          <PaginationComponent
            totalPages={totalPages}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
          />
          <Select
            value={pageSize}
            style={{ width: 120 }}
            onChange={handlePageSizeChange}
          >
            <Select.Option value={5}>5 hàng</Select.Option>
            <Select.Option value={10}>10 hàng</Select.Option>
            <Select.Option value={20}>20 hàng</Select.Option>
            <Select.Option value={50}>50 hàng</Select.Option>
          </Select>
        </div>
      </div>
    </div>
  );
};

export default Detailed_Invoices;
