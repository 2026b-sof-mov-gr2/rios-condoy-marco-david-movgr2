import { Observable } from '@nativescript/core';
import { onResourcesChanged, str } from '../../services/resources';
import {
  applySystemBars,
  readThemeColors,
  type ThemeColors,
} from '../../services/theme';

export interface ScreenRow {
  number: string;
  title: string;
  subtitle: string;
  module: string;
  mode: string;
  superficie: string;
  texto: string;
  textoSecundario: string;
  borde: string;
  primarioTexto: string;
}

export class IndexViewModel extends Observable {
  private unsubscribe: (() => void) | null = null;
  private rows: ScreenRow[] = [];

  constructor() {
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
    this.set('acento', colors.acento);
    this.set('onAcento', colors.onAcento);
    this.set('borde', colors.borde);

    this.set('eyebrow', str('eyebrow'));
    this.set('title', str('index_title'));
    this.set('subtitle', str('index_subtitle'));
    this.set('badge', str('index_badge'));
    this.set('footer', str('index_footer'));

    this.rows = this.buildRows(colors);
    this.set('screens', this.rows);
    applySystemBars(colors.fondo);
  }

  screenAt(index: number): ScreenRow | undefined {
    return this.rows[index];
  }

  dispose(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }

  private buildRows(colors: ThemeColors): ScreenRow[] {
    const base = {
      superficie: colors.superficie,
      texto: colors.texto,
      textoSecundario: colors.textoSecundario,
      borde: colors.borde,
      primarioTexto: colors.primarioTexto,
    };

    return [
      {
        ...base,
        number: '01',
        title: str('screen_horario_empty'),
        subtitle: str('screen_horario_empty_desc'),
        module: 'pages/horario/horario-page',
        mode: 'empty',
      },
      {
        ...base,
        number: '02',
        title: str('screen_horario_weekly'),
        subtitle: str('screen_horario_weekly_desc'),
        module: 'pages/horario/horario-page',
        mode: 'weekly',
      },
      {
        ...base,
        number: '03',
        title: str('screen_procesando'),
        subtitle: str('screen_procesando_desc'),
        module: 'pages/procesando/procesando-page',
        mode: '',
      },
      {
        ...base,
        number: '04',
        title: str('screen_vista_previa'),
        subtitle: str('screen_vista_previa_desc'),
        module: 'pages/vista-previa/vista-previa-page',
        mode: '',
      },
      {
        ...base,
        number: '05',
        title: str('screen_clase_form_create'),
        subtitle: str('screen_clase_form_create_desc'),
        module: 'pages/clase-form/clase-form-page',
        mode: 'create',
      },
      {
        ...base,
        number: '06',
        title: str('screen_clase_form_edit'),
        subtitle: str('screen_clase_form_edit_desc'),
        module: 'pages/clase-form/clase-form-page',
        mode: 'edit',
      },
      {
        ...base,
        number: '07',
        title: str('screen_error'),
        subtitle: str('screen_error_desc'),
        module: 'pages/error/error-page',
        mode: '',
      },
    ];
  }
}
