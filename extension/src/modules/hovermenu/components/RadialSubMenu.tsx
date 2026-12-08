/**
 * RadialSubMenu - 扇形二级菜单（React 版）
 *
 * @deprecated 已被 HoverMenu 的「双层罗盘菜单」取代（一级内环 + 二级外环）。
 * 本组件不再被 SidebarApp 引用，文件与其单测暂时保留，便于回滚。
 *
 * 替代原 SimpleCarousel（全屏遮罩 + 巨型卡片轮播）。
 * 以被点击的 dock 图标为圆点，向左沿弧线展开圆形图标：
 * - 无全屏遮罩，点击面板外 / Esc 关闭
 * - 悬停或聚焦时在扇形左侧显示预览卡（标签 + details）
 * - 键盘可完整操作（方向键 / Home / End / Enter / Esc）
 * - 打开时滑出 + 交错淡入，遵循 prefers-reduced-motion
 *
 * @author Zero
 * @version v1.0.0
 * @license MIT
 */
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { TeamOutlined } from "@ant-design/icons";
import type { Tool } from "@/types";

/** RadialSubMenu Props */
export interface RadialSubMenuProps {
  /** 是否可见 */
  visible: boolean;
  /** 子项列表 */
  items: Tool[];
  /** 触发菜单的 dock 图标元素（用于定位与关闭后还焦点） */
  anchorEl: HTMLElement | null;
  /** 无障碍标签，通常是父项名称 */
  label?: string;
  /** 请求关闭 */
  onClose: () => void;
  /** 子项点击回调（未提供 tool.onClick 时使用） */
  onSelect?: (tool: Tool) => void;
}

/** 单弧最多展开的子项数 */
const MAX_ITEMS = 8;
/** 扇形展开半径 */
const RADIUS = 120;
/** 视口较矮时的半径 */
const RADIUS_COMPACT = 100;
/** 扇形总张角（度），以水平向左为轴左右均分 */
const ARC_DEG = 76;
/** 视口安全内边距 */
const VIEWPORT_PADDING = 16;
/** 图标直径（与 SCSS 中的 --item-size 保持一致） */
const ITEM_SIZE = 44;
/** 开/关动画时长（ms），与 SCSS 中 transition 保持一致 */
const ANIM_MS = 220;

/** 扇形几何信息 */
interface Geometry {
  /** 圆心 x（dock 图标左缘） */
  x: number;
  /** 圆心 y（夹紧视口后） */
  y: number;
  /** 展开半径 */
  radius: number;
}

/** 根据触发元素计算圆心与半径，并在垂直方向夹紧视口 */
const computeGeometry = (anchor: HTMLElement): Geometry => {
  const rect = anchor.getBoundingClientRect();
  const baseRadius = window.innerHeight < 520 ? RADIUS_COMPACT : RADIUS;
  const x = rect.left - 8;
  // 左侧空间不足时收窄半径，而不是直接关闭，窄视口下依然可用
  const maxRadius = Math.max(x - VIEWPORT_PADDING, 56);
  const radius = Math.min(baseRadius, maxRadius);
  const rawY = rect.top + rect.height / 2;
  // 弧线两端的最大垂直偏移
  const halfSpread = Math.sin(((ARC_DEG / 2) * Math.PI) / 180) * radius;
  const minY = VIEWPORT_PADDING + halfSpread + ITEM_SIZE / 2;
  const maxY =
    window.innerHeight - VIEWPORT_PADDING - halfSpread - ITEM_SIZE / 2;
  const y = Math.min(Math.max(rawY, minY), Math.max(minY, maxY));
  return { x, y, radius };
};

/** 按数量生成角度（度）：单项 0°，多项在 ±ARC/2 内均分 */
const buildAngles = (count: number): number[] => {
  if (count <= 1) return [0];
  const step = ARC_DEG / (count - 1);
  return Array.from({ length: count }, (_, i) => -ARC_DEG / 2 + i * step);
};

