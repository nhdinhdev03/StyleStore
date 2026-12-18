import React, { useCallback, useEffect, useMemo, useState } from "react";
import TrashShortcutButton from "components/Admin/common/TrashShortcutButton";
import { RefreshCw, Trash2, Star, Eye, EyeOff } from "lucide-react";
import { message } from "antd";
import axiosClient from "api/global/axiosClient";
import { DataTable, Button, ConfirmDialog, ErrorState } from "components/ui";
import AdminPaginationBar from "components/Admin/common/AdminPaginationBar";
import useClientPagination from "hooks/useClientPagination";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { ADMIN_ACTIONS } from "hooks/roles";
import { canPerformAction, getStoredRoles } from "utils/roleManager";

const Comments = () => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canModerateComments = canPerformAction(
    getStoredRoles(),
    ADMIN_ACTIONS.COMMENTS_DELETE
  );

  const fetchComments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axiosClient.get("/comment/get/all");
      setComments(Array.isArray(res.data) ? res.data : []);
    } catch {
      setError("Không thể tải danh sách bình luận sản phẩm.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const filtered = useMemo(() => {
    if (!search.trim()) return comments;
    return comments.filter((c) =>
      matchesVietnamese(
        search,
        c.content,
        c.account?.fullname,
        c.account?.id,
        c.product?.name
      )
    );
  }, [comments, search]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData: paged,
    resetPage,
  } = useClientPagination(filtered, 10);

  const handleToggleVisibility = async (row) => {
    try {
      await axiosClient.put(`/comment/${row.id}/toggle-visibility`);
      message.success(row.isHidden ? "Đã hiển thị lại bình luận." : "Đã ẩn bình luận.");
      fetchComments();
    } catch (err) {
      message.error(err?.response?.data?.message || "Không thể cập nhật trạng thái hiển thị.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axiosClient.delete(`/comment/${deleteTarget.id}`);
      message.success("Đã xóa bình luận.");
      setDeleteTarget(null);
      fetchComments();
    } catch (err) {
      message.error(err?.response?.data?.message || "Không thể xóa bình luận.");
    } finally {
      setDeleting(false);
    }
  };

  if (error) return <ErrorState description={error} onRetry={fetchComments} />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-extrabold text-ink">
            Quản lý bình luận sản phẩm
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Theo dõi và kiểm duyệt nhận xét của khách hàng trên trang chi tiết sản phẩm
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <TrashShortcutButton module="COMMENTS" />
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchComments}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Làm mới
          </Button>
        </div>
      </div>

      <DataTable
        loading={loading}
        data={paged}
        rowKey="id"
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          resetPage();
        }}
        searchPlaceholder="Tìm theo nội dung, sản phẩm hoặc khách hàng..."
        emptyTitle="Chưa có bình luận nào"
        emptyDescription="Bình luận của khách hàng trên sản phẩm sẽ hiển thị tại đây."
        columns={[
          {
            key: "id",
            title: "ID",
            width: "70px",
            render: (_, row) => (
              <span className="font-mono text-xs text-ink-muted">#{row.id}</span>
            ),
          },
          {
            key: "product",
            title: "Sản phẩm",
            render: (_, row) => (
              <span className="font-medium text-ink line-clamp-2 max-w-[220px]">
                {row.product?.name || `SP #${row.productId || "—"}`}
              </span>
            ),
          },
          {
            key: "user",
            title: "Khách hàng",
            render: (_, row) => (
              <span className="text-ink-secondary">
                {row.account?.fullname || row.userFullname || row.account?.id || "—"}
              </span>
            ),
          },
          {
            key: "rating",
            title: "Đánh giá",
            width: "95px",
            render: (_, row) =>
              row.rating ? (
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-600">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {row.rating}/5
                </span>
              ) : (
                <span className="text-xs text-ink-muted">—</span>
              ),
          },
          {
            key: "content",
            title: "Nội dung",
            render: (_, row) => (
              <div className="flex flex-col gap-1">
                <p className={`text-sm max-w-md leading-relaxed ${row.isHidden ? "text-ink-muted line-through" : "text-ink"}`}>
                  {row.content}
                </p>
                {row.isHidden && (
                  <span className="text-[11px] font-semibold text-[var(--ss-warning)]">
                    Đang ẩn trên trang sản phẩm
                  </span>
                )}
              </div>
            ),
          },
          {
            key: "createdAt",
            title: "Ngày đăng",
            render: (_, row) => (
              <span className="font-mono text-xs text-ink-muted">
                {row.createdAt
                  ? new Date(row.createdAt).toLocaleDateString("vi-VN")
                  : "—"}
              </span>
            ),
          },
          ...(canModerateComments
            ? [
                {
                  key: "actions",
                  title: "Thao tác",
                  align: "center",
                  width: "120px",
                  render: (_, row) => (
                    <div className="inline-flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(row)}
                        title={row.isHidden ? "Hiển thị bình luận" : "Ẩn bình luận"}
                        aria-label={
                          row.isHidden
                            ? `Hiển thị bình luận #${row.id}`
                            : `Ẩn bình luận #${row.id}`
                        }
                        className={`ss-action-btn ${
                          row.isHidden ? "ss-action-btn--edit" : "ss-action-btn--warning"
                        }`}
                      >
                        {row.isHidden ? (
                          <Eye size={15} strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <EyeOff size={15} strokeWidth={2} aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        title="Xóa bình luận"
                        aria-label={`Xóa bình luận #${row.id}`}
                        className="ss-action-btn ss-action-btn--danger"
                      >
                        <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  ),
                },
              ]
            : []),
        ]}
      />

      <AdminPaginationBar
        totalPages={totalPages}
        totalItems={totalItems}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        pageSize={pageSize}
        handlePageSizeChange={handlePageSizeChange}
        itemLabel="bình luận"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xóa bình luận này?"
        description="Bình luận sẽ bị gỡ vĩnh viễn khỏi trang chi tiết sản phẩm."
        confirmText="Xóa bình luận"
      />
    </div>
  );
};

export default Comments;
