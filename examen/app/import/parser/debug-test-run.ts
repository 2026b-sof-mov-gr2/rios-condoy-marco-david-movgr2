import { FIXTURE_FRAGMENTS } from './ScheduleTableParser.test.js';
import { parseSchedule } from './ScheduleTableParser.js';

console.log('Running parseSchedule...');
const result = parseSchedule(FIXTURE_FRAGMENTS);
console.log(`Rows: ${result.rows.length}`);
console.log(`Warnings: ${result.warnings.length}`);
result.warnings.forEach(w => console.log(`  ${w.code}: ${w.message}`));
result.rows.forEach((row, i) => {
  console.log(`  Row ${i}: codigo=${row.codigo}, nombre=${row.nombre}, docente=${row.docente}, aula=${row.aula}, slots=${row.slots?.length}`);
  row.slots?.forEach(s => console.log(`    Slot: dia=${s.dia} ${s.inicioMin}-${s.finMin}`));
});