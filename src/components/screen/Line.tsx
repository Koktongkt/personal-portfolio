import type { ComponentPropsWithoutRef, CSSProperties, ElementType } from "react";

type LineProps<T extends ElementType> = { as?: T; at: number } & Omit<ComponentPropsWithoutRef<T>, "as">;

/** One printed line. `at` is its turn; the printing itself is CSS, so it needs no JavaScript. */
export default function Line<T extends ElementType = "div">({ as, at, className, style, ...rest }: LineProps<T>) {
  const Tag: ElementType = as ?? "div";
  return <Tag {...rest} className={className ? `ln ${className}` : "ln"} style={{ ...style, "--i": at } as CSSProperties} />;
}
