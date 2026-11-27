import { Application, Utils } from '@nativescript/core';

/**
 * Diálogos, toasts y selectores invocados directamente sobre las clases de
 * android.* (prohibido el módulo `dialogs` de NativeScript).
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
