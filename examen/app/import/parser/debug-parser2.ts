import { FIXTURE_FRAGMENTS } from './ScheduleTableParser.test.js';
import { groupIntoLines, detectColumns, CODE_REGEX, parseTimeRange, parseDay } from './ScheduleTableParser.js';

const HEADER_KEYWORDS = ['estudiante:', 'fecha:', 'horario', 'semestre', 'carrera', 'materia', 'docente', 'aula', 'día', 'hora'];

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

const lines = groupIntoLines(FIXTURE_FRAGMENTS);
const contentLines = lines.filter(l => {
  const t = l.text.trim();
  if (looksLikeStudentLine(t) || looksLikeDateLine(t)) return false;
  if (isHeaderLine(t) && t.length < 80) return false;
  return t.length > 0;
});

console.log('Content lines:', contentLines.length);
contentLines.forEach((line, i) => {
  console.log(`\n--- Line ${i} ---`);
  console.log(`Text: "${line.text}"`);
  
  const columns = detectColumns(line);
  const colTexts = columns.map(c => c.fragments.map(f => f.text).join(' ').trim());
  console.log(`Columns: ${columns.length}`);
  colTexts.forEach((ct, ci) => console.log(`  Col ${ci}: "${ct}"`));

  const codeMatch = colTexts.find(t => CODE_REGEX.test(t.trim()));
  console.log(`Code match: ${codeMatch}`);

  const timeMatch = line.text.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
  console.log(`Time match: ${timeMatch ? timeMatch[0] : 'none'}`);

  const dayMatch = colTexts.find(t => parseDay(t) !== null);
  console.log(`Day match: ${dayMatch}`);
});