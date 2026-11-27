import { Observable, ObservableArray, Frame, Application, View, StackLayout, Label, Button } from '@nativescript/core';
import { Color } from '@nativescript/core';
import { onResourcesChanged, str, color } from '../../services/resources';
import { applySystemBars, readThemeColors } from '../../services/theme';
import { showToast, showAlert, showSingleChoice } from '../../services/native';

export interface ClassItem {
  id: string;
  nombre: string;
  docente: string;
  aula: string;
  dia: number; // 1-6 (Lun-Sáb)
  inicioMin: number;
  finMin: number;
  hasConflict: boolean;
}

const DIAS = ['day_1', 'day_2', 'day_3', 'day_4', 'day_5', 'day_6'] as const;

const SAMPLE_CLASSES: ClassItem[] = [
  {
    id: '1',
    nombre: 'Calidad de Software',
    docente: 'Dr. García',
    aula: 'A-301',
    dia: 1,
    inicioMin: 7 * 60,
    finMin: 9 * 60,
    hasConflict: false,
  },
  {
    id: '2',
    nombre: 'Aplicaciones Móviles',
    docente: 'Ing. López',
    aula: 'B-204',
    dia: 1,
    inicioMin: 9 * 60 + 15,
    finMin: 11 * 60 + 15,
    hasConflict: false,
  },
  {
    id: '3',
    nombre: 'Business Intelligence',
    docente: 'Dra. Martínez',
    aula: 'C-102',
    dia: 2,
    inicioMin: 14 * 60,
    finMin: 16 * 60,
    hasConflict: true,
  },
  {
    id: '4',
    nombre: 'Tecnologías de Seguridad',
    docente: 'Dr. Rodríguez',
    aula: 'A-301',
    dia: 3,
    inicioMin: 7 * 60,
    finMin: 9 * 60,
    hasConflict: false,
  },
  {
    id: '5',
    nombre: 'Construcción y Evolución de Software',
    docente: 'Ing. Torres',
    aula: 'B-204',
    dia: 4,
    inicioMin: 11 * 60 + 15,
    finMin: 13 * 60 + 15,
    hasConflict: false,
  },
  {
    id: '6',
    nombre: 'Calidad de Software (Lab)',
    docente: 'Dr. García',
    aula: 'Lab-1',
    dia: 5,
    inicioMin: 15 * 60,
    finMin: 17 * 60,
    hasConflict: false,
  },
];

export class HorarioViewModel extends Observable {
  private unsubscribe: (() => void) | null = null;
  private mode: 'empty' | 'weekly';
  private selectedDay = 1;
  private dayChipViews: View[] = [];

  constructor(mode: 'empty' | 'weekly') {
    super();
    this.mode = mode;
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
    this.set('onAcento', colors.onAcento);
    this.set('borde', colors.borde);
    this.set('error', colors.error);

    this.set('eyebrow', str('eyebrow'));
    this.set('backLabel', str('btn_back'));
    this.set('showBack', true);
    this.set('isEmpty', this.mode === 'empty');

    if (this.mode === 'empty') {
      this.set('title', str('horario_title'));
      this.set('subtitle', '');
      this.set('emptyTitle', str('empty_title'));
      this.set('emptySubtitle', str('empty_subtitle'));
      this.set('btnImportPdf', str('btn_import_pdf'));
      this.set('btnAddManual', str('btn_add_manual'));
      this.set('linkHelpPdf', str('link_help_pdf'));
    } else {
      this.set('title', str('horario_title'));
      this.set('subtitle', '');
      this.set('dayLabel', '');
      this.set('btnReimport', str('btn_reimport'));
      this.set('btnAddClass', str('btn_add_class'));
      this.set('noClassesToday', str('no_classes_today'));
      this.buildDayChips();
      this.buildClassesList();
    }

    applySystemBars(colors.fondo);
  }

  private buildDayChips(): void {
    const page = Frame.topmost()?.currentPage;
    if (!page) return;

    const chipsContainer = page.getViewById<StackLayout>('dayChips');
    if (!chipsContainer) return;

    this.dayChipViews.forEach(v => chipsContainer.removeChild(v));
    this.dayChipViews = [];

    const colors = readThemeColors();
    const today = new Date().getDay(); // 0=Dom, 1=Lun...
    const todayIndex = today === 0 ? 6 : today - 1;
    this.selectedDay = todayIndex + 1;

    DIAS.forEach((dayKey, index) => {
      const dayNumber = index + 1;
      const isSelected = dayNumber === this.selectedDay;

      const chip = new Label();
      chip.text = str(dayKey);
      chip.className = 'chip';
      chip.textAlignment = 'center';
      chip.verticalAlignment = 'middle';
      chip.padding = '8,6,8,6';
      chip.marginRight = 8;

      const bgColor = isSelected ? colors.acento : colors.superficie;
      const textColor = isSelected ? colors.onAcento : colors.texto;
      const borderColor = isSelected ? colors.acento : colors.borde;

      chip.backgroundColor = new Color(bgColor);
      chip.color = new Color(textColor);
      chip.borderColor = new Color(borderColor);
      chip.borderWidth = 1;

      chip.on('tap', () => {
        this.selectedDay = dayNumber;
        this.buildDayChips();
        this.buildClassesList();
      });

      chipsContainer.addChild(chip);
      this.dayChipViews.push(chip);
    });
  }

