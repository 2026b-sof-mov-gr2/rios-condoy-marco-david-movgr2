import { Observable, Frame } from '@nativescript/core';
import { onResourcesChanged, str } from '../../services/resources';
import { applySystemBars, readThemeColors } from '../../services/theme';
import { pickPdf } from '../../services/native';

export class ErrorViewModel extends Observable {
  private unsubscribe: (() => void) | null = null;
  private errorType: 'no_text' | 'unsupported';

  constructor(errorType: 'no_text' | 'unsupported' = 'unsupported') {
    super();
    this.errorType = errorType;
    this.refresh();
    this.unsubscribe = onResourcesChanged(() => this.refresh());
  }

  refresh(): void {
    const colors = readThemeColors();

    this.set('fondo', colors.fondo);
    this.set('superficie', colors.superficie);
    this.set('texto', colors.texto);
    this.set('textoSecundario', colors.textoSecundario);
    this.set('primario', colors.primario);
    this.set('primarioTexto', colors.primarioTexto);
    this.set('acento', colors.acento);
    this.set('onPrimario', colors.onPrimario);
    this.set('borde', colors.borde);
    this.set('error', colors.error);

    this.set('title', str('error_title'));
    this.set('message', this.errorType === 'no_text' ? str('error_no_text') : str('error_unsupported'));
    this.set('btnChooseOther', str('btn_choose_other'));
    this.set('btnBack', str('btn_back'));

    applySystemBars(colors.fondo);
  }

  async onChooseOtherTap(): Promise<void> {
    try {
      const result = await pickPdf();
      Frame.topmost()?.navigate({
        moduleName: 'pages/procesando/procesando-page',
        context: { pdfUri: result.uri, pdfName: result.name },
        animated: true,
      });
    } catch (error) {
      console.log('PDF picker cancelado o error:', error);
      // Usuario canceló → quedarse en Error
    }
  }

  onBackTap(): void {
    Frame.topmost()?.navigate({
      moduleName: 'pages/horario/horario-page',
      context: { mode: 'empty' },
      clearHistory: true,
      animated: true,
    });
  }

  dispose(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }
}