import React from "react";
import { Dropdown, Modal, Popconfirm, Tooltip } from "components/ui/shadcn";
import { AlertCircle as ExclamationCircleOutlined } from "lucide-react";
import { MoreHorizontal } from "lucide-react";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";

const TONE_CLASS_MAP = {
  default: "",
  primary: "ss-action-btn--primary",
  edit: "ss-action-btn--edit",
  view: "ss-action-btn--view",
  info: "ss-action-btn--info",
  warning: "ss-action-btn--warning",
  danger: "ss-action-btn--danger",
  accent: "ss-action-btn--accent",
};

const renderInlineButton = (action) => {
  const toneClass = TONE_CLASS_MAP[action.tone || "default"] || "";
  const buttonEl = (
    <button
      type="button"
      className={`ss-action-btn ${toneClass}`.trim()}
      onClick={action.confirm ? undefined : action.onClick}
      disabled={action.disabled}
      aria-label={action.ariaLabel || action.label}
    >
      {action.icon}
    </button>
  );

  const wrappedTooltip = action.label ? (
    <Tooltip title={action.label}>{buttonEl}</Tooltip>
  ) : (
    buttonEl
  );

  if (action.confirm) {
    return (
      <Popconfirm
        key={action.key}
        title={
          <div className="flex items-center gap-2">
            {action.confirm.danger && (
              <ExclamationCircleOutlined className="text-[var(--ss-danger)]" />
            )}
            <span>{action.confirm.title}</span>
          </div>
        }
        description={action.confirm.description}
        okText={action.confirm.okText || "Xác nhận"}
        cancelText={action.confirm.cancelText || "Hủy"}
        okButtonProps={action.confirm.danger ? { danger: true } : undefined}
        onConfirm={action.onClick}
      >
        {wrappedTooltip}
      </Popconfirm>
    );
  }

  return <React.Fragment key={action.key}>{wrappedTooltip}</React.Fragment>;
};

/**
 * Adaptive row actions cell for Admin tables.
 * - Desktop (>= 640px) or <= 2 actions: displays all square action buttons inline.
 * - Mobile (< 640px) with >= 3 actions: pins the primary quick action + a sleek `•••`
 *   overflow menu so the sticky right THAO TÁC column stays compact (~92px) and
 *   every action remains reachable in 1-2 taps without horizontal scrolling.
 */
const ResponsiveRowActions = ({ actions = [], mobileInlineLimit = 2 }) => {
  const isMobile = useIsMobileViewport(640);
  const validActions = actions.filter(Boolean);

  if (validActions.length === 0) return null;

  const shouldCollapseOverflow =
    isMobile && validActions.length > mobileInlineLimit;

  if (!shouldCollapseOverflow) {
    return (
      <div
        className="inline-flex items-center justify-center gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        {validActions.map((action) => renderInlineButton(action))}
      </div>
    );
  }

  const primaryAction = validActions[0];
  const overflowActions = validActions.slice(1);

  const triggerOverflowAction = (action) => {
    if (action.disabled) return;
    if (action.confirm) {
      Modal.confirm({
        title: action.confirm.title,
        icon: <ExclamationCircleOutlined />,
        content: action.confirm.description,
        okText: action.confirm.okText || "Xác nhận",
        cancelText: action.confirm.cancelText || "Hủy",
        okButtonProps: action.confirm.danger ? { danger: true } : undefined,
        centered: true,
        onOk: () => action.onClick?.(),
      });
      return;
    }
    action.onClick?.();
  };

  const menuItems = overflowActions.map((action) => ({
    key: action.key,
    danger: Boolean(action.tone === "danger" || action.confirm?.danger),
    disabled: Boolean(action.disabled),
    icon: (
      <span className="inline-flex items-center justify-center">
        {action.icon}
      </span>
    ),
    label: <span className="font-medium text-[13px]">{action.label}</span>,
    onClick: ({ domEvent }) => {
      domEvent?.stopPropagation?.();
      triggerOverflowAction(action);
    },
  }));

  return (
    <div
      className="inline-flex items-center justify-center gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      {renderInlineButton(primaryAction)}
      <Dropdown
        menu={{ items: menuItems }}
        trigger={["click"]}
        placement="bottomRight"
        getPopupContainer={() => document.body}
      >
        <button
          type="button"
          className="ss-action-btn ss-action-btn--more"
          aria-label="Thêm thao tác"
          title="Thêm thao tác"
        >
          <MoreHorizontal size={15} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </Dropdown>
    </div>
  );
};

export default ResponsiveRowActions;
