import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Trash2, Search, ArrowRight, X } from "lucide-react";
import { useShop, getDiscountedPrice, compareByStockFirst } from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import { matchesVietnamese } from "utils/vietnameseSearch";
import {
  Breadcrumb,
  Button,
  ConfirmDialog,
  EmptyState,
  ProductCard,
} from "components/ui";
import QuickView from "components/User/Products/QuickView";

function Wishlist() {
  const navigate = useNavigate();
  const { wishlistItems, clearWishlist } = useShop();

  const [searchText, setSearchText] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const filteredItems = useMemo(() => {
    let list = [...wishlistItems];
    if (searchText.trim()) {
      list = list.filter((item) =>
        matchesVietnamese(searchText, item.name, item.brand, item.category)
      );
    }

    if (sortBy === "price-asc") {
      list.sort(
        (a, b) =>
          compareByStockFirst(a, b) ||
          getDiscountedPrice(a) - getDiscountedPrice(b)
      );
    } else if (sortBy === "price-desc") {
      list.sort(
        (a, b) =>
          compareByStockFirst(a, b) ||
          getDiscountedPrice(b) - getDiscountedPrice(a)
      );
    } else if (sortBy === "name-asc") {
      list.sort(
        (a, b) =>
          compareByStockFirst(a, b) ||
          (a.name || "").localeCompare(b.name || "", "vi")
      );
    } else {
      list.sort(compareByStockFirst);
    }

    return list;
  }, [wishlistItems, searchText, sortBy]);

  return (
    <div className="bg-white min-h-[70dvh] pb-16">
      {/* Dark Athletic Header Strip */}
      <div className="bg-[#0A0A0A] text-white border-b border-white/10">
        <div className="ss-container py-6 sm:py-8">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Sản phẩm yêu thích" },
            ]}
            className="pt-0 pb-3 [&_a]:!text-white/60 [&_a:hover]:!text-white [&_span]:!text-white [&_svg]:!text-white/40"
          />

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="ss-athletic-heading text-[2rem] sm:text-[2.75rem] font-extrabold text-white leading-none flex items-center gap-3 flex-wrap m-0">
                <span>Sản Phẩm Yêu Thích</span>
                <span className="px-2.5 py-1 rounded-[2px] bg-[#C8102E] text-white text-xs font-mono font-bold tabular-nums tracking-[0.06em]">
                  {wishlistItems.length} SP
                </span>
              </h1>
              <p className="text-[13px] text-white/70 mt-2 m-0">
                Lưu lại những thiết kế bạn yêu thích để dễ dàng chọn size và đặt mua sau
              </p>
            </div>

            {wishlistItems.length > 0 && (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate("/products")}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  className="!bg-white/10 !border-white/25 !text-white hover:!bg-white hover:!text-[#0A0A0A] uppercase tracking-[0.05em]"
                >
                  Mua sắm thêm
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmClearOpen(true)}
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  className="!bg-transparent !border-white/20 !text-white/80 hover:!border-[#C8102E] hover:!bg-[#C8102E] hover:!text-white uppercase tracking-[0.05em]"
                >
                  Xóa hết
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      {wishlistItems.length > 0 && (
        <div className="bg-[#FAFAFA] border-b border-[#E5E5E5]">
          <div className="ss-container py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative w-full sm:w-72">
              <Search
                className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm trong danh sách yêu thích..."
                aria-label="Tìm trong danh sách yêu thích"
                className="w-full min-h-[42px] pl-9 pr-10 text-[16px] md:text-sm bg-white border border-[#D4D4D4] rounded-[2px] text-[#0A0A0A] placeholder:text-[#8F8F8F] focus:border-[#0A0A0A] focus:outline-none transition-colors"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText("")}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-[2px] text-[#71717A] hover:text-[#0A0A0A] bg-transparent border-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <span className="text-[12px] font-mono uppercase tracking-[0.06em] text-[#71717A] tabular-nums">
                Hiển thị {filteredItems.length}/{wishlistItems.length}
              </span>
              <select
                aria-label="Sắp xếp sản phẩm yêu thích"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-h-[42px] px-3 pr-8 rounded-[2px] border border-[#D4D4D4] bg-white text-[16px] md:text-[12.5px] font-bold uppercase tracking-[0.04em] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none cursor-pointer"
              >
                <option value="default">Mới lưu gần đây</option>
                <option value="price-asc">Giá: Thấp → Cao</option>
                <option value="price-desc">Giá: Cao → Thấp</option>
                <option value="name-asc">Tên: A → Z</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Grid Content */}
      <div className="ss-container pt-8">
        {wishlistItems.length === 0 ? (
          <EmptyState
            icon={<Heart className="w-6 h-6" />}
            title="Chưa có sản phẩm yêu thích"
            description="Nhấn biểu tượng trái tim trên bất kỳ sản phẩm nào để lưu lại vào danh sách của bạn."
            action={
              <Button variant="primary" onClick={() => navigate("/products")}>
                Khám phá sản phẩm
              </Button>
            }
          />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title="Không tìm thấy sản phẩm khớp từ khóa"
            description="Thử nhập từ khóa khác hoặc xóa bộ lọc tìm kiếm."
            action={
              <Button variant="secondary" onClick={() => setSearchText("")}>
                Xóa tìm kiếm
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredItems.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        theme="store"
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearWishlist();
          setConfirmClearOpen(false);
        }}
        title="Xóa toàn bộ danh sách yêu thích?"
        description="Tất cả sản phẩm đã lưu sẽ được gỡ khỏi danh sách yêu thích."
        confirmText="Xóa tất cả"
      />

      <QuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}

export default Wishlist;
