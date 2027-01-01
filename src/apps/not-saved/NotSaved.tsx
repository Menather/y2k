import { MessageBox } from "../../desktop/MessageBox";
import type { DesktopApp } from "../../desktop/types";
import { desktopText as t } from "../../text";

/** Le navigateur refuse de garder la partie : `Story` l'ouvre une fois. */
export const notSaved: DesktopApp = {
  id: "notSaved",
  name: t.notSaved.title,
  icon: "warning",
  place: "hidden",
  width: 430,
  dialog: true,
  Content: ({ close }) => <MessageBox message={t.notSaved.message} detail={t.notSaved.detail} button={t.ok} close={close} />,
};
