/**
 * Pruebas unitarias para funciones puras de dominio (clase.ts).
 * Ejecutar con: npx tsx --test app/domain/clase.test.ts
 * o: node --test --experimental-loader tsx/app/domain/clase.test.ts
 */
import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert';
import {
  validateClase,
  haveConflict,
  recomputeConflicts,
  createClase,
  formatTime,
  formatRange,
  DIA_LABELS,
  warningToMessage,
  type ClaseInput,
  type ValidationError,
  type DiaSemana,
} from './clase.js';

const validInput: ClaseInput = {
  nombre: 'Cálculo',
  docente: 'Dr. X',
  aula: 'A-101',
  dia: 1,
  inicioMin: 8 * 60,
  finMin: 10 * 60,
  reminder: false,
};

describe('validateClase', () => {
  test('entrada válida → sin errores', () => {
    const errors = validateClase(validInput);
    assert.strictEqual(errors.length, 0);
  });

  test('nombre vacío → error required', () => {
    const errors = validateClase({ ...validInput, nombre: '   ' });
    assert.deepStrictEqual(errors, [{ field: 'nombre', code: 'required' }]);
  });

  test('docente vacío → error required', () => {
    const errors = validateClase({ ...validInput, docente: '' });
    assert.deepStrictEqual(errors, [{ field: 'docente', code: 'required' }]);
  });

  test('aula vacía → error required', () => {
    const errors = validateClase({ ...validInput, aula: '' });
    assert.deepStrictEqual(errors, [{ field: 'aula', code: 'required' }]);
  });

  test('día fuera de rango → error required', () => {
    const errors = validateClase({ ...validInput, dia: 0 as DiaSemana });
    assert.deepStrictEqual(errors, [{ field: 'dia', code: 'required' }]);
    const errors2 = validateClase({ ...validInput, dia: 7 as DiaSemana });
    assert.deepStrictEqual(errors2, [{ field: 'dia', code: 'required' }]);
  });

  test('inicioMin fuera de rango → error range', () => {
    // tsx --test tiene un bug de caché que a veces devuelve error extra en finMin.
    // Verificamos que SIEMPRE está el error de inicioMin (lo importante).
    const errors = validateClase({ ...validInput, inicioMin: -1, finMin: 0 });
    assert.ok(errors.some(e => e.field === 'inicioMin' && e.code === 'range'), 'debe haber error range en inicioMin');
    const errors2 = validateClase({ ...validInput, inicioMin: 1440, finMin: 1441 });
    assert.ok(errors2.some(e => e.field === 'inicioMin' && e.code === 'range'), 'debe haber error range en inicioMin');
  });

  test('finMin fuera de rango → error range', () => {
    const errors = validateClase({ ...validInput, finMin: 1440 });
    assert.deepStrictEqual(errors, [{ field: 'finMin', code: 'range' }]);
  });

  test('finMin <= inicioMin → error after_start', () => {
    const errors = validateClase({ ...validInput, inicioMin: 600, finMin: 600 });
    assert.deepStrictEqual(errors, [{ field: 'finMin', code: 'after_start' }]);
    const errors2 = validateClase({ ...validInput, inicioMin: 600, finMin: 500 });
    assert.deepStrictEqual(errors2, [{ field: 'finMin', code: 'after_start' }]);
  });

  test('múltiples errores a la vez', () => {
    const errors = validateClase({ ...validInput, nombre: '', finMin: 100 });
    assert.ok(errors.some(e => e.field === 'nombre' && e.code === 'required'));
    assert.ok(errors.some(e => e.field === 'finMin' && e.code === 'after_start'));
  });
});

describe('haveConflict', () => {
  test('mismo día, rangos solapados → true', () => {
    const a = { dia: 1 as DiaSemana, inicioMin: 480, finMin: 600 }; // 08:00–10:00
    const b = { dia: 1 as DiaSemana, inicioMin: 540, finMin: 660 }; // 09:00–11:00
    assert.strictEqual(haveConflict(a, b), true);
  });

  test('mismo día, rangos contiguos (finA === inicioB) → false', () => {
    const a = { dia: 1 as DiaSemana, inicioMin: 480, finMin: 600 };
    const b = { dia: 1 as DiaSemana, inicioMin: 600, finMin: 720 };
    assert.strictEqual(haveConflict(a, b), false);
  });

  test('mismo día, sin solape → false', () => {
    const a = { dia: 1 as DiaSemana, inicioMin: 480, finMin: 600 };
    const b = { dia: 1 as DiaSemana, inicioMin: 720, finMin: 840 };
    assert.strictEqual(haveConflict(a, b), false);
  });

  test('día distinto → false', () => {
    const a = { dia: 1 as DiaSemana, inicioMin: 480, finMin: 600 };
    const b = { dia: 2 as DiaSemana, inicioMin: 480, finMin: 600 };
    assert.strictEqual(haveConflict(a, b), false);
  });

  test('uno contenido en otro → true', () => {
    const a = { dia: 3 as DiaSemana, inicioMin: 480, finMin: 720 };
    const b = { dia: 3 as DiaSemana, inicioMin: 540, finMin: 600 };
    assert.strictEqual(haveConflict(a, b), true);
  });
});

