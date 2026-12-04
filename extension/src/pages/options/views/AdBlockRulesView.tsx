/**
 * @file src/pages/options/views/AdBlockRulesView.tsx
 * @description 广告拦截规则配置页：展示所有站点已保存的拦截规则，支持编辑拦截效果与删除。
 *   规则统一存放在 chrome.storage.local，修改后下次打开站点页面即生效。
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  readRules,
  writeRules,
  type AdBlockEffect,
  type AdBlockRule,
} from "@/modules/adBlocker/rules-storage";

/** 拦截效果下拉选项 */
const EFFECT_OPTIONS: { value: AdBlockEffect; label: string }[] = [
  { value: "hide", label: "隐藏元素" },
  { value: "image", label: "替换为图片" },
  { value: "gif", label: "替换为 GIF" },
  { value: "text", label: "替换为文字" },
  { value: "html", label: "替换为 HTML" },
];

/** 效果中文名映射 */
const EFFECT_LABEL: Record<AdBlockEffect, string> = {
  hide: "隐藏元素",
  image: "替换为图片",
  gif: "替换为 GIF",
  text: "替换为文字",
  html: "替换为 HTML",
};

/** 规则展示用的定位描述 */
const describeTarget = (rule: AdBlockRule): string =>
  rule.selector || rule.xpath || (rule.id ? `#${rule.id}` : rule.tagName);

/** 需要填写替换内容的效果 */
const needsValue = (effect: AdBlockEffect): boolean => effect !== "hide";

interface RuleGroup {
  hostname: string;
  items: { rule: AdBlockRule; index: number }[];
}

const AdBlockRulesView = () => {
  const [rules, setRules] = useState<AdBlockRule[]>([]);
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [notice, setNotice] = useState("");

  /** 从扩展存储读取全部规则 */
  const loadRules = useCallback(async (): Promise<void> => {
    setStatus("loading");
    try {
      const list = await readRules();
      setRules(list);
      setNotice("");
    } catch (error) {
      console.error("[options] 读取广告拦截规则失败:", error);
      setNotice("规则读取失败，请刷新重试");
    } finally {
      setStatus("ready");
    }
  }, []);

  /** 覆盖写入并同步本地状态 */
  const persist = useCallback(async (next: AdBlockRule[]): Promise<void> => {
    setRules(next);
    try {
      await writeRules(next);
      setNotice("规则已保存，刷新目标站点页面后生效");
    } catch (error) {
      console.error("[options] 保存广告拦截规则失败:", error);
      setNotice("规则保存失败，请重试");
    }
  }, []);

  /** 修改单条规则字段 */
  const updateRule = useCallback(
    async (index: number, patch: Partial<AdBlockRule>): Promise<void> => {
      const next = rules.map((rule, current) =>
        current === index ? { ...rule, ...patch } : rule,
      );
      await persist(next);
    },
    [persist, rules],
  );

  /** 删除单条规则 */
  const removeRule = useCallback(
    async (index: number): Promise<void> => {
      await persist(rules.filter((_, current) => current !== index));
    },
    [persist, rules],
  );

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  /** 按站点分组，保持规则原有顺序 */
  const groups = useMemo<RuleGroup[]>(() => {
    const map = new Map<string, RuleGroup>();
    rules.forEach((rule, index) => {
      const hostname = rule.hostname || "未知站点";
      const group = map.get(hostname) ?? { hostname, items: [] };
      group.items.push({ rule, index });
      map.set(hostname, group);
    });
    return Array.from(map.values()).sort((a, b) =>
      a.hostname.localeCompare(b.hostname),
    );
  }, [rules]);

  return (
    <section className="options-view adblock-rules-view">
      <header className="adblock-rules__toolbar">
        <p className="adblock-rules__meta">
          共 {rules.length} 条规则 / 覆盖 {groups.length} 个站点
        </p>
        <button
          type="button"
          className="adblock-rules__refresh"
          disabled={status === "loading"}
          onClick={() => void loadRules()}
        >
          刷新
        </button>
      </header>

      <p className="adblock-rules__notice" role="status">
        {notice}
      </p>

      {status === "loading" ? (
        <p className="adblock-rules__empty">正在加载规则…</p>
      ) : groups.length === 0 ? (
        <div className="adblock-rules__empty">
          <strong>暂无拦截规则</strong>
          <span>在目标页面右键选择「广告拦截（点选页面元素）」即可添加规则。</span>
        </div>
      ) : (
        <div className="adblock-rules__list">
          {groups.map((group) => (
            <section className="adblock-rules__group" key={group.hostname}>
              <header className="adblock-rules__group-head">
                <h3>{group.hostname}</h3>
                <span>{group.items.length} 条</span>
              </header>

              {group.items.map(({ rule, index }) => {
                const effect = (rule.effect || "hide") as AdBlockEffect;
                return (
                  <article
                    className="adblock-rules__item"
                    key={`${rule.hostname}-${rule.createdAt}-${index}`}
                  >
                    <div className="adblock-rules__item-head">
                      <code>{describeTarget(rule)}</code>
                      <span className="adblock-rules__tag">
                        {EFFECT_LABEL[effect]}
                      </span>
                      <button
                        type="button"
                        className="adblock-rules__remove"
                        onClick={() => void removeRule(index)}
                      >
                        删除
                      </button>
                    </div>

                    <div className="adblock-rules__fields">
                      <label>
                        <span>选择器</span>
                        <input
                          value={rule.selector ?? ""}
                          placeholder="例如 #banner-ad"
                          onChange={(event) =>
                            void updateRule(index, {
                              selector: event.currentTarget.value || undefined,
                            })
                          }
                        />
                      </label>

                      <label>
                        <span>拦截效果</span>
                        <select
                          value={effect}
                          onChange={(event) =>
                            void updateRule(index, {
                              effect: event.currentTarget
                                .value as AdBlockEffect,
                            })
                          }
                        >
                          {EFFECT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      {needsValue(effect) && (
                        <label>
                          <span>
                            {effect === "image" || effect === "gif"
                              ? "图片地址"
                              : effect === "text"
                                ? "替换文字"
                                : "HTML 片段"}
                          </span>
                          <input
                            value={rule.value ?? ""}
                            placeholder={
                              effect === "text"
                                ? "广告已拦截"
                                : "https://... 或 <span>广告已拦截</span>"
                            }
                            onChange={(event) =>
                              void updateRule(index, {
                                value: event.currentTarget.value,
                              })
                            }
                          />
                        </label>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </section>
  );
};

export default AdBlockRulesView;
