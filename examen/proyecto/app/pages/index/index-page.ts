import { Frame } from '@nativescript/core';
import type {
  ItemEventData,
  NavigatedData,
  Page,
  View,
} from '@nativescript/core';
import {
  IndexViewModel,
  type ScreenRow,
} from './index-view-model';

let viewModel: IndexViewModel | null = null;

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;

  viewModel?.dispose();
  viewModel = new IndexViewModel();
  page.bindingContext = viewModel;
}

export function onUnloaded(): void {
  viewModel?.dispose();
  viewModel = null;
}

export function onScreenTap(args: ItemEventData): void {
  const row = (args.view as View).bindingContext as ScreenRow | undefined;
  if (!row) {
    return;
  }

  const frame = Frame.topmost();
  if (!frame) {
    return;
  }

  frame.navigate({
    moduleName: row.module,
    context: { mode: row.mode },
    animated: true,
  });
}
