import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Checkbox, Empty, Form, Input, Modal, Popconfirm, Select, Switch, Tag, Tooltip } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Layers,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AdminPageToolbar } from "components/Admin";
import { Link } from "react-router-dom";
import motionShowcaseApi, {
  notifyMotionShowcaseUpdated,
} from "api/Admin/MotionShowcase/motionShowcaseApi";
import {
  useShop,
  compareByStockFirst,
  formatVND,
  getDiscountedPrice,
  isProductAvailable,
} from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import { ProductImage } from "components/ui";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { CONNECTING_MESSAGE, getFriendlyApiError } from "utils/networkStatus";

const TAB_GROUP_OPTIONS = [
  { value: "ALL", label: "Tất cả (mặc định)", short: "Tất cả", color: "default" },
  { value: "RUNNING", label: "Chạy bộ & Giày", short: "Chạy bộ & Giày", color: "orange" },
  { value: "APPAREL", label: "Trang phục", short: "Trang phục", color: "blue" },
  { value: "DEALS", label: "Ưu đãi", short: "Ưu đãi", color: "red" },
];

const AURA_OPTIONS = [
  { value: "AUTO", label: "Tự động (theo giảm giá)", color: "#71717a" },
  { value: "AMBER", label: "Hổ phách (Amber)", color: "#E07A2F" },
  { value: "CRIMSON", label: "Đỏ Crimson", color: "#C8102E" },
  { value: "SLATE", label: "Xám Titan (Slate)", color: "#94A3B8" },
];

const TAB_META = Object.fromEntries(TAB_GROUP_OPTIONS.map((o) => [o.value, o]));
const AURA_META = Object.fromEntries(AURA_OPTIONS.map((o) => [o.value, o]));

const isDiscountedProduct = (p) => {
  const sale = getDiscountedPrice(p);
  const compare = Number(p?.compareAtPrice ?? 0);
  const pct = Number(p?.discountPercentage ?? p?.discount ?? 0);
  return compare > sale || pct > 0;
};

const hasRealThumbnail = (p) => {
  const src = String(p?.thumbnail || p?.images?.[0] || "").trim();
  return src.length > 4 && !src.includes("logo") && !src.includes("placeholder");
};

const classifyTabGroup = (p) => {
  if (!p) return "ALL";
  if (isDiscountedProduct(p)) return "DEALS";
  const text = `${p.name || ""} ${p.category || ""}`;
  if (/chạy|run|giày|sneaker|vớ|nón/i.test(text)) return "RUNNING";
  if (/áo|quần|khoác|bóng|tập|shirt|short|pant|jacket/i.test(text)) return "APPAREL";
  return "ALL";
};

