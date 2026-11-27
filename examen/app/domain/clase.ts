/**
 * Dominio: modelo Clase y funciones puras de validación / detección de cruces.
 * Sin dependencias de NativeScript / Android; solo TypeScript estándar.
 * Probable con `node --test` (tsx).
 */

export type DiaSemana = 1 | 2 | 3 | 4 | 5 | 6; // Lun=1 … Sáb=6

export interface Clase {
  id: string;
  nombre: string;
  docente: string;
  aula: string;
  dia: DiaSemana;
  inicioMin: number; // minutos desde 00:00 (0–1439)
  finMin: number;    // minutos desde 00:00 (0–1439)
  hasConflict: boolean;
  reminder: boolean;
}

export type ClaseInput = Omit<Clase, 'id' | 'hasConflict'>;

export type ValidationError =
  | { field: 'nombre'; code: 'required' }
  | { field: 'docente'; code: 'required' }
  | { field: 'aula'; code: 'required' }
  | { field: 'dia'; code: 'required' }
  | { field: 'inicioMin'; code: 'range' }
  | { field: 'finMin'; code: 'range' }
  | { field: 'finMin'; code: 'after_start' };

export type WarningCode =
  | 'RowWithoutSchedule'
  | 'UnexpectedCode'
  | 'NoText'
  | 'UnsupportedFormat';

export interface Warning {
  code: WarningCode;
  message: string;
  rowIndex?: number;
}

/**
 * Valida una ClaseInput y devuelve lista de errores (vacío = válido).
 * Reglas:
 * - nombre, docente, aula: no vacíos (trim)
 * - dia: 1–6
 * - inicioMin, finMin: 0–1439
 * - finMin > inicioMin
 */
export function validateClase(input: ClaseInput): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!input.nombre?.trim()) {
    errors.push({ field: 'nombre', code: 'required' });
  }
  if (!input.docente?.trim()) {
    errors.push({ field: 'docente', code: 'required' });
  }
  if (!input.aula?.trim()) {
    errors.push({ field: 'aula', code: 'required' });
  }
  if (input.dia < 1 || input.dia > 6 || !Number.isInteger(input.dia)) {
    errors.push({ field: 'dia', code: 'required' });
  }
  if (!Number.isInteger(input.inicioMin) || input.inicioMin < 0 || input.inicioMin > 1439) {
    errors.push({ field: 'inicioMin', code: 'range' });
  }
  if (!Number.isInteger(input.finMin) || input.finMin < 0 || input.finMin > 1439) {
    errors.push({ field: 'finMin', code: 'range' });
  }
  if (input.finMin <= input.inicioMin) {
    errors.push({ field: 'finMin', code: 'after_start' });
  }

  return errors;
}

/**
 * Detecta si dos clases se solapan (mismo día y rangos de tiempo intersectados).
 * Regla: [inicioA, finA) ∩ [inicioB, finB) ≠ ∅
 */
export function haveConflict(a: Pick<Clase, 'dia' | 'inicioMin' | 'finMin'>, b: Pick<Clase, 'dia' | 'inicioMin' | 'finMin'>): boolean {
  if (a.dia !== b.dia) return false;
  return a.inicioMin < b.finMin && b.inicioMin < a.finMin;
}

/**
 * Recalcula `hasConflict` para todas las clases de la lista.
 * Mutación in-place; devuelve la misma lista por conveniencia.
 */
export function recomputeConflicts(clases: Clase[]): Clase[] {
  for (const c of clases) {
    c.hasConflict = clases.some(other => other.id !== c.id && haveConflict(c, other));
  }
  return clases;
}

/**
 * Genera un ID único simple (timestamp + random).
 */
export function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Crea una Clase completa a partir de input válido.
 */
export function createClase(input: ClaseInput): Clase {
  return {
    id: generateId(),
    ...input,
    hasConflict: false,
  };
}

/**
 * Formatea minutos como "HH:MM" (24h).
 */
export function formatTime(minutos: number): string {
  const h = Math.floor(minutos / 60).toString().padStart(2, '0');
  const m = (minutos % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Formatea rango "HH:MM–HH:MM".
 */
export function formatRange(inicio: number, fin: number): string {
  return `${formatTime(inicio)}–${formatTime(fin)}`;
}

/**
 * Etiqueta corta de día (Lun, Mar, …).
 */
export const DIA_LABELS: Record<DiaSemana, string> = {
  1: 'Lun',
  2: 'Mar',
  3: 'Mié',
  4: 'Jue',
  5: 'Vie',
  6: 'Sáb',
};

/**
 * Convierte código de aviso del parser a texto legible.
 */
export function warningToMessage(w: Warning): string {
  switch (w.code) {
    case 'RowWithoutSchedule':
      return `Fila ${w.rowIndex ?? '?'} sin horario detectable`;
    case 'UnexpectedCode':
      return `Código inesperado en fila ${w.rowIndex ?? '?'}`;
    case 'NoText':
      return 'El PDF no tiene texto seleccionable';
    case 'UnsupportedFormat':
      return 'Formato no reconocido (no es horario SAEw)';
  }
}