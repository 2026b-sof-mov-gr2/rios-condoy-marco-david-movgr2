import { FIXTURE_FRAGMENTS } from './ScheduleTableParser.test.js';
import { parseSchedule, groupIntoLines, detectColumns } from './ScheduleTableParser.js';

console.log('=== FRAGMENTS ===');
console.log(`Total fragments: ${FIXTURE_FRAGMENTS.length}`);

console.log('\n=== GROUP INTO LINES ===');
const lines = groupIntoLines(FIXTURE_FRAGMENTS);
console.log(`Lines detected: ${lines.length}`);
lines.forEach((line, i) => {
  console.log(`  Line ${i}: y=${line.y.toFixed(1)}, text="${line.text}"`);
  const cols = detectColumns(line);
  console.log(`    Columns: ${cols.length}`);
  cols.forEach((col, ci) => {
    const texts = col.fragments.map(f => f.text).join('|');
    console.log(`      Col ${ci}: x=${col.startX.toFixed(1)}-${col.endX.toFixed(1)} -> "${texts}"`);
  });
});

console.log('\n=== PARSE RESULT ===');
const result = parseSchedule(FIXTURE_FRAGMENTS);
console.log(`Rows: ${result.rows.length}`);
console.log(`Warnings: ${result.warnings.length}`);
result.warnings.forEach(w => console.log(`  Warning: ${w.code} - ${w.message}`));
result.rows.forEach((row, i) => {
  console.log(`  Row ${i}: ${row.codigo} | ${row.nombre} | ${row.docente} | ${row.aula} | slots=${row.slots?.length}`);
  row.slots?.forEach(s => console.log(`    Slot: dia=${s.dia} ${s.inicioMin}-${s.finMin}`));
});