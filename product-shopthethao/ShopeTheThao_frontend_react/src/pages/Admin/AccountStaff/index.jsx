import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Form, Modal, Row, Select, Tag, Tooltip, Space, Col, Table } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { MapPin as EnvironmentOutlined, Phone as PhoneOutlined, Plus as PlusOutlined } from "lucide-react";
import { Users, UserCheck, ShieldCheck, Lock, Unlock, Shield } from "lucide-react";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import { accountsUserApi, accountsstaffApi, lockreasonsApi, rolesApi } from "api/Admin";
import "../Accounts/accounts.scss";
import uploadApi from "api/service/uploadApi";
import dayjs from "dayjs";
import AccountStaffModal from "components/Admin/AccountStaff/AccountStaffModal";
import AccountStaffRoleModal from "components/Admin/AccountStaff/AccountStaffRoleModal";
import AccountLockModal from "components/Admin/Accounts/AccountLockModal";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import UserStatCard from "components/Admin/Accounts/UserStatCard";
import {
  AccountStatusTag,
  AccountVerifiedTag,
} from "components/Admin/Accounts/AccountStatusBadges";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { getRoleMeta, ADMIN_ACTIONS } from "hooks/roles";
import { getStoredRoles, isStrictAdmin, canPerformAction } from "utils/roleManager";
import ErrorBoundary from "components/ErrorBoundary";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";

