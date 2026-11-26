import { usePreferences } from "../lib/preferences";
import { Dialog } from "./Dialog";

/** llmon sets no cookies; this says what it keeps in the browser and that nothing tracks. */
export function StorageDialog({ onClose }: { onClose: () => void }) {
  const { copy } = usePreferences();
  const text = copy.legal.storage;
  return (
    <Dialog title={text.title} onClose={onClose}>
      <p>{text.lead}</p>
      <div className="storage-settings">
        <div className="storage-row">
          <div>
            <strong>{text.necessaryTitle}</strong>
            <p className="meta">{text.necessaryText}</p>
          </div>
          <span className="tag good">
            <span className="dot" />
            {text.alwaysOn}
          </span>
        </div>
        <div className="storage-row">
          <div>
            <strong>{text.trackingTitle}</strong>
            <p className="meta">{text.trackingText}</p>
          </div>
          <span className="tag">{text.never}</span>
        </div>
      </div>
      <div className="cta-row">
        <button type="button" className="btn primary" onClick={onClose}>
          {copy.common.close}
        </button>
      </div>
    </Dialog>
  );
}
