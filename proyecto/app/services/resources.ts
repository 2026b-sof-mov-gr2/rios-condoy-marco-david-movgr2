import { Application, Utils } from '@nativescript/core';

/**
 * Claves declaradas en App_Resources/Android/src/main/res/values{,-en,-land,-en-land}/strings.xml.
 * Se mantienen aquí para que el código no dependa de cadenas sueltas.
 */
export const STRING_KEYS = [
  'app_name',
  'eyebrow',
  'horario_title',
  'empty_title',
  'empty_subtitle',
  'btn_import_pdf',
  'btn_add_manual',
  'link_help_pdf',
  'help_pdf_text',
  'processing_title',
  'processing_step_1',
  'processing_step_2',
  'processing_step_3',
  'btn_cancel',
  'review_title',
  'review_summary',
  'btn_confirm',
  'tag_review',
  'discard_title',
  'discard_message',
  'btn_discard',
  'add_title',
  'edit_title',
  'field_name',
  'field_teacher',
  'field_room',
  'field_day',
  'field_start',
  'field_end',
  'field_reminder',
  'error_required',
  'error_time_range',
  'conflict_banner',
  'btn_save',
  'btn_save_changes',
  'btn_delete',
  'delete_title',
  'delete_message',
  'toast_saved',
  'toast_updated',
  'toast_deleted',
  'toast_imported',
  'no_classes_today',
  'btn_reimport',
  'btn_add_class',
  'reimport_title',
  'reimport_message',
  'error_title',
  'error_no_text',
  'error_unsupported',
  'btn_choose_other',
  'btn_back',
  'day_1',
  'day_2',
  'day_3',
  'day_4',
  'day_5',
  'day_6',
  'index_title',
  'index_subtitle',
  'index_badge',
  'index_footer',
  'screen_horario_empty',
  'screen_horario_empty_desc',
  'screen_horario_weekly',
  'screen_horario_weekly_desc',
  'screen_procesando',
  'screen_procesando_desc',
  'screen_vista_previa',
  'screen_vista_previa_desc',
  'screen_clase_form_create',
  'screen_clase_form_create_desc',
  'screen_clase_form_edit',
  'screen_clase_form_edit_desc',
  'screen_error',
  'screen_error_desc',
  'placeholder_note',
] as const;

export type StringKey = (typeof STRING_KEYS)[number];

/**
 * Claves declaradas en los colors.xml de las 4 configuraciones.
 */
export const COLOR_KEYS = [
  'color_fondo',
  'color_superficie',
  'color_texto',
  'color_texto_secundario',
  'color_primario',
  'color_primario_texto',
  'color_acento',
  'color_on_primario',
  'color_on_acento',
  'color_borde',
  'color_error',
  'color_exito',
  'color_scrim',
] as const;

export type ColorKey = (typeof COLOR_KEYS)[number];

type ResourceListener = () => void;

const listeners = new Set<ResourceListener>();
let callbacksRegistered = false;
// Se conserva la referencia para que el proxy Java no sea recolectado.
let componentCallbacks: android.content.ComponentCallbacks2 | null = null;

let cachedResources: android.content.res.Resources | null = null;
let cachedConfigKey = '';

/**
 * Android actualiza la configuración del idioma en el contexto de la
 * aplicación y la de la orientación en la Activity. Ninguna de las dos sirve
 * sola para refrescar en caliente, así que se combinan ambas configuraciones
 * y se crea un contexto con la mezcla. La clave evita recrear el contexto en
 * cada lectura de recurso.
 */
function getResources(): android.content.res.Resources {
  const activity = Application.android.foregroundActivity;
  const appResources = Utils.android.getResources();
  if (!activity) {
    return appResources;
  }

  const appConfig = appResources.getConfiguration();
  const activityConfig = activity.getResources().getConfiguration();
  const key = `${appConfig.locale}|${activityConfig.orientation}|${activityConfig.screenWidthDp}x${activityConfig.screenHeightDp}`;
  if (cachedResources && key === cachedConfigKey) {
    return cachedResources;
  }

  const merged = new android.content.res.Configuration(activityConfig);
  merged.setLocale(appConfig.locale);
  cachedResources = activity.createConfigurationContext(merged).getResources();
  cachedConfigKey = key;
  return cachedResources;
}

function getResourceId(key: string, type: 'string' | 'color'): number {
  return getResources().getIdentifier(
    key,
    type,
    Utils.android.getPackageName(),
  );
}

/**
 * Lee una cadena por clave y reemplaza los marcadores %1$s / %1$d.
 */
export function str(key: string, ...args: Array<string | number>): string {
  const id = getResourceId(key, 'string');
  if (!id) {
    return key;
  }

  const raw = getResources().getString(id);
  return raw.replace(/%(\d+)\$[sd]/g, (match, index: string) => {
    const value = args[Number(index) - 1];
    return value === undefined ? match : String(value);
  });
}

/**
 * Lee un color por clave y lo devuelve en formato #RRGGBB o #RRGGBBAA.
 */
export function color(key: string): string {
  const id = getResourceId(key, 'color');
  if (!id) {
    return '#000000';
  }

  const value = getResources().getColor(id);
  const argb = value >>> 0;
  const r = (argb >> 16) & 0xff;
  const g = (argb >> 8) & 0xff;
  const b = argb & 0xff;
  const a = (argb >> 24) & 0xff;

  const hex = (channel: number): string =>
    channel.toString(16).padStart(2, '0').toUpperCase();

  if (a === 0xff) {
    return `#${hex(r)}${hex(g)}${hex(b)}`;
  }

  // NativeScript interpreta los colores de 8 dígitos como #RRGGBBAA.
  return `#${hex(r)}${hex(g)}${hex(b)}${hex(a)}`;
}

function notify(): void {
  // La Activity ya recibe la configuración nueva de Android; solo hay que
  // volver a leer los recursos y refrescar la interfaz.
  listeners.forEach(listener => {
    try {
      listener();
    } catch (error) {
      console.log(`No se pudo refrescar la interfaz: ${error}`);
    }
  });
}

function register(): void {
  if (callbacksRegistered) {
    return;
  }
  callbacksRegistered = true;

  try {
    componentCallbacks = new android.content.ComponentCallbacks2({
      onConfigurationChanged: () => notify(),
      onLowMemory: () => undefined,
      onTrimMemory: () => undefined,
    });
    Application.android.context.registerComponentCallbacks(componentCallbacks);
  } catch (error) {
    console.log(`No se pudo registrar ComponentCallbacks2: ${error}`);
  }

  // Respaldo: NativeScript también avisa la rotación y el regreso a primer
  // plano (por ejemplo, después de cambiar el idioma en Ajustes).
  Application.on(Application.orientationChangedEvent, () => notify());
  Application.on(Application.resumeEvent, () => notify());
}

/**
 * Suscribe una pantalla a los cambios de idioma/orientación. Devuelve la
 * función para cancelar la suscripción al salir de la página.
 */
export function onResourcesChanged(listener: ResourceListener): () => void {
  register();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
