import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import type { Page } from "../api/types";
import { buttonClass } from "./Button";
import styles from "./Pagination.module.css";

export const PAGE_PARAMETER = "sivu";

/** Sivunumero osoitteesta. Muu kuin positiivinen kokonaisluku on ensimmäinen sivu. */
export function pageNumber(search: URLSearchParams): number {
  const value = search.get(PAGE_PARAMETER) ?? "";
  return /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

export function Pagination({ page }: { page: Page<unknown> }) {
  const { t } = useTranslation();
  const [search] = useSearchParams();
  const pages = Math.ceil(page.total / page.pageSize);
  if (pages <= 1) return null;
  const to = (number: number) => {
    const next = new URLSearchParams(search);
    if (number === 1) next.delete(PAGE_PARAMETER);
    else next.set(PAGE_PARAMETER, String(number));
    return { search: next.toString() };
  };
  return (
    <nav className={styles.pagination} aria-label={t("pagination.label")}>
      {page.page > 1 && (
        <Link className={buttonClass("secondary")} to={to(page.page - 1)}>
          {t("pagination.previous")}
        </Link>
      )}
      <span>{t("pagination.position", { page: page.page, pages })}</span>
      {page.page < pages && (
        <Link className={buttonClass("secondary")} to={to(page.page + 1)}>
          {t("pagination.next")}
        </Link>
      )}
    </nav>
  );
}
