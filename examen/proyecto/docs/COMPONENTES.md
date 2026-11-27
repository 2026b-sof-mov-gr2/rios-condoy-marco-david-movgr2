# Componentes usados por pantalla (proyecto/)

Tabla generada a partir del código real (XML + TypeScript). Cada fila: **Componente NativeScript** → **Clase Android subyacente** → **Para qué sirve en esta pantalla**.

> **Nota:** NativeScript 9 usa *widgets* propios (`org.nativescript.widgets.*`) que envuelven `android.view.View` / `android.widget.*`. La columna "Clase Android" indica el tipo final que se renderiza en la UI nativa.

---

## 1. Index (`pages/index/index-page.xml`)

| Componente NativeScript | Clase Android | Propósito |
|------------------------|---------------|-----------|
| `Page` | `org.nativescript.widgets.Page` → `android.view.ViewGroup` | Contenedor raíz de la pantalla; `actionBarHidden="true"`, fondo dinámico. |
| `ScrollView` | `org.nativescript.widgets.ScrollView` → `android.widget.ScrollView` | Scroll vertical del listado de tarjetas. |
| `StackLayout` | `org.nativescript.widgets.StackLayout` → `android.widget.LinearLayout (VERTICAL)` | Contenedor principal centrado (maxWidth 760dp). |
| `Label` (eyebrow, title, subtitle, badge, footer) | `org.nativescript.widgets.Label` → `android.widget.TextView` | Textos con `str()`; estilos via clases CSS (`.eyebrow`, `.screen-title`, `.body`, `.caption`, `.chip`). |
| `Repeater` | `org.nativescript.widgets.Repeater` (genera vistas hijo) | Repetidor de 7 filas (data-binding `items="{{ screens }}"`). |
| `GridLayout` (item) | `org.nativescript.widgets.GridLayout` → `android.widget.GridLayout` | Tarjeta: 3 columnas (número, info, chevron). |
| `Label` (number) | `android.widget.TextView` | Número de pantalla (01–07) en primario. |
| `StackLayout` (info) | `android.widget.LinearLayout (VERTICAL)` | Título + subtítulo de la pantalla. |
| `Label` (title, subtitle) | `android.widget.TextView` | Título semibold + descripción caption. |
| `GridLayout` (chevron) | `android.widget.GridLayout` | Flecha derecha hecha con dos `Label` rotados (±45°). |
| `Button` (no visible, tap en `GridLayout`) | — | Navegación via `onItemTap` → `Frame.navigate()`. |

---

## 2. Horario — Vacío (`pages/horario/horario-page.xml`, `mode: 'empty'`)

| Componente NativeScript | Clase Android | Propósito |
|------------------------|---------------|-----------|
| `Page` | `org.nativescript.widgets.Page` | Pantalla completa, fondo dinámico, sin ActionBar. |
| `ScrollView` | `android.widget.ScrollView` | Scroll por si el contenido supera la altura. |
| `StackLayout` (root) | `android.widget.LinearLayout (VERTICAL)` | Contenedor centrado con padding. |
| `Label` (back) | `android.widget.TextView` | «Volver» link; tap → `Frame.goBack()`. |
| `Label` (eyebrow, title, subtitle) | `android.widget.TextView` | Cabecera con tokens. |
| `StackLayout` (centrado) | `android.widget.LinearLayout (VERTICAL)` | Contenido estado vacío. |
| `Label` (📅 emoji) | `android.widget.TextView` | Ilustración grande (font-size 80). |
| `Label` (emptyTitle, emptySubtitle) | `android.widget.TextView` | Textos `str('empty_title')`, `str('empty_subtitle')`. |
| `Button` (btnImportPdf) | `org.nativescript.widgets.Button` → `android.widget.Button` | Primario (fondo primario, texto blanco); navega a Procesando. |
| `Button` (btnAddManual) | `android.widget.Button` | Secundario (contorno primario); navega a Formulario Crear. |
| `Label` (linkHelpPdf) | `android.widget.TextView` | Link subrayado color acento; tap → `showAlert` con `help_pdf_text`. |

