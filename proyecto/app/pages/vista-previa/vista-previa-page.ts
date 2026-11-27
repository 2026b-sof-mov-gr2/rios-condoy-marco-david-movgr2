import type { NavigatedData, Page } from '@nativescript/core';
import { VistaPreviaViewModel } from './vista-previa-view-model';

let viewModel: VistaPreviaViewModel | null = null;

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;

  viewModel?.dispose();
  viewModel = new VistaPreviaViewModel();
  page.bindingContext = viewModel;
}

export function onUnloaded(): void {
  viewModel?.dispose();
  viewModel = null;
}