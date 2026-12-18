import React, { useState, useEffect, useRef } from "react";
import TrashShortcutButton from "components/Admin/common/TrashShortcutButton";
import {
  Button,
  Form,
  Modal,
  message,
  Select,
  Table,
  Row,
  Col,
  Input,
} from "antd";
import { PlusOutlined, EditOutlined, SearchOutlined } from "@ant-design/icons";

import uploadApi from "api/service/uploadApi";
import axiosClient from "api/global/axiosClient";
import brandsApi from "api/Admin/Brands/Brands";
import PaginationComponent from "components/User/PaginationComponent";
import { useCategories, useSizes } from "hooks";
import { useShop } from "context/ShopContext";
import { productsApi } from "api/Admin";
import "../index.scss";
import { ProductColumns, ProductForm } from "components/Admin";
import { ADMIN_ACTIONS } from "hooks/roles";
import { canPerformAction, getStoredRoles } from "utils/roleManager";
import "./Products.scss"; // Updated import for the CSS

const Products = () => {
  const [open, setOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [workSomeThing, setWorkSomeThing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  const [FileList, setFileList] = useState([]);
  const [totalQuantity, setTotalQuantity] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;
  const [isFormChanged, setIsFormChanged] = useState(false);
  const originalProductRef = useRef(null);
  const [searchText, setSearchText] = useState("");

  //api
  const sizes = useSizes();
  const categories = useCategories();
  const { refreshCatalog } = useShop();
  const [brands, setBrands] = useState([]);
  const [colors, setColors] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      brandsApi.getAll(),
      axiosClient.get("/colors/get/all"),
    ]).then(([brandRes, colorRes]) => {
      if (!active) return;
      if (brandRes.status === "fulfilled" && Array.isArray(brandRes.value?.data)) {
        setBrands(brandRes.value.data);
      }
      if (colorRes.status === "fulfilled" && Array.isArray(colorRes.value?.data)) {
        setColors(colorRes.value.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const resProducts = await productsApi.getByPage(
          currentPage,
          pageSize,
          searchText
        );
        setProducts(resProducts.data);
        setTotalItems(resProducts.totalItems);
      } catch (error) {
        setProducts([]);
        setTotalItems(0);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentPage, pageSize, workSomeThing, searchText]);

  // Sắp xếp ảnh theo đúng thứ tự hiển thị ngoài cửa hàng: isPrimary trước -> sortOrder tăng dần
  const processImageUrls = (images) => {
    if (!Array.isArray(images)) return [];
    const sorted = [...images].sort((a, b) => {
      const aPri = a?.isPrimary ? 1 : 0;
      const bPri = b?.isPrimary ? 1 : 0;
      if (bPri !== aPri) return bPri - aPri;
      return Number(a?.sortOrder ?? 0) - Number(b?.sortOrder ?? 0);
    });
    return sorted.map((img, index) => {
      const imageUrl = img.imageUrl;
      const fullUrl = uploadApi.get(imageUrl);
      return {
        uid: `${img.id ?? index}-${imageUrl}`,
        name: imageUrl,
        status: "done",
        url: fullUrl,
        imageUrl: imageUrl,
        colorId: img.color?.id ?? null,
        isPrimary: index === 0,
      };
    });
  };

  const compareFormWithOriginal = () => {
    if (!editingProduct || !originalProductRef.current) return true;

    const currentValues = form.getFieldsValue();
    const original = originalProductRef.current;

    // Kiểm tra các thay đổi cơ bản
    if (currentValues.name !== original.name) return true;
    if (currentValues.description !== original.description) return true;
    if (parseFloat(currentValues.price) !== original.price) return true;
    if (currentValues.categorie !== original.categorie?.id) return true;
    if ((currentValues.brand ?? null) !== (original.brand?.id ?? null)) return true;
    if ((currentValues.productStatus || "ACTIVE") !== (original.productStatus || "ACTIVE")) return true;

    // Kiểm tra thay đổi trong sizes
    const currentSizes = currentValues.sizes || [];
    const originalSizes = original.sizes || [];

    if (currentSizes.length !== originalSizes.length) return true;

    // So sánh từng size
    for (let i = 0; i < currentSizes.length; i++) {
      const curr = currentSizes[i];
      const orig = originalSizes[i];

      if (!curr || !orig) return true;
      if (curr.size !== orig.size?.id) return true;
      if ((curr.color ?? null) !== (orig.color?.id ?? null)) return true;
      if (parseInt(curr.quantity) !== orig.quantity) return true;
      if (parseFloat(curr.price) !== orig.price) return true;
      if (Number(curr.compareAtPrice || 0) !== Number(orig.compareAtPrice || 0)) return true;
    }

    // Kiểm tra ảnh (cả thêm/xóa VÀ thay đổi thứ tự ảnh đại diện isPrimary)
    const currentImages =
      (Array.isArray(currentValues.images?.fileList)
        ? currentValues.images.fileList
        : FileList) || [];
    const originalImages = processImageUrls(original.images || []);

    if (currentImages.length !== originalImages.length) return true;

    for (let i = 0; i < currentImages.length; i++) {
      const currImg = currentImages[i];
      if (currImg.originFileObj) return true;
      const currUrl = currImg.imageUrl || currImg.url?.split("/").pop();
      const origUrl = originalImages[i]?.imageUrl;
      if (currUrl !== origUrl) return true;
      if ((currImg.colorId ?? null) !== (originalImages[i]?.colorId ?? null)) return true;
    }

    return false; // Không có thay đổi
  };

  const handleFormValuesChange = (changedValues, allValues) => {
    // When base price is edited, auto-fill any size rows that do not yet have a positive price
    if (Object.prototype.hasOwnProperty.call(changedValues, "price")) {
      const nextBasePrice = Number(changedValues.price);
      if (nextBasePrice >= 1000 && Array.isArray(allValues.sizes)) {
        let updatedAny = false;
        const syncedSizes = allValues.sizes.map((s) => {
          if (!s) return s;
          if (!s.price || Number(s.price) <= 0) {
            updatedAny = true;
            return { ...s, price: nextBasePrice };
          }
          return s;
        });
        if (updatedAny) {
          form.setFieldsValue({ sizes: syncedSizes });
        }
      }
    }
    const hasChanges = compareFormWithOriginal();
    setIsFormChanged(hasChanges);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();

      // Nếu đang cập nhật và không có thay đổi, đóng modal và không làm gì cả
      if (editingProduct && !isFormChanged) {
        setOpen(false);
        setEditingProduct(null);
        form.resetFields();
        setFileList([]);
        return;
      }

      const imagesFileList =
        (Array.isArray(FileList) && FileList.length > 0
          ? FileList
          : values.images?.fileList) || [];
      let uploadedImages = [];

      // Xử lý ảnh khi cập nhật sản phẩm
      if (editingProduct) {
        uploadedImages = await Promise.all(
          imagesFileList.map(async (file) => {
            // Nếu là ảnh đã tồn tại (có imageUrl hoặc url)
            if (file.imageUrl || (file.url && !file.originFileObj)) {
              const imageUrl = file.imageUrl || file.url.split("/").pop();
              return {
                imageUrl: imageUrl,
                colorId: file.colorId ?? null,
                isExisting: true,
              };
            }
            // Nếu là ảnh mới (có originFileObj)
            if (file.originFileObj) {
              const uploadedUrl = await uploadApi.post(file.originFileObj);
              return {
                imageUrl: uploadedUrl,
                colorId: file.colorId ?? null,
                isExisting: false,
              };
            }
            return null;
          })
        );
      } else {
        // Xử lý ảnh khi thêm mới sản phẩm
        uploadedImages = await Promise.all(
          imagesFileList.map(async (file) => {
            if (file.originFileObj) {
              const uploadedUrl = await uploadApi.post(file.originFileObj);
              return {
                imageUrl: uploadedUrl,
                colorId: file.colorId ?? null,
                isExisting: false,
              };
            }
            return null;
          })
        );
      }

      // Lọc bỏ các giá trị null
      uploadedImages = uploadedImages.filter((img) => img !== null);

      const seenVariantPairs = new Set();
      for (const s of values.sizes || []) {
        const pairKey = `${s?.size ?? ""}__${s?.color ?? ""}`;
        if (seenVariantPairs.has(pairKey)) {
          message.error("Không được trùng lặp cùng kích cỡ và màu sắc trong một sản phẩm!");
          return;
        }
        seenVariantPairs.add(pairKey);
      }

      const normalizedSizes = (values.sizes || []).map((size) => {
        const variantPrice = Number(size.price) > 0 ? Number(size.price) : Number(values.price);
        const comparePrice =
          Number(size.compareAtPrice) > variantPrice ? Number(size.compareAtPrice) : null;
        return {
          ...(size.id ? { id: size.id } : {}),
          ...(size.sku ? { sku: size.sku } : {}),
          size: { id: size.size },
          color: size.color ? { id: size.color } : null,
          quantity: Math.max(0, parseInt(size.quantity, 10) || 0),
          price: variantPrice,
          compareAtPrice: comparePrice,
          isActive: true,
        };
      });

      if (normalizedSizes.length === 0) {
        message.warning("Vui lòng thêm ít nhất một kích cỡ cho sản phẩm!");
        return;
      }

      const computedTotalQty = normalizedSizes.reduce((sum, s) => sum + s.quantity, 0);
      const authoritativeBasePrice = Math.min(...normalizedSizes.map((s) => s.price));
      const chosenProductStatus = values.productStatus || "ACTIVE";

      const newProduct = {
        name: values.name,
        description: values.description,
        quantity: computedTotalQty,
        categorie: { id: values.categorie },
        brand: values.brand ? { id: values.brand } : null,
        productStatus: chosenProductStatus,
        images: uploadedImages.map((img, idx) => ({
          imageUrl: img.imageUrl,
          isPrimary: idx === 0,
          sortOrder: idx,
          color: img.colorId ? { id: img.colorId } : null,
        })),
        price: authoritativeBasePrice,
        sizes: normalizedSizes,
        status: chosenProductStatus === "ACTIVE" && computedTotalQty > 0,
      };

      if (editingProduct) {
        await productsApi.update(editingProduct.id, newProduct);
        message.success("Cập nhật sản phẩm thành công!");
      } else {
        await productsApi.create(newProduct);
        message.success("Thêm sản phẩm thành công!");
      }

      // Đồng bộ tức thời danh mục sản phẩm ngoài Storefront (không cần F5)
      refreshCatalog?.();

      setOpen(false);
      form.resetFields();
      setFileList([]);
      setEditingProduct(null);
      setWorkSomeThing(!workSomeThing);
    } catch (error) {
      console.error("Error saving product:", error);
      message.error("Lỗi khi lưu sản phẩm! Vui lòng thử lại.");
    }
  };

  //edit sản phẩm
  const handleEditData = (record) => {
    const processedImages = processImageUrls(record.images);
    setFileList(processedImages);
    setOpen(true);
    setEditingProduct(record);

    // Lưu bản gốc của sản phẩm để so sánh sau này
    originalProductRef.current = JSON.parse(JSON.stringify(record));

    const computedQty = Array.isArray(record.sizes) && record.sizes.length > 0
      ? calculateTotalQuantity(record.sizes)
      : Number(record.quantity || 0);

    form.setFieldsValue({
      ...record,
      totalQuantity: computedQty,
      categorie: record.categorie?.id,
      brand: record.brand?.id ?? undefined,
      productStatus: record.productStatus || "ACTIVE",
      sizes: (record.sizes || []).map((size) => ({
        id: size.id,
        sku: size.sku,
        size: size.size?.id,
        color: size.color?.id ?? undefined,
        quantity: size.quantity,
        price: Number(size.price ?? record.price ?? 0),
        compareAtPrice: size.compareAtPrice ? Number(size.compareAtPrice) : undefined,
      })),
      // Đảm bảo cấu trúc dữ liệu images được đặt đúng
      images: { fileList: processedImages },
    });

    setTotalQuantity(computedQty);

    // Reset trạng thái isFormChanged
    setIsFormChanged(false);
  };

  // 🔥 Xóa sản phẩm
  const handleDelete = async (id) => {
    try {
      await productsApi.delete(id);
      message.success("Xóa sản phẩm thành công!");
      refreshCatalog?.();
      setWorkSomeThing(!workSomeThing);
      setProducts(products.filter((p) => p.id !== id));
    } catch (error) {
      message.error("Không thể xóa sản phẩm!");
    }
  };

  //tổng sl sản phẩm
  const calculateTotalQuantity = (sizes) => {
    return sizes.reduce((total, size) => total + (size.quantity || 0), 0);
  };

  //update size
  const handleSizeQuantityChange = (value, index) => {
    const sizes = form.getFieldValue("sizes") || [];
    sizes[index].quantity = value;
    const updatedTotalQuantity = calculateTotalQuantity(sizes);
    form.setFieldsValue({ sizes, totalQuantity: updatedTotalQuantity });
    setTotalQuantity(updatedTotalQuantity);
  };

  //kiểm tra cặp (kích cỡ + màu sắc) trùng không
  const handleSizeChange = (value, name) => {
    const sizes = form.getFieldValue("sizes") || [];
    const currentColor = sizes[name]?.color ?? null;
    const pairExists = sizes.some(
      (s, index) =>
        index !== name &&
        s?.size === value &&
        (s?.color ?? null) === currentColor
    );
    if (pairExists) {
      message.warning("Biến thể cùng kích cỡ và màu sắc này đã tồn tại!");
    }
    const updatedSizes = sizes.map((size, index) =>
      index === name ? { ...size, size: value } : size
    );
    form.setFieldsValue({
      sizes: updatedSizes,
    });
  };

  // Trùng ảnh, xóa ảnh khỏi danh sách form (chỉ áp dụng vào DB khi bấm Lưu/Cập nhật), và chọn ảnh đại diện
  const handleUploadChange = ({ fileList: newFileList }) => {
    const uniqueFiles = [];
    const fileNames = new Set();

    newFileList.forEach((file) => {
      const fileName = file.imageUrl || file.name;
      if (!fileNames.has(fileName)) {
        fileNames.add(fileName);
        if (!file.url && !file.preview && file.originFileObj) {
          file.preview = URL.createObjectURL(file.originFileObj);
        }
        uniqueFiles.push(file);
      } else {
        message.error(`Ảnh ${fileName} đã tồn tại!`);
      }
    });

    setFileList(uniqueFiles);
    form.setFieldsValue({ images: { fileList: uniqueFiles } });
    setIsFormChanged(true);
  };

  const handleSetPrimaryImage = (targetIndex) => {
    if (targetIndex <= 0 || targetIndex >= FileList.length) return;
    const nextFiles = [...FileList];
    const [picked] = nextFiles.splice(targetIndex, 1);
    nextFiles.unshift(picked);
    setFileList(nextFiles);
    form.setFieldsValue({ images: { fileList: nextFiles } });
    setIsFormChanged(true);
    message.success("Đã đặt làm ảnh đại diện hiển thị ngoài cửa hàng (bấm Cập nhật để lưu).");
  };

  const handleImageColorChange = (targetIndex, colorId) => {
    const nextFiles = FileList.map((item, idx) =>
      idx === targetIndex ? { ...item, colorId: colorId ?? null } : item
    );
    setFileList(nextFiles);
    form.setFieldsValue({ images: { fileList: nextFiles } });
    setIsFormChanged(true);
  };

  const handlePreviewImage = (file) => {
    const src = file.url || file.preview || (file.originFileObj ? URL.createObjectURL(file.originFileObj) : "");
    if (src) {
      setPreviewImage(src);
      setPreviewOpen(true);
    }
  };

  //cancel
  const handleModalCancel = () => {
    setOpen(false);
    setEditingProduct(null);
    form.resetFields();
    setFileList([]);

    setTimeout(() => {
      form.setFieldsValue({ sizes: [] });
    }, 0);
  };

  //phan trang 50
  const handlePageProductsChange = (value) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const userRoles = getStoredRoles();
  const canCreateProduct = canPerformAction(userRoles, ADMIN_ACTIONS.PRODUCTS_CREATE);
  const canEditProduct = canPerformAction(userRoles, ADMIN_ACTIONS.PRODUCTS_EDIT);
  const canDeleteProduct = canPerformAction(userRoles, ADMIN_ACTIONS.PRODUCTS_DELETE);

  const columns = ProductColumns(handleEditData, handleDelete, {
    canEdit: canEditProduct,
    canDelete: canDeleteProduct,
  });

  // Handle search functionality
  const handleSearch = (value) => {
    setSearchText(value);
    setCurrentPage(1);
  };

  return (
    <div className="products-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Quản lý Sản phẩm</h2>
          <TrashShortcutButton module="PRODUCTS" />
        </div>

        <Row gutter={[16, 16]} className="header-actions">
          <Col xs={24} sm={canCreateProduct ? 14 : 24} md={canCreateProduct ? 16 : 24} lg={canCreateProduct ? 18 : 24}>
            <Input
              placeholder="Tìm kiếm sản phẩm theo tên, mô tả, tên danh mục..."
              prefix={<SearchOutlined />}
              className="search-input"
              onChange={(e) => handleSearch(e.target.value)}
              allowClear
            />
          </Col>
          {canCreateProduct && (
            <Col xs={24} sm={10} md={8} lg={6} className="add-button-container">
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setOpen(true);
                  setTimeout(() => {
                    form.setFieldsValue({ sizes: [] });
                  }, 0);
                }}
                className="add-btn"
              >
                Thêm sản phẩm
              </Button>
            </Col>
          )}
        </Row>

        <Modal
          title={
            <div className="text-center text-lg font-display font-bold text-ink">
              {editingProduct ? (
                <span>
                  <EditOutlined /> Cập nhật sản phẩm: {editingProduct.name}
                </span>
              ) : (
                <span>
                  <PlusOutlined /> Thêm sản phẩm mới
                </span>
              )}
            </div>
          }
          open={open}
          onOk={handleModalOk}
          onCancel={handleModalCancel}
          centered
          width={720}
          okText={
            <span>
              {editingProduct ? (
                <>
                  <EditOutlined /> Cập nhật
                </>
              ) : (
                <>
                  <PlusOutlined /> Thêm mới
                </>
              )}
            </span>
          }
          okButtonProps={{
            style: {
              backgroundColor: editingProduct ? "#faad14" : "#1890ff",
              borderColor: editingProduct ? "#faad14" : "#1890ff",
            },
            disabled: editingProduct && !isFormChanged,
          }}
          cancelText="Hủy"
        >
          <ProductForm
            form={form}
            categories={categories}
            brands={brands}
            colors={colors}
            sizes={sizes}
            totalQuantity={totalQuantity}
            FileList={FileList}
            handleUploadChange={handleUploadChange}
            handleSetPrimaryImage={handleSetPrimaryImage}
            handleImageColorChange={handleImageColorChange}
            handlePreviewImage={handlePreviewImage}
            handleSizeChange={handleSizeChange}
            handleSizeQuantityChange={handleSizeQuantityChange}
            handleFormValuesChange={handleFormValuesChange}
          />
          <Modal
            open={previewOpen}
            footer={null}
            onCancel={() => setPreviewOpen(false)}
          >
            <img
              alt="Xem trước hình ảnh sản phẩm"
              width={600}
              height={600}
              style={{
                width: "100%",
                objectFit: "contain",
              }}
              src={previewImage}
              onError={() => setPreviewImage(null)}
            />
          </Modal>
        </Modal>

        <div className="table-container">
          <Table
            pagination={false}
            columns={columns}
            loading={loading}
            scroll={{ x: "max-content" }}
            dataSource={products.map((product, index) => ({
              ...product,
              key: product.id ?? `product-${index}`,
              totalQuantity: calculateTotalQuantity(product.sizes),
            }))}
          />
        </div>

        <div className="pagination-container">
          {/* Gọi component phân trang */}
          <PaginationComponent
            totalPages={totalPages}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
          />

          {/* Dropdown chọn số lượng hàng */}
          <Select
            value={pageSize}
            style={{ width: 120 }}
            onChange={handlePageProductsChange}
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

export default Products;
