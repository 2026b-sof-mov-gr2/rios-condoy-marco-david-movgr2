import { FIXTURE_FRAGMENTS } from './ScheduleTableParser.test.js';
import { groupIntoLines, detectColumns, CODE_REGEX, TIME_REGEX, parseDay, parseTimeRange, splitNameAndTeacher } from './ScheduleTableParser.js';

// Inline helper functions
const HEADER_KEYWORDS = ['estudiante:', 'fecha:', 'horario', 'semestre', 'carrera', 'materia', 'docente', 'aula', 'día', 'hora'];
const DAY_MAP: Record<string, number> = {
  lun: 1, lunes: 1, mar: 2, martes: 2, mié: 3, miercoles: 3, mié: 3,
  jue: 4, jueves: 4, vie: 5, viernes: 5, sáb: 6, sabado: 6, sábado: 6, sab: 6,
};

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

function parseDayInline(text: string): number | null {
  const norm = text.toLowerCase().replace(/[.\s]/g, '');
  return DAY_MAP[norm] ?? null;
}

console.log('=== FRAGMENTS ===');
console.log(`Total: ${FIXTURE_FRAGMENTS.length}`);

console.log('\n=== LINES ===');
const lines = groupIntoLines(FIXTURE_FRAGMENTS);
lines.forEach((line, i) => {
  console.log(`Line ${i}: y=${line.y.toFixed(1)}, text="${line.text}"`);
});

console.log('\n=== CONTENT LINES (filtered) ===');
const contentLines = lines.filter(l => {
  const t = l.text.trim();
  if (looksLikeStudentLine(t) || looksLikeDateLine(t)) return false;
  if (isHeaderLine(t) && t.length < 80) return false;
  return t.length > 0;
});
console.log(`Content lines: ${contentLines.length}`);
contentLines.forEach((line, i) => console.log(`  ${i}: "${line.text}"`));

console.log('\n=== PARSING LOOP ===');
let currentRow: any = null;
const rows: any[] = [];
const warnings: any[] = [];

for (let i = 0; i < contentLines.length; i++) {
  const line = contentLines[i];
  const columns = detectColumns(line);
  const colTexts = columns.map(c => c.fragments.map(f => f.text).join(' ').trim());

  console.log(`\n--- Iteration ${i} ---`);
  console.log(`Line: "${line.text}"`);
  console.log(`colTexts:`, colTexts);

  const timeMatch = line.text.match(TIME_REGEX);
  const dayMatch = colTexts.find(t => parseDayInline(t) !== null);
  const codeMatch = colTexts.find(t => CODE_REGEX.test(t.trim()));

  console.log(`  timeMatch: ${timeMatch ? timeMatch[0] : 'none'}`);
  console.log(`  dayMatch: ${dayMatch}`);
  console.log(`  codeMatch: ${codeMatch}`);

  // 1. Primero: si hay código de materia
  if (codeMatch) {
    console.log(`  → CODE MATCH: ${codeMatch}`);
    if (currentRow && currentRow.nombre && currentRow.slots?.length) {
      console.log(`  → SAVING previous row: ${currentRow.nombre}`);
      rows.push(currentRow);
    } else if (currentRow) {
      console.log(`  → WARNING: RowWithoutSchedule for ${currentRow.nombre}`);
      warnings.push({ code: 'RowWithoutSchedule', message: 'Fila sin horario detectable', rawText: currentRow.nombre });
    }

    let nombre = '';
    let docente = '';
    let aula = '';

    if (colTexts.length >= 5) {
      nombre = colTexts[1] ?? '';
      docente = colTexts[2] ?? '';
      aula = colTexts[3] ?? '';
    } else if (colTexts.length === 4) {
      const { nombre: n, docente: d } = splitNameAndTeacher(colTexts[1] ?? '');
      if (d) {
        nombre = n;
        docente = d;
        aula = colTexts[2] ?? '';
      } else {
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
    console.log(`  → NEW currentRow:`, currentRow);
  }

  // 2. Luego: si hay hora+día
  if (timeMatch && dayMatch) {
    console.log(`  → TIME+DAY MATCH: ${timeMatch[0]}, day=${dayMatch}`);
    const parsedTime = parseTimeRange(timeMatch[0]);
    const day = parseDayInline(dayMatch);
    if (parsedTime && day !== null) {
      const slot = { dia: day, inicioMin: parsedTime.inicio, finMin: parsedTime.fin };
      console.log(`  → SLOT:`, slot);

      if (currentRow) {
        currentRow.slots = currentRow.slots ?? [];
        currentRow.slots.push(slot);
        console.log(`  → ADDED slot to currentRow, slots now: ${currentRow.slots.length}`);
      } else {
        currentRow = {
          nombre: 'Sin nombre',
          docente: '',
          aula: '',
          dia: day,
          inicioMin: parsedTime.inicio,
          finMin: parsedTime.fin,
          slots: [slot],
        };
        console.log(`  → CREATED minimal currentRow with slot`);
      }
    }
  }

  // 3. Línea continua
  if (currentRow && !codeMatch && !timeMatch) {
    if (!currentRow.docente && colTexts.length > 1) currentRow.docente = colTexts[1];
    else if (!currentRow.aula && colTexts.length > 2) currentRow.aula = colTexts[2];
  }
}

console.log('\n=== AFTER LOOP ===');
if (currentRow && currentRow.nombre && currentRow.slots?.length) {
  console.log(`→ SAVING last row: ${currentRow.nombre}`);
  rows.push(currentRow);
} else if (currentRow) {
  console.log(`→ WARNING last row: ${currentRow.nombre}`);
  warnings.push({ code: 'RowWithoutSchedule', message: 'Fila sin horario detectable', rawText: currentRow.nombre });
}

console.log(`\nRows: ${rows.length}`);
rows.forEach((r, i) => console.log(`  ${i}: ${r.codigo} - ${r.nombre} (slots: ${r.slots?.length})`));
console.log(`Warnings: ${warnings.length}`);
warnings.forEach(w => console.log(`  ${w.code}: ${w.message}`));