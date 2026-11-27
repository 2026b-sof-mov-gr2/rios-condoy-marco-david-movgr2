import type { NavigatedData, Page } from '@nativescript/core';
import { ErrorViewModel } from './error-view-model';

let viewModel: ErrorViewModel | null = null;

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;
  const context = args.context as { errorType?: 'no_text' | 'unsupported' } | undefined;
  const errorType = context?.errorType ?? 'unsupported';

  viewModel?.dispose();
  viewModel = new ErrorViewModel(errorType);
  page.bindingContext = viewModel;
}

export function onUnloaded(): void {
  viewModel?.dispose();
  viewModel = null;
}