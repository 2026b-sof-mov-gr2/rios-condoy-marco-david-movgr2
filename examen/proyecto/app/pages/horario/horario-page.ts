import type { NavigatedData, Page } from '@nativescript/core';
import { HorarioViewModel } from './horario-view-model';

let viewModel: HorarioViewModel | null = null;

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;
  const context = args.context as { mode?: string } | undefined;
  const weekly = context?.mode === 'weekly';

  viewModel?.dispose();
  viewModel = new HorarioViewModel(weekly ? 'weekly' : 'empty');
  page.bindingContext = viewModel;
}

export function onUnloaded(): void {
  viewModel?.dispose();
  viewModel = null;
}