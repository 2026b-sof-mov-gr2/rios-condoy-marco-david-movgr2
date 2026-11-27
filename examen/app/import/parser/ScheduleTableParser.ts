/**
 * Parser de horario SAEw — TypeScript port de `ScheduleTableParser.kt`.
 * Lógica pura, sin dependencias de NativeScript/Android.
 * Entrada: PositionedText[] (fragmentos de PDFBox).
 * Salida: ParsedSchedule { rows, warnings }.
 */
import {
  PositionedText,
  ParsedSchedule,
  ParsedRow,
  ParsedSlot,
  ParserWarning,
  WarningCode,
} from './PositionedText';

// Re-export PositionedText for consumers
export type { PositionedText } from './PositionedText';

// ─────────────────────────────────────────────────────────────────────────────
// Constantes y utilidades
// ─────────────────────────────────────────────────────────────────────────────

export const Y_TOLERANCE = 5;      // puntos PDF para agrupar en misma línea
export const X_GAP_THRESHOLD = 30; // puntos PDF para separar columnas
export const HEADER_KEYWORDS = ['estudiante:', 'fecha:', 'horario', 'semestre', 'carrera', 'materia', 'docente', 'aula', 'día', 'hora'];

export const DAY_MAP: Record<string, number> = {
  lun: 1, lunes: 1,
  mar: 2, martes: 2,
  mié: 3, miercoles: 3,
  jue: 4, jueves: 4,
  vie: 5, viernes: 5,
  sáb: 6, sabado: 6, sábado: 6, sab: 6,
};

