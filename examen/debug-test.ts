const input = { nombre: 'Cálculo', docente: 'Dr. X', aula: 'A-101', dia: 1, inicioMin: 480, finMin: 600, reminder: false };
const testInput = { ...input, inicioMin: -1, finMin: 0 };
console.log('testInput:', JSON.stringify(testInput));
console.log('finMin:', testInput.finMin);
console.log('Number.isInteger(0):', Number.isInteger(0));
console.log('0 < 0:', 0 < 0);
console.log('0 > 1439:', 0 > 1439);

// Now test the actual validation
import { validateClase } from './app/domain/clase.js';
const result = validateClase(testInput);
console.log('Validation result:', JSON.stringify(result));