import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error?.message || 'Beklenmeyen bir hata oluştu.';
    try {
      const parsed = JSON.parse(readable) as { error?: string };
      if (parsed?.error) readable = parsed.error;
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Zomshot ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen bg-[#111315] text-[#f5edd8] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#181b1e] border border-[#4a3e2e] rounded-lg p-6 text-center shadow-2xl">
            <h1 className="font-display text-2xl font-bold uppercase tracking-wider text-[#f2a65a]">
              Zomshot
            </h1>
            <p className="mt-2 text-sm text-[#cfc5b4] leading-relaxed">
              Oyun oturumunda geçici bir sorun oluştu. Sayfayı yenileyerek kaldığın yerden devam
              edebilirsin.
            </p>
            <p className="mt-2 text-xs font-mono text-[#968c7d] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-6 py-2.5 rounded-md bg-[#c95628] hover:bg-[#db6432] text-white font-display font-bold uppercase tracking-wider border border-[#f09e54] cursor-pointer"
            >
              Yeniden Yükle
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
