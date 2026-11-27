import { Observable, Frame, StackLayout, Label, Application, AndroidActivityResultEventData } from '@nativescript/core';
import { Color } from '@nativescript/core';
import { onResourcesChanged, str } from '../../services/resources';
import { applySystemBars, readThemeColors } from '../../services/theme';
import { showToast, extractPdfText, PdfPickerResult } from '../../services/native';
import { repo } from '../../data/repository';
import { createClase, recomputeConflicts, type ClaseInput, type Clase } from '../../domain/clase';
import { parseSchedule, parsedScheduleToClases, PositionedText } from '../../import/parser/ScheduleTableParser';

interface Step {
  key: string;
  done: boolean;
}

const STEPS: Step[] = [
  { key: 'processing_step_1', done: false },
  { key: 'processing_step_2', done: false },
  { key: 'processing_step_3', done: false },
];

// Datos simulados para modo demo (cuando no hay PDF real)
const DEMO_CLASSES: ClaseInput[] = [
  { nombre: 'Calidad de Software', docente: 'Dr. García', aula: 'A-301', dia: 1, inicioMin: 7 * 60, finMin: 9 * 60, reminder: false },
  { nombre: 'Aplicaciones Móviles', docente: 'Ing. López', aula: 'B-204', dia: 1, inicioMin: 9 * 60 + 15, finMin: 11 * 60 + 15, reminder: false },
  { nombre: 'Business Intelligence', docente: 'Dra. Martínez', aula: 'C-102', dia: 2, inicioMin: 14 * 60, finMin: 16 * 60, reminder: false },
  { nombre: 'Tecnologías de Seguridad', docente: 'Dr. Rodríguez', aula: 'A-301', dia: 3, inicioMin: 7 * 60, finMin: 9 * 60, reminder: false },
  { nombre: 'Construcción y Evolución de Software', docente: 'Ing. Torres', aula: 'B-204', dia: 4, inicioMin: 11 * 60 + 15, finMin: 13 * 60 + 15, reminder: false },
  { nombre: 'Calidad de Software (Lab)', docente: 'Dr. García', aula: 'Lab-1', dia: 5, inicioMin: 15 * 60, finMin: 17 * 60, reminder: false },
];

export class ProcesandoViewModel extends Observable {
  private unsubscribe: (() => void) | null = null;
  private currentStep = 0;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private pdfUri: string | null = null;
  private pdfName: string = '';
  private isDemoMode = false;

  constructor(pdfUri?: string, pdfName?: string) {
    super();
    this.pdfUri = pdfUri ?? null;
    this.pdfName = pdfName ?? 'horario-2026b.pdf';
    this.isDemoMode = !pdfUri;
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
    this.set('fileName', this.pdfName);
    this.set('btnCancel', str('btn_cancel'));
    this.set('busy', true);
    this.set('isDemoMode', this.isDemoMode);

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
    if (this.isDemoMode) {
      // Modo demo: simular pasos con timer
      this.advanceStep();
    } else {
      // Modo real: extraer PDF → parsear → guardar
      this.processRealPdf();
    }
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

  private async processRealPdf(): Promise<void> {
    if (!this.pdfUri) {
      this.finishWithError('No hay URI de PDF');
      return;
    }

    try {
      // Paso 1: Leyendo archivo
      STEPS[0].done = true;
      this.currentStep = 1;
      this.buildSteps();

      // Extraer texto con posiciones del PDF
      const jsonString = await extractPdfText(this.pdfUri);
      console.log('PDF extraído, longitud JSON:', jsonString.length);

      // Paso 2: Detectando materias
      STEPS[1].done = true;
      this.currentStep = 2;
      this.buildSteps();

      // Parsear JSON a PositionedText[]
      const fragments = this.parseFragments(jsonString);
      console.log('Fragmentos parseados:', fragments.length);

      // Paso 3: Armado horario
      STEPS[2].done = true;
      this.currentStep = 3;
      this.buildSteps();

      // Parsear horario con ScheduleTableParser
      const parsed = parseSchedule(fragments);
      console.log('Filas parseadas:', parsed.rows.length);
      console.log('Avisos:', parsed.warnings.length);

      if (parsed.rows.length === 0) {
        // No se detectaron materias → error
        const hasNoText = parsed.warnings.some(w => w.code === 'NoText');
        const hasUnsupported = parsed.warnings.some(w => w.code === 'UnsupportedFormat');
        this.finishWithError(hasNoText ? 'error_no_text' : (hasUnsupported ? 'error_unsupported' : 'error_unsupported'));
        return;
      }

      // Convertir a Clase[] y guardar
      const clases = parsedScheduleToClases(parsed) as Clase[];
      recomputeConflicts(clases);
      repo.replaceAllClases(clases);

      // Guardar estado de navegación para restaurar en Vista Previa
      const { ApplicationSettings } = require('@nativescript/core');
      ApplicationSettings.setBoolean('last_import_was_real', true);

      this.finishProcessing();
    } catch (error) {
      console.error('Error procesando PDF:', error);
      this.finishWithError('error_unsupported');
    }
  }

  private parseFragments(jsonString: string): PositionedText[] {
    try {
      const arr = JSON.parse(jsonString);
      return arr.map((f: any) => ({
        page: f.page,
        x: f.x,
        y: f.y,
        width: f.width,
        text: f.text,
      }));
    } catch (e) {
      console.error('Error parseando fragmentos JSON:', e);
      return [];
    }
  }

  private finishProcessing(): void {
    this.set('busy', false);
    showToast(str('toast_imported'));
    setTimeout(() => {
      Frame.topmost()?.navigate({
        moduleName: 'pages/vista-previa/vista-previa-page',
        animated: true,
      });
    }, 500);
  }

  private finishWithError(errorKey: string): void {
    this.set('busy', false);
    Frame.topmost()?.navigate({
      moduleName: 'pages/error/error-page',
      context: { errorType: errorKey },
      animated: true,
    });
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