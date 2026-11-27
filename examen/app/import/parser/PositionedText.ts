/**
 * Fragmento de texto con posición en la página (salida de PDFBox).
 * Equivalente a `PositionedText.kt` del parser Kotlin.
 */
export interface PositionedText {
  page: number;      // 1-based page index
  x: number;         // coordenada X (puntos PDF, origen esquina inf-izq)
  y: number;         // coordenada Y (puntos PDF, origen esquina inf-izq)
  width: number;     // ancho del fragmento
  text: string;      // contenido de texto
}

/**
 * Fila parseada del horario (una sesión de clase).
 * Equivalente a `ParsedRow` / parte de `ParsedSchedule` en Kotlin.
 */
export interface ParsedRow {
  nombre: string;
  docente: string;
  aula: string;
  dia: number;       // 1=Lun ... 6=Sáb
  inicioMin: number; // minutos desde 00:00
  finMin: number;    // minutos desde 00:00
  codigo?: string;   // código de materia si se detecta
  slots: ParsedSlot[]; // sesiones (una fila puede tener múltiples slots)
}

/**
 * Slot individual dentro de una fila (un bloque horario).
 */
export interface ParsedSlot {
  dia: number;
  inicioMin: number;
  finMin: number;
}

/**
 * Códigos de aviso del parser.
 */
export type WarningCode =
  | 'NoText'
  | 'UnsupportedFormat'
  | 'RowWithoutSchedule'
  | 'UnexpectedCode';

export interface ParserWarning {
  code: WarningCode;
  message: string;
  rowIndex?: number;    // índice de fila (0-based) donde ocurrió
  rawText?: string;     // texto original relacionado
}

/**
 * Resultado completo del parser.
 * Equivalente a `ParsedSchedule.kt`.
 */
export interface ParsedSchedule {
  rows: ParsedRow[];
  warnings: ParserWarning[];
}

/**
 * Clase de dominio lista para guardar (equivalente a `Clase` en domain/clase.ts).
 * El parser produce `ParsedRow[]` que luego se mapean a `Clase[]` (una Clase por slot).
 */
export interface ParsedClase {
  nombre: string;
  docente: string;
  aula: string;
  dia: number;
  inicioMin: number;
  finMin: number;
  hasConflict: false; // se calcula después con recomputeConflicts
  reminder: false;
}