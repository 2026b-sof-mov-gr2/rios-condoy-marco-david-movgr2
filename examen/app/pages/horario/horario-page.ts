import type { NavigatedData, Page, AndroidActivityResultEventData } from '@nativescript/core';
import { Frame } from '@nativescript/core';
import { HorarioViewModel } from './horario-view-model';
import { repo } from '../../data/repository';
import { handlePdfPickerResult } from '../../services/native';

let viewModel: HorarioViewModel | null = null;

function saveNavState(mode: 'empty' | 'weekly'): void {
  repo.setNavState({
    screen: 'pages/horario/horario-page',
    context: { mode },
  });
}

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;
  const context = args.context as { mode?: string } | undefined;
  const weekly = context?.mode === 'weekly';

  viewModel?.dispose();
  viewModel = new HorarioViewModel(weekly ? 'weekly' : 'empty');
  page.bindingContext = viewModel;

  saveNavState(weekly ? 'weekly' : 'empty');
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