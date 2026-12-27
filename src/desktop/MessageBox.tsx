import { Icon } from "./icons";

interface Props {
  message: string;
  detail: string;
  button: string;
  close: () => void;
  /** Second choix, placé avant le bouton de fermeture. Le clavier commence sur la fermeture. */
  action?: { label: string; run: () => void };
}

export function MessageBox({ message, detail, button, close, action }: Props) {
  return (
    <div className="message-box">
      <Icon name="warning" size={40} />
      <div>
        <p>{message}</p>
        <p>{detail}</p>
      </div>
      <div className="message-buttons">
        {action && <button type="button" className="push" onClick={action.run}>{action.label}</button>}
        <button type="button" className="push" onClick={close} data-autofocus>{button}</button>
      </div>
    </div>
  );
}
