import { useTranslation } from "react-i18next";
import {
  Link,
  redirect,
  useNavigate,
  useSearchParams,
  type ClientLoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { login } from "../../api/auth";
import { hashPassword } from "../../auth/hashPassword";
import { returnPath } from "../../auth/returnPath";
import { restoreSession, signIn } from "../../auth/session";
import { Loading } from "../../components/DataView";
import { TextField } from "../../components/fields";
import { Form, type Values } from "../../components/Form";
import { LanguageButton } from "../../components/LanguageButton";
import { translator } from "../../i18n";
import styles from "./admin.module.css";

export const meta: MetaFunction = () => {
  const t = translator("fi");
  return [
    { title: `${t("login.title")} – ${t("site.name")}` },
    { name: "robots", content: "noindex" },
  ];
};

/** Jo kirjautunut ohitetaan suoraan hallintaan. Jos istuntoa ei saada selville, näytetään lomake. */
export async function clientLoader({ url }: ClientLoaderFunctionArgs) {
  const user = await restoreSession().catch(() => null);
  if (user) throw redirect(returnPath(url.searchParams));
  return null;
}

export const HydrateFallback = Loading;

/** Kirjautuminen (001). Paluu sivulle, jota yritettiin avata (009 O10). */
export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search] = useSearchParams();

  async function submit(values: Values) {
    signIn(await login(values.text("email"), await hashPassword(values.text("password"))));
    await navigate(returnPath(search), { replace: true });
  }

  return (
    <main className={`container ${styles.login}`}>
      <div className={styles.loginTop}>
        <Link to="/">{t("admin.toSite")}</Link>
        <LanguageButton />
      </div>
      <h1>{t("login.title")}</h1>
      <Form onSubmit={submit} submitLabel={t("login.submit")}>
        <TextField
          name="email"
          type="email"
          label={t("fields.email")}
          autoComplete="username"
          required
        />
        <TextField
          name="password"
          type="password"
          label={t("fields.password")}
          autoComplete="current-password"
          required
        />
      </Form>
    </main>
  );
}
