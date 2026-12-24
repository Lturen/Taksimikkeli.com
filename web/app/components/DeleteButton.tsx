import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";
import { ConfirmDialog } from "./ConfirmDialog";
import { ErrorMessage } from "./Message";
import { useAction } from "./useAction";

/** Poisto vahvistuksen jälkeen (ui.md, Saavutettavuus). */
export function DeleteButton({
  question,
  onDelete,
}: {
  question: string;
  onDelete: () => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const { run, error, busy } = useAction();
  return (
    <>
      <Button look="danger" disabled={busy} onClick={() => setAsking(true)}>
        {t("actions.delete")}
      </Button>
      <ErrorMessage error={error} />
      {asking && (
        <ConfirmDialog
          title={question}
          confirmLabel={t("actions.delete")}
          look="danger"
          onConfirm={() => run(onDelete)}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  );
}
