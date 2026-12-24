import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Form, Modal, Select, Table } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { ChevronRight, Package, Pencil, Plus, CheckCircle2, AlertTriangle, Layers } from "lucide-react";

import uploadApi from "api/service/uploadApi";
import axiosClient from "api/global/axiosClient";
import brandsApi from "api/Admin/Brands/Brands";
import { useCategories, useSizes } from "hooks";
import { useShop, formatVND } from "context/ShopContext";
import { productsApi } from "api/Admin";
import "../index.scss";
import {
  AdminPageToolbar,
  AdminPaginationBar,
  ProductColumns,
  ProductForm,
} from "components/Admin";
import ProductMobileDetailDrawer from "components/Admin/Products/ProductMobileDetailDrawer";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import { getUploadImageUrl } from "config/env";
import { ADMIN_ACTIONS } from "hooks/roles";
import { canPerformAction, getStoredRoles } from "utils/roleManager";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import "./Products.scss"; // Updated import for the CSS

const Products = () => {
  const isMobile = useIsMobileViewport(768);
  const [searchParams, setSearchParams] = useSearchParams();
  const deepLinkHandledRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [mobileDetailProduct, setMobileDetailProduct] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [focusContext, setFocusContext] = useState({
    colorId: null,
    variantId: null,
    sku: "",
  });
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [workSomeThing, setWorkSomeThing] = useState(false);
  const [globalStats, setGlobalStats] = useState({
    total: 0,
    inStock: 0,
    outStock: 0,
    variants: 0,
    totalUnits: 0,
  });
  const [statsLoading, setStatsLoading] = useState(false);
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
  const [searchInput, setSearchInput] = useState("");
  const [searchText, setSearchText] = useState("");
  const searchTimerRef = useRef(null);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("ID_DESC");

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
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const extraParams = {
          stock: stockFilter,
          sortKey: sortBy,
        };
        if (categoryFilter !== "ALL") extraParams.categoryId = Number(categoryFilter);
        if (brandFilter !== "ALL") extraParams.brandId = Number(brandFilter);
        const resProducts = await productsApi.getByPage(
          currentPage,
          pageSize,
          searchText,
          extraParams
        );
        setProducts(resProducts.data || []);
        setTotalItems(Number(resProducts.totalItems || 0));
      } catch (error) {
        setProducts([]);
        setTotalItems(0);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentPage, pageSize, workSomeThing, searchText, categoryFilter, brandFilter, stockFilter, sortBy]);

  useEffect(() => {
    let active = true;
    setStatsLoading(true);
    productsApi
      .getAll()
      .then((res) => {
        if (!active) return;
        const all = Array.isArray(res?.data) ? res.data : [];
        let inStock = 0;
        let outStock = 0;
        let variants = 0;
        let totalUnits = 0;
        all.forEach((p) => {
          const sizesArr = Array.isArray(p?.sizes) ? p.sizes : [];
          variants += sizesArr.length;
          const qty = sizesArr.reduce(
            (sum, s) => sum + Number(s?.quantity ?? 0),
            0
          );
          totalUnits += qty;
          if (qty > 0) inStock += 1;
          else outStock += 1;
        });
        setGlobalStats({
          total: all.length,
          inStock,
          outStock,
          variants,
          totalUnits,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workSomeThing]);

  // Deep-link from ProductSizes (?productId=...&variantId=...&colorId=...&sku=...)
  useEffect(() => {
    const productIdParam = searchParams.get("productId");
    if (!productIdParam) {
      deepLinkHandledRef.current = null;
      return;
    }
    const variantIdParam = searchParams.get("variantId");
    const colorIdParam = searchParams.get("colorId");
    const skuParam = searchParams.get("sku") || "";
    const linkKey = `${productIdParam}:${variantIdParam || ""}:${colorIdParam || ""}`;
    if (deepLinkHandledRef.current === linkKey) return;
    deepLinkHandledRef.current = linkKey;

    let active = true;
    (async () => {
      try {
        const res = await productsApi.getById(productIdParam);
        const target = res?.data;
        if (!active || !target?.id) return;
        setSearchInput(target.name || "");
        setSearchText(target.name || "");
        setCurrentPage(1);
        setFocusContext({
          colorId: colorIdParam || null,
          variantId: variantIdParam || null,
          sku: skuParam,
        });
        handleEditData(target);
        setSearchParams({}, { replace: true });
      } catch {
        message.error("Không thể tải chi tiết sản phẩm được chọn.");
      }
    })();

    return () => {
      active = false;
    };
  }, [searchParams, setSearchParams]);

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
        // Xử lý ảnh khi thêm mới sản phẩm (hỗ trợ cả file Upload lẫn ảnh đã tải sẵn từ URL ngoài)
        uploadedImages = await Promise.all(
          imagesFileList.map(async (file) => {
            if (file.imageUrl && !file.originFileObj) {
              return {
                imageUrl: file.imageUrl,
                colorId: file.colorId ?? null,
                isExisting: true,
              };
            }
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

  const handleAddImageFromUrl = (savedFileName) => {
    if (!savedFileName) return;
    const nextItem = {
      uid: `url-${Date.now()}-${savedFileName}`,
      name: savedFileName,
      status: "done",
      url: uploadApi.get(savedFileName),
      imageUrl: savedFileName,
      colorId: null,
      isPrimary: FileList.length === 0,
    };
    const nextFiles = [...FileList, nextItem];
    setFileList(nextFiles);
    form.setFieldsValue({ images: { fileList: nextFiles } });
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
    setFocusContext({ colorId: null, variantId: null, sku: "" });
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
    isMobile,
  });

  // Handle search functionality with debounce across the full product catalog
  const handleSearch = (value) => {
    setSearchInput(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setSearchText(String(value || "").trim());
      setCurrentPage(1);
    }, 250);
  };

  const productFilterCount =
    (categoryFilter !== "ALL" ? 1 : 0) +
    (brandFilter !== "ALL" ? 1 : 0) +
    (stockFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "ID_DESC" ? 1 : 0);

  // Server already filters and sorts across ALL products in the database
  const displayedProducts = products;

  const handleResetProductFilters = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setSearchInput("");
    setSearchText("");
    setCategoryFilter("ALL");
    setBrandFilter("ALL");
    setStockFilter("ALL");
    setSortBy("ID_DESC");
    setCurrentPage(1);
  };

  return (
    <div className="products-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Quản lý Sản phẩm</h2>
        </div>

        <AdminStatStrip
          activeKey={stockFilter === "ALL" ? null : stockFilter}
          loading={statsLoading && globalStats.total === 0}
          items={[
            {
              key: "total",
              label: "Tổng sản phẩm",
              value: globalStats.total || totalItems,
              hint: `${categories?.length || 0} danh mục · ${brands?.length || 0} thương hiệu`,
              icon: Package,
              tone: "neutral",
              onClick: () => {
                setStockFilter("ALL");
                setCurrentPage(1);
              },
            },
            {
              key: "IN",
              label: "Còn hàng",
              value: globalStats.inStock,
              hint: "Toàn hệ thống · Bấm để lọc",
              icon: CheckCircle2,
              tone: "green",
              onClick: () => {
                setStockFilter("IN");
                setCurrentPage(1);
              },
            },
            {
              key: "OUT",
              label: "Hết hàng",
              value: globalStats.outStock,
              hint: globalStats.outStock > 0 ? "Cần nhập thêm biến thể · Bấm để lọc" : "Toàn bộ sản phẩm đều còn hàng",
              icon: AlertTriangle,
              tone: "amber",
              dot: globalStats.outStock > 0,
              onClick: () => {
                setStockFilter("OUT");
                setCurrentPage(1);
              },
            },
            {
              key: "variants",
              label: "Tổng biến thể SKU",
              value: globalStats.variants,
              hint: `Tổng tồn: ${globalStats.totalUnits.toLocaleString("vi-VN")} SP`,
              icon: Layers,
              tone: "blue",
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchInput}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm sản phẩm theo tên, mô tả, SKU, size, màu, danh mục..."
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            setCurrentPage(1);
          }}
          sortOptions={[
            { value: "ID_DESC", label: "Mới nhất" },
            { value: "ID_ASC", label: "Cũ nhất" },
            { value: "NAME_ASC", label: "Tên A → Z" },
            { value: "PRICE_ASC", label: "Giá thấp → cao" },
            { value: "PRICE_DESC", label: "Giá cao → thấp" },
            { value: "STOCK_DESC", label: "Tồn nhiều → ít" },
            { value: "STOCK_ASC", label: "Tồn ít → nhiều" },
          ]}
          activeFilterCount={productFilterCount}
          onResetFilters={handleResetProductFilters}
          resultText={
            productFilterCount > 0 || searchText
              ? `Tìm thấy ${totalItems} / ${globalStats.total || totalItems} sản phẩm phù hợp`
              : null
          }
          extra={
            <>
              <Select
                value={categoryFilter}
                onChange={(val) => {
                  setCategoryFilter(val);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-[178px] !h-[40px]"
                showSearch
                optionFilterProp="label"
                options={[
                  { value: "ALL", label: "Tất cả danh mục" },
                  ...(categories || []).map((c) => ({
                    value: String(c.id),
                    label: c.name,
                  })),
                ]}
              />
              <Select
                value={brandFilter}
                onChange={(val) => {
                  setBrandFilter(val);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-[186px] !h-[40px]"
                showSearch
                optionFilterProp="label"
                options={[
                  { value: "ALL", label: "Tất cả thương hiệu" },
                  ...(brands || []).map((b) => ({
                    value: String(b.id),
                    label: b.name,
                  })),
                ]}
              />
              <Select
                value={stockFilter}
                onChange={(val) => {
                  setStockFilter(val);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-[162px] !h-[40px]"
                options={[
                  { value: "ALL", label: "Mọi mức tồn" },
                  { value: "IN", label: "Còn hàng" },
                  { value: "LOW", label: "Sắp hết (≤10)" },
                  { value: "OUT", label: "Hết hàng (0)" },
                ]}
              />
            </>
          }
          onRefresh={() => setWorkSomeThing((prev) => !prev)}
          refreshLoading={loading}
          actionLabel={canCreateProduct ? "Thêm sản phẩm" : undefined}
          onAction={
            canCreateProduct
              ? () => {
                  setOpen(true);
                  setTimeout(() => {
                    form.setFieldsValue({ sizes: [] });
                  }, 0);
                }
              : undefined
          }
        />

        <Modal
          title={
            <AdminModalTitle
              icon={editingProduct ? Pencil : Plus}
              tone={editingProduct ? "edit" : "primary"}
              title={
                editingProduct
                  ? `Cập nhật sản phẩm`
                  : "Thêm sản phẩm mới"
              }
              subtitle={
                editingProduct
                  ? `#${editingProduct.id} · ${editingProduct.name}${
                      focusContext.sku ? ` · Đang xem SKU ${focusContext.sku}` : ""
                    }`
                  : "Thiết lập thông tin, hình ảnh theo màu và biến thể kích cỡ"
              }
            />
          }
          open={open}
          onOk={handleModalOk}
          onCancel={handleModalCancel}
          centered
          destroyOnClose
          width={980}
          style={{ maxWidth: "calc(100vw - 24px)" }}
          okText={editingProduct ? "Lưu cập nhật" : "Thêm sản phẩm"}
          okButtonProps={{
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
            handleAddImageFromUrl={handleAddImageFromUrl}
            handleSetPrimaryImage={handleSetPrimaryImage}
            handleImageColorChange={handleImageColorChange}
            handlePreviewImage={handlePreviewImage}
            handleSizeChange={handleSizeChange}
            handleSizeQuantityChange={handleSizeQuantityChange}
            handleFormValuesChange={handleFormValuesChange}
            initialColorFilter={focusContext.colorId}
            highlightVariantId={focusContext.variantId}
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

        {isMobile ? (
          <div className="flex flex-col gap-2">
            <p className="text-[12px] text-[#71717a] m-0 px-0.5">
              Chạm vào sản phẩm để xem chi tiết, chỉnh sửa hoặc xóa.
            </p>
            {loading ? (
              <div className="py-10 text-center text-sm text-[#71717a] bg-white border border-[#e4e4e7] rounded-xl">
                Đang tải danh sách sản phẩm...
              </div>
            ) : products.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#71717a] bg-white border border-[#e4e4e7] rounded-xl">
                Không có sản phẩm nào phù hợp.
              </div>
            ) : (
              <div className="bg-white border border-[#e4e4e7] rounded-xl divide-y divide-[#e4e4e7] overflow-hidden">
                {displayedProducts.map((product, index) => {
                  const stock = calculateTotalQuantity(product.sizes || []);
                  const effectiveStock =
                    Array.isArray(product.sizes) && product.sizes.length > 0
                      ? stock
                      : Math.max(0, Number(product.quantity || 0));
                  const sizePrices = Array.isArray(product.sizes)
                    ? product.sizes
                        .map((s) => Number(s.price ?? 0))
                        .filter((p) => p > 0)
                    : [];
                  const minPrice =
                    sizePrices.length > 0
                      ? Math.min(...sizePrices)
                      : Number(product.price || 0);
                  const hasRange =
                    sizePrices.length > 1 &&
                    Math.max(...sizePrices) > minPrice;
                  const firstImage = product.images?.[0]?.imageUrl;
                  const available =
                    effectiveStock > 0 && product.status !== false;

                  return (
                    <button
                      key={product.id ?? `product-m-${index}`}
                      type="button"
                      onClick={() => setMobileDetailProduct(product)}
                      className="w-full p-3 flex items-center gap-3 text-left bg-white hover:bg-[#fafafa] active:bg-[#f4f4f5] border-0 cursor-pointer transition-colors"
                    >
                      <div className="w-12 h-14 rounded-lg overflow-hidden bg-[#f4f4f5] border border-[#e4e4e7] shrink-0 flex items-center justify-center">
                        {firstImage ? (
                          <img
                            src={getUploadImageUrl(firstImage)}
                            alt={product.name || "Sản phẩm"}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <Package
                            className="w-5 h-5 text-[#94A3B8]"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-[13.5px] font-bold text-[#09090b] leading-snug line-clamp-2 m-0">
                          {product.name || "Không có tên sản phẩm"}
                        </p>
                        <p className="text-[11.5px] text-[#71717a] truncate m-0 mt-0.5">
                          #{product.id}
                          {product.categorie?.name
                            ? ` · ${product.categorie.name}`
                            : ""}
                          {product.brand?.name ? ` · ${product.brand.name}` : ""}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[12.5px] font-mono font-bold text-[#09090b] tabular-nums">
                            {hasRange ? `Từ ${formatVND(minPrice)}` : formatVND(minPrice)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] font-bold ${
                              available
                                ? "bg-[#ECFDF5] text-[#047857]"
                                : "bg-[#FEF2F2] text-[#B91C1C]"
                            }`}
                          >
                            {available ? `Còn ${effectiveStock}` : "Hết hàng"}
                          </span>
                        </div>
                      </div>

                      <ChevronRight
                        className="w-4 h-4 text-[#94A3B8] shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="table-container">
            <Table
              pagination={false}
              columns={columns}
              loading={loading}
              scroll={{ x: 1460 }}
              dataSource={displayedProducts.map((product, index) => ({
                ...product,
                key: product.id ?? `product-${index}`,
                totalQuantity: calculateTotalQuantity(product.sizes),
              }))}
            />
          </div>
        )}

        <ProductMobileDetailDrawer
          product={mobileDetailProduct}
          open={Boolean(mobileDetailProduct)}
          onClose={() => setMobileDetailProduct(null)}
          onEdit={handleEditData}
          onDelete={handleDelete}
          canEdit={canEditProduct}
          canDelete={canDeleteProduct}
        />

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageProductsChange}
          itemLabel="sản phẩm"
        />
      </div>
    </div>
  );
};

export default Products;
