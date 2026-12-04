import { getCSSSelector } from "@/document-api";
import {
  matchesHostname,
  readRules,
  writeRules,
  type AdBlockEffect,
  type AdBlockRule,
} from "./rules-storage";

export type { AdBlockEffect, AdBlockRule } from "./rules-storage";

export const getRules = (): Promise<AdBlockRule[]> => readRules();

export const saveRules = (rules: AdBlockRule[]): Promise<void> =>
  writeRules(rules);

/**
 * 当前站点已生效的规则缓存。
 * MutationObserver 回调触发频率很高，这里只读缓存，避免每次变更都访问扩展存储。
 */
let siteRules: AdBlockRule[] = [];

/** 从扩展存储加载当前站点的规则到缓存 */
export const loadSiteRules = async (): Promise<AdBlockRule[]> => {
  const hostname = window.location.hostname;
  siteRules = (await readRules()).filter((rule) =>
    matchesHostname(rule, hostname),
  );
  return siteRules;
};

const safeHtml = (value: string): string => {
  const template = document.createElement("template");
  template.innerHTML = value;
  template.content
    .querySelectorAll("script,iframe,object,embed,link,style")
    .forEach((node) => node.remove());
  template.content.querySelectorAll("*").forEach((node) => {
    Array.from(node.attributes).forEach((attribute) => {
      if (
        /^on/i.test(attribute.name) ||
        (["href", "src", "srcdoc"].includes(attribute.name) &&
          /^javascript:/i.test(attribute.value))
      ) {
        node.removeAttribute(attribute.name);
      }
    });
  });
  return template.innerHTML;
};

export const applyRule = (element: HTMLElement, rule: AdBlockRule): void => {
  const effect = rule.effect || "hide";
  if (element === document.body || element === document.documentElement) return;
  element.setAttribute("data-kria-ad-blocked", "true");
  if (effect === "hide") {
    element.style.setProperty("display", "none", "important");
    return;
  }

  const value = rule.value || "";
  const appliedSignature = `${effect}:${value}`;
  if (element.dataset.kriaAdEffect === appliedSignature) return;
  element.dataset.kriaAdEffect = appliedSignature;
  element.style.setProperty("display", "block", "important");
  element.style.setProperty("pointer-events", "none", "important");
  element.replaceChildren();
  if (effect === "text") {
    const text = document.createElement("span");
    text.textContent = value || "广告已拦截";
    Object.assign(text.style, {
      display: "block",
      padding: "12px",
      textAlign: "center",
    });
    element.appendChild(text);
    return;
  }
  if (effect === "html") {
    element.innerHTML = safeHtml(value || "<span>广告已拦截</span>");
    return;
  }
  if (/^(?:https?:\/\/|data:image\/|blob:)/i.test(value)) {
    const image = document.createElement("img");
    image.src = value;
    image.alt = "广告替换内容";
    image.loading = "lazy";
    Object.assign(image.style, {
      display: "block",
      width: "100%",
      height: "auto",
      objectFit: "contain",
    });
    element.appendChild(image);
  } else {
    element.textContent = effect === "gif" ? "GIF 地址无效" : "图片地址无效";
  }
};

const xpathLiteral = (value: string): string => {
  if (!value.includes('"')) return `"${value}"`;
  if (!value.includes("'")) return `'${value}'`;
  const parts = value.split('"');
  return `concat(${parts.map((part, index) => `${index ? `,'"',` : ""}"${part}"`).join("")})`;
};

export const xpathFor = (element: Element): string => {
  if (element.id) {
    return `//*[@id=${xpathLiteral(element.id)}]`;
  }
  const parts: string[] = [];
  let current: Element | null = element;
  while (current && current.nodeType === Node.ELEMENT_NODE) {
    let index = 1;
    let sibling = current.previousElementSibling;
    while (sibling) {
      if (sibling.tagName === current.tagName) index += 1;
      sibling = sibling.previousElementSibling;
    }
    parts.unshift(`${current.tagName.toLowerCase()}[${index}]`);
    current = current.parentElement;
  }
  return `/${parts.join("/")}`;
};

export const createRule = (
  element: HTMLElement,
  effect: AdBlockEffect,
  value = "",
): AdBlockRule => ({
  selector: getCSSSelector(element),
  xpath: xpathFor(element),
  id: element.id || undefined,
  tagName: element.tagName.toLowerCase(),
  className:
    typeof element.className === "string" && element.className
      ? element.className
      : undefined,
  hostname: location.hostname,
  createdAt: new Date().toISOString(),
  effect,
  value: value || undefined,
});

/** 判断两条规则是否指向同一站点上的同一元素 */
const isSameTarget = (rule: AdBlockRule, target: AdBlockRule): boolean => {
  if (!matchesHostname(rule, target.hostname)) return false;
  if (target.id && rule.id === target.id) return true;
  if (target.selector && rule.selector === target.selector) return true;
  if (target.xpath && rule.xpath === target.xpath) return true;
  return false;
};

/** 拦截元素：保存规则到扩展存储，并立即应用到页面 */
export const blockElement = async (
  element: HTMLElement,
  effect: AdBlockEffect = "hide",
  value = "",
): Promise<AdBlockRule> => {
  const rule = createRule(element, effect, value);
  const rules = (await readRules()).filter((item) => !isSameTarget(item, rule));
  await writeRules([...rules, rule]);
  // 同步更新当前页面缓存，避免等待下一页加载
  siteRules = [
    ...siteRules.filter((item) => !isSameTarget(item, rule)),
    rule,
  ];
  applyRule(element, rule);
  return rule;
};

export const resolveRuleElement = (
  rule: AdBlockRule,
): HTMLElement | null => {
  if (rule.id) {
    const byId = document.getElementById(rule.id);
    if (byId) return byId;
  }
  if (rule.selector) {
    const bySelector = document.querySelector<HTMLElement>(rule.selector);
    if (bySelector) return bySelector;
  }
  if (rule.xpath) {
    const byXPath = document.evaluate(
      rule.xpath,
      document,
      null,
      XPathResult.FIRST_ORDERED_NODE_TYPE,
      null,
    ).singleNodeValue as HTMLElement | null;
    if (byXPath) return byXPath;
  }
  return null;
};

/** 用缓存中的当前站点规则重新扫描页面 */
export const applyRules = (): void => {
  siteRules.forEach((rule) => {
    const element = resolveRuleElement(rule);
    if (element) applyRule(element, rule);
  });
};
