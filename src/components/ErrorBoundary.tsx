import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#23201B] p-6">
          <div className="rpg-panel max-w-md rounded-2xl p-6 text-center">
            <h1 className="mb-2 text-2xl font-bold text-[#2A241E]">문제가 발생했습니다</h1>
            <p className="mb-5 text-sm leading-relaxed text-[#5C4C3D]">
              일시적인 오류가 발생해 화면을 표시할 수 없습니다. 새로고침해서 다시 시도해주세요.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rpg-btn rounded-xl bg-[#D94A38] px-6 py-2.5 text-sm text-[#FFF9EE] cursor-pointer hover:bg-[#E45542]"
            >
              새로고침
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
