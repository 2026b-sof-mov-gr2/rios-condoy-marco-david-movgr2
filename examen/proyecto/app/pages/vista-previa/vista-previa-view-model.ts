import { Observable, Frame, StackLayout, Label, GridLayout, Button, VerticalAlignment } from '@nativescript/core';
import { Color } from '@nativescript/core';
import { onResourcesChanged, str } from '../../services/resources';
import { applySystemBars, readThemeColors } from '../../services/theme';
import { showToast, showAlert } from '../../services/native';

interface ClassItem {
  id: string;
  nombre: string;
  docente: string;
  aula: string;
  dia: number;
  inicioMin: number;
  finMin: number;
  hasConflict: boolean;
}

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

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export class VistaPreviaViewModel extends Observable {
  private unsubscribe: (() => void) | null = null;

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
    this.set('onPrimario', colors.onPrimario);
    this.set('onAcento', colors.onAcento);
    this.set('borde', colors.borde);
    this.set('error', colors.error);
    this.set('exito', colors.exito);

    this.set('eyebrow', str('eyebrow'));
    this.set('backLabel', str('btn_back'));
    this.set('title', str('review_title'));
    this.set('summary', str('review_summary', SAMPLE_CLASSES.length, SAMPLE_CLASSES.length, 1));
    this.set('classesLabel', str('screen_vista_previa_desc'));
    this.set('btnCancel', str('btn_cancel'));
    this.set('btnConfirm', str('btn_confirm'));

    applySystemBars(colors.fondo);
    this.buildClassesList();
  }

  private buildClassesList(): void {
    const page = Frame.topmost()?.currentPage;
    if (!page) return;

    const container = page.getViewById<StackLayout>('classesContainer');
    if (!container) return;

    while (container.getChildrenCount() > 0) {
      container.removeChild(container.getChildAt(0));
    }

    const colors = readThemeColors();

    SAMPLE_CLASSES.forEach(cls => {
      const card = new GridLayout();
      card.columns = 'auto,*,auto,auto';
      card.className = 'card-padded list-item';
      card.backgroundColor = colors.superficie;
      card.borderColor = cls.hasConflict ? colors.primario : colors.borde;
      card.borderWidth = cls.hasConflict ? 2 : 1;

      // Barra de color lateral
      const colorBar = new StackLayout();
      colorBar.width = 6;
      colorBar.backgroundColor = new Color(cls.hasConflict ? colors.acento : colors.primario);
      GridLayout.setColumn(colorBar, 0);
      GridLayout.setRow(colorBar, 0);

      // Info principal
      const infoStack = new StackLayout();
      infoStack.orientation = 'vertical';
      GridLayout.setColumn(infoStack, 1);
      GridLayout.setRow(infoStack, 0);

      const nameLabel = new Label();
      nameLabel.text = cls.nombre;
      nameLabel.className = 'body-strong';
      nameLabel.color = new Color(colors.texto);
      nameLabel.textWrap = true;

      const detailLabel = new Label();
      detailLabel.text = `${cls.aula} · ${cls.docente}`;
      detailLabel.className = 'caption';
      detailLabel.color = new Color(colors.textoSecundario);
      detailLabel.textWrap = true;
      detailLabel.marginTop = 2;

      infoStack.addChild(nameLabel);
      infoStack.addChild(detailLabel);

      // Día y hora
      const timeStack = new StackLayout();
      timeStack.orientation = 'vertical';
      timeStack.horizontalAlignment = 'right';
      GridLayout.setColumn(timeStack, 2);
      GridLayout.setRow(timeStack, 0);

      const dayLabel = new Label();
      dayLabel.text = DIAS[cls.dia - 1];
      dayLabel.className = 'caption-strong';
      dayLabel.color = new Color(colors.textoSecundario);

      const timeLabel = new Label();
      timeLabel.text = this.formatTimeRange(cls.inicioMin, cls.finMin);
      timeLabel.className = 'caption';
      timeLabel.color = new Color(colors.textoSecundario);
      timeLabel.marginTop = 2;

      timeStack.addChild(dayLabel);
      timeStack.addChild(timeLabel);

      // Etiqueta de revisar + botón editar
      const actionStack = new StackLayout();
      actionStack.orientation = 'vertical';
      actionStack.horizontalAlignment = 'right';
      GridLayout.setColumn(actionStack, 3);
      GridLayout.setRow(actionStack, 0);

      if (cls.hasConflict) {
        const reviewLabel = new Label();
        reviewLabel.text = str('tag_review');
        reviewLabel.className = 'chip';
        reviewLabel.color = new Color(colors.onAcento);
        reviewLabel.backgroundColor = new Color(colors.acento);
        reviewLabel.horizontalAlignment = 'right';
        reviewLabel.marginBottom = 4;
        actionStack.addChild(reviewLabel);
      }

      const editBtn = new Button();
      editBtn.text = '✎';
      editBtn.fontSize = 18;
      editBtn.backgroundColor = 'transparent';
      editBtn.color = new Color(colors.primarioTexto);
      editBtn.width = 40;
      editBtn.height = 40;
      editBtn.horizontalAlignment = 'right';
      editBtn.on('tap', () => {
        Frame.topmost()?.navigate({
          moduleName: 'pages/clase-form/clase-form-page',
          context: { mode: 'edit', class: cls },
          animated: true,
        });
      });
      actionStack.addChild(editBtn);

      card.addChild(colorBar);
      card.addChild(infoStack);
      card.addChild(timeStack);
      card.addChild(actionStack);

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

  onConfirmTap(): void {
    showToast(str('toast_imported'));
    Frame.topmost()?.navigate({
      moduleName: 'pages/horario/horario-page',
      context: { mode: 'weekly' },
      clearHistory: true,
      animated: true,
    });
  }

  onCancelTap(): void {
    showAlert({
      title: str('discard_title'),
      message: str('discard_message'),
      positiveText: str('btn_discard'),
      negativeText: str('btn_cancel'),
      onPositive: () => {
        Frame.topmost()?.navigate({
          moduleName: 'pages/horario/horario-page',
          context: { mode: 'empty' },
          clearHistory: true,
          animated: true,
        });
      },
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