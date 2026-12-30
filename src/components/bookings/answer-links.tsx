"use client";

import { Mail, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { whatsappUrl } from "@/utils/phone";
import { hasWhatsapp, mailtoUrl, type Answer, type Person } from "./answer";

type AnswerLinksProps = {
  person: Pick<Person, "name" | "email" | "phone">;
  answer: Answer;
  /** `icon`: in a table. `short`: on a card. `full`: in a window. */
  size: "icon" | "short" | "full";
  /** Answering is what is left to do here: the first way is the main button. */
  isMain?: boolean;
};

/** The ways to answer that this person left, each one opened with the text in it. Nothing is sent by itself. */
export function AnswerLinks({ person: { name, email, phone }, answer, size, isMain }: AnswerLinksProps) {
  const { t } = useTranslation("bookings");
  const links = [
    ...(hasWhatsapp(phone) ? [{ key: "whatsapp", icon: MessageCircle, href: whatsappUrl(phone, answer.text) } as const] : []),
    ...(email ? [{ key: "email", icon: Mail, href: mailtoUrl(email, answer) } as const] : []),
  ];

  return links.map(({ key, icon: Icon, href }, index) => {
    const label = t(`answer.${key}.to`, { name });
    const variant = isMain && index === 0 ? "default" : "outline";
    const link = (
      <Button key={key} asChild variant={size === "icon" ? "ghost" : variant} size={size === "icon" ? "icon-sm" : "default"}>
        <a
          href={href}
          aria-label={size === "full" ? undefined : label}
          {...(key === "whatsapp" && { target: "_blank", rel: "noopener" })}
        >
          <Icon aria-hidden="true" />
          {size !== "icon" && t(`answer.${key}.${size}`)}
        </a>
      </Button>
    );
    if (size !== "icon") return link;
    return (
      <Tooltip key={key}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    );
  });
}
