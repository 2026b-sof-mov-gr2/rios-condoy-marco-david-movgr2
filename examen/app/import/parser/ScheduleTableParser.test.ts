/**
 * Pruebas para ScheduleTableParser — port de `ScheduleTableParserTest.kt`.
 * Ejecutar con: npx tsx --test app/import/parser/ScheduleTableParser.test.ts
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { parseSchedule, parsedScheduleToClases, PositionedText } from './ScheduleTableParser.js';

// ─────────────────────────────────────────────────────────────────────────────
// Fixture: datos simulados equivalentes a saew-horario-2026b.tsv
// Columnas: page, x, y, width, text
// ─────────────────────────────────────────────────────────────────────────────

export const FIXTURE_FRAGMENTS: PositionedText[] = [
  // Página 1 - Cabeceras (se descartan)
  { page: 1, x: 50, y: 750, width: 200, text: 'Estudiante: Juan Pérez' },
  { page: 1, x: 50, y: 730, width: 200, text: 'Fecha: 2026-01-15' },
  { page: 1, x: 50, y: 700, width: 100, text: 'Materia' },
  { page: 1, x: 200, y: 700, width: 150, text: 'Docente' },
  { page: 1, x: 400, y: 700, width: 100, text: 'Aula' },
  { page: 1, x: 550, y: 700, width: 150, text: 'Día / Hora' },

  // Fila 1: SI2001 - Calidad de Software
  { page: 1, x: 50, y: 650, width: 80, text: 'SI2001' },
  { page: 1, x: 200, y: 650, width: 200, text: 'Calidad de Software' },
  { page: 1, x: 400, y: 650, width: 100, text: 'Dr. García' },
  { page: 1, x: 550, y: 650, width: 80, text: 'A-301' },
  { page: 1, x: 700, y: 650, width: 150, text: 'Lun 07:00–09:00' },

  // Fila 2: SI2002 - Aplicaciones Móviles
  { page: 1, x: 50, y: 600, width: 80, text: 'SI2002' },
  { page: 1, x: 200, y: 600, width: 200, text: 'Aplicaciones Móviles' },
  { page: 1, x: 400, y: 600, width: 100, text: 'Ing. López' },
  { page: 1, x: 550, y: 600, width: 80, text: 'B-204' },
  { page: 1, x: 700, y: 600, width: 150, text: 'Lun 09:15–11:15' },

  // Fila 3: SI2003 - Business Intelligence (con cruce)
  { page: 1, x: 50, y: 550, width: 80, text: 'SI2003' },
  { page: 1, x: 200, y: 550, width: 200, text: 'Business Intelligence' },
  { page: 1, x: 400, y: 550, width: 100, text: 'Dra. Martínez' },
  { page: 1, x: 550, y: 550, width: 80, text: 'C-102' },
  { page: 1, x: 700, y: 550, width: 150, text: 'Mar 14:00–16:00' },

  // Fila 4: SI2004 - Tecnologías de Seguridad
  { page: 1, x: 50, y: 500, width: 80, text: 'SI2004' },
  { page: 1, x: 200, y: 500, width: 200, text: 'Tecnologías de Seguridad' },
  { page: 1, x: 400, y: 500, width: 100, text: 'Dr. Rodríguez' },
  { page: 1, x: 550, y: 500, width: 80, text: 'A-301' },
  { page: 1, x: 700, y: 500, width: 150, text: 'Mié 07:00–09:00' },

  // Fila 5: SI2005 - Construcción y Evolución de Software
  { page: 1, x: 50, y: 450, width: 80, text: 'SI2005' },
  { page: 1, x: 200, y: 450, width: 200, text: 'Construcción y Evolución de Software' },
  { page: 1, x: 400, y: 450, width: 100, text: 'Ing. Torres' },
  { page: 1, x: 550, y: 450, width: 80, text: 'B-204' },
  { page: 1, x: 700, y: 450, width: 150, text: 'Jue 11:15–13:15' },

  // Fila 6: SI2006 - Calidad de Software (Lab)
  { page: 1, x: 50, y: 400, width: 80, text: 'SI2006' },
  { page: 1, x: 200, y: 400, width: 200, text: 'Calidad de Software (Lab)' },
  { page: 1, x: 400, y: 400, width: 100, text: 'Dr. García' },
  { page: 1, x: 550, y: 400, width: 80, text: 'Lab-1' },
  { page: 1, x: 700, y: 400, width: 150, text: 'Vie 15:00–17:00' },
];

// ─────────────────────────────────────────────────────────────────────────────
// Tests
// ─────────────────────────────────────────────────────────────────────────────

describe('ScheduleTableParser', () => {
  test('parseSchedule devuelve 6 filas parseadas', () => {
    const result = parseSchedule(FIXTURE_FRAGMENTS);
    assert.strictEqual(result.rows.length, 6, 'Debe detectar 6 materias');
  });

  test('primera fila: SI2001 - Calidad de Software', () => {
    const result = parseSchedule(FIXTURE_FRAGMENTS);
    const row = result.rows[0];
    assert.strictEqual(row.codigo, 'SI2001');
    assert.strictEqual(row.nombre, 'Calidad de Software');
    assert.strictEqual(row.docente, 'Dr. García');
    assert.strictEqual(row.aula, 'A-301');
    assert.ok(row.slots && row.slots.length > 0);
    const slot = row.slots[0];
    assert.strictEqual(slot.dia, 1); // Lun
    assert.strictEqual(slot.inicioMin, 7 * 60); // 07:00
    assert.strictEqual(slot.finMin, 9 * 60); // 09:00
  });

  test('segunda fila: SI2002 - Aplicaciones Móviles', () => {
    const result = parseSchedule(FIXTURE_FRAGMENTS);
    const row = result.rows[1];
    assert.strictEqual(row.codigo, 'SI2002');
    assert.strictEqual(row.nombre, 'Aplicaciones Móviles');
    assert.strictEqual(row.docente, 'Ing. López');
    assert.strictEqual(row.aula, 'B-204');
    const slot = row.slots[0];
    assert.strictEqual(slot.dia, 1);
    assert.strictEqual(slot.inicioMin, 9 * 60 + 15); // 09:15
    assert.strictEqual(slot.finMin, 11 * 60 + 15); // 11:15
  });

  test('tercera fila: SI2003 - Business Intelligence (Martes)', () => {
    const result = parseSchedule(FIXTURE_FRAGMENTS);
    const row = result.rows[2];
    assert.strictEqual(row.codigo, 'SI2003');
    assert.strictEqual(row.nombre, 'Business Intelligence');
    assert.strictEqual(row.docente, 'Dra. Martínez');
    assert.strictEqual(row.aula, 'C-102');
    const slot = row.slots[0];
    assert.strictEqual(slot.dia, 2); // Mar
    assert.strictEqual(slot.inicioMin, 14 * 60); // 14:00
    assert.strictEqual(slot.finMin, 16 * 60); // 16:00
  });

  test('cuarta fila: SI2004 - Tecnologías de Seguridad (Miércoles)', () => {
    const result = parseSchedule(FIXTURE_FRAGMENTS);
    const row = result.rows[3];
    assert.strictEqual(row.codigo, 'SI2004');
    assert.strictEqual(row.nombre, 'Tecnologías de Seguridad');
    assert.strictEqual(row.docente, 'Dr. Rodríguez');
    assert.strictEqual(row.aula, 'A-301');
    const slot = row.slots[0];
    assert.strictEqual(slot.dia, 3); // Mié
    assert.strictEqual(slot.inicioMin, 7 * 60);
    assert.strictEqual(slot.finMin, 9 * 60);
  });

  test('quinta fila: SI2005 - Construcción y Evolución (Jueves)', () => {
    const result = parseSchedule(FIXTURE_FRAGMENTS);
    const row = result.rows[4];
    assert.strictEqual(row.codigo, 'SI2005');
    assert.strictEqual(row.nombre, 'Construcción y Evolución de Software');
    assert.strictEqual(row.docente, 'Ing. Torres');
    assert.strictEqual(row.aula, 'B-204');
    const slot = row.slots[0];
    assert.strictEqual(slot.dia, 4); // Jue
    assert.strictEqual(slot.inicioMin, 11 * 60 + 15);
    assert.strictEqual(slot.finMin, 13 * 60 + 15);
  });

  test('sexta fila: SI2006 - Calidad de Software Lab (Viernes)', () => {
    const result = parseSchedule(FIXTURE_FRAGMENTS);
    const row = result.rows[5];
    assert.strictEqual(row.codigo, 'SI2006');
    assert.strictEqual(row.nombre, 'Calidad de Software (Lab)');
    assert.strictEqual(row.docente, 'Dr. García');
    assert.strictEqual(row.aula, 'Lab-1');
    const slot = row.slots[0];
    assert.strictEqual(slot.dia, 5); // Vie
    assert.strictEqual(slot.inicioMin, 15 * 60);
    assert.strictEqual(slot.finMin, 17 * 60);
  });

  test('descarta líneas "Estudiante:" y "Fecha:"', () => {
    const result = parseSchedule(FIXTURE_FRAGMENTS);
    // No debe haber warnings de RowWithoutSchedule para cabeceras
    const studentWarnings = result.warnings.filter(w => w.rawText?.includes('Estudiante'));
    assert.strictEqual(studentWarnings.length, 0);
    const dateWarnings = result.warnings.filter(w => w.rawText?.includes('Fecha'));
    assert.strictEqual(dateWarnings.length, 0);
  });

  test('parsedScheduleToClases genera una Clase por slot (6 total)', () => {
    const result = parseSchedule(FIXTURE_FRAGMENTS);
    const clases = parsedScheduleToClases(result);
    assert.strictEqual(clases.length, 6, 'Una Clase por slot');
    // Verificar estructura de ParsedClase (sin id, se añade luego con createClase)
    for (const c of clases) {
      assert.ok(c.nombre);
      assert.ok(typeof c.dia === 'number' && c.dia >= 1 && c.dia <= 6);
      assert.ok(typeof c.inicioMin === 'number');
      assert.ok(typeof c.finMin === 'number');
      assert.strictEqual(c.finMin > c.inicioMin, true);
      assert.strictEqual(c.hasConflict, false);
      assert.strictEqual(c.reminder, false);
    }
  });

  test('sin fragmentos → warning NoText', () => {
    const result = parseSchedule([]);
    assert.strictEqual(result.rows.length, 0);
    assert.ok(result.warnings.some(w => w.code === 'NoText'));
  });

  test('solo cabeceras → warning NoText', () => {
    const onlyHeaders: PositionedText[] = [
      { page: 1, x: 50, y: 750, width: 200, text: 'Estudiante: Test' },
      { page: 1, x: 50, y: 730, width: 200, text: 'Fecha: 2026-01-15' },
      { page: 1, x: 50, y: 700, width: 100, text: 'Materia' },
    ];
    const result = parseSchedule(onlyHeaders);
    assert.strictEqual(result.rows.length, 0);
    assert.ok(result.warnings.some(w => w.code === 'NoText'));
  });
});