/** 渲染子项图标：支持组件 / 元素 / 字符串标识，兜底使用 dock 同款图标 */
const renderIcon = (tool: Tool): React.ReactNode => {
  const icon = tool.icon;
  if (React.isValidElement(icon)) return icon;
  if (typeof icon === "function" || typeof icon === "object") {
    const Icon = icon as React.ComponentType;
    return <Icon />;
  }
  return <TeamOutlined />;
};

const RadialSubMenu: React.FC<RadialSubMenuProps> = ({
  visible,
  items,
  anchorEl,
  label,
  onClose,
  onSelect,
}) => {
  /** 是否保留在 DOM 中（关闭动画结束后才移除） */
  const [rendered, setRendered] = useState(visible);
  /** 是否处于展开态（控制滑出与淡入） */
  const [open, setOpen] = useState(false);
  /** 当前键盘/悬停聚焦的索引 */
  const [activeIndex, setActiveIndex] = useState(0);
  /** 扇形几何 */
  const [geometry, setGeometry] = useState<Geometry | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const closeTimer = useRef<number | null>(null);

  /** 超出上限时截断，并记录被折叠的数量 */
  const visibleItems = useMemo(() => items.slice(0, MAX_ITEMS), [items]);
  const hiddenCount = Math.max(items.length - visibleItems.length, 0);
  const angles = useMemo(
    () => buildAngles(visibleItems.length),
    [visibleItems.length],
  );

  /** 关闭：先播放反向动画，动画结束后再通知外部卸载 */
  const beginClose = useCallback(
    (returnFocus = true) => {
      if (closeTimer.current !== null) return;
      setOpen(false);
      // 归还焦点，避免焦点丢在即将卸载的节点上
      if (returnFocus) anchorEl?.focus?.();
      closeTimer.current = window.setTimeout(() => {
        closeTimer.current = null;
        onClose();
      }, ANIM_MS);
    },
    [anchorEl, onClose],
  );

  // 可见性变化：开 → 挂载后下一帧进入展开态；关 → 动画后移除
  useEffect(() => {
    if (visible) {
      // 重新打开时取消未完成的关闭动画，避免它把新菜单关掉
      if (closeTimer.current !== null) {
        window.clearTimeout(closeTimer.current);
        closeTimer.current = null;
      }
      setRendered(true);
      setActiveIndex(0);
      const raf = requestAnimationFrame(() => setOpen(true));
      return () => cancelAnimationFrame(raf);
    }

    setOpen(false);
    const timer = window.setTimeout(() => setRendered(false), ANIM_MS);
    return () => window.clearTimeout(timer);
  }, [visible]);

  // 卸载时清理关闭定时器
  useEffect(
    () => () => {
      if (closeTimer.current !== null) {
        window.clearTimeout(closeTimer.current);
        closeTimer.current = null;
      }
    },
    [],
  );

  // 计算几何：打开时、窗口尺寸变化时重算（内部已做视口夹紧）
  useEffect(() => {
    if (!visible || !anchorEl) return;

    const update = () => setGeometry(computeGeometry(anchorEl));

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [visible, anchorEl]);

  // 打开后聚焦第一项，保证键盘可直接操作
  useEffect(() => {
    if (open) itemRefs.current[0]?.focus();
  }, [open]);

  // 点击菜单外关闭：监听触发元素所在根节点（ShadowRoot 优先）
  useEffect(() => {
    if (!visible) return;
    const root =
      (anchorEl?.getRootNode?.() as Document | ShadowRoot | undefined) ??
      document;

    const handlePointerDown = (event: Event) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      beginClose();
    };

    root.addEventListener("pointerdown", handlePointerDown as EventListener);
    return () =>
      root.removeEventListener(
        "pointerdown",
        handlePointerDown as EventListener,
      );
  }, [visible, anchorEl, beginClose]);

  // Esc 兜底：焦点不在菜单内时也能关闭
  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") beginClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visible, beginClose]);

  /** 执行某个子项：优先 tool.onClick，否则走外部 onSelect */
  const runItem = useCallback(
    (tool: Tool) => {
      if (typeof tool.onClick === "function") {
        tool.onClick();
      } else {
        onSelect?.(tool);
      }
      beginClose();
    },
    [onSelect, beginClose],
  );

  /** 移动焦点：循环切换，并同步预览索引 */
  const moveActive = useCallback(
    (delta: number) => {
      const count = visibleItems.length;
      if (count === 0) return;
      const next = (activeIndex + delta + count) % count;
      setActiveIndex(next);
      itemRefs.current[next]?.focus();
    },
    [activeIndex, visibleItems.length],
  );

  /** 容器键盘事件：方向键 / Home / End / Enter / Space / Esc */
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      switch (event.key) {
        case "Escape":
          event.preventDefault();
          event.stopPropagation();
          beginClose();
          break;
        case "ArrowUp":
        case "ArrowLeft":
          event.preventDefault();
          moveActive(-1);
          break;
        case "ArrowDown":
        case "ArrowRight":
          event.preventDefault();
          moveActive(1);
          break;
        case "Home":
          event.preventDefault();
          setActiveIndex(0);
          itemRefs.current[0]?.focus();
          break;
        case "End": {
          event.preventDefault();
          const last = visibleItems.length - 1;
          setActiveIndex(last);
          itemRefs.current[last]?.focus();
          break;
        }
        case "Enter":
        case " ": {
          const tool = visibleItems[activeIndex];
          if (tool) {
            event.preventDefault();
            runItem(tool);
          }
          break;
        }
        default:
          break;
      }
    },
    [activeIndex, beginClose, moveActive, runItem, visibleItems],
  );

  if (!rendered) return null;

  const activeItem = visibleItems[activeIndex];
  const activeAngle = angles[activeIndex] ?? 0;
  // 预览卡垂直位置：跟随当前项的弧线位置
  const previewY = geometry
    ? geometry.y - Math.sin((activeAngle * Math.PI) / 180) * geometry.radius
    : 0;

  return (
    <div
      ref={menuRef}
      className={`radial-sub-menu ${open ? "is-open" : ""}`}
      role="menu"
      aria-label={label ? `${label} 子菜单` : "子菜单"}
      onKeyDown={handleKeyDown}
      style={
        geometry
          ? ({
              "--radial-x": `${geometry.x}px`,
              "--radial-y": `${geometry.y}px`,
              "--radial-radius": `${geometry.radius}px`,
            } as React.CSSProperties)
          : undefined
      }
    >
      {visibleItems.map((tool, index) => {
        const isActive = index === activeIndex;
        const angle = angles[index];
        return (
          <button
            key={tool.id}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            type="button"
            role="menuitem"
            aria-label={tool.label}
            tabIndex={isActive ? 0 : -1}
            className={`radial-sub-menu-item ${isActive ? "is-active" : ""}`}
            style={
              {
                "--item-angle": `${angle}deg`,
                "--c": tool.color || "#409eff",
                "--item-index": index,
              } as React.CSSProperties
            }
            onMouseEnter={() => setActiveIndex(index)}
            onFocus={() => setActiveIndex(index)}
            onClick={() => runItem(tool)}
          >
            <span className="radial-sub-menu-icon">{renderIcon(tool)}</span>
          </button>
        );
      })}

      {/* 悬停/聚焦预览：标签 + 说明 */}
      {open && activeItem && (
        <div
          className="radial-sub-menu-preview"
          style={{ top: `${previewY}px` }}
          aria-live="polite"
        >
          <strong className="radial-sub-menu-preview-label">
            {activeItem.label}
          </strong>
          {activeItem.details && (
            <p className="radial-sub-menu-preview-details">
              {activeItem.details}
            </p>
          )}
        </div>
      )}

      {/* 超出上限时的提示 */}
      {hiddenCount > 0 && (
        <div className="radial-sub-menu-more">还有 {hiddenCount} 项未展开</div>
      )}
    </div>
  );
};

export default RadialSubMenu;
