import { MessageBox } from "../../desktop/MessageBox";
import type { DesktopApp } from "../../desktop/types";
import { ampText, desktopText } from "../../text";

export type BoxId = keyof typeof ampText.boxes;

/** Les boîtes de message de MillenniAmp, que ses boutons et ses menus ouvrent. */
export const boxes: DesktopApp[] = Object.entries(ampText.boxes).map(([id, { title, message, detail }]) => ({
  id,
  name: title,
  icon: "amp",
  place: "hidden",
  width: 430,
  dialog: true,
  Content: ({ close }) => <MessageBox message={message} detail={detail} button={desktopText.ok} close={close} icon="amp" />,
}));
