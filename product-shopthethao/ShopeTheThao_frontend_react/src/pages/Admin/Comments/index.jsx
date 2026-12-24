import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Trash2,
  Star,
  Eye,
  EyeOff,
  Reply,
  Pencil,
  ShieldCheck,
  Send,
  MessageSquare,
} from "lucide-react";
import { Modal, Input, Select, Tooltip, Button as AntButton } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import axiosClient from "api/global/axiosClient";
import { DataTable, ConfirmDialog, ErrorState } from "components/ui";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import ResponsiveRowActions from "components/Admin/common/ResponsiveRowActions";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import useClientPagination from "hooks/useClientPagination";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { ADMIN_ACTIONS } from "hooks/roles";
import { canPerformAction, getStoredRoles } from "utils/roleManager";

const { TextArea } = Input;

const QUICK_REPLIES = [
  "Cảm ơn bạn đã tin tưởng và ủng hộ StyleStore!",
  "Sản phẩm này dự kiến về thêm hàng trong 3–5 ngày tới, bạn bấm theo dõi sản phẩm để cập nhật sớm nhất nhé.",
  "Bạn vui lòng kiểm tra tin nhắn hoặc liên hệ hotline 1900 6868 để StyleStore hỗ trợ chi tiết cho bạn ạ.",
  "Cảm ơn góp ý chân thành của bạn! StyleStore sẽ cải thiện dịch vụ tốt hơn nữa.",
];

