import type { NavigatedData, Page } from '@nativescript/core';
import { ProcesandoViewModel } from './procesando-view-model';

let viewModel: ProcesandoViewModel | null = null;

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;

  viewModel?.dispose();
  viewModel = new ProcesandoViewModel();
  page.bindingContext = viewModel;
}

export function onUnloaded(): void {
  viewModel?.dispose();
  viewModel = null;
}