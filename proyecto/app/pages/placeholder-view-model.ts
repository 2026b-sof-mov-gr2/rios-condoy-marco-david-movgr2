import { Observable } from '@nativescript/core';
import { onResourcesChanged, str } from '../services/resources';
import { applySystemBars, readThemeColors } from '../services/theme';

/**
 * Base temporal de P1: cada pantalla muestra su título y una nota de que la
 * interfaz completa llega en la fase P2. Se reemplaza al implementar cada
 * pantalla.
 */
export class PlaceholderViewModel extends Observable {
  private unsubscribe: (() => void) | null = null;

  constructor(
    private readonly titleKey: string,
    private readonly subtitleKey: string,
  ) {
    super();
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
    this.set('borde', colors.borde);

    this.set('eyebrow', str('eyebrow'));
    this.set('backLabel', str('btn_back'));
    this.set('title', str(this.titleKey));
    this.set('subtitle', str(this.subtitleKey));
    this.set('note', str('placeholder_note'));

    applySystemBars(colors.fondo);
  }

  dispose(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }
}
