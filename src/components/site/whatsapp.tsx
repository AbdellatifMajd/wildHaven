import type { ReactNode } from "react";
import { whatsappUrl } from "@/utils/phone";
import type { Dictionary } from "./i18n";
import { Icon } from "./icon";

/**
 * Button that opens WhatsApp with a message ready to send. When the dashboard has two numbers, it
 * first shows them: the browser opens and closes this choice without any script. A browser that
 * cannot (Safari before 17) gets a link to the first number; the other one is in the footer.
 */
export function WhatsappButton({
  numbers,
  message,
  dict,
  menuId,
  className,
  children,
}: {
  numbers: readonly string[];
  message: string;
  dict: Dictionary;
  /** Unique in the page. */
  menuId: string;
  className: string;
  children?: ReactNode;
}) {
  if (numbers.length === 0) return null;
  const content = (
    <>
      <Icon name="whatsapp" />
      {children ?? dict.whatsapp.name}
    </>
  );
  const isAlone = numbers.length === 1;
  const first = (
    <a
      className={isAlone ? className : `${className} wa-direct`}
      href={whatsappUrl(numbers[0], message)}
      target="_blank"
      rel="noopener"
    >
      {content}
    </a>
  );
  if (isAlone) return first;
  return (
    <>
      {first}
      <button type="button" className={className} popoverTarget={menuId}>
        {content}
      </button>
      <div id={menuId} popover="auto" className="wa-choices" role="group" aria-label={dict.whatsapp.label}>
        <p>{dict.whatsapp.choose}</p>
        {numbers.map((number) => (
          <a key={number} href={whatsappUrl(number, message)} target="_blank" rel="noopener">
            <Icon name="whatsapp" />
            {number}
          </a>
        ))}
      </div>
    </>
  );
}
