import styles from "./ResponsiveImage.module.css";

interface Props {
  src: string;
  alt: string;
  width: number;
  height: number;
  lang?: string | undefined;
  /** Sivun pääkuva ladataan heti, muut vasta vieritettäessä. */
  priority?: boolean;
}

/** Kuva, joka varaa paikkansa ennen latausta (A90). */
export function ResponsiveImage({ priority = false, ...image }: Props) {
  return (
    <img
      {...image}
      className={styles.image}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      {...(priority ? { fetchPriority: "high" as const } : {})}
    />
  );
}