---

## 3. Horario — Semanal (`pages/horario/horario-page.xml`, `mode: 'weekly'`)

| Componente NativeScript | Clase Android | Propósito |
|------------------------|---------------|-----------|
| `Page` / `ScrollView` / `StackLayout` (root) | Igual que vacío | Estructura base. |
| `Label` (dayLabel) | `android.widget.TextView` | Caption «DÍA» sobre los chips. |
| `ScrollView` (orientation="horizontal") | `android.widget.HorizontalScrollView` | Contenedor de chips de día (Lun–Sáb). |
| `StackLayout` (orientation="horizontal", id="dayChips") | `android.widget.LinearLayout (HORIZONTAL)` | Chips generados dinámicamente en VM. |
| `Label` (chip día) | `android.widget.TextView` | Fondo surface/acento según selección; `borderRadius=999`, padding 12/6. |
| `StackLayout` (id="classesContainer") | `android.widget.LinearLayout (VERTICAL)` | Lista de tarjetas del día seleccionado (llenado dinámico). |
| `StackLayout` (card clase) | `android.widget.LinearLayout (HORIZONTAL)` | Tarjeta con borde 1/2 (conflicto), padding 18. |
| `Label` (hora) | `android.widget.TextView` | Ancho 90dp, semibold, color primario si conflicto. |
| `StackLayout` (info) | `android.widget.LinearLayout (VERTICAL)` | Nombre (semibold) + aula·docente (caption). |
| `Label` (name, detail) | `android.widget.TextView` | Textos con `textWrap=true`. |
| `Label` (noClassesToday) | `android.widget.TextView` | Visible solo si `hasClasses=false`. |
| `Button` (btnReimport) | `android.widget.Button` | Secundario; `showAlert` confirmar → `toast_imported`. |
| `Button` (FAB, `btnAddClass`) | `android.widget.Button` | Flotante (height 56, radius 28, elevation 4); navega a Formulario Crear. |

---

## 4. Procesando (`pages/procesando/procesando-page.xml`)

| Componente NativeScript | Clase Android | Propósito |
|------------------------|---------------|-----------|
| `Page` / `GridLayout` (rows="*,auto") | `android.widget.GridLayout` / `FrameLayout` | Layout con área central + botón fijo abajo. |
| `StackLayout` (centrado vertical) | `android.widget.LinearLayout (VERTICAL)` | Contenido centrado. |
| `Label` (📄 emoji) | `android.widget.TextView` | Icono grande (72sp). |
| `Label` (title, fileName) | `android.widget.TextView` | `str('processing_title')` + nombre archivo. |
| `ActivityIndicator` | `org.nativescript.widgets.ActivityIndicator` → `android.widget.ProgressBar (indeterminate)` | Spinner color primario. |
| `StackLayout` (id="stepsContainer") | `android.widget.LinearLayout (VERTICAL)` | 3 pasos generados dinámicamente. |
| `StackLayout` (step row) | `android.widget.LinearLayout (HORIZONTAL)` | Check (✓/○) + texto paso. |
| `Label` (check) | `android.widget.TextView` | Verde (`exito`) si done, gris si pendiente. |
| `Label` (step text) | `android.widget.TextView` | `str('processing_step_1/2/3')`. |
| `Button` (btnCancel) | `android.widget.Button` | Secundario abajo; cancela timer y `goBack()`. |

---

## 5. Vista Previa (`pages/vista-previa/vista-previa-page.xml`)

