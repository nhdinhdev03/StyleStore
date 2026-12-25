import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Badge, Dropdown, Spin, Empty, Tabs, Button } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import {
  Bell,
  CheckCheck,
  LogIn,
  LogOut,
  ShieldAlert,
  UserPlus,
  ShoppingBag,
  Package,
  ClipboardList,
  Users,
  KeyRound,
  Trash2,
  RotateCcw,
  MessageSquare,
  Tag as TagIcon,
  Activity,
  Monitor,
  Smartphone,
  ChevronRight,
  X,
} from "lucide-react";
import userHistoryApi from "api/Admin/UserHistory/userHistoryApi";
import { userHistorySSE } from "api/Admin/UserHistory/userHistorySSE";
import { useNavigate } from "react-router-dom";
import "./NotificationDropdown.css";
import NotificationDetailModal from "./NotificationDetailModal";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { useAuth } from "hooks/useAuth";
import { lockScroll, unlockScroll } from "utils/scrollLock";
import { getHighestRole, getStoredRoles, isStrictAdmin } from "utils/roleManager";
import { isAuthActionType } from "pages/Admin/UserHistory/actionMeta";
import {
  buildReadableActivitySummary,
  canViewerSeeHistoryRecord,
  formatRelativeTimeVi,
} from "utils/activityLogHelpers";

const getActionVisual = (actionType, status) => {
  const key = String(actionType || "").toUpperCase();
  if (status !== 1 || key === "LOGIN_FAILED" || key === "CREATEACCOUNTFAILED") {
    return { Icon: ShieldAlert, toneClass: "notif-icon--danger" };
  }
  if (key === "LOGIN" || key === "RELOGIN") {
    return { Icon: LogIn, toneClass: "notif-icon--success" };
  }
  if (key === "LOGOUT") {
    return { Icon: LogOut, toneClass: "notif-icon--warning" };
  }
  if (key === "SIGNUP") {
    return { Icon: UserPlus, toneClass: "notif-icon--info" };
  }
  if (key.includes("ORDER")) {
    return { Icon: ShoppingBag, toneClass: "notif-icon--accent" };
  }
  if (key.includes("STOCK_RECEIPT")) {
    return { Icon: ClipboardList, toneClass: "notif-icon--info" };
  }
  if (key.includes("PRODUCT") || key.includes("SIZE") || key.includes("COLOR") || key.includes("BRAND") || key.includes("CATEGORIE")) {
    return { Icon: Package, toneClass: "notif-icon--purple" };
  }
  if (key.includes("VOUCHER")) {
    return { Icon: TagIcon, toneClass: "notif-icon--warning" };
  }
  if (key.includes("COMMENT") || key.includes("FEEDBACK")) {
    return { Icon: MessageSquare, toneClass: "notif-icon--info" };
  }
  if (key.includes("PASSWORD") || key.includes("ROLE") || key.includes("LOCK")) {
    return { Icon: KeyRound, toneClass: "notif-icon--warning" };
  }
  if (key.includes("RESTORE")) {
    return { Icon: RotateCcw, toneClass: "notif-icon--success" };
  }
  if (key.includes("DELETE")) {
    return { Icon: Trash2, toneClass: "notif-icon--danger" };
  }
  if (key.includes("ACCOUNT") || key.includes("PROFILE") || key.includes("ADDRESS")) {
    return { Icon: Users, toneClass: "notif-icon--info" };
  }
  return { Icon: Activity, toneClass: "notif-icon--neutral" };
};

