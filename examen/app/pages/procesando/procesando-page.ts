import type { NavigatedData, Page, AndroidActivityResultEventData } from '@nativescript/core';
import { ProcesandoViewModel } from './procesando-view-model';
import { handlePdfPickerResult } from '../../services/native';

let viewModel: ProcesandoViewModel | null = null;

export function onNavigatingTo(args: NavigatedData): void {
  const page = args.object as Page;
  const context = args.context as { pdfUri?: string; pdfName?: string } | undefined;

  viewModel?.dispose();
  viewModel = new ProcesandoViewModel(context?.pdfUri, context?.pdfName);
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