| Componente NativeScript | Clase Android | Propósito |
|------------------------|---------------|-----------|
| `Page` / `GridLayout` (rows="*,auto") | `android.widget.GridLayout` | Área scrollable + barra fija inferior. |
| `ScrollView` | `android.widget.ScrollView` | Lista de clases detectadas. |
| `StackLayout` (root) | `android.widget.LinearLayout (VERTICAL)` | Padding + maxWidth 760. |
| `Label` (back, eyebrow, title) | `android.widget.TextView` | Cabecera estándar. |
| `StackLayout` (card-padded, summary) | `android.widget.LinearLayout (VERTICAL)` | Tarjeta resumen con `str('review_summary', materias, bloques, avisos)`. |
| `Label` (classesLabel) | `android.widget.TextView` | Título sección. |
| `StackLayout` (id="classesContainer") | `android.widget.LinearLayout (VERTICAL)` | Tarjetas de clase (llenado dinámico). |
| `GridLayout` (card, cols="auto,*,auto,auto") | `android.widget.GridLayout` | 4 columnas: barra color, info, día/hora, acciones. |
| `StackLayout` (colorBar) | `android.widget.LinearLayout` | Barra 6dp izquierda (primario/ámbar si conflicto). |
| `StackLayout` (info) | `android.widget.LinearLayout (VERTICAL)` | Nombre (semibold) + aula·docente (caption). |
| `StackLayout` (timeStack) | `android.widget.LinearLayout (VERTICAL)` | Día (caption-strong) + rango hora (caption). |
| `Label` (tagReview) | `android.widget.TextView` | Chip ámbar «⚠ Revisar» si `hasConflict`. |
| `Button` (edit) | `android.widget.Button` | Ícono ✎ 40×40 transparente; navega a Formulario Editar. |
| `GridLayout` (barra inferior, cols="*,*") | `android.widget.GridLayout` | 2 botones iguales ancho. |
| `Button` (btnCancel) | `android.widget.Button` | Secundario; `showAlert` descartar → Horario vacío. |
| `Button` (btnConfirm) | `android.widget.Button` | Primario; `toast_imported` → Horario semanal (`clearHistory`). |

---

## 6. Formulario Clase (Crear/Editar) (`pages/clase-form/clase-form-page.xml`)

| Componente NativeScript | Clase Android | Propósito |
|------------------------|---------------|-----------|
| `Page` / `GridLayout` (rows="*,auto") | `android.widget.GridLayout` | Scroll + barra acciones fija. |
| `ScrollView` | `android.widget.ScrollView` | Formulario scrollable. |
| `StackLayout` (root) | `android.widget.LinearLayout (VERTICAL)` | Padding + maxWidth 760. |
| `Label` (back, eyebrow, title) | `android.widget.TextView` | Cabecera (título `add_title` o `edit_title`). |
| `StackLayout` (conflictBanner, class="banner") | `android.widget.LinearLayout` | Fondo ámbar, texto blanco; visible si `hasConflict`. |
| `Label` (conflictText) | `android.widget.TextView` | `str('conflict_banner', nombre, rango)`. |
| **Campo Materia** | | |
| `Label` (fieldNameLabel) | `android.widget.TextView` | Caption «Materia». |
| `TextField` (id="nameField", class="input") | `org.nativescript.widgets.TextField` → `android.widget.EditText` | Obligatorio; `returnKeyType="next"` → focus Docente. |
| `Label` (nameErrorText) | `android.widget.TextView` | Rojo `error_required` si vacío. |
| **Campo Docente** | | |
| `Label` / `TextField` (id="teacherField") / `Label` (error) | `android.widget.TextView` / `EditText` / `TextView` | Igual estructura; opcional. |
| **Campo Aula** | | |
| `Label` / `TextField` (id="roomField") / `Label` (error) | `android.widget.TextView` / `EditText` / `TextView` | Igual estructura; opcional. |
| **Campo Día** (selector nativo) | | |
| `Label` (fieldDayLabel) | `android.widget.TextView` | Caption «Día». |
| `GridLayout` (cols="*,auto", class="input", tap) | `android.widget.GridLayout` | Contenedor toqueable (fondo surface, borde). |
| `Label` (dayText) | `android.widget.TextView` | Día actual (Lun–Sáb). |
| `Label` (▼) | `android.widget.TextView` | Flecha abajo decorativa. |
| `Tap` → `showSingleChoice` | `android.app.AlertDialog` + `setSingleChoiceItems` | Diálogo nativo 6 opciones; callback actualiza VM. |
| **Campo Hora inicio** (TimePicker nativo) | | |
| `Label` / `GridLayout` (tap) / `Label` (🕐) | `android.widget.TextView` / `GridLayout` / `TextView` | Contenedor toqueable con ícono reloj. |
| `Tap` → `showTimePicker` | `android.app.TimePickerDialog` | Diálogo nativo 24h; callback actualiza `inicioMin`. |
| **Campo Hora fin** | Igual que inicio | Valida `finMin > inicioMin` (error `error_time_range`). |
| **Campo Recordatorio** | | |
| `Switch` | `org.nativescript.widgets.Switch` → `android.widget.Switch` | Thumb color primario; bind `reminder`. |
| `Label` (fieldReminderLabel) | `android.widget.TextView` | «Recordatorio de clase». |
| **Barra acciones fija** (GridLayout row=1, cols="*,*") | `android.widget.GridLayout` | 2 columnas. |
| `Button` (btnCancel) | `android.widget.Button` | Secundario; si Crear → `goBack()`, si Editar → `showAlert` descartar. |
| `Button` (btnDelete) | `android.widget.Button` | Solo Editar; rojo; `showAlert` eliminar → `toast_deleted` → Horario semanal. |
| `Button` (btnSave) | `android.widget.Button` | Primario; valida → `toast_saved`/`toast_updated` → Horario semanal (`clearHistory`). |

