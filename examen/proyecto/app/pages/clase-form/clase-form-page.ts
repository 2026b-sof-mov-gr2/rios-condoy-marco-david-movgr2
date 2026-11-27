import type { NavigatedData, Page } from '@nativescript/core';
import { ClaseFormViewModel } from './clase-form-view-model';

let viewModel: ClaseFormViewModel | null = null;

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;
  const context = args.context as { mode?: string; class?: any } | undefined;
  const mode = context?.mode === 'edit' ? 'edit' : 'create';

  viewModel?.dispose();
  viewModel = new ClaseFormViewModel(mode, context?.class);
  page.bindingContext = viewModel;
}

export function onUnloaded(): void {
  viewModel?.dispose();
  viewModel = null;
}