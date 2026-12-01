import { AlertTriangle, Home, RefreshCw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

type ErrorBoundaryProps = {
  children: ReactNode
  fallbackTitle?: string
  onReset?: () => void
}

type ErrorBoundaryState = {
  hasError: boolean
  errorMessage: string | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error details are captured in state for user-safe recovery UI
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: null })
    this.props.onReset?.()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div
        role="alert"
        className="mx-auto my-8 flex max-w-lg flex-col items-center justify-center rounded-xl border border-border bg-card p-6 text-center shadow-card"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-danger/10 text-danger">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h2 className="mt-3 text-base font-semibold text-foreground">
          {this.props.fallbackTitle ?? 'Something went wrong'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-text-secondary">
          {this.state.errorMessage ?? 'This view encountered an unexpected error. Your encrypted data remains safe.'}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button type="button" size="sm" onClick={this.handleRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: null })
              window.location.assign('/')
            }}
          >
            <Home className="h-3.5 w-3.5" />
            Go to Overview
          </Button>
        </div>
      </div>
    )
  }
}
