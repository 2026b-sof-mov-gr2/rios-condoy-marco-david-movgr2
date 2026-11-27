import { Observable, Frame, Application, TextField } from '@nativescript/core';
import { onResourcesChanged, str } from '../../services/resources';
import { applySystemBars, readThemeColors } from '../../services/theme';
import { showToast, showAlert, showTimePicker, showSingleChoice } from '../../services/native';
import { repo } from '../../data/repository';
import { validateClase, createClase, recomputeConflicts, formatTime, formatRange, type Clase, type ClaseInput } from '../../domain/clase';

const DIAS_KEYS = ['day_1', 'day_2', 'day_3', 'day_4', 'day_5', 'day_6'] as const;
const DIAS_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export class ClaseFormViewModel extends Observable {
  private unsubscribe: (() => void) | null = null;
  private mode: 'create' | 'edit';
  private editingClass: Clase | null = null;
  private pageRef: any = null;
  private draftSaveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(mode: 'create' | 'edit', existingClass?: Clase) {
    super();
    this.mode = mode;
    this.editingClass = existingClass ?? null;
    this.initializeDefaults();
    this.refresh();
    this.unsubscribe = onResourcesChanged(() => this.refresh());
  }

  private initializeDefaults(): void {
    // Intentar restaurar borrador si es modo crear
    if (this.mode === 'create') {
      const draft = repo.getDraft();
      if (draft) {
        this.set('name', draft.nombre ?? '');
        this.set('teacher', draft.docente ?? '');
        this.set('room', draft.aula ?? '');
        this.set('dia', draft.dia ?? 1);
        this.set('inicioMin', draft.inicioMin ?? 7 * 60);
        this.set('finMin', draft.finMin ?? 9 * 60);
        this.set('reminder', draft.reminder ?? false);
      } else {
        this.set('name', '');
        this.set('teacher', '');
        this.set('room', '');
        this.set('dia', 1);
        this.set('inicioMin', 7 * 60);
        this.set('finMin', 9 * 60);
        this.set('reminder', false);
      }
    } else if (this.mode === 'edit' && this.editingClass) {
      this.set('name', this.editingClass.nombre);
      this.set('teacher', this.editingClass.docente);
      this.set('room', this.editingClass.aula);
      this.set('dia', this.editingClass.dia);
      this.set('inicioMin', this.editingClass.inicioMin);
      this.set('finMin', this.editingClass.finMin);
      this.set('reminder', this.editingClass.reminder ?? false);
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
    this.set('startText', formatTime(this.get('inicioMin')));
    this.set('endText', formatTime(this.get('finMin')));

    this.updateConflictBanner();

    applySystemBars(colors.fondo);
  }

  private updateConflictBanner(): void {
    const allClasses = repo.getClases();
    const testClass: Clase = {
      id: this.editingClass?.id ?? 'new',
      nombre: this.get('name'),
      docente: this.get('teacher'),
      aula: this.get('room'),
      dia: this.get('dia'),
      inicioMin: this.get('inicioMin'),
      finMin: this.get('finMin'),
      hasConflict: false,
      reminder: this.get('reminder'),
    };

    const conflict = allClasses.find(c =>
      c.id !== testClass.id &&
      c.dia === testClass.dia &&
      !(testClass.finMin <= c.inicioMin || testClass.inicioMin >= c.finMin)
    );

    this.set('hasConflict', !!conflict);

    if (conflict) {
      this.set('conflictText', str('conflict_banner', conflict.nombre, formatRange(conflict.inicioMin, conflict.finMin)));
    }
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

    // Guardar borrador en cada validación (debounced)
    this.scheduleDraftSave();
  }

  private scheduleDraftSave(): void {
    if (this.draftSaveTimer) {
      clearTimeout(this.draftSaveTimer);
    }
    this.draftSaveTimer = setTimeout(() => this.saveDraft(), 500);
  }

  private saveDraft(): void {
    if (this.mode === 'create') {
      const draft: ClaseInput = {
        nombre: this.get('name')?.trim() ?? '',
        docente: this.get('teacher')?.trim() ?? '',
        aula: this.get('room')?.trim() ?? '',
        dia: this.get('dia'),
        inicioMin: this.get('inicioMin'),
        finMin: this.get('finMin'),
        reminder: this.get('reminder'),
      };
      repo.setDraft(draft);
    }
  }

  private clearDraft(): void {
    if (this.draftSaveTimer) {
      clearTimeout(this.draftSaveTimer);
      this.draftSaveTimer = null;
    }
    repo.clearDraft();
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
      this.set('startText', formatTime(minutes));
      if (this.get('finMin') <= minutes) {
        this.set('finMin', minutes + 60);
        this.set('endText', formatTime(minutes + 60));
      }
      this.validateAll();
      this.updateConflictBanner();
      this.refresh();
    });
  }

  onEndTap(): void {
    showTimePicker(this.get('finMin'), (minutes) => {
      this.set('finMin', minutes);
      this.set('endText', formatTime(minutes));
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

    const input: ClaseInput = {
      nombre: name,
      docente: this.get('teacher')?.trim() ?? '',
      aula: this.get('room')?.trim() ?? '',
      dia: this.get('dia'),
      inicioMin,
      finMin,
      reminder: this.get('reminder'),
    };

    // Validación completa usando domain
    const errors = validateClase(input);
    if (errors.length > 0) {
      // Mostrar primer error
      const firstError = errors[0];
      if (firstError.field === 'nombre') {
        this.set('nameError', true);
        this.set('nameErrorText', str('error_required'));
      } else if (firstError.field === 'finMin' && firstError.code === 'after_start') {
        this.set('endError', true);
        this.set('endErrorText', str('error_time_range'));
      }
      return;
    }

    if (this.mode === 'create') {
      const newClass = createClase(input);
      repo.addClase(newClass);
      showToast(str('toast_saved'));
    } else {
      if (this.editingClass) {
        const updated: Clase = {
          ...this.editingClass,
          ...input,
        };
        repo.updateClase(updated);
        showToast(str('toast_updated'));
      }
    }

    this.clearDraft();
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
        if (this.editingClass) {
          repo.deleteClase(this.editingClass.id);
        }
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
          this.clearDraft();
          Frame.topmost()?.goBack();
        },
      });
    } else {
      this.clearDraft();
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
    if (this.draftSaveTimer) {
      clearTimeout(this.draftSaveTimer);
      this.draftSaveTimer = null;
    }
  }
}