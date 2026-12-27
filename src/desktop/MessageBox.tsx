import { Icon } from "./icons";

interface Props {
  message: string;
  detail: string;
  button: string;
  close: () => void;
}

export function MessageBox({ message, detail, button, close }: Props) {
  return (
    <div className="message-box">
      <Icon name="warning" size={40} />
      <div>
        <p>{message}</p>
        <p>{detail}</p>
      </div>
      <button type="button" className="push" onClick={close} data-autofocus>{button}</button>
    </div>
  );
}
