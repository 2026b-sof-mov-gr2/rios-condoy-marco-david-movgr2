import { Observable, Frame, StackLayout, Label } from '@nativescript/core';
import { Color } from '@nativescript/core';
import { onResourcesChanged, str } from '../../services/resources';
import { applySystemBars, readThemeColors } from '../../services/theme';
import { showToast } from '../../services/native';
import { repo } from '../../data/repository';
import { createClase, recomputeConflicts, type ClaseInput } from '../../domain/clase';

interface Step {
  key: string;
  done: boolean;
}

const STEPS: Step[] = [
  { key: 'processing_step_1', done: false },
  { key: 'processing_step_2', done: false },
  { key: 'processing_step_3', done: false },
];

// Datos simulados que "resultarían" del parser del PDF
const PARSED_CLASSES: ClaseInput[] = [
  {
    nombre: 'Calidad de Software',
    docente: 'Dr. García',
    aula: 'A-301',
    dia: 1,
    inicioMin: 7 * 60,
    finMin: 9 * 60,
    reminder: false,
  },
  {
    nombre: 'Aplicaciones Móviles',
    docente: 'Ing. López',
    aula: 'B-204',
    dia: 1,
    inicioMin: 9 * 60 + 15,
    finMin: 11 * 60 + 15,
    reminder: false,
  },
  {
    nombre: 'Business Intelligence',
    docente: 'Dra. Martínez',
    aula: 'C-102',
    dia: 2,
    inicioMin: 14 * 60,
    finMin: 16 * 60,
    reminder: false,
  },
  {
    nombre: 'Tecnologías de Seguridad',
    docente: 'Dr. Rodríguez',
    aula: 'A-301',
    dia: 3,
    inicioMin: 7 * 60,
    finMin: 9 * 60,
    reminder: false,
  },
  {
    nombre: 'Construcción y Evolución de Software',
    docente: 'Ing. Torres',
    aula: 'B-204',
    dia: 4,
    inicioMin: 11 * 60 + 15,
    finMin: 13 * 60 + 15,
    reminder: false,
  },
  {
    nombre: 'Calidad de Software (Lab)',
    docente: 'Dr. García',
    aula: 'Lab-1',
    dia: 5,
    inicioMin: 15 * 60,
    finMin: 17 * 60,
    reminder: false,
  },
];

export class ProcesandoViewModel extends Observable {
  private unsubscribe: (() => void) | null = null;
  private currentStep = 0;
  private timerId: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    this.refresh();
    this.unsubscribe = onResourcesChanged(() => this.refresh());
    this.startProcessing();
  }

  refresh(): void {
    const colors = readThemeColors();

    this.set('fondo', colors.fondo);
    this.set('superficie', colors.superficie);
    this.set('texto', colors.texto);
    this.set('textoSecundario', colors.textoSecundario);
    this.set('primario', colors.primario);
    this.set('acento', colors.acento);

    this.set('title', str('processing_title'));
    this.set('fileName', 'horario-2026b.pdf');
    this.set('btnCancel', str('btn_cancel'));
    this.set('busy', true);

    applySystemBars(colors.fondo);
    this.buildSteps();
  }

  private buildSteps(): void {
    const page = Frame.topmost()?.currentPage;
    if (!page) return;

    const container = page.getViewById<StackLayout>('stepsContainer');
    if (!container) return;

    while (container.getChildrenCount() > 0) {
      container.removeChild(container.getChildAt(0));
    }

    const colors = readThemeColors();

    STEPS.forEach((step, index) => {
      const stepLayout = new StackLayout();
      stepLayout.orientation = 'horizontal';
      stepLayout.marginBottom = 12;
      stepLayout.horizontalAlignment = 'center';

      const checkLabel = new Label();
      checkLabel.text = step.done ? '✓' : '○';
      checkLabel.fontSize = 20;
      checkLabel.color = new Color(step.done ? colors.exito : colors.textoSecundario);
      checkLabel.marginRight = 12;
      checkLabel.verticalAlignment = 'middle';

      const textLabel = new Label();
      textLabel.text = str(step.key);
      textLabel.className = 'body';
      textLabel.color = new Color(step.done ? colors.texto : colors.textoSecundario);
      textLabel.verticalAlignment = 'middle';

      stepLayout.addChild(checkLabel);
      stepLayout.addChild(textLabel);
      container.addChild(stepLayout);
    });
  }

  private startProcessing(): void {
    this.advanceStep();
  }

  private advanceStep(): void {
    if (this.currentStep >= STEPS.length) {
      this.finishProcessing();
      return;
    }

    STEPS[this.currentStep].done = true;
    this.currentStep++;
    this.buildSteps();

    if (this.currentStep < STEPS.length) {
      this.timerId = setTimeout(() => this.advanceStep(), 1200);
    } else {
      this.timerId = setTimeout(() => this.finishProcessing(), 800);
    }
  }

  private finishProcessing(): void {
    // Simular guardado de clases parseadas en el repositorio
    const nuevasClases = PARSED_CLASSES.map(input => createClase(input));
    recomputeConflicts(nuevasClases);
    repo.replaceAllClases(nuevasClases);

    this.set('busy', false);
    showToast(str('toast_imported'));
    setTimeout(() => {
      Frame.topmost()?.navigate({
        moduleName: 'pages/vista-previa/vista-previa-page',
        animated: true,
      });
    }, 500);
  }

  onCancelTap(): void {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    Frame.topmost()?.goBack();
  }

  dispose(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }
}