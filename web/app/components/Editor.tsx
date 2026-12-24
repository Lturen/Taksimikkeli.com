import { useEffect, useRef, type ReactNode } from "react";

/** Lomakkeen alue hallintasivun yläosassa. Avattaessa se tuodaan näkyviin. */
export function Editor({
  title,
  className,
  children,
}: {
  title: string;
  className?: string | undefined;
  children: ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "center" });
    ref.current?.focus();
  }, []);
  return (
    <section className={className}>
      <h2 ref={ref} tabIndex={-1}>
        {title}
      </h2>
      {children}
    </section>
  );
}
