import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { message } from "antd";
import axiosClient from "api/global/axiosClient";
import { DataTable, Button, ConfirmDialog, ErrorState } from "components/ui";

const Comments = () => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const PAGE_SIZE = 10;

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
    const q = search.trim().toLowerCase();
    return comments.filter(
      (c) =>
        (c.content || "").toLowerCase().includes(q) ||
        (c.account?.fullname || c.account?.id || "").toLowerCase().includes(q) ||
        (c.product?.name || "").toLowerCase().includes(q)
    );
  }, [comments, search]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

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
        <Button
          variant="secondary"
          size="sm"
          onClick={fetchComments}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Làm mới
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={paged}
        rowKey="id"
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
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
            key: "content",
            title: "Nội dung",
            render: (_, row) => (
              <p className="text-sm text-ink max-w-md leading-relaxed">
                {row.content}
              </p>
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
          {
            key: "actions",
            title: "Thao tác",
            align: "right",
            render: (_, row) => (
              <Button
                variant="danger-outline"
                size="sm"
                onClick={() => setDeleteTarget(row)}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Xóa
              </Button>
            ),
          },
        ]}
        pagination={{
          currentPage: page,
          totalPages: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
          totalItems: filtered.length,
          pageSize: PAGE_SIZE,
          onPageChange: setPage,
        }}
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
