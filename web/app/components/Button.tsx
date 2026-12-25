import type { ComponentProps } from "react";
import styles from "./Button.module.css";

export type ButtonLook = "primary" | "secondary" | "onDark" | "danger";

/** Painikkeen ulkoasu myös linkille, joka näyttää painikkeelta. */
export const buttonClass = (look: ButtonLook = "primary") => `${styles.button} ${styles[look]}`;

export function Button({
  look = "secondary",
  type = "button",
  ...props
}: ComponentProps<"button"> & { look?: ButtonLook }) {
  return <button type={type} className={buttonClass(look)} {...props} />;
}
