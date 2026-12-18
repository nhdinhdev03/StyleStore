import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  message,
  Button,
  Form,
  Row,
  Select,
  Tag,
  Tooltip,
  Space,
  Col,
  Input,
  Table,
} from "antd";
import {
  EnvironmentOutlined,
  PhoneOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { Users, UserCheck, ShieldCheck, Lock } from "lucide-react";
import PaginationComponent from "components/User/PaginationComponent";
import { matchesVietnamese } from "utils/vietnameseSearch";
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
import TrashShortcutButton from "components/Admin/common/TrashShortcutButton";
import {
  AccountStatusTag,
  AccountVerifiedTag,
} from "components/Admin/Accounts/AccountStatusBadges";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { getRoleMeta } from "hooks/roles";
import { getStoredRoles, isStrictAdmin, canPerformAction } from "utils/roleManager";
import { ADMIN_ACTIONS } from "hooks/roles";
import ErrorBoundary from "antd/es/alert/ErrorBoundary";

const AccountStaff = () => {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({
    totalItems: 0,
    currentPage: 1,
    pageSize: 5,
  });

  const [staffState, setStaffState] = useState({
    accountsStaff: [],
    loading: false,
    refresh: false,
  });
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [modalState, setModalState] = useState({
    open: false,
    editUser: null,
    FileList: [],
    statusChecked: false,
    isStatusEditable: false,
    showLockReason: true,
  });

  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [availableRoles, setAvailableRoles] = useState([]);
  const [lockTarget, setLockTarget] = useState(null);
  const [lockLoading, setLockLoading] = useState(false);
  const [roleTarget, setRoleTarget] = useState(null);
  const [roleLoading, setRoleLoading] = useState(false);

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

  const fetchStaffData = useCallback(async () => {
    setStaffState((prev) => ({ ...prev, loading: true }));
    setSummaryLoading(true);
    const [pageResult, summaryResult] = await Promise.allSettled([
      accountsstaffApi.getByPageWithRole(
        pagination.currentPage,
        pagination.pageSize,
        roleFilter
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
          totalItems: res.totalItems,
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
  }, [pagination.currentPage, pagination.pageSize, roleFilter]);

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
    if (!src) {
      src = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file.originFileObj);
        reader.onload = () => resolve(reader.result);
      });
    }
    const image = new Image();
    image.src = src;
    const imgWindow = window.open(src);
    imgWindow?.document.write(image.outerHTML);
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

      const staffData = {
        ...values,
        image: modalState.FileList[0]?.url?.split("/").pop() || null,
        birthday: values.birthday?.isValid()
          ? values.birthday.format("YYYY-MM-DD")
          : null,
        role:
          Array.isArray(values.role) && values.role.length > 0
            ? values.role
            : ["STAFF"],
        status: modalState.editUser ? (modalState.editUser.status ?? 1) : 1,
        lockReasons: modalState.editUser?.lockReasons || [],
      };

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
      console.error("Form validation error:", error);
      message.error(error.message || "Vui lòng kiểm tra lại thông tin!");
    }
  };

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
      const roles = getStoredRoles();
      const actionCol = ActionColumn(handleEditData, handleDelete, {
        canEdit: canPerformAction(roles, ADMIN_ACTIONS.STAFF_EDIT),
        canDelete: canPerformAction(roles, ADMIN_ACTIONS.STAFF_DELETE),
        onToggleLock: canPerformAction(roles, ADMIN_ACTIONS.STAFF_LOCK)
          ? handleToggleLock
          : undefined,
        onChangeRole:
          isAdmin && canPerformAction(roles, ADMIN_ACTIONS.STAFF_CHANGE_ROLE)
            ? (record) => setRoleTarget(record)
            : undefined,
      });
      return actionCol ? [{ ...actionCol, fixed: "right" }] : [];
    })(),
  ];

  const handleSearch = (value) => {
    setSearchText(value);
  };

  const getFilteredStaff = () => {
    if (!searchText) return staffState.accountsStaff;

    return staffState.accountsStaff.filter((staff) =>
      matchesVietnamese(
        searchText,
        staff.fullname,
        staff.email,
        staff.phone,
        staff.address,
        staff.id,
        ...(staff.roles || []).map((r) => r.name)
      )
    );
  };

  return (
    <ErrorBoundary fallback={<div>Đã xảy ra lỗi. Vui lòng thử lại.</div>}>
      <div className="size-page">
        <div className="content-wrapper">
          <Row justify="space-between" align="middle" className="header-container">
            <h2 className="page-title">Quản lý nhân viên</h2>
            <Space wrap>
              <TrashShortcutButton module="STAFF" />
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setModalState((prev) => ({ ...prev, open: true }))}
                className="add-btn"
              >
                Thêm nhân viên
              </Button>
            </Space>
          </Row>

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
            canAssignAdmin={isAdmin}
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

          <Row gutter={[16, 16]} className="header-actions" align="middle">
            <Col xs={24} sm={16} md={17} lg={18}>
              <Input
                placeholder="Tìm kiếm theo tên, email, số điện thoại, chức vụ..."
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={(e) => handleSearch(e.target.value)}
                className="search-input"
                allowClear
              />
            </Col>
            <Col xs={24} sm={8} md={7} lg={6}>
              <Select
                value={roleFilter}
                onChange={(val) => {
                  setRoleFilter(val);
                  setPagination((prev) => ({ ...prev, currentPage: 1 }));
                }}
                style={{ width: "100%" }}
                placeholder="Lọc theo chức vụ"
              >
                <Select.Option value="ALL">
                  Tất cả chức vụ nhân sự ({roleFilter === "ALL" ? pagination.totalItems : "tất cả"})
                </Select.Option>
                {availableRoles
                  .filter(
                    (r) =>
                      !["USER", "CUSTOMER", "GUEST", "VIP"].includes(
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
            </Col>
          </Row>

          <Table
            rowKey="id"
            loading={staffState.loading}
            dataSource={getFilteredStaff()}
            columns={columns}
            pagination={false}
            scroll={{ x: 1300 }}
          />

          <div className="pagination-container">
            <PaginationComponent
              totalPages={totalPages}
              currentPage={pagination.currentPage}
              setCurrentPage={(page) =>
                setPagination((prev) => ({ ...prev, currentPage: page }))
              }
            />
            <Select
              value={pagination.pageSize}
              style={{ width: 120 }}
              onChange={handlePageSizeChange}
            >
              <Select.Option value={5}>5 hàng</Select.Option>
              <Select.Option value={10}>10 hàng</Select.Option>
              <Select.Option value={20}>20 hàng</Select.Option>
            </Select>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default AccountStaff;
