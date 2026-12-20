import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Trash2, Search } from "lucide-react";
import { useShop, getDiscountedPrice } from "context/ShopContext";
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
      list.sort((a, b) => getDiscountedPrice(a) - getDiscountedPrice(b));
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => getDiscountedPrice(b) - getDiscountedPrice(a));
    } else if (sortBy === "name-asc") {
      list.sort((a, b) => (a.name || "").localeCompare(b.name || "", "vi"));
    }

    return list;
  }, [wishlistItems, searchText, sortBy]);

  return (
    <div className="bg-white min-h-[70dvh] pb-16">
      <div className="bg-white border-b border-[#E5E5E5]">
        <div className="ss-container py-6 sm:py-8">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Danh sách yêu thích" },
            ]}
            className="pt-0 pb-3"
          />

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="ss-athletic-heading text-[2rem] sm:text-[2.75rem] font-extrabold text-[#0A0A0A] leading-none m-0">
                Danh Sách Yêu Thích
              </h1>
              <p className="text-[13.5px] font-mono uppercase tracking-[0.06em] text-[#71717A] mt-2 tabular-nums m-0">
                {wishlistItems.length} sản phẩm đã lưu
              </p>
            </div>

            {wishlistItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-64">
                  <Search
                    className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Tìm trong yêu thích..."
                    aria-label="Tìm trong danh sách yêu thích"
                    className="w-full min-h-[40px] pl-9 pr-3 text-sm bg-canvas border border-line rounded-sm focus:bg-surface focus:border-brand focus:outline-none"
                  />
                </div>

                <select
                  aria-label="Sắp xếp sản phẩm yêu thích"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="min-h-[40px] px-3 rounded-sm border border-line bg-surface text-sm text-ink focus:border-brand focus:outline-none"
                >
                  <option value="default">Mới lưu gần đây</option>
                  <option value="price-asc">Giá: Thấp đến cao</option>
                  <option value="price-desc">Giá: Cao đến thấp</option>
                  <option value="name-asc">Tên: A → Z</option>
                </select>

                <Button
                  variant="danger-outline"
                  size="sm"
                  onClick={() => setConfirmClearOpen(true)}
                  leftIcon={<Trash2 className="w-4 h-4" />}
                >
                  Xóa tất cả
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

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
