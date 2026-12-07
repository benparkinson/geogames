/** A boxed message: `danger` is announced at once, `info` is a note that waits to be read. */
export function Notice({
  tone = "danger",
  className,
  children,
}: {
  tone?: "danger" | "info";
  className?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div
      role={tone === "danger" ? "alert" : "note"}
      className={`gg-notice gg-notice--${tone}${className ? " " + className : ""}`}
    >
      {children}
    </div>
  );
}
