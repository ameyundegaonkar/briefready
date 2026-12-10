import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface ToastMessage {
  id: string;
  message: string;
  tone?: "success" | "info" | "error";
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 print:hidden"
    >
      {toasts.map((toast) => {
        const tone = toast.tone ?? "success";
        const Icon =
          tone === "error"
            ? AlertCircle
            : tone === "info"
              ? Info
              : CheckCircle2;
        const iconColor =
          tone === "error"
            ? "text-rose-400"
            : tone === "info"
              ? "text-indigo-400"
              : "text-emerald-400";

        return (
          <div
            key={toast.id}
            className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg"
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="ml-1 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
