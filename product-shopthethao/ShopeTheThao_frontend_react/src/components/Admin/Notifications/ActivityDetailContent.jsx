import React from "react";
import { Tag, Tooltip, Badge } from "components/ui/shadcn";
import {
  Clock,
  Globe,
  Monitor,
  Smartphone,
  Hash,
  Shield,
  Mail,
  Layers,
  Tag as TagIcon,
  ArrowRight,
  Crosshair,
} from "lucide-react";
import { Avatar, resolveProductImage } from "components/ui";
import {
  buildReadableActivitySummary,
  formatIpDisplay,
  formatRelativeTimeVi,
  parseDeviceInfoDetailed,
} from "utils/activityLogHelpers";

const formatFullDateTime = (dateTime) => {
  if (!dateTime) return "—";
  try {
    const date = new Date(dateTime);
    if (Number.isNaN(date.getTime())) return String(dateTime);
    return date.toLocaleString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return String(dateTime);
  }
};

/**
 * Shared rich activity detail view used across NotificationDetailModal and UserHistoryDetailModal.
 * Clearly highlights WHO acted, WHICH operation (Thêm/Sửa/Xóa...), WHICH page/module,
 * WHICH target object, and an explicit Before -> After diff table for attribute changes.
 */
const ActivityDetailContent = ({ record }) => {
  if (!record) return null;

  const summary = buildReadableActivitySummary(record);
  const device = parseDeviceInfoDetailed(record.deviceInfo);
  const DeviceIcon = device.deviceType === "mobile" ? Smartphone : Monitor;
  const isRead = record.readStatus === 1 || Boolean(record.read);
  const avatarSrc = record.userAvatar ? resolveProductImage(record.userAvatar) : null;

  return (
    <div className="flex flex-col gap-4 pt-2">
      {/* 1. WHO & WHERE (Actor + Timestamp + IP + Device) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-[#e7e5e0] bg-[#fafaf8] p-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar
            src={avatarSrc}
            name={record.username || record.userId || "U"}
            size="sm"
            className="shrink-0 border border-[#e7e5e0]"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-wider text-[#6b6a65]">
              Người thực hiện
            </div>
            <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
              <span className="text-xs font-semibold text-[#141413] truncate">
                {record.username || record.userId || "N/A"}
              </span>
              {record.userId && record.username !== record.userId && (
                <span className="font-mono text-[11px] text-[#6b6a65]">
                  ({record.userId})
                </span>
              )}
              <Tag color={summary.roleMeta.tagColor} style={{ margin: 0, fontSize: 10 }}>
                {summary.roleMeta.label}
              </Tag>
            </div>
            {record.userEmail && (
              <div className="text-[11px] text-[#6b6a65] flex items-center gap-1 truncate mt-0.5">
                <Mail size={10} className="shrink-0" />
                <span className="truncate">{record.userEmail}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-white border border-[#e7e5e0] text-[#141413]">
            <Clock size={15} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider text-[#6b6a65]">
              Thời gian thực hiện
            </div>
            <div className="text-xs font-semibold text-[#141413] tabular-nums truncate">
              {formatFullDateTime(record.historyDateTime)}
            </div>
            {record.historyDateTime && (
              <div className="text-[11px] text-[#6b6a65]">
                {formatRelativeTimeVi(record.historyDateTime)}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-white border border-[#e7e5e0] text-[#141413]">
            <Globe size={15} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider text-[#6b6a65]">
              Địa chỉ IP
            </div>
            <div className="text-xs font-mono font-medium text-[#141413] truncate">
              {formatIpDisplay(record.ipAddress)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-white border border-[#e7e5e0] text-[#141413]">
            <DeviceIcon size={15} strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-wider text-[#6b6a65]">
              Thiết bị / Trình duyệt
            </div>
            <Tooltip title={record.deviceInfo || "Không có thông tin thiết bị"}>
              <div className="text-xs font-medium text-[#141413] truncate">
                {device.label}
              </div>
            </Tooltip>
          </div>
        </div>
      </div>

      {/* 2. OPERATION · PAGE · TARGET STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="border border-[#e7e5e0] bg-white px-3 py-2">
          <div className="text-[10.5px] uppercase tracking-wider text-[#6b6a65] flex items-center gap-1">
            <TagIcon size={11} /> Thao tác
          </div>
          <div className="mt-1 flex items-center gap-1.5 flex-wrap">
            <span className={`inline-flex items-center border px-2 py-0.5 text-[11px] font-semibold ${summary.opMeta.badgeClass}`}>
              {summary.opMeta.label}
            </span>
          </div>
        </div>

        <div className="border border-[#e7e5e0] bg-white px-3 py-2">
          <div className="text-[10.5px] uppercase tracking-wider text-[#6b6a65] flex items-center gap-1">
            <Layers size={11} /> Trang / Phân hệ
          </div>
          <div className="mt-1 text-xs font-semibold text-[#141413] truncate">
            {summary.pageLabel}
          </div>
        </div>

        <div className="border border-[#e7e5e0] bg-white px-3 py-2">
          <div className="text-[10.5px] uppercase tracking-wider text-[#6b6a65] flex items-center gap-1">
            <Crosshair size={11} /> Đối tượng
          </div>
          <div className="mt-1 text-xs font-semibold text-[#141413] truncate" title={summary.targetLabel || summary.headline}>
            {summary.targetLabel || summary.actionLabel}
          </div>
        </div>
      </div>

      {/* 3. HEADLINE + STRUCTURED BEFORE -> AFTER ATTRIBUTE DIFF TABLE */}
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-[#6b6a65] mb-2">
          Nội dung & Thuộc tính tác động
        </div>
        <div className="border border-[#e7e5e0] bg-white p-4">
          {summary.headline && (
            <div className="text-sm font-semibold text-[#141413] leading-snug">
              {summary.headline}
            </div>
          )}

          {summary.changes.length > 0 && (
            <div className="mt-3 border-t border-[#f0efe9] pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6b6a65] mb-2">
                Thuộc tính đã thay đổi ({summary.changes.length})
              </div>
              <div className="border border-[#e7e5e0] overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#fafaf8] border-b border-[#e7e5e0] text-[11px] text-[#6b6a65] uppercase">
                      <th className="py-1.5 px-2.5 font-semibold w-[28%]">Thuộc tính</th>
                      <th className="py-1.5 px-2.5 font-semibold w-[34%]">Giá trị trước</th>
                      <th className="py-1.5 px-2.5 font-semibold w-[38%]">Giá trị mới</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.changes.map((ch, idx) => (
                      <tr key={`${ch.field}-${idx}`} className="border-b last:border-b-0 border-[#f0efe9]">
                        <td className="py-2 px-2.5 font-medium text-[#141413] align-top">
                          {ch.field}
                        </td>
                        <td className="py-2 px-2.5 text-[#b91c1c] bg-[#fef2f2]/50 align-top break-words">
                          <span className="line-through opacity-85">{ch.before}</span>
                        </td>
                        <td className="py-2 px-2.5 text-[#047857] bg-[#ecfdf5]/60 font-semibold align-top break-words">
                          <span className="inline-flex items-start gap-1">
                            <ArrowRight size={12} className="shrink-0 mt-0.5 opacity-75" />
                            <span>{ch.after}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {summary.highlights.length > 0 && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t border-[#f0efe9] pt-3">
              {summary.highlights.map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className="bg-[#fafaf8] px-3 py-2 border border-[#f0efe9]"
                >
                  <div className="text-[11px] text-[#6b6a65]">{item.label}</div>
                  <div className="text-xs font-semibold text-[#141413] mt-0.5 break-words tabular-nums">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {summary.parsed.lines.length > 0 && (
            <div className="mt-2.5 flex flex-col gap-1 text-xs text-[#3f3e3b] leading-relaxed border-t border-[#f0efe9] pt-2.5">
              {summary.parsed.lines.map((line, idx) => (
                <div key={idx} className="break-words">
                  • {line}
                </div>
              ))}
            </div>
          )}

          {!summary.headline &&
            summary.changes.length === 0 &&
            summary.highlights.length === 0 &&
            summary.parsed.lines.length === 0 && (
              <div className="text-xs text-[#6b6a65] italic">
                Không có nội dung ghi chú.
              </div>
            )}
        </div>
      </div>

      {/* 4. SYSTEM METADATA FOOTER */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-[#f0efe9] bg-[#fafaf8] px-3.5 py-2.5">
        <div>
          <div className="text-[11px] text-[#6b6a65] flex items-center gap-1">
            <Hash size={11} /> Mã bản ghi
          </div>
          <div className="text-xs font-mono font-semibold text-[#141413] mt-0.5">
            #{record.idHistory ?? "N/A"}
          </div>
        </div>

        <div>
          <div className="text-[11px] text-[#6b6a65] flex items-center gap-1">
            <Shield size={11} /> Vai trò
          </div>
          <div className="mt-0.5">
            <Tag color={summary.roleMeta.tagColor} style={{ margin: 0, fontSize: 11 }}>
              {summary.roleMeta.fullLabel}
            </Tag>
          </div>
        </div>

        <div>
          <div className="text-[11px] text-[#6b6a65]">Kết quả</div>
          <div className="mt-0.5">
            {record.status === 1 ? (
              <Badge status="success" text={<span className="text-xs">Thành công</span>} />
            ) : (
              <Badge status="error" text={<span className="text-xs">Thất bại</span>} />
            )}
          </div>
        </div>

        <div>
          <div className="text-[11px] text-[#6b6a65]">Trạng thái đọc</div>
          <div className="mt-0.5">
            {isRead ? (
              <Badge status="success" text={<span className="text-xs">Đã đọc</span>} />
            ) : (
              <Badge status="processing" text={<span className="text-xs">Chưa đọc</span>} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActivityDetailContent;