---

## 7. Error (`pages/error/error-page.xml`)

| Componente NativeScript | Clase Android | Propósito |
|------------------------|---------------|-----------|
| `Page` / `GridLayout` (rows="*,auto") | `android.widget.GridLayout` | Centrado vertical + botones abajo. |
| `StackLayout` (centrado) | `android.widget.LinearLayout (VERTICAL)` | Contenido centrado. |
| `Label` (⚠ emoji) | `android.widget.TextView` | 80sp, color acento. |
| `Label` (title) | `android.widget.TextView` | `str('error_title')` screen-title. |
| `Label` (message) | `android.widget.TextView` | `str('error_no_text')` o `str('error_unsupported')` según `errorType`. |
| `StackLayout` (orientation="horizontal") | `android.widget.LinearLayout (HORIZONTAL)` | 2 botones centrados. |
| `Button` (btnChooseOther) | `android.widget.Button` | Primario 160dp; navega a Procesando. |
| `Button` (btnBack) | `android.widget.Button` | Secundario 160dp; navega a Horario vacío (`clearHistory`). |

---

## Servicios transversales (código, no XML)

| Archivo | Clase Android / API | Qué hace |
|---------|---------------------|----------|
| `services/resources.ts` | `android.content.res.Resources`, `getIdentifier`, `Configuration`, `createConfigurationContext` | `str(key,…)` resuelve strings con formato `%1$s`; `color(key)` → `#RRGGBB`; fusiona locale (app) + orientación (activity); `onResourcesChanged` notifica a VMs. |
| `services/native.ts` | `android.widget.Toast`, `android.app.AlertDialog.Builder`, `android.app.TimePickerDialog`, `setSingleChoiceItems` | Wrappers tipados para toast, alert, time-picker, single-choice; usan `foregroundActivity()`. |
| `services/theme.ts` | `android.graphics.Color`, `Window.setStatusBarColor`, `WindowInsetsController` (API 30+), `View.SYSTEM_UI_FLAG_*` | `readThemeColors()` lee 12 claves de `colors.xml`; `applySystemBars(fondo)` pinta status/nav bar e iconos claros/oscuros según luminosidad. |

---

## Resumen de mapeo NS → Android (componentes únicos usados)