  private buildClassesList(): void {
    const page = Frame.topmost()?.currentPage;
    if (!page) return;

    const container = page.getViewById<StackLayout>('classesContainer');
    if (!container) return;

    while (container.getChildrenCount() > 0) {
      container.removeChild(container.getChildAt(0));
    }

    const dayClasses = SAMPLE_CLASSES
      .filter(c => c.dia === this.selectedDay)
      .sort((a, b) => a.inicioMin - b.inicioMin);

    this.set('hasClasses', dayClasses.length > 0);

    if (dayClasses.length === 0) return;

    const colors = readThemeColors();

    dayClasses.forEach(cls => {
      const card = new StackLayout();
      card.className = 'card-padded list-item';
      card.backgroundColor = colors.superficie;
      card.borderColor = new Color(cls.hasConflict ? colors.primario : colors.borde);
      card.borderWidth = cls.hasConflict ? 2 : 1;
      card.orientation = 'horizontal';

      // Hora a la izquierda
      const timeLabel = new Label();
      timeLabel.text = this.formatTimeRange(cls.inicioMin, cls.finMin);
      timeLabel.className = 'body-strong';
      timeLabel.color = new Color(cls.hasConflict ? colors.primario : colors.texto);
      timeLabel.width = 90;
      timeLabel.verticalAlignment = 'middle';

      // Info de la clase a la derecha
      const infoStack = new StackLayout();
      infoStack.orientation = 'vertical';

      const nameLabel = new Label();
      nameLabel.text = cls.nombre;
      nameLabel.className = 'body-strong';
      nameLabel.color = new Color(colors.texto);
      nameLabel.textWrap = true;

      const detailLabel = new Label();
      detailLabel.text = `${cls.aula} · ${cls.docente}${cls.hasConflict ? ' ⚠' : ''}`;
      detailLabel.className = 'caption';
      detailLabel.color = new Color(cls.hasConflict ? colors.error : colors.textoSecundario);
      detailLabel.textWrap = true;
      detailLabel.marginTop = 4;

      infoStack.addChild(nameLabel);
      infoStack.addChild(detailLabel);

      card.addChild(timeLabel);
      card.addChild(infoStack);

      card.on('tap', () => {
        Frame.topmost()?.navigate({
          moduleName: 'pages/clase-form/clase-form-page',
          context: { mode: 'edit', class: cls },
          animated: true,
        });
      });

      container.addChild(card);
    });
  }

  private formatTimeRange(inicio: number, fin: number): string {
    const hi = Math.floor(inicio / 60).toString().padStart(2, '0');
    const mi = (inicio % 60).toString().padStart(2, '0');
    const hf = Math.floor(fin / 60).toString().padStart(2, '0');
    const mf = (fin % 60).toString().padStart(2, '0');
    return `${hi}:${mi}–${hf}:${mf}`;
  }

  onImportPdfTap(): void {
    Frame.topmost()?.navigate({
      moduleName: 'pages/procesando/procesando-page',
      animated: true,
    });
  }

  onAddManualTap(): void {
    Frame.topmost()?.navigate({
      moduleName: 'pages/clase-form/clase-form-page',
      context: { mode: 'create' },
      animated: true,
    });
  }

  onAddClassTap(): void {
    Frame.topmost()?.navigate({
      moduleName: 'pages/clase-form/clase-form-page',
      context: { mode: 'create' },
      animated: true,
    });
  }

  onReimportTap(): void {
    showAlert({
      title: str('reimport_title'),
      message: str('reimport_message'),
      positiveText: str('btn_confirm'),
      negativeText: str('btn_cancel'),
      onPositive: () => {
        showToast(str('toast_imported'));
        this.mode = 'weekly';
        this.refresh();
      },
    });
  }

  onHelpTap(): void {
    showAlert({
      title: str('link_help_pdf'),
      message: str('help_pdf_text'),
      positiveText: str('btn_back'),
    });
  }

  onBackTap(): void {
    const frame = Frame.topmost();
    if (!frame) return;

    if (frame.canGoBack()) {
      frame.goBack();
    } else {
      frame.navigate({
        moduleName: 'pages/index/index-page',
        clearHistory: true,
      });
    }
  }

  dispose(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }
}