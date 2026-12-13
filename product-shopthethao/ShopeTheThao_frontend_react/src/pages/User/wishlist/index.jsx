import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Trash2, Search } from "lucide-react";
import { useShop, getDiscountedPrice } from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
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
      const needle = searchText.trim().toLowerCase();
      list = list.filter(
        (item) =>
          (item.name || "").toLowerCase().includes(needle) ||
          (item.brand || "").toLowerCase().includes(needle) ||
          (item.category || "").toLowerCase().includes(needle)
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
    <div className="bg-canvas min-h-[70dvh] pb-16">
      <div className="bg-surface border-b border-line">
        <div className="ss-container py-6">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Danh sách yêu thích" },
            ]}
            className="pt-0 pb-2"
          />

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink">
                Danh sách yêu thích
              </h1>
              <p className="text-sm text-ink-secondary mt-1 tabular-nums">
                {wishlistItems.length} sản phẩm đã lưu để xem lại sau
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
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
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
