import { extractDay } from './ScheduleTableParser.js';

console.log('Testing extractDay:');
console.log('  "Lun 07:00–09:00" =>', extractDay('Lun 07:00–09:00'));
console.log('  "Mar 14:00–16:00" =>', extractDay('Mar 14:00–16:00'));
console.log('  "Mié 07:00–09:00" =>', extractDay('Mié 07:00–09:00'));
console.log('  "Jue 11:15–13:15" =>', extractDay('Jue 11:15–13:15'));
console.log('  "Vie 15:00–17:00" =>', extractDay('Vie 15:00–17:00'));
console.log('  "Lun" =>', extractDay('Lun'));
console.log('  "lun" =>', extractDay('lun'));