const AccountStaff = () => {
  const isMobile = useIsMobileViewport(768);
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({
    totalItems: 0,
    currentPage: 1,
    pageSize: 10,
  });

  const [staffState, setStaffState] = useState({
    accountsStaff: [],
    loading: false,
    refresh: false,
  });
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [mobileDetailStaff, setMobileDetailStaff] = useState(null);

  const [modalState, setModalState] = useState({
    open: false,
    editUser: null,
    FileList: [],
    statusChecked: false,
    isStatusEditable: false,
    showLockReason: true,
  });

  const [form] = Form.useForm();
  const [searchInput, setSearchInput] = useState("");
  const [searchText, setSearchText] = useState("");
  const searchTimerRef = useRef(null);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("DEFAULT");
  const [availableRoles, setAvailableRoles] = useState([]);
  const [lockTarget, setLockTarget] = useState(null);
  const [lockLoading, setLockLoading] = useState(false);
  const [roleTarget, setRoleTarget] = useState(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [previewImageSrc, setPreviewImageSrc] = useState("");

  const isAdmin = useMemo(() => isStrictAdmin(getStoredRoles()), []);
  const currentUserId = useMemo(() => {
    try {
      const raw = localStorage.getItem("user");
      if (raw) {
        const parsed = JSON.parse(raw);
        return parsed?.id || parsed?.username || null;
      }
    } catch {
      // Ignore parse error
    }
    return null;
  }, []);

  const totalPages = useMemo(() => {
    return pagination.totalItems > 0
      ? Math.ceil(pagination.totalItems / pagination.pageSize)
      : 1;
  }, [pagination.totalItems, pagination.pageSize]);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  const fetchStaffData = useCallback(async () => {
    setStaffState((prev) => ({ ...prev, loading: true }));
    setSummaryLoading(true);
    const [pageResult, summaryResult] = await Promise.allSettled([
      accountsstaffApi.getByPageWithRole(
        pagination.currentPage,
        pagination.pageSize,
        roleFilter,
        {
          search: searchText,
          status: statusFilter,
          sortBy,
        }
      ),
      accountsUserApi.getSummary(),
    ]);

    if (pageResult.status === "fulfilled") {
      const res = pageResult.value;
      if (res.data && Array.isArray(res.data)) {
        setStaffState((prev) => ({
          ...prev,
          accountsStaff: res.data,
          loading: false,
        }));
        setPagination((prev) => ({
          ...prev,
          totalItems: Number(res.totalItems || 0),
        }));

        if (pagination.currentPage > res.totalPages && res.totalPages > 0) {
          setPagination((prev) => ({
            ...prev,
            currentPage: res.totalPages,
          }));
        }
      } else {
        setStaffState((prev) => ({ ...prev, loading: false }));
      }
    } else {
      message.error("Không thể lấy danh sách nhân viên!");
      setStaffState((prev) => ({ ...prev, loading: false }));
    }

    if (summaryResult.status === "fulfilled" && summaryResult.value) {
      setSummary(summaryResult.value);
    }
    setSummaryLoading(false);
  }, [pagination.currentPage, pagination.pageSize, roleFilter, searchText, statusFilter, sortBy]);

  useEffect(() => {
    let active = true;
    rolesApi
      .getAll()
      .then((res) => {
        if (active && Array.isArray(res?.data)) {
          setAvailableRoles(res.data);
        }
      })
      .catch(() => {
        // Non-blocking: role modal will retry if needed
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    fetchStaffData();
  }, [fetchStaffData, staffState.refresh]);

  const handleCancel = useCallback(() => {
    setModalState((prev) => ({
      ...prev,
      open: false,
      editUser: null,
      FileList: [],
      statusChecked: false,
      isStatusEditable: false,
      showLockReason: true,
    }));
    form.resetFields();
  }, [form]);

  const handleStatusChange = useCallback(
    async (lockReasonId) => {
      try {
        // Delete lock reason
        await lockreasonsApi.delete(lockReasonId);

        // Update modal state but don't submit changes automatically
        setModalState((prev) => ({
          ...prev,
          showLockReason: false,
          statusChecked: true,
        }));

        // Set form status to active
        form.setFieldsValue({ status: true });

        message.success(
          "Xóa lý do khóa thành công! Vui lòng bấm cập nhật để lưu thay đổi."
        );
      } catch (error) {
        console.error("Error deleting lock reason:", error);
        message.error("Không thể xóa lý do khóa!");
      }
    },
    [form]
  );

  const handleChange = async ({ fileList }) => {
    setModalState((prev) => ({ ...prev, FileList: fileList }));

    if (fileList.length > 0) {
      const file = fileList[0].originFileObj || fileList[0];

      const uploadedImage = await uploadApi.post(file);

      if (uploadedImage) {
        setModalState((prev) => ({
          ...prev,
          FileList: [
            {
              uid: file.uid,
              name: file.name,
              url: uploadApi.get(uploadedImage),
            },
          ],
        }));
      }
    }
  };

  const handleStatus = (e) => {
    const isChecked = e.target.checked;
    setModalState((prev) => ({
      ...prev,
      statusChecked: isChecked,
      showLockReason: !isChecked,
    }));
  };

  const onPreview = async (file) => {
    let src = file.url;
    if (!src && file.originFileObj) {
      src = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file.originFileObj);
        reader.onload = () => resolve(reader.result);
      });
    }
    if (typeof src === "string" && src.trim()) {
      setPreviewImageSrc(src);
    }
  };

  const handleEditData = (record) => {
    setModalState((prev) => ({
      ...prev,
      editUser: record,
      open: true,
      isStatusEditable: true,
      statusChecked: record.status === 1,
      FileList: record.image
        ? [
            {
              uid: record.id.toString(),
              name: record.image,
              url: uploadApi.get(record.image),
            },
          ]
        : [],
    }));

    form.setFieldsValue({
      ...record,
      birthday: record.birthday ? dayjs(record.birthday) : null,
      roles: record.roles ? record.roles.map((role) => role.id) : [],
      status: record.status || 0,
      verified: record.verified || false,
      lockReasons: record.lockReasons?.[0]?.reason || "",
    });
  };

  const handleDelete = async (id) => {
    try {
      await accountsstaffApi.delete(id);
      message.success("Xóa tài khoản thành công!");
      setStaffState((prev) => ({ ...prev, refresh: !prev.refresh }));
    } catch (error) {
      message.error("Không thể xóa tài khoản!");
    }
  };

  const handleToggleLock = async (record) => {
    if (record?.status === 1) {
      setLockTarget(record);
      return;
    }
    try {
      await lockreasonsApi.unlockAccount(record.id, {});
      message.success("Mở khóa tài khoản thành công!");
      setStaffState((prev) => ({ ...prev, refresh: !prev.refresh }));
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Không thể mở khóa tài khoản!"
      );
    }
  };

  const handleConfirmLock = async (reason) => {
    if (!lockTarget) return;
    setLockLoading(true);
    try {
      await lockreasonsApi.lockAccount(lockTarget.id, reason);
      message.success("Khóa tài khoản nhân viên thành công!");
      setLockTarget(null);
      setStaffState((prev) => ({ ...prev, refresh: !prev.refresh }));
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Không thể khóa tài khoản nhân viên!"
      );
    } finally {
      setLockLoading(false);
    }
  };

  const handleConfirmChangeRole = async (payload) => {
    if (!roleTarget) return;
    setRoleLoading(true);
    try {
      const res = await accountsstaffApi.updateRoles(roleTarget.id, payload);
      message.success(
        res?.data?.message || "Cập nhật vai trò nhân viên thành công!"
      );
      setRoleTarget(null);
      setStaffState((prev) => ({ ...prev, refresh: !prev.refresh }));
    } catch (error) {
      message.error(
        error?.response?.data?.message ||
          "Không thể cập nhật vai trò nhân viên!"
      );
    } finally {
      setRoleLoading(false);
    }
  };

  const handlePageSizeChange = (value) => {
    setPagination((prev) => ({
      ...prev,
      pageSize: value,
      currentPage: 1,
    }));
  };

  const validateStaffData = (values) => {
    if (!values.id || !values.fullname || !values.phone || !values.email) {
      throw new Error("Vui lòng điền đầy đủ thông tin bắt buộc!");
    }
    if (!/^[0-9]{10}$/.test(values.phone)) {
      throw new Error("Số điện thoại không hợp lệ!");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      throw new Error("Email không hợp lệ!");
    }
    return true;
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      validateStaffData(values);

      const firstFile = modalState.FileList[0];
      const staffData = {
        ...values,
        image: firstFile?.url
          ? firstFile.url.split("/").pop()
          : firstFile?.name || null,
        birthday: values.birthday?.isValid()
          ? values.birthday.format("YYYY-MM-DD")
          : null,
        status: modalState.editUser ? (modalState.editUser.status ?? 1) : 1,
        lockReasons: modalState.editUser?.lockReasons || [],
      };
      // Preserve existing staff roles on edit (never accidentally reset MANAGER -> STAFF!)
      if (!modalState.editUser) {
        staffData.role =
          Array.isArray(values.role) && values.role.length > 0
            ? values.role
            : ["STAFF"];
      }

      let res;
      try {
        if (modalState.editUser) {
          res = await accountsstaffApi.update(
            modalState.editUser.id,
            staffData
          );
        } else {
          res = await accountsstaffApi.create(staffData);
        }

        if (res.status === 200 || res.status === 201) {
          message.success(
            `${modalState.editUser ? "Cập nhật" : "Thêm"} nhân viên thành công!`
          );
          handleCancel();
          setStaffState((prev) => ({ ...prev, refresh: !prev.refresh }));
        }
      } catch (error) {
        if (error.response?.status === 500) {
          message.error("Lỗi máy chủ! Vui lòng thử lại sau.");
        } else {
          message.error(error.response?.data?.message || "Có lỗi xảy ra!");
        }
      }
    } catch (error) {
      if (error?.errorFields) return false;
      console.error("Form validation error:", error);
      message.error(error.message || "Vui lòng kiểm tra lại thông tin!");
      return false;
    }
  };

  const storedRoles = getStoredRoles();
  const canCreateStaff = canPerformAction(storedRoles, ADMIN_ACTIONS.STAFF_CREATE);
  const canEditStaff = canPerformAction(storedRoles, ADMIN_ACTIONS.STAFF_EDIT);
  const canDeleteStaff = canPerformAction(storedRoles, ADMIN_ACTIONS.STAFF_DELETE);
  const canLockStaff = canPerformAction(storedRoles, ADMIN_ACTIONS.STAFF_LOCK);
  const canChangeRoleStaff =
    isAdmin && canPerformAction(storedRoles, ADMIN_ACTIONS.STAFF_CHANGE_ROLE);

  // Add header style configuration
  const columns = [
    {
      title: "Thông tin cơ bản",
      children: [
        {
          title: "ID",
          dataIndex: "id",
          key: "id",
          width: 80,
          className: "column-id",
        },
        {
          title: "Họ tên",
          dataIndex: "fullname",
          key: "fullname",
          width: 220,
          render: (text, record) => (
            <div className="user-info-cell">
              <UserAvatar
                src={record.image}
                name={text || record.id}
                size={40}
              />
              <div className="user-details">
                <div className="fullname">{text || "Chưa cập nhật"}</div>
                <div className="email">{record.email || "Chưa cập nhật"}</div>
              </div>
            </div>
          ),
        },
      ],
    },
    {
      title: "Thông tin liên hệ",
      children: [
        {
          title: "Số điện thoại",
          dataIndex: "phone",
          key: "phone",
          width: 150,
          render: (phone) =>
            phone && String(phone).trim() ? (
              <Tag icon={<PhoneOutlined />} color="blue" style={{ marginInlineEnd: 0 }}>
                {phone}
              </Tag>
            ) : (
              <span className="text-gray-400 italic text-xs">Chưa cập nhật</span>
            ),
        },
        {
          title: "Địa chỉ",
          dataIndex: "address",
          key: "address",
          width: 210,
          render: (address) =>
            address && String(address).trim() ? (
              <Tooltip title={address}>
                <div className="address-cell">
                  <EnvironmentOutlined /> {address}
                </div>
              </Tooltip>
            ) : (
              <span className="text-gray-400 italic text-xs">Chưa cập nhật</span>
            ),
        },
      ],
    },
    {
      title: "Thông tin chi tiết",
      children: [
        {
          title: "Trạng thái",
          width: 160,
          render: (_, record) => (
            <Space direction="vertical" size={6}>
              <AccountVerifiedTag verified={Boolean(record.verified)} />
              <AccountStatusTag status={record.status} />
            </Space>
          ),
        },
        {
          title: "Vai trò / Chức vụ",
          dataIndex: "roles",
          key: "roles",
          width: 190,
          render: (roles) => (
            <Space size={[4, 4]} wrap>
              {Array.isArray(roles) && roles.length > 0 ? (
                roles.map((role) => {
                  const meta = getRoleMeta(role.name);
                  return (
                    <Tooltip key={role.id} title={role.description || meta.description || role.name}>
                      <Tag color={meta.color} style={{ marginInlineEnd: 0 }}>
                        {meta.label}
                      </Tag>
                    </Tooltip>
                  );
                })
              ) : (
                <Tag color="default">Chưa có</Tag>
              )}
            </Space>
          ),
        },
      ],
    },
    ...(() => {
      const actionCol = ActionColumn(handleEditData, handleDelete, {
        canEdit: canEditStaff,
        canDelete: canDeleteStaff,
        onToggleLock: canLockStaff ? handleToggleLock : undefined,
        onChangeRole: canChangeRoleStaff ? (record) => setRoleTarget(record) : undefined,
        isMobile,
      });
      return actionCol ? [{ ...actionCol, fixed: "right" }] : [];
    })(),
  ];

  const handleSearch = (value) => {
    setSearchInput(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setSearchText(String(value || "").trim());
      setPagination((prev) => ({ ...prev, currentPage: 1 }));
    }, 250);
  };

  const activeFilterCount =
    (roleFilter !== "ALL" ? 1 : 0) +
    (statusFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "DEFAULT" ? 1 : 0);

  // Server already filters/sorts ALL staff accounts; keep supreme ADMIN guard on UI too
  const displayedStaff = useMemo(
    () =>
      (staffState.accountsStaff || []).filter(
        (staff) =>
          !(staff?.roles || []).some(
            (r) => String(r?.name || "").toUpperCase() === "ADMIN"
          )
      ),
    [staffState.accountsStaff]
  );

  const handleResetFilters = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setSearchInput("");
    setSearchText("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
    setSortBy("DEFAULT");
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  return (
    <ErrorBoundary fallback={<div>Đã xảy ra lỗi. Vui lòng thử lại.</div>}>
      <div className="size-page">
        <div className="content-wrapper">
          <div className="mb-3">
            <h2 className="page-title">Quản lý nhân viên</h2>
          </div>

          <AccountStaffModal
            open={modalState.open}
            editUser={modalState.editUser}
            form={form}
            FileList={modalState.FileList}
            statusChecked={modalState.statusChecked}
            isStatusEditable={modalState.isStatusEditable}
            handleCancel={handleCancel}
            handleChange={handleChange}
            onPreview={onPreview}
            handleStatus={handleStatus}
            handleStatusChange={handleStatusChange}
            handleResetForm={handleCancel}
            handleModalOk={handleModalOk}
            availableRoles={availableRoles}
            canAssignAdmin={false}
          />

          <AccountStaffRoleModal
            open={Boolean(roleTarget)}
            account={roleTarget}
            availableRoles={availableRoles}
            currentUserId={currentUserId}
            loading={roleLoading}
            onCancel={() => setRoleTarget(null)}
            onConfirm={handleConfirmChangeRole}
          />

          <AccountLockModal
            open={Boolean(lockTarget)}
            account={lockTarget}
            loading={lockLoading}
            onCancel={() => setLockTarget(null)}
            onConfirm={handleConfirmLock}
          />

          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col xs={24} sm={12} lg={6}>
              <UserStatCard
                title="Tổng nhân viên"
                value={
                  summary
                    ? Number(summary.activeStaff ?? 0) +
                      Number(summary.lockedStaff ?? 0)
                    : pagination.totalItems
                }
                subtitle="Toàn hệ thống"
                tone="neutral"
                loading={summaryLoading && !summary}
                icon={<Users size={18} strokeWidth={2} />}
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <UserStatCard
                title="Đang hoạt động"
                value={summary?.activeStaff ?? pagination.totalItems}
                subtitle="Nhân viên hoạt động"
                tone="success"
                loading={summaryLoading && !summary}
                icon={<UserCheck size={18} strokeWidth={2} />}
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <UserStatCard
                title="Đã xác thực"
                value={summary?.verifiedStaff}
                subtitle="Nhân viên đang hoạt động"
                tone="info"
                loading={summaryLoading && !summary}
                icon={<ShieldCheck size={18} strokeWidth={2} />}
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <UserStatCard
                title="Tài khoản bị khóa"
                value={summary?.lockedAccounts}
                subtitle={`${Number(summary?.lockedCustomers ?? 0)} khách · ${Number(summary?.lockedStaff ?? 0)} nhân viên`}
                tone="danger"
                loading={summaryLoading && !summary}
                icon={<Lock size={18} strokeWidth={2} />}
                onClick={() => navigate(ADMIN_ROUTES.USERS.ACCOUNTSLOCK)}
              />
            </Col>
          </Row>

          <AdminPageToolbar
            searchValue={searchInput}
            onSearchChange={handleSearch}
            searchPlaceholder="Tìm theo ID, tên, email, SĐT, chức vụ..."
            extra={
              <>
                <Select
                  value={roleFilter}
                  onChange={(val) => {
                    setRoleFilter(val);
                    setPagination((prev) => ({ ...prev, currentPage: 1 }));
                  }}
                  className="w-full sm:w-[195px] !h-[42px]"
                  placeholder="Lọc theo chức vụ"
                  aria-label="Lọc theo chức vụ"
                >
                  <Select.Option value="ALL">
                    Tất cả chức vụ
                  </Select.Option>
                  {availableRoles
                    .filter(
                      (r) =>
                        !["ADMIN", "USER", "CUSTOMER", "GUEST", "VIP"].includes(
                          String(r.name || "").toUpperCase()
                        )
                    )
                    .map((r) => {
                      const meta = getRoleMeta(r.name);
                      return (
                        <Select.Option key={r.id} value={r.name}>
                          {meta.label} ({r.name})
                        </Select.Option>
                      );
                    })}
                </Select>
                <Select
                  value={statusFilter}
                  onChange={(val) => {
                    setStatusFilter(val);
                    setPagination((prev) => ({ ...prev, currentPage: 1 }));
                  }}
                  className="w-full sm:w-[155px] !h-[42px]"
                  aria-label="Lọc trạng thái nhân viên"
                  options={[
                    { value: "ALL", label: "Tất cả trạng thái" },
                    { value: "ACTIVE", label: "Đang hoạt động" },
                    { value: "LOCKED", label: "Đã khóa" },
                  ]}
                />
              </>
            }
            sortValue={sortBy}
            onSortChange={(val) => {
              setSortBy(val);
              setPagination((prev) => ({ ...prev, currentPage: 1 }));
            }}
            sortOptions={[
              { value: "DEFAULT", label: "Mặc định" },
              { value: "NAME_ASC", label: "Họ tên A → Z" },
              { value: "ID_ASC", label: "Mã NV A → Z" },
            ]}
            activeFilterCount={activeFilterCount}
            onResetFilters={handleResetFilters}
            resultText={
              activeFilterCount > 0 || searchText
                ? `Tìm thấy ${pagination.totalItems} nhân viên phù hợp`
                : null
            }
            onRefresh={() => setStaffState((prev) => ({ ...prev, refresh: !prev.refresh }))}
            refreshLoading={staffState.loading}
            actionLabel={canCreateStaff ? "Thêm nhân viên" : undefined}
            actionIcon={<PlusOutlined />}
            onAction={
              canCreateStaff
                ? () => setModalState((prev) => ({ ...prev, open: true }))
                : undefined
            }
          />

          {isMobile ? (
            <AdminMobileList
              items={displayedStaff}
              loading={staffState.loading}
              emptyText="Không có nhân sự nào phù hợp."
              hint="Chạm vào nhân viên để xem chức vụ, đổi vai trò, khóa hoặc sửa."
              onItemClick={setMobileDetailStaff}
              renderLeading={(record) => (
                <UserAvatar
                  src={record.image}
                  name={record.fullname || record.id}
                  size={42}
                />
              )}
              renderTitle={(record) => record.fullname || "Chưa cập nhật"}
              renderSubtitle={(record) => record.email || record.id}
              renderMeta={(record) => (
                <>
                  <AccountStatusTag status={record.status} />
                  {Array.isArray(record.roles) &&
                    record.roles.slice(0, 2).map((role) => {
                      const meta = getRoleMeta(role.name);
                      return (
                        <Tag key={role.id} color={meta.color} className="!m-0 !text-[10.5px]">
                          {meta.label}
                        </Tag>
                      );
                    })}
                </>
              )}
            />
          ) : (
            <div className="table-container">
              <Table
                rowKey="id"
                loading={staffState.loading}
                dataSource={displayedStaff}
                columns={columns}
                pagination={false}
                scroll={{ x: 1300 }}
              />
            </div>
          )}

          <AdminMobileSheet
            open={Boolean(mobileDetailStaff)}
            onClose={() => setMobileDetailStaff(null)}
            code={mobileDetailStaff?.id}
            badge={
              mobileDetailStaff ? (
                <AccountStatusTag status={mobileDetailStaff.status} />
              ) : null
            }
            title={mobileDetailStaff?.fullname || "Chưa cập nhật"}
            subtitle={mobileDetailStaff?.email || undefined}
            fields={[
              { label: "Số điện thoại", value: mobileDetailStaff?.phone || "Chưa cập nhật", mono: true },
              {
                label: "Xác thực",
                value: mobileDetailStaff ? (
                  <AccountVerifiedTag verified={Boolean(mobileDetailStaff.verified)} />
                ) : (
                  "—"
                ),
              },
              {
                label: "Vai trò / Chức vụ",
                value:
                  Array.isArray(mobileDetailStaff?.roles) && mobileDetailStaff.roles.length > 0 ? (
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {mobileDetailStaff.roles.map((r) => {
                        const meta = getRoleMeta(r.name);
                        return (
                          <Tag key={r.id} color={meta.color} className="!m-0 !text-[11px]">
                            {meta.label}
                          </Tag>
                        );
                      })}
                    </div>
                  ) : (
                    "Chưa có"
                  ),
                fullWidth: true,
              },
              {
                label: "Địa chỉ",
                value: mobileDetailStaff?.address || "Chưa cập nhật",
                fullWidth: true,
              },
            ]}
            extraActions={
              mobileDetailStaff ? (
                <>
                  {canChangeRoleStaff && (
                    <Button
                      icon={<Shield className="w-4 h-4" />}
                      onClick={() => {
                        const target = mobileDetailStaff;
                        setMobileDetailStaff(null);
                        setRoleTarget(target);
                      }}
                      className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
                    >
                      Vai trò
                    </Button>
                  )}
                  {canLockStaff && (
                    <Button
                      icon={
                        mobileDetailStaff.status === 1 ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          <Unlock className="w-4 h-4" />
                        )
                      }
                      onClick={() => {
                        const target = mobileDetailStaff;
                        setMobileDetailStaff(null);
                        if (target.status === 1) {
                          handleToggleLock(target);
                        } else {
                          Modal.confirm({
                            title: "Mở khóa tài khoản?",
                            content: `Khôi phục quyền đăng nhập cho nhân sự ${target.fullname || target.id}?`,
                            okText: "Mở khóa",
                            cancelText: "Hủy",
                            centered: true,
                            onOk: () => handleToggleLock(target),
                          });
                        }
                      }}
                      className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
                    >
                      {mobileDetailStaff.status === 1 ? "Khóa" : "Mở"}
                    </Button>
                  )}
                </>
              ) : null
            }
            onEdit={
              mobileDetailStaff && canEditStaff
                ? () => handleEditData(mobileDetailStaff)
                : null
            }
            onDelete={
              mobileDetailStaff && canDeleteStaff
                ? () => handleDelete(mobileDetailStaff.id)
                : null
            }
            deleteTitle={`Xóa nhân viên "${mobileDetailStaff?.fullname || mobileDetailStaff?.id}"?`}
          />

          <Modal
            open={Boolean(previewImageSrc)}
            title="Xem trước ảnh nhân sự"
            footer={null}
            onCancel={() => setPreviewImageSrc("")}
            centered
          >
            {previewImageSrc && (
              <img
                src={previewImageSrc}
                alt="Xem trước ảnh nhân sự"
                className="w-full max-h-[70vh] object-contain rounded-lg"
              />
            )}
          </Modal>

          <AdminPaginationBar
            totalPages={totalPages}
            totalItems={pagination.totalItems}
            currentPage={pagination.currentPage}
            setCurrentPage={(page) =>
              setPagination((prev) => ({ ...prev, currentPage: page }))
            }
            pageSize={pagination.pageSize}
            handlePageSizeChange={handlePageSizeChange}
            itemLabel="nhân sự"
          />
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default AccountStaff;
