import { Application, Utils } from '@nativescript/core';

/**
 * Diálogos, toasts, selectores y picker de PDF invocados directamente sobre
 * las clases de android.* (prohibido el módulo `dialogs` de NativeScript).
 */

export interface AlertOptions {
  title: string;
  message?: string;
  positiveText: string;
  negativeText?: string;
  cancelable?: boolean;
  onPositive?: () => void;
  onNegative?: () => void;
}

function foregroundActivity(): android.app.Activity | null {
  return Application.android.foregroundActivity ?? null;
}

export function showToast(message: string): void {
  android.widget.Toast.makeText(
    Utils.android.getApplicationContext(),
    message,
    android.widget.Toast.LENGTH_SHORT,
  ).show();
}

export function showAlert(options: AlertOptions): void {
  const activity = foregroundActivity();
  if (!activity) {
    return;
  }

  const builder = new android.app.AlertDialog.Builder(activity);
  builder.setTitle(options.title);
  if (options.message) {
    builder.setMessage(options.message);
  }
  builder.setCancelable(options.cancelable ?? true);

  builder.setPositiveButton(
    options.positiveText,
    new android.content.DialogInterface.OnClickListener({
      onClick: () => {
        options.onPositive?.();
      },
    }),
  );

  if (options.negativeText) {
    builder.setNegativeButton(
      options.negativeText,
      new android.content.DialogInterface.OnClickListener({
        onClick: () => {
          options.onNegative?.();
        },
      }),
    );
  }

  builder.show();
}

/**
 * Selector de hora nativo. Devuelve los minutos desde las 00:00.
 */
export function showTimePicker(
  initialMinutes: number,
  onPicked: (minutes: number) => void,
): void {
  const activity = foregroundActivity();
  if (!activity) {
    return;
  }

  const hour = Math.max(0, Math.min(23, Math.floor(initialMinutes / 60)));
  const minute = Math.max(0, Math.min(59, initialMinutes % 60));

  const listener = new android.app.TimePickerDialog.OnTimeSetListener({
    onTimeSet: (
      _picker: android.widget.TimePicker,
      hourOfDay: number,
      minuteOfHour: number,
    ) => {
      onPicked(hourOfDay * 60 + minuteOfHour);
    },
  });

  const dialog = new android.app.TimePickerDialog(
    activity,
    listener,
    hour,
    minute,
    true,
  );
  dialog.show();
}

/**
 * Selector de una sola opción con AlertDialog + setSingleChoiceItems.
 */
export function showSingleChoice(
  title: string,
  options: string[],
  selectedIndex: number,
  cancelText: string,
  onPicked: (index: number) => void,
): void {
  const activity = foregroundActivity();
  if (!activity) {
    return;
  }

  const labels = Array.create('java.lang.String', options.length);
  options.forEach((option, index) => {
    labels[index] = option;
  });

  const builder = new android.app.AlertDialog.Builder(activity);
  builder.setTitle(title);
  builder.setSingleChoiceItems(
    labels,
    selectedIndex,
    new android.content.DialogInterface.OnClickListener({
      onClick: (dialog: android.content.DialogInterface, which: number) => {
        onPicked(which);
        dialog.dismiss();
      },
    }),
  );
  builder.setNegativeButton(
    cancelText,
    new android.content.DialogInterface.OnClickListener({
      onClick: () => {
        // Cerrar sin cambios.
      },
    }),
  );
  builder.show();
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF Picker (E4)
// ─────────────────────────────────────────────────────────────────────────────

export interface PdfPickerResult {
  uri: string;      // content:// URI del PDF seleccionado
  name: string;     // nombre del archivo
  size?: number;    // tamaño en bytes (si disponible)
}

const PDF_PICKER_REQUEST_CODE = 4242; // código arbitrario
let pdfPickerResolver: ((result: PdfPickerResult) => void) | null = null;
let pdfPickerRejecter: ((error: Error) => void) | null = null;

/**
 * Abre el selector de archivos del sistema para elegir un PDF.
 * Usa Intent.ACTION_OPEN_DOCUMENT con tipo application/pdf.
 * El resultado se entrega via activityResultEvent de NativeScript.
 */
export function pickPdf(): Promise<PdfPickerResult> {
  return new Promise((resolve, reject) => {
    const activity = foregroundActivity();
    if (!activity) {
      reject(new Error('No hay Activity en primer plano'));
      return;
    }

    pdfPickerResolver = resolve;
    pdfPickerRejecter = reject;

    const intent = new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);
    intent.addCategory(android.content.Intent.CATEGORY_OPENABLE);
    intent.setType('application/pdf');
    intent.putExtra(android.content.Intent.EXTRA_MIME_TYPES, ['application/pdf']);
    intent.putExtra(android.content.Intent.EXTRA_ALLOW_MULTIPLE, false);

    activity.startActivityForResult(intent, PDF_PICKER_REQUEST_CODE);
  });
}

