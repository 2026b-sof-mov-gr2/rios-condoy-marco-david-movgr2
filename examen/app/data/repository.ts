/**
 * Capa de datos: repositorio sobre ApplicationSettings (key-value persistente).
 * Claves:
 *   - 'clases_json'   → Clase[] (horario confirmado)
 *   - 'draft_json'    → ClaseInput | null (borrador formulario)
 *   - 'nav_state'     → { screen: string; context?: any } (pantalla activa)
 */
import { ApplicationSettings } from '@nativescript/core';
import type { Clase, ClaseInput } from '../domain/clase';

const KEY_CLASES = 'clases_json';
const KEY_DRAFT = 'draft_json';
const KEY_NAV = 'nav_state';

export interface NavState {
  screen: string;
  context?: Record<string, unknown>;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = ApplicationSettings.getString(key, '');
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  ApplicationSettings.setString(key, JSON.stringify(value));
}

export const repo = {
  // --- Clases (horario) ---
  getClases(): Clase[] {
    return readJson<Clase[]>(KEY_CLASES, []);
  },

  setClases(clases: Clase[]): void {
    writeJson(KEY_CLASES, clases);
  },

  addClase(clase: Clase): Clase[] {
    const list = this.getClases();
    list.push(clase);
    this.setClases(list);
    return list;
  },

  updateClase(updated: Clase): Clase[] {
    const list = this.getClases().map(c => (c.id === updated.id ? updated : c));
    this.setClases(list);
    return list;
  },

  deleteClase(id: string): Clase[] {
    const list = this.getClases().filter(c => c.id !== id);
    this.setClases(list);
    return list;
  },

  replaceAllClases(nuevas: Clase[]): Clase[] {
    this.setClases(nuevas);
    return nuevas;
  },

  // --- Borrador de formulario ---
  getDraft(): ClaseInput | null {
    return readJson<ClaseInput | null>(KEY_DRAFT, null);
  },

  setDraft(draft: ClaseInput | null): void {
    if (draft) {
      writeJson(KEY_DRAFT, draft);
    } else {
      ApplicationSettings.remove(KEY_DRAFT);
    }
  },

  clearDraft(): void {
    ApplicationSettings.remove(KEY_DRAFT);
  },

  // --- Estado de navegación (para restaurar al reiniciar) ---
  getNavState(): NavState | null {
    return readJson<NavState | null>(KEY_NAV, null);
  },

  setNavState(state: NavState): void {
    writeJson(KEY_NAV, state);
  },

  clearNavState(): void {
    ApplicationSettings.remove(KEY_NAV);
  },

  // --- Utilidad: limpiar todo (tests) ---
  clearAll(): void {
    ApplicationSettings.remove(KEY_CLASES);
    ApplicationSettings.remove(KEY_DRAFT);
    ApplicationSettings.remove(KEY_NAV);
  },
};