| NativeScript | Android (widget final) | Usado en |
|--------------|------------------------|----------|
| `Page` | `org.nativescript.widgets.Page` | Todas |
| `ActionBar` | — (oculto, `actionBarHidden="true"`) | Ninguna |
| `ScrollView` | `android.widget.ScrollView` | Index, Horario, Procesando, Vista previa, Formulario, Error |
| `StackLayout` | `android.widget.LinearLayout (VERTICAL)` | Todas (contenedores) |
| `StackLayout` (horizontal) | `android.widget.LinearLayout (HORIZONTAL)` | Chips día, filas step, botones error, banner conflicto |
| `GridLayout` | `android.widget.GridLayout` | Index item, Vista previa card, Formulario campos día/hora, barras inferior, Error, Procesando root |
| `Label` | `android.widget.TextView` | Todas (textos, iconos, badges, chips) |
| `Button` | `android.widget.Button` | Todas (primario/secundario/FAB/delete/cancel) |
| `TextField` | `android.widget.EditText` | Formulario (3 campos) |
| `Switch` | `android.widget.Switch` | Formulario (recordatorio) |
| `ActivityIndicator` | `android.widget.ProgressBar (indeterminate)` | Procesando |
| `Repeater` | (genera vistas) | Index |
| `Switch` | `android.widget.Switch` | Formulario |
| `android.app.AlertDialog.Builder` | `android.app.AlertDialog` | `native.ts` → help, reimport, discard, delete, day picker |
| `android.widget.Toast` | `android.widget.Toast` | `native.ts` → todos los toasts |
| `android.app.TimePickerDialog` | `android.app.TimePickerDialog` | `native.ts` → hora inicio/fin |
| `setSingleChoiceItems` | `AlertDialog` con lista | `native.ts` → selector día |

---

## Colores y tokens (referencia rápida)

| Token | Clave `colors.xml` | Valor (ES vertical) |
|-------|-------------------|---------------------|
| Primario | `color_primario` | `#044455` |
| Primario texto | `color_primario_texto` | `#044455` |
| Acento | `color_acento` | `#F5B301` |
| Sobre primario | `color_on_primario` | `#FFFFFF` |
| Sobre acento | `color_on_acento` | `#10222A` |
| Fondo | `color_fondo` | `#F4F8F8` |
| Superficie | `color_superficie` | `#FFFFFF` |
| Texto | `color_texto` | `#10222A` |
| Texto secundario | `color_texto_secundario` | `#5B6F75` |
| Borde | `color_borde` | `#C9D6D8` |
| Error | `color_error` | `#B3261E` |
| Éxito | `color_exito` | `#2E7D32` |
| Scrim | `color_scrim` | `#66000000` |

> En `values-en/`: fondo `#E6F1F3`. En `values-land/`: fondo `#EAF3F1`. En `values-en-land/`: fondo `#0B2A33`, texto `#FFFFFF`, primario_texto `#8FC3CF`. Primario, acento, error, éxito **inmutables** en las 4.

---

## Tipografía (app.css)

| Clase CSS | FontFamily | Size | Uso |
|-----------|------------|------|-----|
| `.eyebrow` | PlusJakartaSans-Bold | 12 | Eyebrow (mayúsculas, letter-spacing 0.12) |
| `.screen-title` | PlusJakartaSans-Bold | 28 | Título de pantalla |
| `.section-title` | PlusJakartaSans-SemiBold | 20 | Título de sección (día, clases, campos) |
| `.body` | PlusJakartaSans-Regular | 16 | Texto base |
| `.body-strong` | PlusJakartaSans-SemiBold | 16 | Nombre clase, labels form |
| `.caption` | PlusJakartaSans-Regular | 12 | Subtítulos, detalles, errores |
| `.caption-strong` | PlusJakartaSans-SemiBold | 12 | Labels de campo, día en chips |
| `.chip` | PlusJakartaSans-SemiBold | 12 | Chips día, tag «⚠ Revisar», chevron |

---

## Radios y espaciado (app.css)

| Elemento | Radio | Espaciado base |
|----------|-------|----------------|
| Tarjetas (`.card`, `.card-padded`) | 24 | padding 20 (padded) |
| Inputs (`.input`) | 16 | min-height 52, padding 12/16 |
| Botones primario/secundario (`.primary-button`, `.secondary-button`) | 20 | height 52 |
| FAB (`.fab`) | 28 | height 56 |
| Chips (`.chip`) | 999 | padding 6/12 |
| Banner (`.banner`) | 16 | padding 12/16 |

---

*Generado a partir del código real de `proyecto/` (P1–P2). No incluye componentes de `examen/` (E1–E4).*