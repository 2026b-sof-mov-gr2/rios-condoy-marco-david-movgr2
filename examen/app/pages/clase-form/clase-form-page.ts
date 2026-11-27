import type { NavigatedData, Page } from '@nativescript/core';
import { Frame } from '@nativescript/core';
import { ClaseFormViewModel } from './clase-form-view-model';
import { repo } from '../../data/repository';

let viewModel: ClaseFormViewModel | null = null;

function saveNavState(mode: 'create' | 'edit', classData?: any): void {
  repo.setNavState({
    screen: 'pages/clase-form/clase-form-page',
    context: { mode, class: classData },
  });
}

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;
  const context = args.context as { mode?: string; class?: any } | undefined;
  const mode = context?.mode === 'edit' ? 'edit' : 'create';

  viewModel?.dispose();
  viewModel = new ClaseFormViewModel(mode, context?.class);
  page.bindingContext = viewModel;

  saveNavState(mode, context?.class);
}

export function onUnloaded(): void {
  viewModel?.dispose();
  viewModel = null;
}