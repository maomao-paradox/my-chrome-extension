/**
 * @file test/react-adblock-rules.spec.ts
 * @description 广告拦截规则存储层单测：
 *   - 规则去重与域名匹配
 *   - chrome.storage.local 读写
 *   - 旧版本宿主 localStorage 规则迁移
 *   - 规则应用（隐藏 / 文本替换）
 */
import { beforeEach, describe, expect, it } from "vitest";
import {
  AD_BLOCK_STORAGE_KEY,
  dedupeRules,
  matchesHostname,
  readRules,
  writeRules,
  type AdBlockRule,
} from "@/modules/adBlocker/rules-storage";
import { applyEarlyRule, resolveRuleElement } from "@/modules/adBlocker/early";

/** 构造一条测试规则 */
const makeRule = (overrides: Partial<AdBlockRule> = {}): AdBlockRule => ({
  selector: "#ad-slot",
  xpath: "",
  tagName: "div",
  hostname: "example.com",
  createdAt: "2026-01-01T00:00:00.000Z",
  effect: "hide",
  ...overrides,
});

describe("ad-block rules storage", () => {
  beforeEach(async () => {
    localStorage.clear();
    await chrome.storage.local.remove(AD_BLOCK_STORAGE_KEY);
  });

  it("同一站点同一选择器的规则只保留最后一条", () => {
    const deduped = dedupeRules([
      makeRule({ value: "old" }),
      makeRule({ value: "new" }),
    ]);

    expect(deduped).toHaveLength(1);
    expect(deduped[0].value).toBe("new");
  });

  it("不同站点的相同选择器不会被误去重", () => {
    const deduped = dedupeRules([
      makeRule({ hostname: "a.com" }),
      makeRule({ hostname: "b.com" }),
    ]);

    expect(deduped).toHaveLength(2);
  });

  it("域名匹配忽略大小写", () => {
    expect(matchesHostname(makeRule({ hostname: "Example.COM" }), "example.com")).toBe(true);
    expect(matchesHostname(makeRule({ hostname: "example.com" }), "other.com")).toBe(false);
  });

  it("规则可以写入扩展存储并读回", async () => {
    await writeRules([makeRule({ hostname: "a.com" }), makeRule({ hostname: "b.com" })]);

    const rules = await readRules();
    expect(rules.map((rule) => rule.hostname).sort()).toEqual(["a.com", "b.com"]);
  });

  it("旧版本宿主 localStorage 规则会迁移到扩展存储并清理原键", async () => {
    localStorage.setItem(
      AD_BLOCK_STORAGE_KEY,
      JSON.stringify([makeRule({ hostname: "", value: "legacy" })]),
    );

    const rules = await readRules();

    expect(rules).toHaveLength(1);
    // 旧规则缺少域名时使用当前页面域名兜底
    expect(rules[0].hostname).toBe(window.location.hostname);
    expect(localStorage.getItem(AD_BLOCK_STORAGE_KEY)).toBeNull();
  });

  it("非法规则会被过滤掉", async () => {
    await writeRules([makeRule(), {} as AdBlockRule]);

    const rules = await readRules();
    expect(rules).toHaveLength(1);
  });
});

describe("ad-block rule applying", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("hide 效果会隐藏目标元素", () => {
    document.body.innerHTML = '<div id="ad-slot">广告</div>';
    const element = resolveRuleElement(makeRule({ selector: "#ad-slot" }))!;

    applyEarlyRule(element, makeRule({ selector: "#ad-slot" }));

    expect(element.style.display).toBe("none");
    expect(element.getAttribute("data-kria-ad-blocked")).toBe("true");
  });

  it("text 效果会用指定文字替换元素内容", () => {
    document.body.innerHTML = '<div id="ad-slot">广告</div>';
    const element = resolveRuleElement(makeRule({ selector: "#ad-slot" }))!;

    applyEarlyRule(
      element,
      makeRule({ selector: "#ad-slot", effect: "text", value: "广告已拦截" }),
    );

    expect(element.textContent).toBe("广告已拦截");
    expect(element.style.display).toBe("block");
  });
});
