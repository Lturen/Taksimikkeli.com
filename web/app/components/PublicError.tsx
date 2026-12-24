import { useTranslation } from "react-i18next";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { localPath, useLanguage } from "../i18n/language";
import { CallButton } from "./CallButton";

/** Julkisen sivun virhe: sivua ei löydy (010 H1–H4) tai palvelu ei vastaa. Ei teknisiä tietoja. */
export function PublicError() {
  const { t } = useTranslation();
  const lang = useLanguage();
  const error = useRouteError();
  const kind = isRouteErrorResponse(error) && error.status === 404 ? "notFound" : "failure";
  return (
    <div className="container">
      <h1>{t(`${kind}.title`)}</h1>
      <p>{t(`${kind}.text`)}</p>
      <p>
        <Link to={localPath(lang, "/")}>{t("notFound.home")}</Link>
      </p>
      <CallButton />
    </div>
  );
}
