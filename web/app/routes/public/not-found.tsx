import { data, type MetaFunction } from "react-router";
import { languageOfPath } from "../../i18n/language";
import { notFoundMeta } from "../../seo/pageMeta";

export { PublicError as ErrorBoundary } from "../../components/PublicError";

/** Tuntematon osoite: status 404, ei tyhjää sivua (010 H1, H4). */
export function loader(): never {
  throw data(null, { status: 404 });
}

export const meta: MetaFunction = ({ location }) => notFoundMeta(languageOfPath(location.pathname));

export default function NotFound() {
  return null;
}
