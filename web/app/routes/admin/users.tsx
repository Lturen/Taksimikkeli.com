import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData, type ClientLoaderFunctionArgs } from "react-router";
import type { User } from "../../api/types";
import { createUser, deleteUser, listUsers, setUserPassword, updateUser } from "../../api/users";
import { adminLoader } from "../../auth/adminLoader";
import { Button } from "../../components/Button";
import { DataView, Loading } from "../../components/DataView";
import { DeleteButton } from "../../components/DeleteButton";
import { Editor } from "../../components/Editor";
import { TextField } from "../../components/fields";
import { Form, type Values } from "../../components/Form";
import { Notice } from "../../components/Message";
import { NewPasswordField, newPasswordHash } from "../../components/PasswordField";
import { useSettings } from "../../components/SettingsContext";
import { useEditor } from "../../components/useEditor";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

export const clientLoader = ({ url }: ClientLoaderFunctionArgs) =>
  adminLoader({ url, superAdminOnly: true }, listUsers);

export const HydrateFallback = Loading;

/** Työntekijöiden hallinta (003). */
export default function Users() {
  const { content } = useLoaderData<typeof clientLoader>();
  const { t } = useTranslation();
  const editor = useEditor<User>();
  const [passwordFor, setPasswordFor] = useState<User | null>(null);
  const [passwordSet, setPasswordSet] = useState<string | null>(null);

  function open(target: User | "new") {
    setPasswordFor(null);
    editor.open(target);
  }
  function openPassword(user: User) {
    editor.close();
    setPasswordSet(null);
    setPasswordFor(user);
  }

  return (
    <>
      <div className={styles.top}>
        <h1>{t("admin.pages.users")}</h1>
        <Button look="primary" onClick={() => open("new")}>
          {t("users.add")}
        </Button>
      </div>
      {passwordSet && (
        <Notice look="success">{t("users.passwordSet", { name: passwordSet })}</Notice>
      )}
      {editor.target && (
        <UserForm
          key={editor.existing?.id ?? "new"}
          user={editor.existing}
          onSaved={editor.saved}
          onCancel={editor.close}
        />
      )}
      {passwordFor && (
        <PasswordForm
          key={passwordFor.id}
          user={passwordFor}
          onSaved={() => {
            setPasswordSet(passwordFor.name);
            setPasswordFor(null);
          }}
          onCancel={() => setPasswordFor(null)}
        />
      )}
      <DataView content={content}>
        {(users) =>
          users.length === 0 ? (
            <p>{t("users.empty")}</p>
          ) : (
            <ul className={styles.list}>
              {users.map((user) => (
                <li key={user.id} className={styles.item}>
                  <h2>{user.name}</h2>
                  <p>{user.email}</p>
                  <span className={styles.tag}>{t(`roles.${user.role}`)}</span>
                  <div className={styles.actions}>
                    {user.canEdit && (
                      <>
                        <Button onClick={() => open(user)}>{t("actions.edit")}</Button>
                        <Button onClick={() => openPassword(user)}>{t("users.setPassword")}</Button>
                      </>
                    )}
                    {user.canDelete && (
                      <DeleteButton
                        question={t("users.deleteQuestion", { name: user.name })}
                        onDelete={() => deleteUser(user.id)}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </DataView>
    </>
  );
}

interface FormProps {
  onSaved: () => void | Promise<void>;
  onCancel: () => void;
}

function UserForm({ user, onSaved, onCancel }: FormProps & { user?: User | undefined }) {
  const { t } = useTranslation();
  const settings = useSettings();

  async function submit(values: Values) {
    const input = { name: values.text("name"), email: values.text("email") };
    if (user) await updateUser(user.id, input);
    else {
      const password = await newPasswordHash(values, "password", settings, t);
      await createUser({ ...input, password });
    }
    await onSaved();
  }

  return (
    <Editor className={styles.panel} title={user ? user.name : t("users.new")}>
      <Form onSubmit={submit} submitLabel={t("actions.save")} onCancel={onCancel}>
        <TextField
          name="name"
          label={t("fields.name")}
          defaultValue={user?.name}
          maxLength={settings.userNameMaxLength}
          required
        />
        <TextField
          name="email"
          type="email"
          label={t("fields.email")}
          defaultValue={user?.email}
          maxLength={settings.emailMaxLength}
          required
        />
        {!user && <NewPasswordField name="password" label={t("fields.password")} />}
      </Form>
    </Editor>
  );
}

function PasswordForm({ user, onSaved, onCancel }: FormProps & { user: User }) {
  const { t } = useTranslation();
  const settings = useSettings();

  async function submit(values: Values) {
    await setUserPassword(user.id, await newPasswordHash(values, "newPassword", settings, t));
    await onSaved();
  }

  return (
    <Editor className={styles.panel} title={t("users.passwordTitle", { name: user.name })}>
      <Form onSubmit={submit} submitLabel={t("actions.save")} onCancel={onCancel}>
        <NewPasswordField name="newPassword" label={t("fields.newPassword")} />
      </Form>
    </Editor>
  );
}
