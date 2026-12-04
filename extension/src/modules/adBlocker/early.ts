/**
 * document_start 阶段运行的轻量广告规则应用器。
 * 这里只做规则匹配和替换，不创建选择器 UI，避免首屏出现广告闪帧。
 * 规则统一从扩展存储读取（见 rules-storage.ts），并缓存到内存供 MutationObserver 复用。
 */

import {
  matchesHostname,
  readRules,
  type AdBlockRule,
} from "./rules-storage";

export { AD_BLOCK_STORAGE_KEY } from "./rules-storage";

/** 当前站点规则缓存，避免每次 DOM 变更都读取扩展存储 */
let siteRules: AdBlockRule[] = [];

/** 读取当前站点适用的规则 */
export const readEarlyRules = async (): Promise<AdBlockRule[]> => {
  const hostname = window.location.hostname;
  siteRules = (await readRules()).filter((rule) =>
    matchesHostname(rule, hostname),
  );
  return siteRules;
};

export const resolveRuleElement = (rule: AdBlockRule): HTMLElement | null => {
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

const sanitizeHtml = (value: string): string => {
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

export const applyEarlyRule = (
  element: HTMLElement,
  rule: AdBlockRule,
): void => {
  if (
    element === document.body ||
    element === document.documentElement ||
    element.dataset.kriaAdBlockedEffect ===
      `${rule.effect || "hide"}:${rule.value || ""}`
  ) {
    return;
  }
  const effect = rule.effect || "hide";
  element.setAttribute("data-kria-ad-blocked", "true");
  if (effect === "hide") {
    element.style.setProperty("display", "none", "important");
    element.dataset.kriaAdBlockedEffect = "hide:";
    return;
  }

  const value = rule.value || "";
  element.dataset.kriaAdBlockedEffect = `${effect}:${value}`;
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
  } else if (effect === "html") {
    element.innerHTML = sanitizeHtml(value || "<span>广告已拦截</span>");
  } else if (/^(?:https?:\/\/|data:image\/|blob:)/i.test(value)) {
    const image = document.createElement("img");
    image.src = value;
    image.alt = "广告替换内容";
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

/** 用缓存中的规则重新扫描页面 */
export const applyEarlyRules = (): void => {
  siteRules.forEach((rule) => {
    const element = resolveRuleElement(rule);
    if (element) applyEarlyRule(element, rule);
  });
};

let earlyObserver: MutationObserver | null = null;

export const installEarlyAdBlocker = async (): Promise<void> => {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  await readEarlyRules();

  const start = (): void => {
    applyEarlyRules();
    if (!earlyObserver && document.documentElement) {
      earlyObserver = new MutationObserver(() => applyEarlyRules());
      earlyObserver.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
    }
  };
  if (document.documentElement) start();
  else document.addEventListener("readystatechange", start, { once: true });
};

export const stopEarlyAdBlocker = (): void => {
  earlyObserver?.disconnect();
  earlyObserver = null;
  siteRules = [];
};
