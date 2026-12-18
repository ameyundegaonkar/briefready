import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

const LEGACY_KEYS = [
  "briefready_workspace_v1",
  "briefready_workspace_v2",
  "briefready_workspace_v3",
  "briefready_tour_seen",
  "briefready_tour_completed",
];

function clearAllBriefReadyStorage() {
  try {
    for (const key of LEGACY_KEYS) {
      window.localStorage.removeItem(key);
    }
    const lsKeys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("briefready_")) lsKeys.push(k);
    }
    for (const k of lsKeys) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Ignore localStorage cleanup errors.
  }

  try {
    const ssKeys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith("briefready_")) ssKeys.push(k);
    }
    for (const k of ssKeys) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // Ignore sessionStorage cleanup errors.
  }
}

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("BriefReady unexpected render error:", error, info);
  }

  handleResetWorkspace = () => {
    clearAllBriefReadyStorage();
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F4F6F9] p-6 text-[#0F172A]">
          <div className="w-full max-w-md rounded-2xl border border-[#DCE1E7] bg-white p-6 text-center shadow-sm">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-base font-bold text-[#0F172A]">
              Something went wrong in the workspace
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">
              BriefReady encountered an incompatible cached state. Resetting
              the workspace clears cached session data and restores a clean
              session.
            </p>
            <button
              type="button"
              onClick={this.handleResetWorkspace}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
