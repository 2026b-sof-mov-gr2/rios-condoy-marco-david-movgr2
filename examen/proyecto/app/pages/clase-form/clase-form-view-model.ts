import { Observable, Frame, Application, TextField } from '@nativescript/core';
import { onResourcesChanged, str } from '../../services/resources';
import { applySystemBars, readThemeColors } from '../../services/theme';
import { showToast, showAlert, showTimePicker, showSingleChoice } from '../../services/native';

export interface ClassItem {
  id: string;
  nombre: string;
  docente: string;
  aula: string;
  dia: number;
  inicioMin: number;
  finMin: number;
  hasConflict: boolean;
}

const DIAS_KEYS = ['day_1', 'day_2', 'day_3', 'day_4', 'day_5', 'day_6'] as const;
const DIAS_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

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
];

function checkConflict(newClass: ClassItem, excludeId?: string): ClassItem | null {
  return SAMPLE_CLASSES.find(c =>
    c.id !== excludeId &&
    c.dia === newClass.dia &&
    !(
      newClass.finMin <= c.inicioMin ||
      newClass.inicioMin >= c.finMin
    )
  ) ?? null;
}

export class ClaseFormViewModel extends Observable {
  private unsubscribe: (() => void) | null = null;
  private mode: 'create' | 'edit';
  private editingClass: ClassItem | null = null;
  private pageRef: any = null;

  constructor(mode: 'create' | 'edit', existingClass?: ClassItem) {
    super();
    this.mode = mode;
    this.editingClass = existingClass ?? null;
    this.initializeDefaults();
    this.refresh();
    this.unsubscribe = onResourcesChanged(() => this.refresh());
  }

  private initializeDefaults(): void {
    if (this.mode === 'edit' && this.editingClass) {
      this.set('name', this.editingClass.nombre);
      this.set('teacher', this.editingClass.docente);
      this.set('room', this.editingClass.aula);
      this.set('dia', this.editingClass.dia);
      this.set('inicioMin', this.editingClass.inicioMin);
      this.set('finMin', this.editingClass.finMin);
      this.set('reminder', false);
    } else {
      this.set('name', '');
      this.set('teacher', '');
      this.set('room', '');
      this.set('dia', 1);
      this.set('inicioMin', 7 * 60);
      this.set('finMin', 9 * 60);
      this.set('reminder', false);
    }
    this.validateAll();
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
    this.set('onPrimario', colors.onPrimario)
    this.set('onAcento', colors.onAcento);
    this.set('borde', colors.borde);
    this.set('error', colors.error);
    this.set('exito', colors.exito);

    this.set('eyebrow', str('eyebrow'));
    this.set('backLabel', str('btn_back'));
    this.set('title', this.mode === 'create' ? str('add_title') : str('edit_title'));
    this.set('isEdit', this.mode === 'edit');

    this.set('fieldNameLabel', str('field_name'));
    this.set('fieldNameHint', str('field_name'));
    this.set('fieldTeacherLabel', str('field_teacher'));
    this.set('fieldTeacherHint', str('field_teacher'));
    this.set('fieldRoomLabel', str('field_room'));
    this.set('fieldRoomHint', str('field_room'));
    this.set('fieldDayLabel', str('field_day'));
    this.set('fieldStartLabel', str('field_start'));
    this.set('fieldEndLabel', str('field_end'));
    this.set('fieldReminderLabel', str('field_reminder'));

    this.set('btnCancel', str('btn_cancel'));
    this.set('btnSave', this.mode === 'create' ? str('btn_save') : str('btn_save_changes'));
    this.set('btnDelete', str('btn_delete'));

    this.set('dayText', str(DIAS_KEYS[this.get('dia') - 1]));
    this.set('startText', this.formatTime(this.get('inicioMin')));
    this.set('endText', this.formatTime(this.get('finMin')));

    this.updateConflictBanner();

    applySystemBars(colors.fondo);
  }

