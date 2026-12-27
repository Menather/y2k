import { MessageBox } from "../../desktop/MessageBox";
import type { ContentProps } from "../../desktop/types";
import { balance } from "../../game";
import { count, fill, startOverText as t } from "../../text";
import { startOver } from "../session";

export function StartOver({ close }: ContentProps) {
  return (
    <MessageBox
      message={t.message}
      detail={fill(t.detail, { total: count(balance.campaignFiles) })}
      button={t.cancel}
      close={close}
      action={{ label: t.confirm, run: startOver }}
    />
  );
}
