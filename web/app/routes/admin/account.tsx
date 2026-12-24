import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ClientLoaderFunctionArgs } from "react-router";
import { changeOwnEmail, changeOwnPassword } from "../../api/auth";
import { adminLoader } from "../../auth/adminLoader";
import { hashPassword } from "../../auth/hashPassword";
import { signIn, updateUser } from "../../auth/session";
import { useIsSuperAdmin, useSession } from "../../auth/SessionContext";
import { Loading } from "../../components/DataView";
import { TextField } from "../../components/fields";
import { Form, type Values } from "../../components/Form";
import { Notice } from "../../components/Message";
import { NewPasswordField, newPasswordHash } from "../../components/PasswordField";
import { useSettings } from "../../components/SettingsContext";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

export const clientLoader = ({ url }: ClientLoaderFunctionArgs) =>
  adminLoader({ url }, async () => null);

export const HydrateFallback = Loading;

/** Oma tili (003 A6, A13). */
export default function Account() {
  const { t } = useTranslation();
  return (
    <>
      <h1>{t("admin.pages.account")}</h1>
      <div className={styles.sections}>
        <PasswordSection />
        {useIsSuperAdmin() && <EmailSection />}
      </div>
    </>
  );
}

function CurrentPasswordField() {
  const { t } = useTranslation();
  return (
    <TextField
      name="currentPassword"
      type="password"
      label={t("fields.currentPassword")}
      autoComplete="current-password"
      required
    />
  );
}

function PasswordSection() {
  const { t } = useTranslation();
  const settings = useSettings();
  const [changes, setChanges] = useState(0);

  async function submit(values: Values) {
    const newPassword = await newPasswordHash(values, "newPassword", settings, t);
    signIn(
      await changeOwnPassword(await hashPassword(values.text("currentPassword")), newPassword),
    );
    setChanges((count) => count + 1);
  }

  return (
    <section>
      <h2>{t("account.password")}</h2>
      {changes > 0 && <Notice look="success">{t("account.passwordChanged")}</Notice>}
      {/* Uusi avain tyhjentää kentät onnistuneen vaihdon jälkeen. */}
      <Form key={changes} onSubmit={submit} submitLabel={t("account.changePassword")}>
        <CurrentPasswordField />
        <NewPasswordField name="newPassword" label={t("fields.newPassword")} />
      </Form>
    </section>
  );
}

function EmailSection() {
  const { t } = useTranslation();
  const settings = useSettings();
  const session = useSession();
  const [changes, setChanges] = useState(0);

  async function submit(values: Values) {
    const password = await hashPassword(values.text("currentPassword"));
    updateUser(await changeOwnEmail(password, values.text("email")));
    setChanges((count) => count + 1);
  }

  return (
    <section>
      <h2>{t("account.email")}</h2>
      {session.status === "signedIn" && (
        <p>{t("account.currentEmail", { email: session.user.email })}</p>
      )}
      {changes > 0 && <Notice look="success">{t("account.emailChanged")}</Notice>}
      <Form key={changes} onSubmit={submit} submitLabel={t("account.changeEmail")}>
        <CurrentPasswordField />
        <TextField
          name="email"
          type="email"
          label={t("fields.newEmail")}
          autoComplete="email"
          maxLength={settings.emailMaxLength}
          required
        />
      </Form>
    </section>
  );
}