/**
 * Manejador del resultado del picker de PDF.
 * Debe llamarse desde el manejor de activityResultEvent de la página que inició el picker.
 */
export function handlePdfPickerResult(requestCode: number, resultCode: number, data: android.content.Intent): boolean {
  if (requestCode !== PDF_PICKER_REQUEST_CODE) {
    return false; // No es nuestro request
  }

  if (!pdfPickerResolver || !pdfPickerRejecter) {
    return true; // Nuestro request pero sin resolver (raro)
  }

  const resolver = pdfPickerResolver;
  const rejecter = pdfPickerRejecter;
  pdfPickerResolver = null;
  pdfPickerRejecter = null;

  if (resultCode !== android.app.Activity.RESULT_OK) {
    rejecter(new Error('Usuario canceló la selección'));
    return true;
  }

  if (!data || !data.getData()) {
    rejecter(new Error('No se recibió URI del archivo'));
    return true;
  }

  const uri = data.getData().toString();
  const name = getFileNameFromUri(uri);

  resolver({ uri, name });
  return true;
}

/**
 * Extrae el nombre del archivo desde un content:// URI.
 */
function getFileNameFromUri(uriString: string): string {
  try {
    const activity = foregroundActivity();
    if (!activity) return 'archivo.pdf';

    const uri = android.net.Uri.parse(uriString);
    const projection = Array.create('java.lang.String', 1);
    projection[0] = android.provider.OpenableColumns.DISPLAY_NAME;
    const cursor = activity.getContentResolver().query(uri, projection, '', '', '');
    if (cursor) {
      const nameIndex = cursor.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME);
      if (nameIndex >= 0 && cursor.moveToFirst()) {
        const name = cursor.getString(nameIndex);
        cursor.close();
        if (name) return name;
      }
      cursor.close();
    }
  } catch (e) {
    // Ignorar errores
  }
  return 'archivo.pdf';
}

/**
 * Extrae texto con posiciones desde un PDF usando PdfBox-Android (Java).
 * Llama a PdfTextExtractor.extractJson(context, inputStream) que devuelve JSON string.
 */
export async function extractPdfText(uriString: string): Promise<string> {
  const activity = foregroundActivity();
  if (!activity) {
    throw new Error('No hay Activity en primer plano');
  }

  const uri = android.net.Uri.parse(uriString);
  const inputStream = activity.getContentResolver().openInputStream(uri);
  if (!inputStream) {
    throw new Error('No se pudo abrir el archivo');
  }

  try {
    // Usar `any` para evitar errores de tipos de TypeScript en la interop Java
    const extractorClass: any = java.lang.Class.forName('ec.edu.epn.campuspocket.examen.importer.PdfTextExtractor');
    const extractJsonMethod: any = extractorClass.getMethod('extractJson', android.content.Context.class, java.io.InputStream.class);
    
    const jsonString = extractJsonMethod.invoke(null, activity.getApplicationContext(), inputStream);
    return jsonString.toString();
  } catch (e) {
    console.error('Error extrayendo PDF:', e);
    throw new Error('Error al leer el PDF: ' + (e as Error).message);
  } finally {
    try { inputStream.close(); } catch {}
  }
}