const Comments = () => {
  const isMobile = useIsMobileViewport(768);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [replyFilter, setReplyFilter] = useState("ALL");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("NEWEST");
  const [mobileDetailComment, setMobileDetailComment] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Reply modal state (supports creating a new reply or editing an existing reply)
  const [replyTarget, setReplyTarget] = useState(null);
  const [editingReply, setEditingReply] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replySubmitting, setReplySubmitting] = useState(false);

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

  // Group flat DB rows into root customer comments + chronological nested shop replies
  const threadedComments = useMemo(() => {
    const repliesMap = new Map();
    const roots = [];

    comments.forEach((c) => {
      if (c.parentId) {
        const list = repliesMap.get(c.parentId) || [];
        list.push(c);
        repliesMap.set(c.parentId, list);
      } else {
        roots.push(c);
      }
    });

    return roots.map((root) => {
      const replies = (repliesMap.get(root.id) || []).sort((a, b) => a.id - b.id);
      return { ...root, replies };
    });
  }, [comments]);

  const stats = useMemo(() => {
    const total = threadedComments.length;
    const unreplied = threadedComments.filter((c) => c.replies.length === 0).length;
    const replied = total - unreplied;
    return { total, unreplied, replied };
  }, [threadedComments]);

  const activeFilterCount =
    (replyFilter !== "ALL" ? 1 : 0) +
    (ratingFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "NEWEST" ? 1 : 0);

  const filtered = useMemo(() => {
    const list = threadedComments.filter((c) => {
      if (replyFilter === "UNREPLIED" && c.replies.length > 0) return false;
      if (replyFilter === "REPLIED" && c.replies.length === 0) return false;
      if (replyFilter === "HIDDEN" && !c.isHidden) return false;

      if (ratingFilter !== "ALL") {
        const rating = Number(c.rating || 0);
        if (ratingFilter === "LOW") {
          if (rating <= 0 || rating > 2) return false;
        } else if (rating !== Number(ratingFilter)) {
          return false;
        }
      }

      if (!search.trim()) return true;
      const replyContents = c.replies.map((r) => r.content);
      return matchesVietnamese(
        search,
        c.content,
        c.account?.fullname,
        c.account?.id,
        c.product?.name,
        ...replyContents
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "OLDEST") return Number(a.id || 0) - Number(b.id || 0);
      if (sortBy === "RATING_DESC") return Number(b.rating || 0) - Number(a.rating || 0);
      if (sortBy === "RATING_ASC") {
        return Number(a.rating || 99) - Number(b.rating || 99);
      }
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [threadedComments, replyFilter, ratingFilter, sortBy, search]);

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

  const openReplyModal = (parentComment, existingReply = null) => {
    setReplyTarget(parentComment);
    setEditingReply(existingReply);
    setReplyText(existingReply ? existingReply.content : "");
  };

  const closeReplyModal = () => {
    if (replySubmitting) return;
    setReplyTarget(null);
    setEditingReply(null);
    setReplyText("");
  };

  const handleSubmitReply = async () => {
    if (!replyTarget) return;
    const trimmed = replyText.trim();
    if (trimmed.length < 2) {
      message.warning("Nội dung phản hồi phải có tối thiểu 2 ký tự.");
      return;
    }

    setReplySubmitting(true);
    try {
      if (editingReply) {
        await axiosClient.put(`/comment/${editingReply.id}`, {
          content: trimmed,
        });
        message.success("Đã cập nhật nội dung phản hồi.");
      } else {
        await axiosClient.post(`/comment/${replyTarget.id}/reply`, {
          content: trimmed,
        });
        message.success(`Đã gửi phản hồi cho bình luận #${replyTarget.id}.`);
      }
      setReplyTarget(null);
      setEditingReply(null);
      setReplyText("");
      fetchComments();
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể gửi phản hồi lúc này."
      );
    } finally {
      setReplySubmitting(false);
    }
  };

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
      message.success(
        deleteTarget.parentId ? "Đã xóa phản hồi." : "Đã xóa bình luận."
      );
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
    <div className="flex flex-col gap-5 min-w-0">
      <div className="header-container !mb-0">
        <div>
          <h1 className="page-title">
            Quản lý bình luận sản phẩm
          </h1>
          <p className="text-xs text-ink-muted mt-1 m-0">
            Theo dõi, kiểm duyệt và phản hồi trực tiếp nhận xét của khách hàng trên trang chi tiết sản phẩm
          </p>
        </div>
      </div>

      {/* Interactive Reply Status KPI Strip */}
      <AdminStatStrip
        activeKey={replyFilter}
        loading={loading && stats.total === 0}
        className="!mb-0"
        items={[
          {
            key: "ALL",
            label: "Tổng bình luận gốc",
            value: stats.total,
            hint: "Toàn bộ đánh giá khách hàng",
            icon: MessageSquare,
            tone: "neutral",
            onClick: () => {
              setReplyFilter("ALL");
              resetPage();
            },
          },
          {
            key: "UNREPLIED",
            label: "Chờ Shop phản hồi",
            value: stats.unreplied,
            hint: "Nên trả lời sớm để tăng uy tín",
            icon: Reply,
            tone: "amber",
            dot: stats.unreplied > 0,
            pulse: stats.unreplied > 0,
            onClick: () => {
              setReplyFilter("UNREPLIED");
              resetPage();
            },
          },
          {
            key: "REPLIED",
            label: "Đã phản hồi chính thức",
            value: stats.replied,
            hint: "Đã có trả lời từ cửa hàng",
            icon: ShieldCheck,
            tone: "green",
            onClick: () => {
              setReplyFilter("REPLIED");
              resetPage();
            },
          },
          {
            key: "HIDDEN",
            label: "Đang ẩn",
            value: comments.filter((c) => Boolean(c.isHidden)).length,
            hint: "Không hiển thị công khai",
            icon: EyeOff,
            tone: "red",
            onClick: () => {
              setReplyFilter("HIDDEN");
              resetPage();
            },
          },
        ]}
      />

      <AdminPageToolbar
        className="!mb-0"
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          resetPage();
        }}
        searchPlaceholder="Tìm nội dung, sản phẩm, khách hàng..."
        extra={
          <>
            <Select
              value={replyFilter}
              onChange={(val) => {
                setReplyFilter(val);
                resetPage();
              }}
              className="w-full sm:w-[180px] !h-[42px]"
              aria-label="Lọc trạng thái phản hồi"
              options={[
                { value: "ALL", label: `Tất cả (${stats.total})` },
                { value: "UNREPLIED", label: `Chưa phản hồi (${stats.unreplied})` },
                { value: "REPLIED", label: `Đã phản hồi (${stats.replied})` },
                { value: "HIDDEN", label: "Đang ẩn" },
              ]}
            />
            <Select
              value={ratingFilter}
              onChange={(val) => {
                setRatingFilter(val);
                resetPage();
              }}
              className="w-full sm:w-[145px] !h-[42px]"
              aria-label="Lọc theo số sao"
              options={[
                { value: "ALL", label: "Mọi đánh giá" },
                { value: "5", label: "5 sao" },
                { value: "4", label: "4 sao" },
                { value: "3", label: "3 sao" },
                { value: "LOW", label: "1–2 sao" },
              ]}
            />
          </>
        }
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          resetPage();
        }}
        sortOptions={[
          { value: "NEWEST", label: "Mới nhất" },
          { value: "OLDEST", label: "Cũ nhất" },
          { value: "RATING_DESC", label: "Sao cao → thấp" },
          { value: "RATING_ASC", label: "Sao thấp → cao" },
        ]}
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setSearch("");
          setReplyFilter("ALL");
          setRatingFilter("ALL");
          setSortBy("NEWEST");
          resetPage();
        }}
        resultText={
          activeFilterCount > 0 || search.trim()
            ? `Tìm thấy ${filtered.length} / ${threadedComments.length} bình luận gốc phù hợp`
            : null
        }
        onRefresh={fetchComments}
        refreshLoading={loading}
      />

      {isMobile ? (
        <>
          <AdminMobileList
            items={paged}
            loading={loading}
            emptyText="Chưa có bình luận nào phù hợp."
            hint="Chạm vào bình luận để xem chi tiết, phản hồi, ẩn hoặc xóa."
            onItemClick={setMobileDetailComment}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4 text-[#09090b]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(row) => row.content}
            renderSubtitle={(row) =>
              `${row.account?.fullname || row.userFullname || row.account?.id || "Khách"} · ${row.product?.name || `SP #${row.productId || "—"}`}`
            }
            renderMeta={(row) => (
              <>
                {row.rating > 0 && (
                  <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-bold text-amber-600">
                    <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                    {row.rating}/5
                  </span>
                )}
                {row.isHidden && (
                  <span className="text-[10.5px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                    Đang ẩn
                  </span>
                )}
                <span
                  className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded ${
                    row.replies?.length > 0
                      ? "bg-[#ECFDF5] text-[#047857]"
                      : "bg-[#FFFBEB] text-[#B45309]"
                  }`}
                >
                  {row.replies?.length > 0
                    ? `Đã phản hồi (${row.replies.length})`
                    : "Chưa phản hồi"}
                </span>
              </>
            )}
          />
          <AdminMobileSheet
            open={Boolean(mobileDetailComment)}
            onClose={() => setMobileDetailComment(null)}
            code={mobileDetailComment?.id}
            badge={
              mobileDetailComment?.rating > 0 ? (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  {mobileDetailComment.rating}/5
                </span>
              ) : null
            }
            title={mobileDetailComment?.product?.name || (mobileDetailComment ? `SP #${mobileDetailComment.productId || "—"}` : "")}
            subtitle={
              mobileDetailComment
                ? `${mobileDetailComment.account?.fullname || mobileDetailComment.userFullname || mobileDetailComment.account?.id || "Khách hàng"}${
                    mobileDetailComment.createdAt
                      ? ` · ${new Date(mobileDetailComment.createdAt).toLocaleDateString("vi-VN")}`
                      : ""
                  }`
                : undefined
            }
            footerContent={
              mobileDetailComment && canModerateComments ? (
                <div className="flex flex-wrap items-center gap-2 w-full">
                  <AntButton
                    type="primary"
                    icon={<Reply size={15} />}
                    onClick={() => {
                      const target = mobileDetailComment;
                      setMobileDetailComment(null);
                      openReplyModal(target, null);
                    }}
                    className="flex-1 min-w-[110px] !h-[42px] !rounded-lg !font-semibold !bg-[#18181b] !border-[#18181b]"
                  >
                    Phản hồi
                  </AntButton>
                  <AntButton
                    icon={mobileDetailComment.isHidden ? <Eye size={15} /> : <EyeOff size={15} />}
                    onClick={async () => {
                      const target = mobileDetailComment;
                      setMobileDetailComment(null);
                      await handleToggleVisibility(target);
                    }}
                    className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
                  >
                    {mobileDetailComment.isHidden ? "Hiện" : "Ẩn"}
                  </AntButton>
                  <AntButton
                    danger
                    icon={<Trash2 size={15} />}
                    onClick={() => {
                      const target = mobileDetailComment;
                      setMobileDetailComment(null);
                      setDeleteTarget(target);
                    }}
                    className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
                  >
                    Xóa
                  </AntButton>
                </div>
              ) : null
            }
          >
            {mobileDetailComment && (
              <div className="flex flex-col gap-3">
                <div className="p-3 rounded-lg bg-[#fafafa] border border-[#e4e4e7]">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#71717a] m-0 mb-1">
                    Nội dung khách hàng
                  </p>
                  <p className={`text-[13.5px] leading-relaxed m-0 ${mobileDetailComment.isHidden ? "line-through text-[#71717a]" : "text-[#09090b]"}`}>
                    {mobileDetailComment.content}
                  </p>
                </div>

                {mobileDetailComment.replies?.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#71717a] m-0">
                      Phản hồi từ StyleStore ({mobileDetailComment.replies.length})
                    </p>
                    {mobileDetailComment.replies.map((reply) => (
                      <div
                        key={reply.id}
                        className="p-3 rounded-lg bg-white border border-[#e4e4e7] border-l-4 border-l-[#18181b]"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[12px] font-bold text-[#09090b]">
                            {reply.account?.fullname || reply.account?.id || "Admin"}
                          </span>
                          {canModerateComments && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const parent = mobileDetailComment;
                                  setMobileDetailComment(null);
                                  openReplyModal(parent, reply);
                                }}
                                className="p-1.5 rounded bg-[#f4f4f5] text-[#09090b] border-0 cursor-pointer"
                                aria-label="Sửa phản hồi"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMobileDetailComment(null);
                                  setDeleteTarget(reply);
                                }}
                                className="p-1.5 rounded bg-[#FEF2F2] text-[#B91C1C] border-0 cursor-pointer"
                                aria-label="Xóa phản hồi"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        <p className="text-[12.5px] text-[#52525b] m-0 whitespace-pre-line">
                          {reply.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </AdminMobileSheet>
        </>
      ) : (
        <DataTable
          loading={loading}
          data={paged}
          rowKey="id"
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
                <span className="font-medium text-ink line-clamp-2 max-w-[200px]">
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
              width: "90px",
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
              title: "Nội dung & Phản hồi",
              render: (_, row) => (
                <div className="flex flex-col gap-2 max-w-lg">
                  <div>
                    <p
                      className={`text-sm leading-relaxed m-0 ${
                        row.isHidden ? "text-ink-muted line-through" : "text-ink"
                      }`}
                    >
                      {row.content}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {row.isHidden && (
                        <span className="text-[11px] font-semibold text-[var(--ss-warning)]">
                          Đang ẩn trên trang sản phẩm
                        </span>
                      )}
                      {row.replies?.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          <MessageSquare className="w-3 h-3" />
                          Chưa phản hồi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3" />
                          Đã phản hồi ({row.replies.length})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Official Shop Replies */}
                  {row.replies?.length > 0 && (
                    <div className="flex flex-col gap-1.5 pl-3 border-l-2 border-brand/40">
                      {row.replies.map((reply) => (
                        <div
                          key={reply.id}
                          className="p-2.5 rounded-md bg-canvas border border-line-subtle text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="inline-flex items-center gap-1 font-semibold text-brand">
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                StyleStore ({reply.account?.fullname || reply.account?.id || "Admin"})
                              </span>
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[11px] text-ink-muted">
                                {reply.createdAt
                                  ? new Date(reply.createdAt).toLocaleDateString("vi-VN")
                                  : ""}
                              </span>
                              {canModerateComments && (
                                <>
                                  <Tooltip title="Sửa phản hồi">
                                    <button
                                      type="button"
                                      aria-label="Sửa phản hồi"
                                      onClick={() => openReplyModal(row, reply)}
                                      className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded-md hover:bg-surface text-ink-secondary hover:text-brand border-0 bg-transparent cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                  </Tooltip>
                                  <Tooltip title="Xóa phản hồi">
                                    <button
                                      type="button"
                                      aria-label="Xóa phản hồi"
                                      onClick={() => setDeleteTarget(reply)}
                                      className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded-md hover:bg-red-50 text-ink-secondary hover:text-red-600 border-0 bg-transparent cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </Tooltip>
                                </>
                              )}
                            </div>
                          </div>
                          <p className="text-ink-secondary leading-relaxed m-0 whitespace-pre-line">
                            {reply.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: "createdAt",
              title: "Ngày đăng",
              width: "105px",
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
                    fixed: "right",
                    align: "center",
                    width: isMobile ? "92px" : "136px",
                    render: (_, row) => (
                      <ResponsiveRowActions
                        actions={[
                          {
                            key: "reply",
                            label: "Phản hồi bình luận",
                            ariaLabel: `Phản hồi bình luận #${row.id}`,
                            tone: "info",
                            icon: <Reply size={15} strokeWidth={2} aria-hidden="true" />,
                            onClick: () => openReplyModal(row, null),
                          },
                          {
                            key: "visibility",
                            label: row.isHidden ? "Hiển thị bình luận" : "Ẩn bình luận",
                            ariaLabel: row.isHidden
                              ? `Hiển thị bình luận #${row.id}`
                              : `Ẩn bình luận #${row.id}`,
                            tone: row.isHidden ? "edit" : "warning",
                            icon: row.isHidden ? (
                              <Eye size={15} strokeWidth={2} aria-hidden="true" />
                            ) : (
                              <EyeOff size={15} strokeWidth={2} aria-hidden="true" />
                            ),
                            onClick: () => handleToggleVisibility(row),
                          },
                          {
                            key: "delete",
                            label: "Xóa bình luận",
                            ariaLabel: `Xóa bình luận #${row.id}`,
                            tone: "danger",
                            icon: <Trash2 size={15} strokeWidth={2} aria-hidden="true" />,
                            onClick: () => setDeleteTarget(row),
                          },
                        ]}
                      />
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}

      <AdminPaginationBar
        totalPages={totalPages}
        totalItems={totalItems}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        pageSize={pageSize}
        handlePageSizeChange={handlePageSizeChange}
        itemLabel="bình luận"
      />

      {/* Reply / Edit Reply Modal */}
      <Modal
        open={Boolean(replyTarget)}
        onCancel={closeReplyModal}
        onOk={handleSubmitReply}
        confirmLoading={replySubmitting}
        okText={
          <span className="inline-flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5" />
            {editingReply ? "Lưu chỉnh sửa" : "Gửi phản hồi"}
          </span>
        }
        cancelText="Hủy"
        width={600}
        centered
        destroyOnClose
        title={
          <span className="inline-flex items-center gap-2">
            <Reply className="w-4 h-4 text-brand" />
            {editingReply
              ? `Chỉnh sửa phản hồi bình luận #${replyTarget?.id}`
              : `Phản hồi bình luận #${replyTarget?.id}`}
          </span>
        }
      >
        {replyTarget && (
          <div className="flex flex-col gap-4 mt-3">
            {/* Original customer comment context */}
            <div className="p-3.5 rounded-lg bg-canvas border border-line text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <span className="font-semibold text-ink">
                  {replyTarget.account?.fullname || replyTarget.account?.id || "Khách hàng"}
                  <span className="font-normal text-ink-muted ml-1.5">
                    · {replyTarget.product?.name || `SP #${replyTarget.productId}`}
                  </span>
                </span>
                {replyTarget.rating > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {replyTarget.rating}/5
                  </span>
                )}
              </div>
              <p className="text-ink-secondary leading-relaxed m-0">
                {replyTarget.content}
              </p>
            </div>

            {/* Quick reply suggestions */}
            {!editingReply && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-2 m-0">
                  Gợi ý trả lời nhanh
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_REPLIES.map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setReplyText(tpl)}
                      className="text-left text-xs px-2.5 py-1.5 rounded-md border border-line bg-surface hover:border-brand hover:text-brand text-ink-secondary transition-colors cursor-pointer"
                    >
                      {tpl.length > 52 ? `${tpl.slice(0, 52)}...` : tpl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="admin-comment-reply-input"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Nội dung phản hồi từ StyleStore
              </label>
              <TextArea
                id="admin-comment-reply-input"
                rows={4}
                maxLength={2000}
                showCount
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Nhập câu trả lời hỗ trợ hoặc lời cảm ơn tới khách hàng..."
                autoFocus
              />
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={deleteTarget?.parentId ? "Xóa phản hồi này?" : "Xóa bình luận này?"}
        description={
          deleteTarget?.parentId
            ? "Phản hồi của Shop sẽ bị ẩn khỏi trang chi tiết sản phẩm."
            : "Bình luận sẽ được chuyển khỏi trang chi tiết sản phẩm."
        }
        confirmText={deleteTarget?.parentId ? "Xóa phản hồi" : "Xóa bình luận"}
      />
    </div>
  );
};

export default Comments;