const AdminMotionShowcase = () => {
  const { products, categories, catalogLoading, refreshCatalog } = useShop();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [syncingDefaults, setSyncingDefaults] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [sectionTab, setSectionTab] = useState("ALL_VIEW"); // ALL_VIEW | RUNNING | APPAREL | DEALS | ALL | HIDDEN
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Multi-select product picker modal
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerCategory, setPickerCategory] = useState("ALL");
  const [pickerStockFilter, setPickerStockFilter] = useState("ALL");
  const [pickerTabGroup, setPickerTabGroup] = useState("AUTO");
  const [pickerAura, setPickerAura] = useState("AUTO");
  const [pickerSelectedIds, setPickerSelectedIds] = useState([]);
  const [pickerSubmitting, setPickerSubmitting] = useState(false);

  // Edit single showcase item modal
  const [editingItem, setEditingItem] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [form] = Form.useForm();

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await motionShowcaseApi.getAll();
      setItems(list);
    } catch (err) {
      setItems([]);
      const msg = getFriendlyApiError(err, CONNECTING_MESSAGE);
      setLoadError(msg);
      if (!err?.isNetworkError) {
        message.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    const onReconnected = () => fetchItems();
    window.addEventListener("ss:be-reconnected", onReconnected);
    return () => window.removeEventListener("ss:be-reconnected", onReconnected);
  }, [fetchItems]);

  useEffect(() => {
    const liveIds = new Set(items.map((it) => it.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => liveIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [items]);

  const productMap = useMemo(() => {
    const map = new Map();
    (products || []).forEach((p) => {
      map.set(Number(p.id), p);
    });
    return map;
  }, [products]);

  const pinnedProductIds = useMemo(
    () => new Set(items.map((item) => Number(item.productId))),
    [items]
  );

  const stats = useMemo(() => {
    const active = items.filter((i) => i.isActive).length;
    const hidden = items.length - active;
    const missing = items.filter((i) => !productMap.has(Number(i.productId))).length;
    const running = items.filter((i) => i.tabGroup === "RUNNING").length;
    const apparel = items.filter((i) => i.tabGroup === "APPAREL").length;
    const deals = items.filter((i) => i.tabGroup === "DEALS").length;
    const sharedAll = items.filter((i) => i.tabGroup === "ALL").length;
    return { total: items.length, active, hidden, missing, running, apparel, deals, sharedAll };
  }, [items, productMap]);

  const isFiltered = Boolean(searchText.trim()) || sectionTab !== "ALL_VIEW";

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (sectionTab === "HIDDEN" && item.isActive) return false;
      if (
        sectionTab !== "ALL_VIEW" &&
        sectionTab !== "HIDDEN" &&
        item.tabGroup !== sectionTab
      ) {
        return false;
      }
      if (searchText.trim()) {
        const prod = productMap.get(Number(item.productId));
        const haystack = [
          String(item.productId),
          item.customTitle || "",
          item.customTag || "",
          prod?.name || "",
          prod?.brand || "",
          prod?.category || "",
        ].join(" ");
        if (!matchesVietnamese(haystack, searchText)) return false;
      }
      return true;
    });
  }, [items, sectionTab, searchText, productMap]);

  const visibleIds = useMemo(() => filteredItems.map((it) => it.id), [filteredItems]);
  const selectedInView = useMemo(
    () => visibleIds.filter((id) => selectedIds.includes(id)),
    [visibleIds, selectedIds]
  );
  const allVisibleSelected =
    visibleIds.length > 0 && selectedInView.length === visibleIds.length;
  const someVisibleSelected = selectedInView.length > 0 && !allVisibleSelected;

  const toggleSelectItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = (checked) => {
    setSelectedIds((prev) => {
      if (checked) {
        return Array.from(new Set([...prev, ...visibleIds]));
      }
      const removeSet = new Set(visibleIds);
      return prev.filter((id) => !removeSet.has(id));
    });
  };

  const handleBulkDelete = async (targetIds, clearAll = false) => {
    if (!clearAll && (!Array.isArray(targetIds) || targetIds.length === 0)) return;
    setBulkDeleting(true);
    try {
      const res = await motionShowcaseApi.bulkDelete(
        clearAll ? { all: true } : { ids: targetIds }
      );
      setItems(Array.isArray(res?.items) ? res.items : []);
      setSelectedIds([]);
      notifyMotionShowcaseUpdated();
      message.success(
        `Đã gỡ nhanh ${res?.deletedCount ?? targetIds.length} sản phẩm khỏi Showcase 3D.`
      );
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể xóa nhanh sản phẩm khỏi Showcase 3D."
      );
    } finally {
      setBulkDeleting(false);
    }
  };

  const pickerCategoryOptions = useMemo(() => {
    const names = Array.from(
      new Set((categories || []).map((c) => c?.name).filter(Boolean))
    );
    if (names.length > 0) return names;
    return Array.from(
      new Set((products || []).map((p) => p?.category).filter(Boolean))
    );
  }, [categories, products]);

  // Picker product list
  const pickerProducts = useMemo(() => {
    const activeCatalog = (products || []).filter((p) => p.status !== false);
    return activeCatalog.filter((p) => {
      if (pickerCategory !== "ALL" && p.category !== pickerCategory) return false;
      if (pickerStockFilter === "IN_STOCK" && !isProductAvailable(p)) return false;
      if (pickerStockFilter === "DISCOUNTED" && !isDiscountedProduct(p)) return false;
      if (!pickerSearch.trim()) return true;
      return matchesVietnamese(
        `${p.id} ${p.name || ""} ${p.brand || ""} ${p.category || ""}`,
        pickerSearch
      );
    });
  }, [products, pickerCategory, pickerStockFilter, pickerSearch]);

  const handleOpenPicker = () => {
    setPickerSelectedIds([]);
    setPickerSearch("");
    setPickerCategory("ALL");
    setPickerStockFilter("ALL");
    setPickerTabGroup(
      ["RUNNING", "APPAREL", "DEALS"].includes(sectionTab) ? sectionTab : "AUTO"
    );
    setPickerAura("AUTO");
    setPickerOpen(true);
  };

  const togglePickerId = (pid) => {
    const idNum = Number(pid);
    if (pinnedProductIds.has(idNum)) return;
    setPickerSelectedIds((prev) =>
      prev.includes(idNum) ? prev.filter((x) => x !== idNum) : [...prev, idNum]
    );
  };

  const bulkAddByGroups = useCallback(
    async (ids, tabMode, aura) => {
      const grouped = new Map();
      ids.forEach((pid) => {
        const prod = productMap.get(Number(pid));
        const targetGroup = tabMode === "AUTO" ? classifyTabGroup(prod) : tabMode;
        if (!grouped.has(targetGroup)) grouped.set(targetGroup, []);
        grouped.get(targetGroup).push(Number(pid));
      });
      let totalAdded = 0;
      let latestItems = null;
      for (const [group, groupIds] of grouped.entries()) {
        const res = await motionShowcaseApi.bulkAdd({
          productIds: groupIds,
          tabGroup: group,
          auraTheme: aura,
        });
        totalAdded += Number(res?.addedCount ?? 0);
        if (Array.isArray(res?.items)) latestItems = res.items;
      }
      return { totalAdded, latestItems };
    },
    [productMap]
  );

  const handleConfirmBulkAdd = async () => {
    if (pickerSelectedIds.length === 0) {
      message.warning("Vui lòng chọn ít nhất 1 sản phẩm.");
      return;
    }
    setPickerSubmitting(true);
    try {
      const { totalAdded, latestItems } = await bulkAddByGroups(
        pickerSelectedIds,
        pickerTabGroup,
        pickerAura
      );
      if (latestItems) setItems(latestItems);
      else await fetchItems();
      notifyMotionShowcaseUpdated();
      message.success(`Đã ghim ${totalAdded} sản phẩm lên Showcase 3D.`);
      setPickerOpen(false);
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể thêm sản phẩm vào Showcase 3D."
      );
    } finally {
      setPickerSubmitting(false);
    }
  };

  const handleSyncRecommended = async () => {
    const candidates = (products || [])
      .filter((p) => p && p.status !== false && hasRealThumbnail(p))
      .filter(
        (p) =>
          !pinnedProductIds.has(Number(p.id)) &&
          isProductAvailable(p) &&
          Number(getDiscountedPrice(p)) < 100000000
      )
      .sort(compareByStockFirst);

    const picked = [];
    const seenCats = new Set();
    for (const p of candidates) {
      if (picked.length >= 8) break;
      const cat = p.category || `__c_${p.id}`;
      if (!seenCats.has(cat)) {
        seenCats.add(cat);
        picked.push(p);
      }
    }
    for (const p of candidates) {
      if (picked.length >= 8) break;
      if (!picked.some((x) => x.id === p.id)) picked.push(p);
    }

    if (picked.length === 0) {
      message.info("Không còn sản phẩm mới đủ điều kiện (còn hàng, ảnh thật) để đồng bộ.");
      return;
    }

    setSyncingDefaults(true);
    try {
      const { totalAdded, latestItems } = await bulkAddByGroups(
        picked.map((p) => p.id),
        "AUTO",
        "AUTO"
      );
      if (latestItems) setItems(latestItems);
      else await fetchItems();
      notifyMotionShowcaseUpdated();
      message.success(
        `Đã đồng bộ ${totalAdded} sản phẩm từ kho vào đúng các nhóm tab.`
      );
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể đồng bộ sản phẩm đề xuất."
      );
    } finally {
      setSyncingDefaults(false);
    }
  };

  const handleQuickChangeTab = async (item, nextTab) => {
    if (item.tabGroup === nextTab) return;
    const prev = items;
    setItems((list) =>
      list.map((row) => (row.id === item.id ? { ...row, tabGroup: nextTab } : row))
    );
    try {
      const updated = await motionShowcaseApi.update(item.id, {
        ...item,
        tabGroup: nextTab,
      });
      setItems((list) => list.map((row) => (row.id === item.id ? updated : row)));
      notifyMotionShowcaseUpdated();
      message.success(`Đã chuyển sang nhóm "${TAB_META[nextTab]?.short || nextTab}".`);
    } catch {
      setItems(prev);
      message.error("Không thể cập nhật nhóm hiển thị.");
    }
  };

  const handleToggleActive = async (item, checked) => {
    const prev = items;
    setItems((list) =>
      list.map((row) => (row.id === item.id ? { ...row, isActive: checked } : row))
    );
    try {
      await motionShowcaseApi.toggleActive(item.id, checked);
      notifyMotionShowcaseUpdated();
      message.success(
        checked ? "Đã bật hiển thị trên trang chủ." : "Đã tạm ẩn khỏi Showcase 3D."
      );
    } catch {
      setItems(prev);
      message.error("Cập nhật trạng thái thất bại.");
    }
  };

  const handleMove = async (index, dir) => {
    if (isFiltered) {
      message.info("Hãy đặt lại bộ lọc trước khi đổi thứ tự hiển thị.");
      return;
    }
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const nextOrder = [...items];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    setItems(nextOrder);
    try {
      const updated = await motionShowcaseApi.reorder(nextOrder.map((r) => r.id));
      setItems(updated);
      notifyMotionShowcaseUpdated();
      message.success("Đã cập nhật thứ tự Showcase 3D.");
    } catch {
      fetchItems();
      message.error("Không thể lưu thứ tự mới.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await motionShowcaseApi.delete(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      notifyMotionShowcaseUpdated();
      message.success("Đã gỡ sản phẩm khỏi Showcase 3D.");
    } catch {
      message.error("Không thể gỡ sản phẩm.");
    }
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    form.setFieldsValue({
      tabGroup: item.tabGroup || "ALL",
      auraTheme: item.auraTheme || "AUTO",
      customTag: item.customTag || "",
      customTitle: item.customTitle || "",
      isActive: Boolean(item.isActive),
    });
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    try {
      const values = await form.validateFields();
      setEditSaving(true);
      const updated = await motionShowcaseApi.update(editingItem.id, {
        ...editingItem,
        ...values,
      });
      setItems((prev) => prev.map((r) => (r.id === editingItem.id ? updated : r)));
      notifyMotionShowcaseUpdated();
      message.success("Đã cập nhật cấu hình thẻ 3D.");
      setEditingItem(null);
    } catch (err) {
      if (err?.errorFields) return;
      message.error(
        err?.response?.data?.message || "Lưu thay đổi thất bại."
      );
    } finally {
      setEditSaving(false);
    }
  };

  const handleResetFilters = () => {
    setSearchText("");
    setSectionTab("ALL_VIEW");
  };

  const editingProduct = editingItem
    ? productMap.get(Number(editingItem.productId))
    : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#E07A2F]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Trang chủ · SPORT IN MOTION</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-display font-extrabold text-[#09090b] m-0 mt-0.5">
            Quản lý Showcase 3D Trang chủ
          </h1>
          <p className="text-[13px] text-[#556070] m-0 mt-1">
            Chủ động chọn, bật/tắt, đổi nhãn, màu ánh sáng và sắp xếp thứ tự sản phẩm xuất hiện trong dải thẻ 3D.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to={ROUTES.HOME}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-md border border-[#e4e4e7] bg-white text-[#09090b] text-[13px] font-medium hover:border-[#18181b] transition-colors no-underline"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Xem trang chủ</span>
          </Link>
        </div>
      </div>

      {/* Stat Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Tổng đang ghim", value: stats.total, color: "#18181b" },
          { label: "Đang hiển thị", value: stats.active, color: "#047857" },
          { label: "Đang tạm ẩn", value: stats.hidden, color: "#B45309" },
          {
            label: "Cảnh báo sản phẩm",
            value: stats.missing,
            color: stats.missing > 0 ? "#B91C1C" : "#71717a",
          },
        ].map((st) => (
          <div
            key={st.label}
            className="rounded-xl bg-white border border-[#18181b]/[0.08] px-4 py-3.5 shadow-sm"
          >
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.1em] text-[#71717a] m-0">
              {st.label}
            </p>
            <p
              className="text-2xl font-display font-extrabold tabular-nums mt-1 m-0"
              style={{ color: st.color }}
            >
              {st.value}
            </p>
          </div>
        ))}
      </div>

      {/* Error Banner (never silently mask BE failure as 0 items) */}
      {loadError && (
        <Alert
          type="error"
          showIcon
          message="Lỗi kết nối dữ liệu Showcase 3D"
          description={loadError}
          action={
            <Button size="small" danger onClick={fetchItems}>
              Thử lại
            </Button>
          }
        />
      )}

      {/* Live 1:1 Sync Banner */}
      {!loadError && (
        stats.active === 0 ? (
          <Alert
            type="warning"
            showIcon
            message="Đã đồng bộ 1:1 với trang chủ (0 sản phẩm đang bật)"
            description="Hiện không có sản phẩm nào đang bật ghim nên khu vực SPORT IN MOTION đang tạm ẩn trên trang chủ (không còn tự chèn 10 thẻ ảo). Bấm “Đồng bộ 8 SP đề xuất” để lấy nhanh sản phẩm thật từ kho và tự phân loại theo từng nhóm tab."
            action={
              <Button
                type="primary"
                loading={syncingDefaults}
                onClick={handleSyncRecommended}
              >
                Đồng bộ 8 SP đề xuất
              </Button>
            }
          />
        ) : (
          <Alert
            type="success"
            showIcon
            message={`Đã đồng bộ 1:1 với trang chủ: ${stats.active} sản phẩm đang hiển thị`}
            description={`Admin bật ${stats.active} sản phẩm → Trang chủ hiển thị đúng ${stats.active} thẻ (0 thẻ ảo tự chèn). Mọi thay đổi đều cập nhật tức thì trên tab Trang chủ đang mở.`}
          />
        )
      )}

      {/* Unified Search, Category Filter, Refresh & Primary Action Toolbar */}
      <AdminPageToolbar
        className="!mb-0"
        searchValue={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Tìm theo tên sản phẩm, mã SP, thương hiệu, nhãn tùy chỉnh..."
        extra={
          <Select
            value={sectionTab}
            onChange={setSectionTab}
            aria-label="Phân loại thẻ Showcase 3D"
            className="w-full sm:w-auto !h-[38px]"
            options={[
              { value: "ALL_VIEW", label: `Tất cả (${stats.total})` },
              { value: "RUNNING", label: `Chạy bộ & Giày (${stats.running})` },
              { value: "APPAREL", label: `Trang phục (${stats.apparel})` },
              { value: "DEALS", label: `Ưu đãi (${stats.deals})` },
              { value: "ALL", label: `Nhóm chung (${stats.sharedAll})` },
              { value: "HIDDEN", label: `Đang tạm ẩn (${stats.hidden})` },
            ]}
          />
        }
        activeFilterCount={sectionTab !== "ALL_VIEW" ? 1 : 0}
        onResetFilters={handleResetFilters}
        resultText={
          isFiltered
            ? `Hiển thị ${filteredItems.length} / ${items.length} sản phẩm trong Showcase 3D`
            : null
        }
        onRefresh={() => {
          fetchItems();
          refreshCatalog?.();
        }}
        refreshLoading={loading}
        actionLabel="Chọn sản phẩm"
        actionIcon={<Plus className="w-4 h-4" />}
        onAction={handleOpenPicker}
      />

      {/* Main List */}
      <div className="rounded-xl bg-white border border-[#18181b]/[0.08] shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-[#71717a] text-sm">
            Đang tải danh sách Showcase 3D...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-14 px-4">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                items.length === 0
                  ? "Chưa có sản phẩm nào được ghim trong Showcase 3D."
                  : "Không có mục nào khớp bộ lọc hiện tại."
              }
            >
              {items.length === 0 ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="primary"
                    loading={syncingDefaults}
                    icon={<Sparkles className="w-4 h-4" />}
                    onClick={handleSyncRecommended}
                  >
                    Đồng bộ 8 SP đề xuất
                  </Button>
                  <Button icon={<Plus className="w-4 h-4" />} onClick={handleOpenPicker}>
                    Chọn sản phẩm thủ công
                  </Button>
                </div>
              ) : (
                <Button onClick={handleResetFilters}>Xóa bộ lọc</Button>
              )}
            </Empty>
          </div>
        ) : (
          <>
            {/* Quick-Delete & Multi-Select Header Bar */}
            <div
              className={`px-3 sm:px-4 py-2.5 bg-[#fafafa] border-b border-[#f4f4f5] gap-2 ${
                selectedInView.length > 0
                  ? "flex flex-col sm:flex-row sm:items-center sm:justify-between"
                  : "flex items-center justify-between"
              }`}
            >
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <Checkbox
                  checked={allVisibleSelected}
                  indeterminate={someVisibleSelected}
                  onChange={(e) => toggleSelectAllVisible(e.target.checked)}
                >
                  <span className="text-[12px] sm:text-[12.5px] font-medium text-[#3f3f46] whitespace-nowrap">
                    {selectedInView.length > 0 ? (
                      <>
                        Đã chọn {selectedInView.length}/{filteredItems.length}
                        <span className="hidden sm:inline"> mục</span>
                      </>
                    ) : (
                      <>
                        Chọn tất cả ({filteredItems.length})
                      </>
                    )}
                  </span>
                </Checkbox>
                {selectedInView.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="ml-auto sm:ml-0 text-[12px] font-medium text-[#71717a] hover:text-[#09090b] bg-transparent border-0 py-1 px-1 cursor-pointer underline underline-offset-2 whitespace-nowrap shrink-0"
                  >
                    Bỏ chọn
                  </button>
                )}
              </div>

              <div
                className={
                  selectedInView.length > 0 && !allVisibleSelected
                    ? "grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto"
                    : selectedInView.length > 0
                    ? "flex items-center w-full sm:w-auto"
                    : "flex items-center shrink-0"
                }
              >
                {selectedInView.length > 0 && (
                  <Popconfirm
                    title={`Xóa ${selectedInView.length} mục đã chọn?`}
                    description="Sản phẩm gốc trong kho vẫn giữ nguyên — chỉ gỡ khỏi Showcase 3D."
                    okText="Xóa đã chọn"
                    cancelText="Hủy"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => handleBulkDelete(selectedInView, false)}
                  >
                    <Button
                      danger
                      size="small"
                      loading={bulkDeleting}
                      icon={<Trash2 className="w-3.5 h-3.5 shrink-0" />}
                      className="w-full sm:w-auto !h-[36px] sm:!h-[32px] !px-2.5 !text-[12px] whitespace-nowrap justify-center"
                    >
                      Xóa đã chọn ({selectedInView.length})
                    </Button>
                  </Popconfirm>
                )}
                {!allVisibleSelected && (
                  <Popconfirm
                    title={
                      isFiltered
                        ? `Xóa nhanh ${filteredItems.length} mục đang lọc?`
                        : `Xóa nhanh toàn bộ ${items.length} mục trong Showcase 3D?`
                    }
                    description="Sản phẩm gốc trong kho vẫn giữ nguyên — chỉ gỡ khỏi Showcase 3D."
                    okText="Xóa nhanh"
                    cancelText="Hủy"
                    okButtonProps={{ danger: true }}
                    onConfirm={() =>
                      isFiltered
                        ? handleBulkDelete(visibleIds, false)
                        : handleBulkDelete([], true)
                    }
                  >
                    <Button
                      danger
                      size="small"
                      loading={bulkDeleting}
                      icon={<Trash2 className="w-3.5 h-3.5 shrink-0" />}
                      className="w-full sm:w-auto !h-[36px] sm:!h-[32px] !px-2.5 !text-[12px] whitespace-nowrap justify-center"
                    >
                      {isFiltered ? (
                        <>
                          <span className="sm:hidden">Xóa lọc ({filteredItems.length})</span>
                          <span className="hidden sm:inline">Xóa nhanh đang lọc ({filteredItems.length})</span>
                        </>
                      ) : (
                        <>
                          <span className="sm:hidden">Xóa nhanh ({items.length})</span>
                          <span className="hidden sm:inline">Xóa nhanh tất cả ({items.length})</span>
                        </>
                      )}
                    </Button>
                  </Popconfirm>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#f4f4f5]">
              {filteredItems.map((item, idx) => {
                const prod = productMap.get(Number(item.productId));
                const available = prod ? isProductAvailable(prod) : false;
                const tabInfo = TAB_META[item.tabGroup] || TAB_META.ALL;
                const auraInfo = AURA_META[item.auraTheme] || AURA_META.AUTO;
                const globalIndex = items.findIndex((r) => r.id === item.id);
                const isChecked = selectedIds.includes(item.id);

                return (
                  <div
                    key={item.id}
                    className={`p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-2.5 sm:gap-3.5 transition-colors ${
                      isChecked
                        ? "bg-[#fef2f2]/40"
                        : item.isActive
                        ? "bg-white hover:bg-[#fafafa]"
                        : "bg-[#fafafa]/80 opacity-80"
                    }`}
                  >
                    {/* Order (sm+) + Checkbox + Thumbnail + Info */}
                    <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                      <div className="pt-1 sm:pt-0 shrink-0">
                        <Checkbox
                          checked={isChecked}
                          onChange={() => toggleSelectItem(item.id)}
                          aria-label={`Chọn ${prod?.name || item.productId}`}
                        />
                      </div>
                      <div className="hidden sm:flex flex-col items-center gap-0.5 shrink-0">
                        <Tooltip title={isFiltered ? "Đặt lại bộ lọc để đổi thứ tự" : "Đưa lên trước"}>
                          <button
                            type="button"
                            disabled={isFiltered || globalIndex <= 0}
                            onClick={() => handleMove(globalIndex, -1)}
                            className="w-7 h-6 rounded border border-[#e4e4e7] bg-white text-[#09090b] inline-flex items-center justify-center hover:border-[#18181b] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            aria-label="Di chuyển lên"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                        </Tooltip>
                        <span className="text-[11px] font-mono font-bold text-[#71717a] tabular-nums">
                          #{globalIndex + 1}
                        </span>
                        <Tooltip title={isFiltered ? "Đặt lại bộ lọc để đổi thứ tự" : "Đưa xuống sau"}>
                          <button
                            type="button"
                            disabled={isFiltered || globalIndex >= items.length - 1}
                            onClick={() => handleMove(globalIndex, 1)}
                            className="w-7 h-6 rounded border border-[#e4e4e7] bg-white text-[#09090b] inline-flex items-center justify-center hover:border-[#18181b] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            aria-label="Di chuyển xuống"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </Tooltip>
                      </div>

                      <div className="w-14 h-[70px] sm:w-16 sm:h-20 rounded-lg overflow-hidden bg-[#f4f4f5] border border-[#e4e4e7] shrink-0">
                        {prod ? (
                          <ProductImage
                            src={prod.thumbnail || prod.images?.[0]}
                            alt={prod.name}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-[#94A3B8] font-mono">
                            N/A
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mb-0.5">
                          <span className="text-[10.5px] sm:text-[11px] font-mono font-bold text-[#71717a]">
                            #{item.productId}
                          </span>
                          <Tag color={tabInfo.color} className="m-0 text-[10.5px] sm:text-[11px]">
                            {tabInfo.short}
                          </Tag>
                          <span
                            className="inline-flex items-center gap-1 text-[10.5px] sm:text-[11px] font-medium text-[#52525b] px-1.5 py-0.5 rounded bg-[#f4f4f5]"
                            title="Màu quầng sáng nền khi thẻ nằm giữa"
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: auraInfo.color }}
                            />
                            <span className="truncate max-w-[120px] sm:max-w-none">
                              {item.auraTheme === "AUTO" ? "Ánh sáng tự động" : auraInfo.label}
                            </span>
                          </span>
                          {item.customTag && (
                            <Tag color="geekblue" className="m-0 text-[10.5px] sm:text-[11px]">
                              Nhãn: {item.customTag}
                            </Tag>
                          )}
                        </div>

                        <p className="text-[13.5px] sm:text-[14px] font-bold text-[#09090b] leading-snug line-clamp-2 sm:truncate m-0">
                          {item.customTitle || prod?.name || `Sản phẩm #${item.productId} (không tồn tại)`}
                        </p>
                        {item.customTitle && prod?.name && (
                          <p className="text-[11.5px] sm:text-[12px] text-[#71717a] truncate m-0">
                            Gốc: {prod.name}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[11.5px] sm:text-[12px]">
                          {prod ? (
                            <>
                              <span className="font-mono font-bold text-[#09090b]">
                                {formatVND(getDiscountedPrice(prod))}
                              </span>
                              <span className="text-[#71717a] truncate max-w-[160px] sm:max-w-none">
                                {[prod.brand, prod.category].filter(Boolean).join(" · ")}
                              </span>
                              <span
                                className={`font-semibold ${
                                  available ? "text-[#047857]" : "text-[#B45309]"
                                }`}
                              >
                                {available ? "Còn hàng" : "Hết hàng / Đang ẩn"}
                              </span>
                            </>
                          ) : (
                            <span className="text-[#B91C1C] font-medium">
                              Sản phẩm đã bị xóa — hãy gỡ khỏi Showcase
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions (compact 2-tier dock on mobile, single row on sm+/lg+) */}
                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-end gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#f4f4f5]">
                      {/* Mobile sub-row: horizontal reorder pill + active switch */}
                      <div className="flex sm:hidden items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1 bg-[#fafafa] border border-[#e4e4e7] rounded-md px-1 py-0.5">
                          <button
                            type="button"
                            disabled={isFiltered || globalIndex <= 0}
                            onClick={() => handleMove(globalIndex, -1)}
                            className="w-7 h-7 rounded bg-white border border-[#e4e4e7] text-[#09090b] inline-flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            aria-label="Di chuyển lên"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-[11px] font-mono font-bold text-[#52525b] tabular-nums min-w-[26px] text-center">
                            #{globalIndex + 1}
                          </span>
                          <button
                            type="button"
                            disabled={isFiltered || globalIndex >= items.length - 1}
                            onClick={() => handleMove(globalIndex, 1)}
                            className="w-7 h-7 rounded bg-white border border-[#e4e4e7] text-[#09090b] inline-flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            aria-label="Di chuyển xuống"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12px] font-medium text-[#52525b]">
                            {item.isActive ? "Hiện" : "Ẩn"}
                          </span>
                          <Switch
                            checked={Boolean(item.isActive)}
                            onChange={(checked) => handleToggleActive(item, checked)}
                            size="small"
                          />
                        </div>
                      </div>

                      {/* Controls row: Tab Select + (desktop switch) + Edit + Delete */}
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <div className="flex-1 min-w-0 sm:flex-none sm:w-[138px]">
                          <Tooltip title="Đổi nhanh nhóm tab hiển thị">
                            <Select
                              size="small"
                              value={item.tabGroup || "ALL"}
                              onChange={(val) => handleQuickChangeTab(item, val)}
                              className="w-full !h-[36px] sm:!h-[32px]"
                              options={TAB_GROUP_OPTIONS.map((o) => ({
                                value: o.value,
                                label: o.short,
                              }))}
                            />
                          </Tooltip>
                        </div>
                        <div className="hidden sm:flex items-center gap-1.5 mx-1">
                          <span className="text-[12px] text-[#71717a]">
                            {item.isActive ? "Hiện" : "Ẩn"}
                          </span>
                          <Switch
                            checked={Boolean(item.isActive)}
                            onChange={(checked) => handleToggleActive(item, checked)}
                            size="small"
                          />
                        </div>
                        <Tooltip title="Tùy chỉnh nhãn / tab / ánh sáng">
                          <Button
                            icon={<Pencil className="w-3.5 h-3.5" />}
                            onClick={() => openEditModal(item)}
                            className="!h-[36px] sm:!h-[32px] !px-3 shrink-0"
                          >
                            Sửa
                          </Button>
                        </Tooltip>
                        <Popconfirm
                          title="Gỡ khỏi Showcase 3D?"
                          description="Sản phẩm gốc vẫn giữ nguyên trong kho."
                          okText="Gỡ bỏ"
                          cancelText="Hủy"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => handleDelete(item.id)}
                        >
                          <Button
                            danger
                            icon={<Trash2 className="w-3.5 h-3.5" />}
                            aria-label="Gỡ sản phẩm"
                            className="!h-[36px] !w-[36px] sm:!h-[32px] sm:!w-[32px] !p-0 shrink-0 inline-flex items-center justify-center"
                          />
                        </Popconfirm>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Multi-Select Product Picker Modal */}
      <Modal
        open={pickerOpen}
        onCancel={() => setPickerOpen(false)}
        onOk={handleConfirmBulkAdd}
        okText={`Ghim ${pickerSelectedIds.length > 0 ? pickerSelectedIds.length : ""} sản phẩm`.trim()}
        cancelText="Hủy"
        confirmLoading={pickerSubmitting}
        okButtonProps={{ disabled: pickerSelectedIds.length === 0 }}
        width={760}
        title={
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#E07A2F]" />
            <span>Chọn sản phẩm ghim lên SPORT IN MOTION</span>
          </div>
        }
      >
        <div className="space-y-3 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <Input
              allowClear
              prefix={<Search className="w-4 h-4 text-[#71717a]" />}
              placeholder="Tìm tên, hãng, danh mục..."
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
            />
            <Select
              value={pickerCategory}
              onChange={setPickerCategory}
              options={[
                { value: "ALL", label: "Mọi danh mục kho" },
                ...pickerCategoryOptions.map((name) => ({ value: name, label: name })),
              ]}
            />
            <Select
              value={pickerStockFilter}
              onChange={setPickerStockFilter}
              options={[
                { value: "ALL", label: "Tất cả trạng thái" },
                { value: "IN_STOCK", label: "Chỉ còn hàng" },
                { value: "DISCOUNTED", label: "Đang giảm giá" },
              ]}
            />
            <Select
              value={pickerTabGroup}
              onChange={setPickerTabGroup}
              options={[
                { value: "AUTO", label: "Tab: Tự phân loại" },
                ...TAB_GROUP_OPTIONS.map((o) => ({ value: o.value, label: `Tab: ${o.short}` })),
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12px] text-[#71717a]">
              <span>Ánh sáng nền:</span>
              <Select
                size="small"
                value={pickerAura}
                onChange={setPickerAura}
                style={{ width: 190 }}
                options={AURA_OPTIONS.map((o) => ({
                  value: o.value,
                  label: (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: o.color }} />
                      <span>{o.label}</span>
                    </span>
                  ),
                }))}
              />
            </div>
          </div>

          <div className="text-[12px] text-[#71717a] flex items-center justify-between">
            <span>
              Đang hiển thị <strong>{pickerProducts.length}</strong> sản phẩm · Đã chọn{" "}
              <strong className="text-[#09090b]">{pickerSelectedIds.length}</strong>
            </span>
            {pickerSelectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setPickerSelectedIds([])}
                className="text-[#C8102E] bg-transparent border-0 p-0 cursor-pointer text-[12px] font-medium"
              >
                Bỏ chọn tất cả
              </button>
            )}
          </div>

          <div className="max-h-[420px] overflow-y-auto divide-y divide-[#f4f4f5] border border-[#e4e4e7] rounded-lg">
            {catalogLoading ? (
              <div className="py-12 text-center text-sm text-[#71717a]">
                Đang tải danh sách sản phẩm...
              </div>
            ) : pickerProducts.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#71717a]">
                Không tìm thấy sản phẩm phù hợp.
              </div>
            ) : (
              pickerProducts.map((p) => {
                const alreadyPinned = pinnedProductIds.has(Number(p.id));
                const checked = pickerSelectedIds.includes(Number(p.id));
                const avail = isProductAvailable(p);
                return (
                  <div
                    key={p.id}
                    onClick={() => togglePickerId(p.id)}
                    className={`flex items-center gap-3 px-3 py-2.5 transition-colors ${
                      alreadyPinned
                        ? "bg-[#fafafa] opacity-60 cursor-not-allowed"
                        : checked
                        ? "bg-[#EFF6FF] cursor-pointer"
                        : "hover:bg-[#fafafa] cursor-pointer"
                    }`}
                  >
                    <Checkbox checked={alreadyPinned || checked} disabled={alreadyPinned} />
                    <div className="w-11 h-14 rounded overflow-hidden bg-[#f4f4f5] shrink-0 border border-[#e4e4e7]">
                      <ProductImage
                        src={p.thumbnail || p.images?.[0]}
                        alt={p.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-[#09090b] truncate m-0">
                        {p.name}
                      </p>
                      <p className="text-[11.5px] text-[#71717a] truncate m-0">
                        #{p.id} · {[p.brand, p.category].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[12.5px] font-mono font-bold text-[#09090b] m-0">
                        {formatVND(getDiscountedPrice(p))}
                      </p>
                      {alreadyPinned ? (
                        <Tag className="m-0 text-[10px]">Đã ghim</Tag>
                      ) : (
                        <span
                          className={`text-[10.5px] font-medium ${
                            avail ? "text-[#047857]" : "text-[#B45309]"
                          }`}
                        >
                          {avail ? "Còn hàng" : "Hết hàng"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>

      {/* Edit Single Item Modal */}
      <Modal
        open={Boolean(editingItem)}
        onCancel={() => setEditingItem(null)}
        onOk={handleSaveEdit}
        okText="Lưu thay đổi"
        cancelText="Hủy"
        confirmLoading={editSaving}
        title="Tùy chỉnh thẻ Showcase 3D"
      >
        {editingItem && (
          <div className="space-y-4 pt-2">
            {editingProduct && (
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#fafafa] border border-[#e4e4e7]">
                <div className="w-12 h-14 rounded overflow-hidden bg-white shrink-0">
                  <ProductImage
                    src={editingProduct.thumbnail || editingProduct.images?.[0]}
                    alt={editingProduct.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#09090b] truncate m-0">
                    {editingProduct.name}
                  </p>
                  <p className="text-[12px] font-mono text-[#71717a] m-0">
                    #{editingProduct.id} · {formatVND(getDiscountedPrice(editingProduct))}
                  </p>
                </div>
              </div>
            )}

            <Form form={form} layout="vertical">
              <Form.Item name="tabGroup" label="Nhóm hiển thị (tab lọc trên trang chủ)">
                <Select options={TAB_GROUP_OPTIONS} />
              </Form.Item>
              <Form.Item name="auraTheme" label="Màu ánh sáng nền khi thẻ vào trung tâm">
                <Select
                  options={AURA_OPTIONS.map((o) => ({
                    value: o.value,
                    label: (
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: o.color }}
                        />
                        <span>{o.label}</span>
                      </span>
                    ),
                  }))}
                />
              </Form.Item>
              <Form.Item
                name="customTag"
                label="Nhãn góc trái (tùy chọn, tối đa 40 ký tự)"
                rules={[{ max: 40, message: "Tối đa 40 ký tự." }]}
              >
                <Input placeholder="VD: HOT DROP, BESTSELLER, MỚI... (bỏ trống sẽ hiện Thương hiệu)" maxLength={40} />
              </Form.Item>
              <Form.Item
                name="customTitle"
                label="Tiêu đề rút gọn (tùy chọn, tối đa 120 ký tự)"
                rules={[{ max: 120, message: "Tối đa 120 ký tự." }]}
              >
                <Input placeholder="Bỏ trống để dùng tên sản phẩm gốc" maxLength={120} />
              </Form.Item>
              <Form.Item name="isActive" label="Hiển thị trên trang chủ" valuePropName="checked">
                <Switch checkedChildren="Hiện" unCheckedChildren="Ẩn" />
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminMotionShowcase;
