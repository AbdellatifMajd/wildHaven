import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { readRichText, type RichNode } from "@/components/site/rich-text";
import { cn } from "@/utils/cn";

/** An empty line keeps its height, as in the editor; the reader of the site leaves it out. */
const withEmptyLines = (html: string) => html.replaceAll("<p></p>", "<p>\u200B</p>");

/** The same elements as in the editor. A link has no address: it leads nowhere. `tableLabel`: name of the frame of a table. */
const Nodes = ({ nodes, tableLabel }: { nodes: readonly RichNode[]; tableLabel?: string }) =>
  nodes.map((node, index) => {
    if (typeof node === "string") return node;
    const { tag: Tag, children } = node;
    if (Tag === "br") return <br key={index} />;
    if (Tag !== "table") {
      return (
        <Tag key={index}>
          <Nodes nodes={children} tableLabel={tableLabel} />
        </Tag>
      );
    }
    // Wider than its frame, a table scrolls in it: the keyboard has to reach it.
    return (
      <div key={index} className="table-frame" {...(tableLabel && { role: "group", "aria-label": tableLabel, tabIndex: 0 })}>
        <table>
          <Nodes nodes={children} />
        </table>
      </div>
    );
  });

type RichTextViewProps = Omit<ComponentProps<"div">, "children"> & {
  /** HTML of the editor. */
  value: string;
  /** Shown in an empty text. */
  placeholder?: string;
};

/** A text of the editor, only to be read, drawn without the editor. It also stands in for the editor (`role`) until it is there. */
export function RichTextView({ value, placeholder, className, ...props }: RichTextViewProps) {
  const { t } = useTranslation();
  return (
    <div className={cn("rich-text", className)} {...props}>
      {value ? (
        <Nodes nodes={readRichText(withEmptyLines(value))} tableLabel={props.role ? undefined : t("editor.table.label")} />
      ) : (
        <p className="is-editor-empty" data-placeholder={placeholder}>
          <br />
        </p>
      )}
    </div>
  );
}