const NotificationDropdown = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const effectiveRoles = useMemo(
    () =>
      Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : getStoredRoles(),
    [user?.roles]
  );
  const viewerUserId = user?.id || null;
  const isAdmin = useMemo(() => isStrictAdmin(effectiveRoles), [effectiveRoles]);
  const highestRole = useMemo(() => getHighestRole(effectiveRoles), [effectiveRoles]);
  const viewerIdentityKey = `${viewerUserId || ""}:${effectiveRoles.join(",")}`;

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [loading, setLoading] = useState(false);
  const [authActivities, setAuthActivities] = useState([]);
  const [adminActivities, setAdminActivities] = useState([]);
  const [unreadAuthCount, setUnreadAuthCount] = useState(0);
  const [unreadAdminCount, setUnreadAdminCount] = useState(0);
  const [activeTabKey, setActiveTabKey] = useState("1");
  const [viewMode, setViewMode] = useState("unread"); // "unread" | "all"
  const [opFilter, setOpFilter] = useState("ALL");
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  const isFetchingRef = useRef(false);
  const dropdownOpenRef = useRef(false);
  const authActivitiesRef = useRef([]);
  const adminActivitiesRef = useRef([]);
  const hasLoadedInitialAuthRef = useRef(false);
  const hasLoadedInitialAdminRef = useRef(false);
  const toastedAuthIdsRef = useRef(new Set());
  const toastedAdminIdsRef = useRef(new Set());
  const loadingTimeoutRef = useRef(null);

  useEffect(() => {
    dropdownOpenRef.current = dropdownOpen;
  }, [dropdownOpen]);

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!isMobileViewport || !dropdownOpen) return undefined;
    lockScroll();
    const onKeyDown = (e) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlockScroll();
    };
  }, [isMobileViewport, dropdownOpen]);

  useEffect(() => {
    authActivitiesRef.current = authActivities;
  }, [authActivities]);

  useEffect(() => {
    adminActivitiesRef.current = adminActivities;
  }, [adminActivities]);

  // Clear stale state & SSE cache whenever account or role changes
  useEffect(() => {
    setAuthActivities([]);
    setAdminActivities([]);
    setUnreadAuthCount(0);
    setUnreadAdminCount(0);
    setActiveTabKey("1");
    hasLoadedInitialAuthRef.current = false;
    hasLoadedInitialAdminRef.current = false;
    toastedAuthIdsRef.current.clear();
    toastedAdminIdsRef.current.clear();
    userHistorySSE.closeAllConnections();
  }, [viewerIdentityKey]);

  const filterVisible = useCallback(
    (list) => {
      if (!Array.isArray(list)) return [];
      return list.filter((item) =>
        canViewerSeeHistoryRecord(item, effectiveRoles, viewerUserId)
      );
    },
    [effectiveRoles, viewerUserId]
  );

  const fetchUnreadCounts = useCallback(async () => {
    try {
      const response = await userHistoryApi.getUnreadCount();
      if (response?.data) {
        setUnreadAuthCount(Number(response.data.authCount || 0));
        setUnreadAdminCount(isAdmin ? Number(response.data.adminCount || 0) : 0);
      }
    } catch {
      // Keep current counts on transient errors
    }
  }, [isAdmin]);

  const fetchNotifications = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    loadingTimeoutRef.current = setTimeout(() => {
      setLoading(true);
    }, 250);

    try {
      const authPromise = userHistoryApi.getAllauthactivities();
      const adminPromise = isAdmin
        ? userHistoryApi.getAlladminactivities()
        : Promise.resolve({ data: { content: [] } });

      const [authResponse, adminResponse] = await Promise.all([
        authPromise,
        adminPromise,
      ]);

      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }

      const authList = filterVisible(authResponse?.data?.content || []);
      authList.forEach((item) => {
        if (item?.idHistory != null) toastedAuthIdsRef.current.add(item.idHistory);
      });
      setAuthActivities(authList);
      hasLoadedInitialAuthRef.current = true;

      if (isAdmin) {
        const adminList = filterVisible(adminResponse?.data?.content || []);
        adminList.forEach((item) => {
          if (item?.idHistory != null) toastedAdminIdsRef.current.add(item.idHistory);
        });
        setAdminActivities(adminList);
        hasLoadedInitialAdminRef.current = true;
      } else {
        setAdminActivities([]);
        setUnreadAdminCount(0);
      }

      await fetchUnreadCounts();
    } catch {
      // Handled gracefully
    } finally {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      isFetchingRef.current = false;
      setLoading(false);
    }
  }, [fetchUnreadCounts, filterVisible, isAdmin]);

  useEffect(() => {
    fetchNotifications();
    const countInterval = setInterval(fetchUnreadCounts, 60000);
    return () => {
      clearInterval(countInterval);
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
    };
  }, [fetchNotifications, fetchUnreadCounts]);

  useEffect(() => {
    const authUnsubscribe = userHistorySSE.subscribeToAuthActivities((data) => {
      if (!data?.content) return;
      const incoming = filterVisible(data.content);
      const updatedContent = incoming.map((newItem) => {
        const existingItem = authActivitiesRef.current.find(
          (item) => item.idHistory === newItem.idHistory
        );
        return existingItem && existingItem.readStatus === 1
          ? { ...newItem, readStatus: 1 }
          : newItem;
      });

      if (!hasLoadedInitialAuthRef.current) {
        updatedContent.forEach((item) => {
          if (item?.idHistory != null) toastedAuthIdsRef.current.add(item.idHistory);
        });
      } else if (!dropdownOpenRef.current) {
        const normalizedViewer = String(viewerUserId || "").trim().toLowerCase();
        const newItems = updatedContent.filter((item) => {
          if (item?.idHistory == null || toastedAuthIdsRef.current.has(item.idHistory)) {
            return false;
          }
          toastedAuthIdsRef.current.add(item.idHistory);
          if (item.readStatus !== 0) return false;
          if (authActivitiesRef.current.some((existing) => existing.idHistory === item.idHistory)) {
            return false;
          }
          // Skip self-triggered login/logout echo — page already shows action feedback
          const actorId = String(item.userId || "").trim().toLowerCase();
          return !normalizedViewer || actorId !== normalizedViewer;
        });
        if (newItems.length > 0) {
          const latestSummary = buildReadableActivitySummary(newItems[0]);
          message.info(
            newItems.length === 1
              ? latestSummary.headline
              : `Có ${newItems.length} thông báo đăng nhập mới`
          );
        }
      }

      setAuthActivities(updatedContent);
      hasLoadedInitialAuthRef.current = true;
      setUnreadAuthCount(
        updatedContent.filter((item) => item.readStatus === 0).length
      );
    });

    const adminUnsubscribe = isAdmin
      ? userHistorySSE.subscribeToAdminActivities((data) => {
          if (!data?.content) return;
          const incoming = filterVisible(data.content);
          const updatedContent = incoming.map((newItem) => {
            const existingItem = adminActivitiesRef.current.find(
              (item) => item.idHistory === newItem.idHistory
            );
            return existingItem && existingItem.readStatus === 1
              ? { ...newItem, readStatus: 1 }
              : newItem;
          });

          if (!hasLoadedInitialAdminRef.current) {
            updatedContent.forEach((item) => {
              if (item?.idHistory != null) toastedAdminIdsRef.current.add(item.idHistory);
            });
          } else if (!dropdownOpenRef.current) {
            const normalizedViewer = String(viewerUserId || "").trim().toLowerCase();
            const newItems = updatedContent.filter((item) => {
              if (item?.idHistory == null || toastedAdminIdsRef.current.has(item.idHistory)) {
                return false;
              }
              toastedAdminIdsRef.current.add(item.idHistory);
              if (item.readStatus !== 0) return false;
              if (adminActivitiesRef.current.some((existing) => existing.idHistory === item.idHistory)) {
                return false;
              }
              // Skip self-triggered admin action echo — current page already shows the success/error toast
              const actorId = String(item.userId || "").trim().toLowerCase();
              return !normalizedViewer || actorId !== normalizedViewer;
            });
            if (newItems.length > 0) {
              const latestSummary = buildReadableActivitySummary(newItems[0]);
              message.info(
                newItems.length === 1
                  ? `[${latestSummary.roleMeta.label}] ${latestSummary.actorName} · ${latestSummary.opMeta.shortLabel} @ ${latestSummary.pageLabel}: ${latestSummary.headline}`
                  : `Có ${newItems.length} hoạt động quản trị mới`
              );
            }
          }

          setAdminActivities(updatedContent);
          hasLoadedInitialAdminRef.current = true;
          setUnreadAdminCount(
            updatedContent.filter((item) => item.readStatus === 0).length
          );
        })
      : () => {};

    return () => {
      authUnsubscribe();
      adminUnsubscribe();
    };
  }, [isAdmin, filterVisible, viewerIdentityKey, viewerUserId]);

  // Sync when items are marked read from UserHistory page
  useEffect(() => {
    const handleNotificationRead = (event) => {
      const { idHistory } = event.detail || {};
      if (!idHistory) return;

      setAuthActivities((prev) => {
        const next = prev.map((item) =>
          item.idHistory === idHistory ? { ...item, readStatus: 1 } : item
        );
        setUnreadAuthCount(next.filter((i) => i.readStatus === 0).length);
        return next;
      });

      setAdminActivities((prev) => {
        const next = prev.map((item) =>
          item.idHistory === idHistory ? { ...item, readStatus: 1 } : item
        );
        setUnreadAdminCount(next.filter((i) => i.readStatus === 0).length);
        return next;
      });
    };

    window.addEventListener("notificationRead", handleNotificationRead);
    return () => {
      window.removeEventListener("notificationRead", handleNotificationRead);
    };
  }, []);

  const handleNotificationClick = async (item) => {
    setSelectedNotification(item);
    setDetailModalVisible(true);
    setDropdownOpen(false);

    if (item.readStatus === 0) {
      try {
        const markLocal = (list) =>
          list.map((entry) =>
            entry.idHistory === item.idHistory ? { ...entry, readStatus: 1 } : entry
          );
        setAuthActivities(markLocal);
        setAdminActivities(markLocal);
        if (isAuthActionType(item.actionType)) {
          setUnreadAuthCount((prev) => Math.max(0, prev - 1));
        } else {
          setUnreadAdminCount((prev) => Math.max(0, prev - 1));
        }

        await userHistoryApi.markAsRead(item.idHistory);
        await fetchUnreadCounts();
      } catch {
        message.error("Không thể cập nhật trạng thái thông báo");
      }
    }
  };

  const markAllAsRead = async (type) => {
    try {
      if (type === "auth") {
        await userHistoryApi.markAllAuthAsRead();
        setAuthActivities((prev) => prev.map((item) => ({ ...item, readStatus: 1 })));
        setUnreadAuthCount(0);
      } else if (type === "admin" && isAdmin) {
        await userHistoryApi.markAllAdminAsRead();
        setAdminActivities((prev) => prev.map((item) => ({ ...item, readStatus: 1 })));
        setUnreadAdminCount(0);
      }
      message.success("Đã đánh dấu tất cả thông báo là đã đọc");
    } catch {
      message.error("Không thể cập nhật trạng thái thông báo");
    }
  };

  const renderNotificationCard = (item) => {
    const summary = buildReadableActivitySummary(item);
    const { Icon, toneClass } = getActionVisual(item.actionType, item.status);
    const isUnread = item.readStatus === 0;
    const isFailed = item.status !== 1;
    const DeviceIcon = summary.deviceType === "mobile" ? Smartphone : Monitor;
    const isAuth = isAuthActionType(item.actionType);

    return (
      <div
        key={item.idHistory}
        role="button"
        tabIndex={0}
        onClick={() => handleNotificationClick(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleNotificationClick(item);
          }
        }}
        className={`notification-item ${isUnread ? "unread" : ""}`}
      >
        <div className={`notif-icon-wrap ${toneClass}`} aria-hidden="true">
          <Icon size={15} strokeWidth={2.1} />
        </div>

        <div className="notif-body">
          <div className="notif-top-row">
            <span className={`notif-title ${isUnread ? "font-semibold" : "font-medium"}`}>
              {summary.headline}
            </span>
            <span className="notif-time">
              {formatRelativeTimeVi(item.historyDateTime)}
            </span>
          </div>

          <div className="notif-badges-row">
            <span className={`notif-op-pill border ${summary.opMeta.badgeClass}`}>
              {summary.opMeta.shortLabel}
            </span>
            {!isAuth && (
              <span className="notif-page-pill" title={summary.pageLabel}>
                {summary.pageLabel}
              </span>
            )}
            <span className={`notif-role-pill border ${summary.roleMeta.pillClass}`}>
              {summary.roleMeta.label}
            </span>
            {!isAuth && (
              <span className="notif-meta-pill" title={summary.actorName}>
                {summary.actorName}
              </span>
            )}
            {summary.method && (
              <span className="notif-meta-pill">{summary.method}</span>
            )}
            {isFailed && (
              <span className="notif-status-pill notif-status-pill--error">
                Thất bại
              </span>
            )}
          </div>

          {summary.diffPreview && (
            <div className="notif-diff-chip" title={summary.diffPreview}>
              {summary.diffPreview}
            </div>
          )}

          <div className="notif-desc">
            <DeviceIcon size={11} className="shrink-0 opacity-70" aria-hidden="true" />
            <span className="truncate">
              {summary.diffPreview
                ? `${summary.actorName} · ${summary.deviceLabel} · IP ${summary.ipLabel}`
                : summary.detailLine}
            </span>
          </div>
        </div>

        {isUnread && <span className="notif-unread-dot" aria-label="Chưa đọc" />}
      </div>
    );
  };

  const scopeCaption = isAdmin
    ? "Toàn bộ vai trò · Đăng nhập & thao tác hệ thống"
    : highestRole === "MANAGER"
    ? "Phạm vi: Quản lý (cá nhân), Nhân viên & Khách hàng"
    : "Phạm vi: Tài khoản của bạn & Khách hàng";

  const renderFeedPane = (items, unreadCount, type, heading) => {
    const baseItems =
      viewMode === "unread"
        ? items.filter((i) => i.readStatus === 0)
        : items;

    const visibleItems =
      type === "admin" && opFilter !== "ALL"
        ? baseItems.filter((i) => buildReadableActivitySummary(i).opType === opFilter).slice(0, 25)
        : baseItems.slice(0, 25);

    const isLoadingPane = loading && items.length === 0;

    return (
      <>
        <div className="notification-header">
          <div className="min-w-0">
            <div className="text-[13px] font-bold text-[#141413] leading-tight">
              {heading}
            </div>
            <div className="text-[11px] text-[#6b6a65] mt-0.5 truncate">
              {scopeCaption}
            </div>
          </div>
          <Button
            type="link"
            size="small"
            className="!px-1 !text-xs flex items-center gap-1 shrink-0"
            onClick={() => markAllAsRead(type)}
            disabled={unreadCount === 0}
          >
            <CheckCheck size={13} />
            <span>Đọc hết</span>
          </Button>
        </div>

        <div className="notification-filter-bar">
          <button
            type="button"
            onClick={() => setViewMode("unread")}
            className={`notif-filter-pill ${viewMode === "unread" ? "active" : ""}`}
          >
            Chưa đọc ({unreadCount})
          </button>
          <button
            type="button"
            onClick={() => setViewMode("all")}
            className={`notif-filter-pill ${viewMode === "all" ? "active" : ""}`}
          >
            Tất cả ({items.length})
          </button>
          {type === "admin" && (
            <div className="flex items-center gap-1 ml-auto flex-wrap">
              {[
                { key: "ALL", label: "Mọi loại" },
                { key: "CREATE", label: "Thêm" },
                { key: "UPDATE", label: "Sửa" },
                { key: "DELETE", label: "Xóa" },
              ].map((op) => (
                <button
                  key={op.key}
                  type="button"
                  onClick={() => setOpFilter(op.key)}
                  className={`notif-filter-pill ${opFilter === op.key ? "active" : ""}`}
                >
                  {op.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {isLoadingPane ? (
          <div className="py-8 flex justify-center">
            <Spin />
          </div>
        ) : visibleItems.length > 0 ? (
          <div className="notification-list">
            {visibleItems.map(renderNotificationCard)}
          </div>
        ) : (
          <div className="py-6 px-4">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                viewMode === "unread"
                  ? "Bạn đã xem hết thông báo mới"
                  : "Chưa có dữ liệu nhật ký nào"
              }
            />
          </div>
        )}
      </>
    );
  };

  const totalUnread = isAdmin
    ? unreadAuthCount + unreadAdminCount
    : unreadAuthCount;

  const notificationDropdownContent = (
    <div className={`notification-dropdown ${isMobileViewport ? "notification-dropdown--mobile" : ""}`}>
      {isMobileViewport && (
        <div className="notif-mobile-topbar">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-md bg-[#18181b] text-[#fafafa] inline-flex items-center justify-center shrink-0">
              <Bell size={14} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-[#09090b] truncate">
              Thông báo hoạt động
            </span>
            {totalUnread > 0 && (
              <span className="notif-tab-badge">{totalUnread > 99 ? "99+" : totalUnread}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setDropdownOpen(false)}
            aria-label="Đóng thông báo"
            className="w-9 h-9 -mr-1 rounded-md bg-[#f4f4f5] text-[#52525b] hover:text-[#09090b] hover:bg-[#e4e4e7] inline-flex items-center justify-center border border-[#e4e4e7] cursor-pointer shrink-0 transition-colors"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {isAdmin ? (
        <Tabs
          activeKey={activeTabKey}
          onChange={setActiveTabKey}
          centered
          className="notif-tabs"
          items={[
            {
              key: "1",
              label: (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <span>Đăng nhập</span>
                  {unreadAuthCount > 0 && (
                    <span className="notif-tab-badge">{unreadAuthCount}</span>
                  )}
                </span>
              ),
              children: renderFeedPane(
                authActivities,
                unreadAuthCount,
                "auth",
                "Hoạt động đăng nhập"
              ),
            },
            {
              key: "2",
              label: (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <span>Hệ thống</span>
                  {unreadAdminCount > 0 && (
                    <span className="notif-tab-badge">{unreadAdminCount}</span>
                  )}
                </span>
              ),
              children: renderFeedPane(
                adminActivities,
                unreadAdminCount,
                "admin",
                "Thao tác quản trị hệ thống"
              ),
            },
          ]}
        />
      ) : (
        <div className="pt-1">
          {renderFeedPane(
            authActivities,
            unreadAuthCount,
            "auth",
            highestRole === "MANAGER" ? "Thông báo đăng nhập" : "Lịch sử đăng nhập"
          )}
        </div>
      )}

      <div className="notification-footer">
        <button
          type="button"
          className="notif-view-all-btn"
          onClick={() => {
            setDropdownOpen(false);
            navigate(ADMIN_ROUTES.USERS.HISTORY);
          }}
        >
          <span>
            {isAdmin ? "Xem toàn bộ nhật ký hệ thống" : "Xem toàn bộ lịch sử đăng nhập"}
          </span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );

  const triggerButton = (
    <button
      type="button"
      onClick={
        isMobileViewport
          ? () => {
              const next = !dropdownOpen;
              setDropdownOpen(next);
              if (next) fetchNotifications();
            }
          : undefined
      }
      aria-expanded={dropdownOpen}
      aria-label={
        totalUnread > 0
          ? `Thông báo (${totalUnread} chưa đọc)`
          : "Thông báo"
      }
      className="notification-trigger bg-transparent border-0 w-10 h-10 rounded-full hover:bg-surface-subtle transition-colors"
    >
      <Badge
        count={totalUnread}
        size="small"
        overflowCount={99}
        className={totalUnread > 0 ? "notification-badge-animated" : ""}
      >
        <Bell size={19} className="text-ink-secondary hover:text-ink transition-colors" />
      </Badge>
    </button>
  );

  return (
    <>
      {isMobileViewport ? (
        <>
          {triggerButton}
          {dropdownOpen &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                className="notif-mobile-portal"
                role="dialog"
                aria-modal="true"
                aria-label="Thông báo quản trị"
              >
                <div
                  className="notif-mobile-backdrop"
                  onClick={() => setDropdownOpen(false)}
                  aria-hidden="true"
                />
                <div className="notif-mobile-sheet">{notificationDropdownContent}</div>
              </div>,
              document.body
            )}
        </>
      ) : (
        <Dropdown
          trigger={["click"]}
          open={dropdownOpen}
          onOpenChange={(visible) => {
            setDropdownOpen(visible);
            if (visible) {
              fetchNotifications();
            }
          }}
          placement="bottomRight"
          arrow={{ pointAtCenter: true }}
          dropdownRender={() => notificationDropdownContent}
        >
          {triggerButton}
        </Dropdown>
      )}

      <NotificationDetailModal
        visible={detailModalVisible}
        notification={selectedNotification}
        onClose={() => {
          setDetailModalVisible(false);
          setSelectedNotification(null);
        }}
      />
    </>
  );
};

export default NotificationDropdown;