export const TIME_REGEX = /(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/;

export const CODE_REGEX = /^[A-Z]{2,4}\d{3,4}$/; // ej: SI2001, MAT101

export function toMin(h: number, m: number): number {
  return h * 60 + m;
}

export function parseTimeRange(text: string): { inicio: number; fin: number } | null {
  const m = text.match(TIME_REGEX);
  if (!m) return null;
  const h1 = parseInt(m[1], 10);
  const mi1 = parseInt(m[2], 10);
  const h2 = parseInt(m[3], 10);
  const mi2 = parseInt(m[4], 10);
  if (h1 < 0 || h1 > 23 || h2 < 0 || h2 > 23 || mi1 < 0 || mi1 > 59 || mi2 < 0 || mi2 > 59) return null;
  return { inicio: toMin(h1, mi1), fin: toMin(h2, mi2) };
}

export function parseDay(text: string): number | null {
  const norm = text.toLowerCase().replace(/[.\s]/g, '');
  return DAY_MAP[norm] ?? null;
}

/**
 * Extrae el día de un texto que puede contener hora (ej: "Lun 07:00–09:00").
 * Busca abreviaturas de día al inicio del texto.
 */
export function extractDay(text: string): number | null {
  const trimmed = text.trim();
  // Buscar patrón: día (3-4 letras) seguido de espacio y hora
  // Incluye "mié" (miércoles abreviado sin r)
  const match = trimmed.match(/^(lun|mar|mi[eé]r?|jue|vie|s[áa]b)/i);
  if (match) {
    return parseDay(match[1]);
  }
  // Fallback: intentar parseDay directo
  return parseDay(trimmed);
}

/**
 * Intenta separar nombre y docente cuando vienen en la misma columna.
 * Busca prefijos típicos de docente: Dr., Dra., Ing., Prof., Lic., Mg., PhD.
 */
export function splitNameAndTeacher(text: string): { nombre: string; docente: string } {
  const prefixes = ['Dr.', 'Dra.', 'Ing.', 'Prof.', 'Lic.', 'Mg.', 'PhD.', 'Ph.D.'];
  for (const prefix of prefixes) {
    const idx = text.indexOf(prefix);
    if (idx > 0) {
      // Encontrado prefijo de docente
      const nombre = text.slice(0, idx).trim();
      const docente = text.slice(idx).trim();
      return { nombre, docente };
    }
  }
  // No se encontró prefijo → todo es nombre
  return { nombre: text.trim(), docente: '' };
}

function isHeaderLine(text: string): boolean {
  const lower = text.toLowerCase();
  return HEADER_KEYWORDS.some(k => lower.includes(k));
}

function looksLikeStudentLine(text: string): boolean {
  return /^estudiante:/i.test(text.trim());
}

function looksLikeDateLine(text: string): boolean {
  return /^fecha:/i.test(text.trim());
}

// ─────────────────────────────────────────────────────────────────────────────
// Agrupación de fragmentos en líneas (por Y)
// ─────────────────────────────────────────────────────────────────────────────

interface TextLine {
  y: number;              // Y promedio de la línea
  fragments: PositionedText[];
  text: string;           // concatenado ordenado por X
}

export function groupIntoLines(fragments: PositionedText[]): TextLine[] {
  if (fragments.length === 0) return [];

  // Ordenar por Y descendente (PDF: 0,0 es inf-izq; mayor Y = más arriba)
  const sorted = [...fragments].sort((a, b) => b.y - a.y);

  const lines: TextLine[] = [];
  let currentLine: PositionedText[] = [sorted[0]];
  let currentY = sorted[0].y;

  for (let i = 1; i < sorted.length; i++) {
    const frag = sorted[i];
    if (Math.abs(frag.y - currentY) <= Y_TOLERANCE) {
      currentLine.push(frag);
      currentY = (currentY * (currentLine.length - 1) + frag.y) / currentLine.length;
    } else {
      // Cerrar línea actual
      lines.push(buildLine(currentLine));
      // Nueva línea
      currentLine = [frag];
      currentY = frag.y;
    }
  }
  if (currentLine.length > 0) lines.push(buildLine(currentLine));

  return lines;
}

export function buildLine(frags: PositionedText[]): TextLine {
  // Ordenar por X ascendente (izq → der)
  frags.sort((a, b) => a.x - b.x);
  const text = frags.map(f => f.text).join(' ');
  const y = frags.reduce((sum, f) => sum + f.y, 0) / frags.length;
  return { y, fragments: frags, text };
}

// ─────────────────────────────────────────────────────────────────────────────
// Detección de columnas por gaps en X
// ─────────────────────────────────────────────────────────────────────────────

interface Column {
  startX: number;
  endX: number;
  fragments: PositionedText[];
}

export function detectColumns(line: TextLine): Column[] {
  if (line.fragments.length <= 1) {
    return [{ startX: line.fragments[0]?.x ?? 0, endX: line.fragments[0]?.x ?? 0, fragments: line.fragments }];
  }

  const columns: Column[] = [];
  let currentCol: PositionedText[] = [line.fragments[0]];

  for (let i = 1; i < line.fragments.length; i++) {
    const prev = line.fragments[i - 1];
    const curr = line.fragments[i];
    const gap = curr.x - (prev.x + prev.width);

    if (gap > X_GAP_THRESHOLD) {
      columns.push({ startX: currentCol[0].x, endX: currentCol[currentCol.length - 1].x + currentCol[currentCol.length - 1].width, fragments: currentCol });
      currentCol = [curr];
    } else {
      currentCol.push(curr);
    }
  }
  if (currentCol.length > 0) {
    columns.push({ startX: currentCol[0].x, endX: currentCol[currentCol.length - 1].x + currentCol[currentCol.length - 1].width, fragments: currentCol });
  }
  return columns;
}

// ─────────────────────────────────────────────────────────────────────────────
// Parsing principal
// ─────────────────────────────────────────────────────────────────────────────

export function parseSchedule(fragments: PositionedText[]): ParsedSchedule {
  if (!fragments || fragments.length === 0) {
    return {
      rows: [],
      warnings: [{ code: 'NoText', message: 'El PDF no tiene texto seleccionable' }],
    };
  }

  const lines = groupIntoLines(fragments);
  const rows: ParsedRow[] = [];
  const warnings: ParserWarning[] = [];

  // Filtrar líneas de cabecera, estudiante, fecha
  const contentLines = lines.filter(l => {
    const t = l.text.trim();
    if (looksLikeStudentLine(t) || looksLikeDateLine(t)) return false;
    if (isHeaderLine(t) && t.length < 80) return false; // cabeceras cortas
    return t.length > 0;
  });

  if (contentLines.length === 0) {
    return {
      rows: [],
      warnings: [{ code: 'NoText', message: 'El PDF no tiene texto seleccionable tras filtrar cabeceras' }],
    };
  }

  let currentRow: Partial<ParsedRow> | null = null;

  for (let i = 0; i < contentLines.length; i++) {
    const line = contentLines[i];
    const columns = detectColumns(line);
    const colTexts = columns.map(c => c.fragments.map(f => f.text).join(' ').trim());

    // Buscar patrones en la línea
    const timeMatch = line.text.match(TIME_REGEX);
    // Usar extractDay que busca día al inicio del texto (ej: "Lun 07:00–09:00")
    const dayMatch = colTexts.find(t => extractDay(t) !== null);
    const codeMatch = colTexts.find(t => CODE_REGEX.test(t.trim()));

    // 1. Primero: si hay código de materia, guardar fila anterior y crear nueva
    if (codeMatch) {
      // Guardar fila anterior si existe y tiene slots
      if (currentRow && currentRow.nombre && currentRow.slots?.length) {
        rows.push(finalizeRow(currentRow));
      } else if (currentRow) {
        warnings.push({ code: 'RowWithoutSchedule', message: 'Fila sin horario detectable', rowIndex: rows.length, rawText: currentRow.nombre });
      }

      // Iniciar nueva fila con metadata
      let nombre = '';
      let docente = '';
      let aula = '';

      if (colTexts.length >= 5) {
        // Caso A: 5+ columnas separadas [cod, nombre, docente, aula, tiempo]
        nombre = colTexts[1] ?? '';
        docente = colTexts[2] ?? '';
        aula = colTexts[3] ?? '';
      } else if (colTexts.length === 4) {
        // Caso B o C: [cod, nombre|docente, aula, tiempo] o [cod, nombre, docente, aula]
        const { nombre: n, docente: d } = splitNameAndTeacher(colTexts[1] ?? '');
        if (d) {
          // Caso B: merged
          nombre = n;
          docente = d;
          aula = colTexts[2] ?? '';
        } else {
          // Caso C: columnas normales
          nombre = colTexts[1] ?? '';
          docente = colTexts[2] ?? '';
          aula = colTexts[3] ?? '';
        }
      } else if (colTexts.length === 3) {
        const { nombre: n, docente: d } = splitNameAndTeacher(colTexts[1] ?? '');
        nombre = n;
        docente = d;
        aula = colTexts[2] ?? '';
      } else {
        nombre = colTexts[1] ?? colTexts[0] ?? '';
        docente = '';
        aula = '';
      }

      currentRow = {
        codigo: codeMatch.trim(),
        nombre,
        docente,
        aula,
        dia: 1,
        inicioMin: 0,
        finMin: 0,
        slots: [],
      };
    }

    // 2. Luego: si hay hora+día, añadir slot a la fila actual
    if (timeMatch && dayMatch) {
      const parsedTime = parseTimeRange(timeMatch[0]);
      const day = extractDay(dayMatch);
      if (parsedTime && day !== null) {
        const slot: ParsedSlot = { dia: day, inicioMin: parsedTime.inicio, finMin: parsedTime.fin };

        if (currentRow) {
          currentRow.slots = currentRow.slots ?? [];
          currentRow.slots.push(slot);
        } else {
          // Slot sin fila anterior → crear fila mínima
          currentRow = {
            nombre: 'Sin nombre',
            docente: '',
            aula: '',
            dia: day,
            inicioMin: parsedTime.inicio,
            finMin: parsedTime.fin,
            slots: [slot],
          };
        }
      }
    }

    // 3. Línea continua (sin código ni hora) → anexar a campos vacíos
    if (currentRow && !codeMatch && !timeMatch) {
      if (!currentRow.docente && colTexts.length > 1) currentRow.docente = colTexts[1];
      else if (!currentRow.aula && colTexts.length > 2) currentRow.aula = colTexts[2];
    }
  }

  // Última fila
  if (currentRow && currentRow.nombre && currentRow.slots?.length) {
    rows.push(finalizeRow(currentRow));
  } else if (currentRow) {
    warnings.push({ code: 'RowWithoutSchedule', message: 'Fila sin horario detectable', rowIndex: rows.length, rawText: currentRow.nombre });
  }

  // Validar formato SAEw: debe haber al menos una fila con slots
  if (rows.length === 0) {
    warnings.push({ code: 'UnsupportedFormat', message: 'El archivo no parece ser el horario del SAEw' });
  }

  return { rows, warnings };
}

function finalizeRow(row: Partial<ParsedRow>): ParsedRow {
  // Expandir slots: cada slot genera una fila base con sus propios dia/inicio/fin
  // Pero mantenemos la estructura ParsedRow con array de slots
  return {
    nombre: row.nombre ?? 'Sin nombre',
    docente: row.docente ?? '',
    aula: row.aula ?? '',
    dia: row.dia ?? 1,
    inicioMin: row.inicioMin ?? 0,
    finMin: row.finMin ?? 0,
    codigo: row.codigo,
    slots: row.slots ?? [],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Mapeo a Clase[] (una Clase por slot) para el repositorio
// ─────────────────────────────────────────────────────────────────────────────

import { generateId } from '../../domain/clase';

export interface ParsedClase {
  id: string;
  nombre: string;
  docente: string;
  aula: string;
  dia: number;
  inicioMin: number;
  finMin: number;
  hasConflict: boolean;
  reminder: boolean;
}

export function parsedScheduleToClases(schedule: ParsedSchedule): ParsedClase[] {
  const clases: ParsedClase[] = [];

  for (const row of schedule.rows) {
    const base = {
      nombre: row.nombre,
      docente: row.docente,
      aula: row.aula,
      reminder: false,
      hasConflict: false,
    };

    if (row.slots && row.slots.length > 0) {
      // Una Clase por slot
      for (const slot of row.slots) {
        clases.push({
          id: generateId(),
          ...base,
          dia: slot.dia,
          inicioMin: slot.inicioMin,
          finMin: slot.finMin,
        });
      }
    } else if (row.inicioMin && row.finMin) {
      // Fallback: usar dia/inicio/fin de la fila
      clases.push({
        id: generateId(),
        ...base,
        dia: row.dia,
        inicioMin: row.inicioMin,
        finMin: row.finMin,
      });
    }
  }

  return clases;
}