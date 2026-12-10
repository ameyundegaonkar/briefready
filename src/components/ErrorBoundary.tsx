import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

const WORKSPACE_STORAGE_KEY = "briefready_workspace_v1";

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
    try {
      window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors.
    }
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 text-slate-900">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-base font-bold text-slate-900">
              Something went wrong in the workspace
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              BriefReady encountered an unexpected state. Resetting the
              workspace clears cached session data and restores a clean session.
            </p>
            <button
              type="button"
              onClick={this.handleResetWorkspace}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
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
