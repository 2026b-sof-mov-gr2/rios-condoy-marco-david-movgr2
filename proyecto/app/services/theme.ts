import { Application } from '@nativescript/core';
import { color } from './resources';

export interface ThemeColors {
  fondo: string;
  superficie: string;
  texto: string;
  textoSecundario: string;
  primario: string;
  primarioTexto: string;
  acento: string;
  onPrimario: string;
  onAcento: string;
  borde: string;
  error: string;
  exito: string;
  scrim: string;
}

/**
 * Reúne los colores de la configuración activa (ES/EN · vertical/horizontal)
 * leyéndolos siempre desde colors.xml.
 */
export function readThemeColors(): ThemeColors {
  return {
    fondo: color('color_fondo'),
    superficie: color('color_superficie'),
    texto: color('color_texto'),
    textoSecundario: color('color_texto_secundario'),
    primario: color('color_primario'),
    primarioTexto: color('color_primario_texto'),
    acento: color('color_acento'),
    onPrimario: color('color_on_primario'),
    onAcento: color('color_on_acento'),
    borde: color('color_borde'),
    error: color('color_error'),
    exito: color('color_exito'),
    scrim: color('color_scrim'),
  };
}

export function isLightColor(value: string): boolean {
  const hex = (value ?? '').trim().replace('#', '');
  if (hex.length !== 6 && hex.length !== 8) {
    return true;
  }

  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  if ([r, g, b].some(channel => Number.isNaN(channel))) {
    return true;
  }

  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

/**
 * Pinta las barras del sistema con el fondo de la configuración activa y
 * ajusta los iconos para que sigan siendo legibles.
 */
export function applySystemBars(background: string): void {
  const activity = Application.android.foregroundActivity;
  if (!activity) {
    return;
  }

  try {
    const parsed = android.graphics.Color.parseColor(background);
    const window = activity.getWindow();
    window.setStatusBarColor(parsed);
    window.setNavigationBarColor(parsed);

    const lightBackground = isLightColor(background);

    if (android.os.Build.VERSION.SDK_INT >= 30) {
      const controller = window.getInsetsController();
      if (controller) {
        const mask =
          android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
          android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        controller.setSystemBarsAppearance(lightBackground ? mask : 0, mask);
      }
    } else {
      const decor = window.getDecorView();
      let flags = decor.getSystemUiVisibility();
      if (lightBackground) {
        flags |= android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        flags |= android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
      } else {
        flags &= ~android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        flags &= ~android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
      }
      decor.setSystemUiVisibility(flags);
    }
  } catch {
    // La app sigue siendo usable aunque el fabricante ignore estos flags.
  }
}
