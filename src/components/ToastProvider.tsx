"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, Info, X, AlertCircle } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const remove = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-normal"
            style={{
              backgroundColor: "var(--card)",
              boxShadow: "var(--shadow-float)",
              borderColor:
                t.type === "success"
                  ? "var(--green)"
                  : t.type === "error"
                  ? "var(--red)"
                  : "var(--border-2)",
              color: "var(--fg)",
            }}
          >
            {t.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--green)" }} />
            ) : t.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--red)" }} />
            ) : (
              <Info className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--primary)" }} />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => remove(t.id)}
              className="opacity-60 hover:opacity-100 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
