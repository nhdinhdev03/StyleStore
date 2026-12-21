import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  message,
  Button,
  Form,
  Modal,
  Row,
  Select,
  Tag,
  Space,
  Tooltip,
  Col,
  Input,
  Table,
} from "antd";
import {
  PlusOutlined,
  PhoneOutlined,
  EnvironmentOutlined,
} from "@ant-design/icons";
import { Users, UserCheck, ShieldCheck, Lock, Unlock } from "lucide-react";
import { matchesVietnamese } from "utils/vietnameseSearch";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";

import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
  AccountModal,
} from "components/Admin";
import { accountsUserApi, lockreasonsApi } from "api/Admin";
import "./accounts.scss";
import uploadApi from "api/service/uploadApi";
import dayjs from "dayjs";
import AccountLockModal from "components/Admin/Accounts/AccountLockModal";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import UserStatCard from "components/Admin/Accounts/UserStatCard";
import {
  AccountStatusTag,
  AccountVerifiedTag,
} from "components/Admin/Accounts/AccountStatusBadges";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";

const Accounts = () => {
  const isMobile = useIsMobileViewport(768);
  const navigate = useNavigate();
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  const [user, setUser] = useState([]);
  const [open, setOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [mobileDetailAccount, setMobileDetailAccount] = useState(null);
  const [refresh, setRefresh] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [form] = Form.useForm();
const [workSomeThing, setWorkSomeThing] = useState(false);
  const [FileList, setFileList] = useState([]);
  const [statusChecked, setStatusChecked] = useState(editUser?.status === 1);
  const [isStatusEditable, setIsStatusEditable] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [verifiedFilter, setVerifiedFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("DEFAULT");
  const [lockTarget, setLockTarget] = useState(null);
  const [lockLoading, setLockLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const getList = async () => {
      setLoading(true);
      setSummaryLoading(true);
      const [pageResult, summaryResult] = await Promise.allSettled([
        accountsUserApi.getByPage(currentPage, pageSize),
        accountsUserApi.getSummary(),
      ]);

      if (!isMounted) return;

      if (pageResult.status === "fulfilled") {
        const res = pageResult.value;
        if (res.data && Array.isArray(res.data)) {
          setUser(res.data);
          setTotalItems(res.totalItems);
          if (currentPage > res.totalPages && res.totalPages > 0) {
            setCurrentPage(res.totalPages);
          }
        } else {
          message.error("Dữ liệu không hợp lệ từ API!");
        }
      } else {
        message.error("Không thể lấy danh sách tài khoản. Vui lòng thử lại!");
      }

      if (summaryResult.status === "fulfilled" && summaryResult.value) {
        setSummary(summaryResult.value);
      }

      setLoading(false);
      setSummaryLoading(false);
    };
    getList();
    return () => {
      isMounted = false;
    };
  }, [currentPage, pageSize, refresh]);

  const handleChange = async ({ fileList }) => {
    setFileList(fileList);

    if (fileList.length > 0) {
      const file = fileList[0].originFileObj || fileList[0];

      const uploadedImage = await uploadApi.post(file);

      if (uploadedImage) {
        setFileList([
          {
            uid: file.uid,
            name: file.name,
            url: uploadApi.get(uploadedImage),
          },
        ]);
      }
    }
  };

  const handleEditData = (record) => {
    setEditUser(record);
    setOpen(true);

    // Enable checkbox when editing
    setIsStatusEditable(true);

    form.setFieldsValue({
      ...record,
      birthday: record.birthday ? dayjs(record.birthday) : null,
      roles: record.roles ? record.roles.map((role) => role.id) : [],
      status: record.status || 0,
      verified: record.verified || false,
      lockReasons: record.lockReasons?.[0]?.reason || "",
    });

    setStatusChecked(record.status === 1);
    const newUploadFile = record.image
      ? [
          {
            uid: record.id.toString(),
            name: record.image,
            url: uploadApi.get(record.image),
          },
        ]
      : [];
    setFileList(newUploadFile);
  };

  const handleStatus = (e) => {
    const isChecked = e.target.checked;
    setStatusChecked(isChecked); // Cập nhật trạng thái khi người dùng chọn hoặc bỏ chọn checkbox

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

  const handleResetForm = () => {
    form.resetFields();
    setEditUser(null);
  };

  const handleCancel = () => {
    setOpen(false);
    handleResetForm();
    setFileList([]);
  };

  const handleDelete = async (id) => {
    try {
      await accountsUserApi.delete(id);
      message.success("Xóa tài khoản thành công!");
      setRefresh(!refresh);
      setWorkSomeThing(!workSomeThing);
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
      setRefresh((prev) => !prev);
      setWorkSomeThing((prev) => !prev);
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
      message.success("Khóa tài khoản thành công! Tài khoản đã chuyển sang mục Tài khoản bị khóa.");
      setLockTarget(null);
      setRefresh((prev) => !prev);
      setWorkSomeThing((prev) => !prev);
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Không thể khóa tài khoản. Vui lòng thử lại!"
      );
    } finally {
      setLockLoading(false);
    }
  };

  const handleStatusChange = async (lockReasonId) => {
    try {
      // Call the API to delete the lock reason
      await lockreasonsApi.delete(lockReasonId);

      // Set the status to active and hide the lock reason
      setEditUser((prevUser) => ({
        ...prevUser,
        status: 1, // Mark as active
        lockReasons: [], // Remove lock reason
      }));
  
      setStatusChecked(true); // Set status to active
      message.success(
        "Xóa lý do khóa thành công! Vui lòng bấm cập nhật để lưu thay đổi."
      );
    } catch (error) {
      console.error("Có lỗi khi xóa lý do khóa:", error);
      message.error("Không thể xóa lý do khóa, vui lòng thử lại!");
    }
  };

  const handleModalOk = async () => {
    if (submitting) return false;
    try {
      const values = await form.validateFields();
      const firstFile = FileList[0];
      const image = firstFile?.url
        ? firstFile.url.split("/").pop()
        : firstFile?.name || null;

      // Format the data according to the API requirements
      const newUserData = {
        ...values,
        image: image,
        birthday: values.birthday ? values.birthday.format("YYYY-MM-DD") : null,
        // Ensure roles is an array of objects with id and name
        roles: values.roles ? values.roles.map(role => {
          return typeof role === 'object' ? role : { id: role, name: 'USER' }
        }) : [{ id: 1, name: 'USER' }], // Default role if none selected
        status: editUser ? (editUser.status ?? 1) : 1,
        lockReasons: editUser?.lockReasons || [],
      };

      setSubmitting(true);
      let res;
      try {
        if (editUser) {
          // For updating existing user
          res = await accountsUserApi.update(editUser.id, newUserData);
          message.success("Cập nhật tài khoản thành công!");
        } else {
          // For creating new user
          // Ensure required fields for new users
          if (!newUserData.password) {
            throw new Error("Mật khẩu là bắt buộc cho tài khoản mới!");
          }
          res = await accountsUserApi.create(newUserData);
          message.success("Thêm tài khoản thành công!");
        }

        if (res.status === 200 || res.status === 201) {
          setOpen(false);
          form.resetFields();
          setFileList([]);
          setRefresh((prev) => !prev);
          setWorkSomeThing(!workSomeThing);
          return true;
        }
        return false;
      } catch (apiError) {
        // Handle specific API errors
        if (apiError.response?.status === 401) {
          message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
          return false;
        } else if (apiError.response?.status === 400) {
          message.error(apiError.response.data.message || "Dữ liệu không hợp lệ!");
          return false;
        } else {
          throw apiError; // Re-throw other errors
        }
      }
    } catch (error) {
      if (error?.errorFields) return false;
      console.error("🚨 Lỗi khi thêm/cập nhật tài khoản:", error);
      if (error.message) {
        message.error(error.message);
      } else {
        message.error("Không thể thêm/cập nhật tài khoản! Vui lòng thử lại.");
      }
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const handleSearch = (value) => {
    setSearchText(value);
  };

  const activeFilterCount =
    (statusFilter !== "ALL" ? 1 : 0) +
    (verifiedFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "DEFAULT" ? 1 : 0);

  const visibleAccountCount = useMemo(
    () =>
      (user || []).filter(
        (account) =>
          !(account?.roles || []).some(
            (r) => String(r?.name || "").toUpperCase() === "ADMIN"
          )
      ).length,
    [user]
  );

  const displayedUsers = useMemo(() => {
    // Always protect and hide supreme ADMIN accounts from management lists
    let list = (user || []).filter(
      (account) =>
        !(account?.roles || []).some(
          (r) => String(r?.name || "").toUpperCase() === "ADMIN"
        )
    );
    if (statusFilter === "ACTIVE") {
      list = list.filter((account) => account.status === 1);
    } else if (statusFilter === "LOCKED") {
      list = list.filter((account) => account.status !== 1);
    }
    if (verifiedFilter === "YES") {
      list = list.filter((account) => Boolean(account.verified));
    } else if (verifiedFilter === "NO") {
      list = list.filter((account) => !account.verified);
    }
    if (searchText.trim()) {
      list = list.filter((account) =>
        matchesVietnamese(
          searchText,
          account.fullname,
          account.email,
          account.phone,
          account.address,
          account.id
        )
      );
    }
    if (sortBy === "NAME_ASC") {
      return [...list].sort((a, b) =>
        String(a.fullname || a.id || "").localeCompare(
          String(b.fullname || b.id || ""),
          "vi"
        )
      );
    }
    if (sortBy === "ID_ASC") {
      return [...list].sort((a, b) =>
        String(a.id || "").localeCompare(String(b.id || ""), "vi", { numeric: true })
      );
    }
    return list;
  }, [user, statusFilter, verifiedFilter, searchText, sortBy]);

  const handleResetFilters = () => {
    setSearchText("");
    setStatusFilter("ALL");
    setVerifiedFilter("ALL");
    setSortBy("DEFAULT");
  };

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
          title: "Vai trò",
          dataIndex: "roles",
          key: "roles",
          width: 150,
          render: (roles) => (
            <Space size={[0, 4]} wrap>
              {Array.isArray(roles) && roles.length > 0 ? (
                roles.map((role) => (
                  <Tag color="blue" key={role.id}>
                    {role.name}
                  </Tag>
                ))
              ) : (
                <Tag color="default">Chưa có</Tag>
              )}
            </Space>
          ),
        },
      ],
    },
    {
      ...ActionColumn(handleEditData, handleDelete, {
        onToggleLock: handleToggleLock,
        isMobile,
      }),
      fixed: "right",
    },
  ];

  return (
    <div className="size-page">
      <div className="content-wrapper">
        <div className="mb-3">
          <h2 className="page-title">Quản lý tài khoản</h2>
        </div>

        <AccountModal
          open={open}
          editUser={editUser}
          form={form}
          FileList={FileList}
          statusChecked={statusChecked}
          isStatusEditable={isStatusEditable}
          handleCancel={handleCancel}
          handleChange={handleChange}
          onPreview={onPreview}
          handleStatus={handleStatus}
          handleStatusChange={handleStatusChange}
          handleResetForm={handleResetForm}
          handleModalOk={handleModalOk}
          submitting={submitting}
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
              title="Tổng khách hàng"
              value={
                summary
                  ? Number(summary.activeCustomers ?? 0) +
                    Number(summary.lockedCustomers ?? 0)
                  : totalItems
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
              value={summary?.activeCustomers ?? totalItems}
              subtitle="Khách hàng hoạt động"
              tone="success"
              loading={summaryLoading && !summary}
              icon={<UserCheck size={18} strokeWidth={2} />}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <UserStatCard
              title="Đã xác thực"
              value={summary?.verifiedCustomers}
              subtitle="Khách hàng đang hoạt động"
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
          searchValue={searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm theo tên, email, số điện thoại..."
          extra={
            <>
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                className="w-full sm:w-[155px] !h-[42px]"
                aria-label="Lọc trạng thái tài khoản"
                options={[
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "ACTIVE", label: "Đang hoạt động" },
                  { value: "LOCKED", label: "Đã khóa" },
                ]}
              />
              <Select
                value={verifiedFilter}
                onChange={setVerifiedFilter}
                className="w-full sm:w-[155px] !h-[42px]"
                aria-label="Lọc trạng thái xác thực"
                options={[
                  { value: "ALL", label: "Tất cả xác thực" },
                  { value: "YES", label: "Đã xác thực" },
                  { value: "NO", label: "Chưa xác thực" },
                ]}
              />
            </>
          }
          sortValue={sortBy}
          onSortChange={setSortBy}
          sortOptions={[
            { value: "DEFAULT", label: "Mặc định" },
            { value: "NAME_ASC", label: "Họ tên A → Z" },
            { value: "ID_ASC", label: "Mã tài khoản A → Z" },
          ]}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          resultText={
            activeFilterCount > 0 || searchText.trim()
              ? `Hiển thị ${displayedUsers.length} / ${visibleAccountCount} khách hàng trên trang này`
              : null
          }
          onRefresh={() => setRefresh((prev) => !prev)}
          refreshLoading={loading}
          actionLabel="Thêm tài khoản"
          actionIcon={<PlusOutlined />}
          onAction={() => setOpen(true)}
        />

        {isMobile ? (
          <AdminMobileList
            items={displayedUsers}
            loading={loading}
            emptyText="Không có tài khoản khách hàng nào phù hợp."
            hint="Chạm vào tài khoản để xem chi tiết, khóa/mở khóa, sửa hoặc xóa."
            onItemClick={setMobileDetailAccount}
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
                <AccountVerifiedTag verified={Boolean(record.verified)} />
              </>
            )}
          />
        ) : (
          <div className="table-container">
            <Table
              pagination={false}
              columns={columns}
              loading={loading}
              dataSource={displayedUsers.map((user, index) => ({
                ...user,
                key: user.id || index,
              }))}
              scroll={{ x: 1220 }}
            />
          </div>
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailAccount)}
          onClose={() => setMobileDetailAccount(null)}
          code={mobileDetailAccount?.id}
          badge={
            mobileDetailAccount ? (
              <AccountStatusTag status={mobileDetailAccount.status} />
            ) : null
          }
          title={mobileDetailAccount?.fullname || "Chưa cập nhật"}
          subtitle={mobileDetailAccount?.email || undefined}
          fields={[
            { label: "Số điện thoại", value: mobileDetailAccount?.phone || "Chưa cập nhật", mono: true },
            {
              label: "Xác thực",
              value: mobileDetailAccount ? (
                <AccountVerifiedTag verified={Boolean(mobileDetailAccount.verified)} />
              ) : (
                "—"
              ),
            },
            {
              label: "Vai trò",
              value:
                Array.isArray(mobileDetailAccount?.roles) && mobileDetailAccount.roles.length > 0
                  ? mobileDetailAccount.roles.map((r) => r.name).join(", ")
                  : "Chưa có",
              fullWidth: true,
            },
            {
              label: "Địa chỉ",
              value: mobileDetailAccount?.address || "Chưa cập nhật",
              fullWidth: true,
            },
          ]}
          extraActions={
            mobileDetailAccount ? (
              <Button
                icon={
                  mobileDetailAccount.status === 1 ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <Unlock className="w-4 h-4" />
                  )
                }
                onClick={() => {
                  const target = mobileDetailAccount;
                  setMobileDetailAccount(null);
                  if (target.status === 1) {
                    handleToggleLock(target);
                  } else {
                    Modal.confirm({
                      title: "Mở khóa tài khoản?",
                      content: `Khôi phục quyền đăng nhập cho tài khoản ${target.fullname || target.id}?`,
                      okText: "Mở khóa",
                      cancelText: "Hủy",
                      centered: true,
                      onOk: () => handleToggleLock(target),
                    });
                  }
                }}
                className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
              >
                {mobileDetailAccount.status === 1 ? "Khóa" : "Mở khóa"}
              </Button>
            ) : null
          }
          onEdit={mobileDetailAccount ? () => handleEditData(mobileDetailAccount) : null}
          onDelete={mobileDetailAccount ? () => handleDelete(mobileDetailAccount.id) : null}
          deleteTitle={`Xóa tài khoản "${mobileDetailAccount?.fullname || mobileDetailAccount?.id}"?`}
        />

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="khách hàng"
        />
      </div>
    </div>
  );
};

export default Accounts;
