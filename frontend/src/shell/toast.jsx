import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { play } from "../lib/sounds";

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(0);
  const show = useCallback((text, { kind = "done", link } = {}) => {
    clearTimeout(timer.current);
    play(kind === "tap" ? "off" : kind);
    setToast({ id: Date.now(), text, kind, link });
    timer.current = setTimeout(() => setToast(null), 5000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toasts" role="status">
        {toast && (
          <div key={toast.id} className="toast" data-field="ink" data-kind={toast.kind}>
            {toast.text}
            {toast.link && <Link to={toast.link[0]} onClick={() => setToast(null)}>{toast.link[1]}</Link>}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
