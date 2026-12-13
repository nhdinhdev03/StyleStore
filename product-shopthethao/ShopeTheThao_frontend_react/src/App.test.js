import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  normalizeRoleName,
  getHighestRole,
  isAdminRole,
  isAdminOrStaff,
} from "utils/roleManager";
import { Button, Badge, StatusBadge, EmptyState } from "components/ui";
import ProductImage, { resolveProductImage } from "components/ui/ProductImage";

describe("Role Manager security utilities", () => {
  test("normalizes ROLE_ prefixes and ranks highest role correctly", () => {
    expect(normalizeRoleName("ROLE_ADMIN")).toBe("ADMIN");
    expect(normalizeRoleName({ authority: "ROLE_STAFF" })).toBe("STAFF");
    expect(getHighestRole(["USER", "ROLE_ADMIN"])).toBe("ADMIN");
    expect(getHighestRole(["USER"])).toBe("USER");
    expect(isAdminRole(["ROLE_STAFF"])).toBe(true);
    expect(isAdminOrStaff(["USER"])).toBe(false);
  });
});

describe("Design System UI primitives", () => {
  test("Button renders label, handles click, and disables when loading", () => {
    const onClick = jest.fn();
    const { rerender } = render(<Button onClick={onClick}>Thêm vào giỏ</Button>);
    fireEvent.click(screen.getByRole("button", { name: /thêm vào giỏ/i }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button loading onClick={onClick}>
        Đang xử lý
      </Button>
    );
    expect(screen.getByRole("button")).toBeDisabled();
  });

  test("StatusBadge renders localized Vietnamese order statuses", () => {
    render(
      <div>
        <StatusBadge status="PENDING" />
        <StatusBadge status="DELIVERED" />
        <Badge tone="accent">-20%</Badge>
      </div>
    );
    expect(screen.getByText(/Chờ xác nhận/i)).toBeInTheDocument();
    expect(screen.getByText(/Đã giao/i)).toBeInTheDocument();
    expect(screen.getByText("-20%")).toBeInTheDocument();
  });

  test("EmptyState renders title and description cleanly", () => {
    render(
      <EmptyState
        title="Giỏ hàng đang trống"
        description="Khám phá danh mục sản phẩm thể thao."
      />
    );
    expect(screen.getByText("Giỏ hàng đang trống")).toBeInTheDocument();
  });

  test("ProductImage rejects dead external CDN URLs and uses safe SVG placeholder", () => {
    const blocked = resolveProductImage("https://static.nike.com/broken.jpg");
    expect(blocked).toMatch(/^data:image\/svg\+xml/);

    render(<ProductImage src="https://assets.adidas.com/dead.png" alt="Giày thể thao" />);
    const img = screen.getByAltText("Giày thể thao");
    expect(img).toHaveAttribute("src", expect.stringMatching(/^data:image\/svg\+xml/));
  });
});
