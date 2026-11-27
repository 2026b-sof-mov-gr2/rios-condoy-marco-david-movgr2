import type { NavigatedData, Page } from '@nativescript/core';
import { VistaPreviaViewModel } from './vista-previa-view-model';
import { repo } from '../../data/repository';

let viewModel: VistaPreviaViewModel | null = null;

function saveNavState(): void {
  repo.setNavState({
    screen: 'pages/vista-previa/vista-previa-page',
    context: {},
  });
}

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;

  viewModel?.dispose();
  viewModel = new VistaPreviaViewModel();
  page.bindingContext = viewModel;

  saveNavState();
}

export function onUnloaded(): void {
  viewModel?.dispose();
  viewModel = null;
}