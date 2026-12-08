/**
 * RadialSubMenu 单元测试
 *
 * 覆盖：渲染项数与语义、点击触发、键盘导航（方向键 / Home / End / Enter）、
 *       Esc 关闭并归还焦点、点击外部关闭、8 项截断、预览卡显示标签与 details。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, fireEvent, cleanup, act } from "@testing-library/react";
import type { Tool } from "@/types";
import RadialSubMenu from "@/modules/hovermenu/components/RadialSubMenu";

/** 关闭动画时长（与组件内 ANIM_MS 保持一致） */
const ANIM_MS = 220;

/** 构造带定位信息的触发元素 */
const makeAnchor = (): HTMLElement => {
  const anchor = document.createElement("li");
  document.body.appendChild(anchor);
  // jsdom 默认 rect 全为 0，这里给定可用位置
  vi.spyOn(anchor, "getBoundingClientRect").mockReturnValue({
    left: 800,
    top: 300,
    right: 840,
    bottom: 340,
    width: 40,
    height: 40,
    x: 800,
    y: 300,
    toJSON: () => ({}),
  } as DOMRect);
  return anchor;
};

const makeItems = (count = 3): Tool[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `sub-${i}`,
    label: `子项${i}`,
    color: "#409eff",
    details: i === 0 ? "这是第一项的说明" : undefined,
  }));

/** 渲染已展开的菜单 */
const renderOpen = (items: Tool[], extra: Record<string, unknown> = {}) => {
  const anchorEl = makeAnchor();
  const onClose = vi.fn();
  const onSelect = vi.fn();
  const utils = render(
    React.createElement(RadialSubMenu, {
      visible: true,
      items,
      anchorEl,
      label: "父项",
      onClose,
      onSelect,
      ...extra,
    }),
  );
  return { ...utils, anchorEl, onClose, onSelect };
};

beforeEach(() => {
  // 组件用 requestAnimationFrame 进入展开态，用 setTimeout 处理关闭动画，
  // 两者都接管，测试才能确定性地推进动画
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"],
  });
});

/** 推进一帧，让组件从「挂载」进入「展开」态 */
const flushOpen = () => {
  act(() => {
    vi.advanceTimersByTime(20);
  });
};

/** 推进关闭动画时长，触发 onClose */
const flushClose = () => {
  act(() => {
    vi.advanceTimersByTime(ANIM_MS);
  });
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("RadialSubMenu", () => {
  it("渲染 role=menu，子项数为 items 数量且语义正确", () => {
    const { container } = renderOpen(makeItems(3));
    const menu = container.querySelector(".radial-sub-menu");
    expect(menu).not.toBeNull();
    expect(menu?.getAttribute("role")).toBe("menu");
    expect(menu?.getAttribute("aria-label")).toBe("父项 子菜单");

    const items = container.querySelectorAll(".radial-sub-menu-item");
    expect(items.length).toBe(3);
    items.forEach((item) =>
      expect(item.getAttribute("role")).toBe("menuitem"),
    );
  });

  it("超过 8 项时只展开 8 项并提示剩余数量", () => {
    const { container } = renderOpen(makeItems(10));
    expect(container.querySelectorAll(".radial-sub-menu-item").length).toBe(8);
    expect(container.querySelector(".radial-sub-menu-more")?.textContent).toBe(
      "还有 2 项未展开",
    );
  });

  it("点击子项优先执行 tool.onClick，并关闭菜单", async () => {
    const onClick = vi.fn();
    const items: Tool[] = [
      { id: "with-click", label: "自带点击", color: "#f00", onClick },
    ];
    const { container, onSelect, onClose } = renderOpen(items);

    fireEvent.click(
      container.querySelector(".radial-sub-menu-item") as HTMLElement,
    );

    expect(onClick).toHaveBeenCalledOnce();
    expect(onSelect).not.toHaveBeenCalled();

    // 关闭动画结束后才通知外部
    flushClose();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("没有 tool.onClick 时走 onSelect", () => {
    const items = makeItems(2);
    const { container, onSelect } = renderOpen(items);

    fireEvent.click(
      container.querySelectorAll(".radial-sub-menu-item")[1] as HTMLElement,
    );

    expect(onSelect).toHaveBeenCalledWith(items[1]);
  });

  it("方向键循环移动焦点，Enter 触发当前项", () => {
    const items = makeItems(3);
    const { container, onSelect } = renderOpen(items);
    flushOpen();
    const menu = container.querySelector(".radial-sub-menu") as HTMLElement;
    const buttons = container.querySelectorAll(
      ".radial-sub-menu-item",
    ) as NodeListOf<HTMLElement>;

    // 打开后聚焦首项
    expect(document.activeElement).toBe(buttons[0]);

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(buttons[1]);

    // 从末项再往下应回到首项
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(buttons[0]);

    fireEvent.keyDown(menu, { key: "End" });
    expect(document.activeElement).toBe(buttons[2]);

    fireEvent.keyDown(menu, { key: "Home" });
    expect(document.activeElement).toBe(buttons[0]);

    fireEvent.keyDown(menu, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(items[0]);
  });

  it("Esc 关闭并把焦点还给触发元素", () => {
    const { container, anchorEl, onClose } = renderOpen(makeItems(2));
    flushOpen();
    const focusSpy = vi.spyOn(anchorEl, "focus");

    fireEvent.keyDown(
      container.querySelector(".radial-sub-menu") as HTMLElement,
      { key: "Escape" },
    );
    expect(focusSpy).toHaveBeenCalled();

    flushClose();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("点击菜单外部关闭，点击菜单内部不关闭", () => {
    const { container, onClose } = renderOpen(makeItems(2));
    flushOpen();

    // 内部点击不关闭
    fireEvent.pointerDown(
      container.querySelector(".radial-sub-menu-item") as HTMLElement,
    );
    flushClose();
    expect(onClose).not.toHaveBeenCalled();

    // 外部点击关闭
    fireEvent.pointerDown(document.body);
    flushClose();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("悬停切换预览内容：有 details 显示说明，无 details 只显示标签", () => {
    const items = makeItems(2);
    const { container } = renderOpen(items);
    flushOpen();

    // 打开时聚焦首项 → 预览显示标签 + 说明
    const preview = () => container.querySelector(".radial-sub-menu-preview");
    expect(preview()?.textContent).toContain("子项0");
    expect(preview()?.textContent).toContain("这是第一项的说明");

    fireEvent.mouseEnter(
      container.querySelectorAll(".radial-sub-menu-item")[1] as HTMLElement,
    );
    expect(preview()?.textContent).toContain("子项1");
    expect(container.querySelector(".radial-sub-menu-preview-details")).toBeNull();
  });
});
