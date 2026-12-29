import { Fragment } from "react";

/**
 * Puts nodes (a link, a `<strong>`) into a message at its `{name}` placeholders, for text that can't be a plain
 * string. A placeholder with no value is left as it is.
 */
export function fill(template: string, values: Record<string, React.ReactNode>): React.ReactNode[] {
  return template.split(/(\{\w+\})/).map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    return name !== undefined && name in values ? <Fragment key={index}>{values[name]}</Fragment> : part;
  });
}
