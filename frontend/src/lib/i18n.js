import { createContext, useContext } from "react";

// VN/EN switch of the main page and the guide (Admin always stays Vietnamese). Every text is
// written as t("Vietnamese", "English"): both versions ship in the bundle, nothing is
// translated at runtime. Texts made by the server follow the `lang` sent with each request.

const KEY = "ca-lang";
export const LANGS = ["vi", "en"];

export function savedLang() {
  try { return localStorage.getItem(KEY) === "en" ? "en" : "vi"; } catch { return "vi"; }
}
export function saveLang(lang) {
  try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
}

export const LangContext = createContext("vi");
export const useLang = () => useContext(LangContext);

/** `const t = useT(); t("Xin chào", "Hello")` */
export function useT() {
  const lang = useLang();
  return (vi, en) => (lang === "en" ? en : vi);
}

/** Locale for numbers and dates. */
export const localeOf = lang => (lang === "en" ? "en-US" : "vi-VN");
