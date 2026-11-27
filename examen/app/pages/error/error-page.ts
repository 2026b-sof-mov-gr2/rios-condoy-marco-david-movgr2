import type { NavigatedData, Page, AndroidActivityResultEventData } from '@nativescript/core';
import { ErrorViewModel } from './error-view-model';
import { handlePdfPickerResult } from '../../services/native';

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

export function onActivityResult(args: AndroidActivityResultEventData): void {
  const { requestCode, resultCode, intent } = args;
  const handled = handlePdfPickerResult(requestCode, resultCode, intent);
  if (!handled) {
    // No era nuestro picker, ignorar
  }
}