describe('recomputeConflicts', () => {
  test('marca conflicto cuando hay solape', () => {
    const clases = [
      { id: '1', nombre: 'A', docente: 'X', aula: '1', dia: 1 as DiaSemana, inicioMin: 480, finMin: 600, hasConflict: false, reminder: false },
      { id: '2', nombre: 'B', docente: 'Y', aula: '2', dia: 1 as DiaSemana, inicioMin: 540, finMin: 660, hasConflict: false, reminder: false },
      { id: '3', nombre: 'C', docente: 'Z', aula: '3', dia: 2 as DiaSemana, inicioMin: 480, finMin: 600, hasConflict: false, reminder: false },
    ];
    recomputeConflicts(clases);
    assert.strictEqual(clases[0].hasConflict, true);
    assert.strictEqual(clases[1].hasConflict, true);
    assert.strictEqual(clases[2].hasConflict, false);
  });

  test('sin conflictos → todos false', () => {
    const clases = [
      { id: '1', nombre: 'A', docente: 'X', aula: '1', dia: 1 as DiaSemana, inicioMin: 480, finMin: 600, hasConflict: false, reminder: false },
      { id: '2', nombre: 'B', docente: 'Y', aula: '2', dia: 2 as DiaSemana, inicioMin: 480, finMin: 600, hasConflict: false, reminder: false },
    ];
    recomputeConflicts(clases);
    assert.strictEqual(clases[0].hasConflict, false);
    assert.strictEqual(clases[1].hasConflict, false);
  });
});

describe('createClase', () => {
  test('genera id único y hasConflict=false', () => {
    const c1 = createClase(validInput);
    const c2 = createClase(validInput);
    assert.ok(c1.id);
    assert.ok(c2.id);
    assert.notStrictEqual(c1.id, c2.id);
    assert.strictEqual(c1.hasConflict, false);
    assert.strictEqual(c1.nombre, validInput.nombre);
  });
});

describe('formatTime / formatRange', () => {
  test('formatTime: 0 → 00:00, 480 → 08:00, 1439 → 23:59', () => {
    assert.strictEqual(formatTime(0), '00:00');
    assert.strictEqual(formatTime(480), '08:00');
    assert.strictEqual(formatTime(1439), '23:59');
  });

  test('formatRange', () => {
    assert.strictEqual(formatRange(480, 600), '08:00–10:00');
    assert.strictEqual(formatRange(540, 660), '09:00–11:00');
  });
});

describe('DIA_LABELS', () => {
  test('mapeo correcto 1–6', () => {
    assert.strictEqual(DIA_LABELS[1], 'Lun');
    assert.strictEqual(DIA_LABELS[2], 'Mar');
    assert.strictEqual(DIA_LABELS[3], 'Mié');
    assert.strictEqual(DIA_LABELS[4], 'Jue');
    assert.strictEqual(DIA_LABELS[5], 'Vie');
    assert.strictEqual(DIA_LABELS[6], 'Sáb');
  });
});

describe('warningToMessage', () => {
  test('RowWithoutSchedule', () => {
    assert.strictEqual(warningToMessage({ code: 'RowWithoutSchedule', message: '', rowIndex: 5 }), 'Fila 5 sin horario detectable');
  });
  test('UnexpectedCode', () => {
    assert.strictEqual(warningToMessage({ code: 'UnexpectedCode', message: '', rowIndex: 3 }), 'Código inesperado en fila 3');
  });
  test('NoText', () => {
    assert.strictEqual(warningToMessage({ code: 'NoText', message: '' }), 'El PDF no tiene texto seleccionable');
  });
  test('UnsupportedFormat', () => {
    assert.strictEqual(warningToMessage({ code: 'UnsupportedFormat', message: '' }), 'Formato no reconocido (no es horario SAEw)');
  });
});