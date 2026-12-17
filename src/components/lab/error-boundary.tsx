"use client";

import { Component, type ReactNode } from "react";
import { DemoErrorState } from "@/components/lab/demo-error-state";

interface DemoErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface DemoErrorBoundaryState {
  hasError: boolean;
}

export class DemoErrorBoundary extends Component<
  DemoErrorBoundaryProps,
  DemoErrorBoundaryState
> {
  state: DemoErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): DemoErrorBoundaryState {
    return { hasError: true };
  }

  handleReset = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? <DemoErrorState kind="error" onRetry={this.handleReset} />
      );
    }

    return this.props.children;
  }
}
