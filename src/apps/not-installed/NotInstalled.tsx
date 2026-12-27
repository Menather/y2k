import { MessageBox } from "../../desktop/MessageBox";
import type { DesktopApp } from "../../desktop/types";
import { desktopText as t, fill } from "../../text";

/** Une application absente : elle s'ouvre sur une vraie boîte de message. */
export function notInstalled({ id, name, icon }: Pick<DesktopApp, "id" | "name" | "icon">): DesktopApp {
  return {
    id,
    name,
    icon,
    title: t.notInstalled.title,
    place: "both",
    width: 410,
    dialog: true,
    Content: ({ close }) => (
      <MessageBox
        message={fill(t.notInstalled.message, { app: name })}
        detail={t.notInstalled.detail}
        button={t.ok}
        close={close}
      />
    ),
  };
}
