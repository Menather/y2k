import { MessageBox } from "../../desktop/MessageBox";
import type { ContentProps } from "../../desktop/types";
import { desktopText as t } from "../../text";

export function ShutDown({ close }: ContentProps) {
  return <MessageBox message={t.shutDown.message} detail={t.shutDown.detail} button={t.shutDown.confirm} close={close} />;
}