  private formatTime(minutes: number): string {
    const h = Math.floor(minutes / 60).toString().padStart(2, '0');
    const m = (minutes % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  }

  private updateConflictBanner(): void {
    const testClass: ClassItem = {
      id: this.editingClass?.id ?? 'new',
      nombre: this.get('name'),
      docente: this.get('teacher'),
      aula: this.get('room'),
      dia: this.get('dia'),
      inicioMin: this.get('inicioMin'),
      finMin: this.get('finMin'),
      hasConflict: false,
    };

    const conflict = checkConflict(testClass, this.editingClass?.id);
    this.set('hasConflict', !!conflict);

    if (conflict) {
      this.set('conflictText', str('conflict_banner', conflict.nombre, this.formatTimeRange(conflict.inicioMin, conflict.finMin)));
    }
  }

  private formatTimeRange(inicio: number, fin: number): string {
    return `${this.formatTime(inicio)}–${this.formatTime(fin)}`;
  }

  validateAll(): void {
    const name = this.get('name')?.trim() ?? '';
    const teacher = this.get('teacher')?.trim() ?? '';
    const room = this.get('room')?.trim() ?? '';
    const inicioMin = this.get('inicioMin');
    const finMin = this.get('finMin');

    this.set('nameError', !name);
    this.set('nameErrorText', str('error_required'));

    this.set('teacherError', false);
    this.set('teacherErrorText', '');

    this.set('roomError', false);
    this.set('roomErrorText', '');

    this.set('dayError', false);
    this.set('dayErrorText', '');

    this.set('startError', false);
    this.set('startErrorText', '');

    this.set('endError', finMin <= inicioMin);
    this.set('endErrorText', str('error_time_range'));
  }

  onDayTap(): void {
    const currentIndex = this.get('dia') - 1;
    const labels = DIAS_KEYS.map(k => str(k));

    showSingleChoice(
      str('field_day'),
      labels,
      currentIndex,
      str('btn_cancel'),
      (index) => {
        this.set('dia', index + 1);
        this.set('dayText', labels[index]);
        this.validateAll();
        this.updateConflictBanner();
        this.refresh();
      },
    );
  }

  onStartTap(): void {
    showTimePicker(this.get('inicioMin'), (minutes) => {
      this.set('inicioMin', minutes);
      this.set('startText', this.formatTime(minutes));
      if (this.get('finMin') <= minutes) {
        this.set('finMin', minutes + 60);
        this.set('endText', this.formatTime(minutes + 60));
      }
      this.validateAll();
      this.updateConflictBanner();
      this.refresh();
    });
  }

  onEndTap(): void {
    showTimePicker(this.get('finMin'), (minutes) => {
      this.set('finMin', minutes);
      this.set('endText', this.formatTime(minutes));
      this.validateAll();
      this.updateConflictBanner();
      this.refresh();
    });
  }

  onConflictTap(): void {
    // El banner es solo informativo, tap no hace nada especial
  }

  onSaveTap(): void {
    this.validateAll();

    const name = this.get('name')?.trim() ?? '';
    const finMin = this.get('finMin');
    const inicioMin = this.get('inicioMin');

    if (!name || finMin <= inicioMin) {
      return;
    }

    const toastKey = this.mode === 'create' ? 'toast_saved' : 'toast_updated';
    showToast(str(toastKey));

    Frame.topmost()?.navigate({
      moduleName: 'pages/horario/horario-page',
      context: { mode: 'weekly' },
      clearHistory: true,
      animated: true,
    });
  }

  onDeleteTap(): void {
    showAlert({
      title: str('delete_title'),
      message: str('delete_message', this.editingClass?.nombre ?? ''),
      positiveText: str('btn_delete'),
      negativeText: str('btn_cancel'),
      onPositive: () => {
        showToast(str('toast_deleted'));
        Frame.topmost()?.navigate({
          moduleName: 'pages/horario/horario-page',
          context: { mode: 'weekly' },
          clearHistory: true,
          animated: true,
        });
      },
    });
  }

  onCancelTap(): void {
    if (this.mode === 'edit') {
      showAlert({
        title: str('discard_title'),
        message: str('discard_message'),
        positiveText: str('btn_discard'),
        negativeText: str('btn_cancel'),
        onPositive: () => {
          Frame.topmost()?.goBack();
        },
      });
    } else {
      Frame.topmost()?.goBack();
    }
  }

  onBackTap(): void {
    this.onCancelTap();
  }

  focusTeacher(): void {
    const page = Frame.topmost()?.currentPage;
    const field = page?.getViewById<TextField>('teacherField');
    field?.focus();
  }

  focusRoom(): void {
    const page = Frame.topmost()?.currentPage;
    const field = page?.getViewById<TextField>('roomField');
    field?.focus();
  }

  focusDay(): void {
    // El día usa un selector, no un TextField
    this.onDayTap();
  }

  dispose(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }
}