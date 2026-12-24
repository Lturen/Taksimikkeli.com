import { Suspense, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Await,
  isRouteErrorResponse,
  useAsyncError,
  useRevalidator,
  useRouteError,
} from "react-router";
import { Button } from "./Button";
import { Alert } from "./Message";
import { useErrorText } from "./errors";

export function Loading() {
  const { t } = useTranslation();
  return <p role="status">{t("states.loading")}</p>;
}

function LoadError({ error, onRetry }: { error: unknown; onRetry?: (() => void) | undefined }) {
  const { t } = useTranslation();
  const errorText = useErrorText();
  const revalidator = useRevalidator();
  return (
    <Alert>
      <p>{errorText(error)}</p>
      <Button
        disabled={revalidator.state !== "idle"}
        onClick={onRetry ?? (() => void revalidator.revalidate())}
      >
        {t("actions.retry")}
      </Button>
    </Alert>
  );
}

function AsyncError({ onRetry }: { onRetry?: (() => void) | undefined }) {
  return <LoadError error={useAsyncError()} onRetry={onRetry} />;
}

/** Tietojen tilat: lataus, virhe ja uusi yritys, tai valmis sisältö (ui.md, Tilat). */
export function DataView<T>({
  content,
  onRetry,
  children,
}: {
  content: Promise<T>;
  onRetry?: () => void;
  children: (value: T) => ReactNode;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <Await resolve={content} errorElement={<AsyncError onRetry={onRetry} />}>
        {(value) => children(value as T)}
      </Await>
    </Suspense>
  );
}

/** Hallintasivun virhe ennen tietojen hakua: ei oikeutta tai istuntoa ei saatu palautettua. */
export function AdminError() {
  const { t } = useTranslation();
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 403) {
    return (
      <>
        <h1>{t("states.forbidden")}</h1>
        <p>{t("states.forbiddenHelp")}</p>
      </>
    );
  }
  return <LoadError error={error} />;
}
