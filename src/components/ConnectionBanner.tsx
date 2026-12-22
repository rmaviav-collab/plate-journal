import { useEffect, useState } from 'react';
import { UPDATE_EVENT, type UpdateReady } from '../app/pwa';
import './ConnectionBanner.css';

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

/** Tells you when you're offline (and that logging still works), and when an update is ready. */
export function ConnectionBanner() {
  const online = useOnline();
  const [update, setUpdate] = useState<UpdateReady | null>(null);
  useEffect(() => {
    const onReady = (e: Event) => setUpdate((e as CustomEvent<UpdateReady>).detail);
    window.addEventListener(UPDATE_EVENT, onReady);
    return () => window.removeEventListener(UPDATE_EVENT, onReady);
  }, []);

  return (
    <div className="conn" role="status">
      {!online && (
        <div className="conn__offline">
          <p className="wrap">
            אין חיבור לאינטרנט. אפשר להמשיך לרשום מהמאגר, והרישום נשמר. ניתוח AI יחזור כשיהיה חיבור.
          </p>
        </div>
      )}
      {update && (
        <div className="conn__update">
          <p className="wrap">
            <span>יש גרסה חדשה של יומן הצלחת.</span>
            <button type="button" onClick={() => update.apply()}>
              עדכון עכשיו
            </button>
            <button type="button" onClick={() => setUpdate(null)}>
              אחר כך
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
