import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("App error boundary caught:", error, info.componentStack);
  }

  handleReload = (): void => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F2EEE6] px-4 text-center text-[#131313]">
          <div className="w-full max-w-md rounded-xl border border-[#DDD7CB] bg-[#FFFFFF] p-6">
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#524E47]">
              Your saved plan is still safe in this browser. Reload the page to
              continue studying.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 min-h-[44px] w-full rounded-lg bg-[#1E3BD8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#172FB0]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
