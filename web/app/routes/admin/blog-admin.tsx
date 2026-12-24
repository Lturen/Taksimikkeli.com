import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLoaderData, type ClientLoaderFunctionArgs } from "react-router";
import {
  createBlogPost,
  deleteBlogPost,
  listBlogPosts,
  updateBlogPost,
  type BlogPostInput,
} from "../../api/blog";
import type { BlogPost, Language } from "../../api/types";
import { adminLoader } from "../../auth/adminLoader";
import { Button } from "../../components/Button";
import { DataView, Loading } from "../../components/DataView";
import { DeleteButton } from "../../components/DeleteButton";
import { Editor } from "../../components/Editor";
import { CheckboxField, SelectField, TextField } from "../../components/fields";
import { Form, type Values } from "../../components/Form";
import { ImageFields, NO_IMAGE_CHANGE } from "../../components/ImageFields";
import { Notice } from "../../components/Message";
import { PAGE_PARAMETER, Pagination } from "../../components/Pagination";
import { useSettings } from "../../components/SettingsContext";
import { Time } from "../../components/Time";
import { useEditor } from "../../components/useEditor";
import { localPath } from "../../i18n/language";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

export const clientLoader = ({ url }: ClientLoaderFunctionArgs) =>
  adminLoader({ url }, () => listBlogPosts(url.searchParams.get(PAGE_PARAMETER)));

export const HydrateFallback = Loading;

const CONTENT_ROWS = 14;
const publicPath = (post: BlogPost) => localPath(post.language, `/blogi/${post.slug}`);

/** Blogin kirjoittaminen (006). Muokkaus vain omiin postauksiin (B4). */
export default function BlogAdmin() {
  const { content } = useLoaderData<typeof clientLoader>();
  const { t } = useTranslation();
  const editor = useEditor<BlogPost>();
  const [saved, setSaved] = useState<BlogPost | null>(null);

  function open(target: BlogPost | "new") {
    setSaved(null);
    editor.open(target);
  }

  return (
    <>
      <div className={styles.top}>
        <h1>{t("admin.pages.blog")}</h1>
        <Button look="primary" onClick={() => open("new")}>
          {t("blogAdmin.new")}
        </Button>
      </div>
      {saved && (
        <Notice look="success">
          {t("blogAdmin.saved")} <Link to={publicPath(saved)}>{publicPath(saved)}</Link>
        </Notice>
      )}
      {editor.target && (
        <PostForm
          key={editor.existing?.id ?? "new"}
          post={editor.existing}
          onSaved={async (post) => {
            setSaved(post);
            await editor.saved();
          }}
          onCancel={editor.close}
        />
      )}
      <DataView content={content}>
        {(page) => (
          <>
            {page.items.length === 0 && <p>{t("blog.empty")}</p>}
            <ul className={styles.list}>
              {page.items.map((post) => (
                <li key={post.id} className={styles.item}>
                  <h2 lang={post.language}>
                    <Link to={publicPath(post)}>{post.title}</Link>
                  </h2>
                  <p className="muted">
                    {t("blogAdmin.author", { name: post.authorName })} ·{" "}
                    <Time value={post.publishedAt} />
                    {post.editedAt && (
                      <>
                        {" "}
                        · {t("blog.edited")} <Time value={post.editedAt} />
                      </>
                    )}
                  </p>
                  <p>{t("blogAdmin.shownAs", { name: post.byline })}</p>
                  <div className={styles.actions}>
                    {post.canEdit && (
                      <Button onClick={() => open(post)}>{t("actions.edit")}</Button>
                    )}
                    {post.canDelete && (
                      <DeleteButton
                        question={t("blogAdmin.deleteQuestion", { title: post.title })}
                        onDelete={() => deleteBlogPost(post.id)}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={page} />
          </>
        )}
      </DataView>
    </>
  );
}

interface FormProps {
  post?: BlogPost | undefined;
  onSaved: (post: BlogPost) => Promise<void>;
  onCancel: () => void;
}

function PostForm({ post, onSaved, onCancel }: FormProps) {
  const { t } = useTranslation();
  const settings = useSettings();
  const [image, setImage] = useState(NO_IMAGE_CHANGE);

  async function submit(values: Values) {
    const imageAlt = values.optional("imageAlt");
    const input: BlogPostInput = {
      title: values.text("title"),
      content: values.text("content"),
      language: values.text("language") as Language,
      showAuthorName: values.checked("showAuthorName"),
      ...(imageAlt ? { imageAlt } : {}),
      ...(image.remove ? { removeImage: true } : {}),
    };
    await onSaved(
      await (post ? updateBlogPost(post.id, input, image.file) : createBlogPost(input, image.file)),
    );
  }

  return (
    <Editor className={styles.panel} title={post ? post.title : t("blogAdmin.formTitle")}>
      <Form
        onSubmit={submit}
        submitLabel={t(post ? "actions.save" : "blogAdmin.publish")}
        onCancel={onCancel}
      >
        <TextField
          name="title"
          label={t("fields.title")}
          defaultValue={post?.title}
          maxLength={settings.blogTitleMaxLength}
          required
        />
        <SelectField
          name="language"
          label={t("blogAdmin.language")}
          defaultValue={post?.language ?? "fi"}
        >
          <option value="fi">{t("languages.fi")}</option>
          <option value="en">{t("languages.en")}</option>
        </SelectField>
        <TextField
          name="content"
          label={t("fields.content")}
          rows={CONTENT_ROWS}
          defaultValue={post?.content}
          maxLength={settings.blogContentMaxLength}
          required
        />
        <ImageFields
          currentUrl={post?.image?.url}
          choice={image}
          onChange={setImage}
          altFields={(disabled) => (
            <TextField
              name="imageAlt"
              label={t("fields.imageAlt")}
              hint={t("image.altHint")}
              defaultValue={post?.image?.alt}
              maxLength={settings.imageAltMaxLength}
              disabled={disabled}
            />
          )}
        />
        <CheckboxField name="showAuthorName" defaultChecked={post?.showAuthorName ?? false}>
          {t("blogAdmin.showName")}
        </CheckboxField>
      </Form>
    </Editor>
  );
}
