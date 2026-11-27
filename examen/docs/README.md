# CampusPocket · Módulo Académico (proyecto/)

Aplicación NativeScript **core + TypeScript** para gestión de horario académico. Solo interfaces (P1–P2); la lógica de negocio y persistencia están en `examen/`.

---

## Versiones usadas

| Herramienta | Versión |
|-------------|---------|
| Node.js | 22.x (LTS) |
| npm | 10.x |
| NativeScript CLI | 9.1.2 (`npx nativescript@9.1.2`) |
| @nativescript/core | 9.1.3 |
| @nativescript/android | 9.1.3 |
| TypeScript | 5.6.x (strict) |
| Webpack | 5.113 (config nativa NS) |
| Android SDK | API 35 (compileSdk), minSdk 21 |
| JDK | 21 (Temurin) |
| Gradle | 8.13 (wrapper) |
| Android Build Tools | 35.0.0 |
| Plus Jakarta Sans | TTF estáticos (Regular 400, SemiBold 600, Bold 700) |

> **Nota:** no se usa `@nativescript/theme`, ni Angular/Vue/React/Flutter, ni el módulo `dialogs` de NS. Los diálogos/toast/time-picker usan `android.*` directamente.

---

## Requisitos previos

1. **Node.js 20+** y **npm**.
2. **JDK 21** (`JAVA_HOME` apuntando a la instalación).
3. **Android SDK** (API 35, Build Tools 35.0.0, Platform Tools).
   - Variable `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk` (Windows) o `$HOME/Android/Sdk` (Linux/macOS).
   - `ANDROID_SDK_ROOT` = mismo valor.
   - `adb` en el `PATH`.
4. **Dispositivo/emulador** Android 10+ (API 29+). Se probó en Pixel 6 API 34/35.

---

## Instalación y build

```bash
# 1. Clonar y entrar
git clone https://github.com/2026b-sof-mov-gr2/rios-condoy-marco-david-movgr2.git
cd rios-condoy-marco-david-movgr2/proyecto

# 2. Instalar dependencias (Node + plugins NS)
npm ci

# 3. Verificar TypeScript estricto
npx tsc --noEmit

# 4. Build Android (genera APK debug)
npx --yes nativescript@9.1.2 build android
# → salida: platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

> **Ruta con caracteres no-ASCII (OneDrive con tildes):** el wrapper Gradle falla si no se desactiva la comprobación. Ya está incluido en `gradle.properties` (raíz y `platforms/android/`):
> ```
> android.overridePathCheck=true
> ```
> Si clonas en otra ruta sin tildes, no es necesario.

---

## Ejecución

### En emulador (AVD)
```bash
# Listar AVDs
"%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe" -list-avds

# Arrancar (ej. CampusTest)
"%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe" -avd CampusTest -no-snapshot-load -no-boot-anim

# Instalar y lanzar
adb install -r platforms/android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n ec.edu.epn.campuspocket.proyecto/com.tns.NativeScriptActivity
```

### En dispositivo físico
```bash
# Depuración USB activada + adb detecta el device
adb devices
adb install -r platforms/android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n ec.edu.epn.campuspocket.proyecto/com.tns.NativeScriptActivity
```

### Logs en tiempo real
```bash
adb logcat -s JS:* AndroidRuntime:E
```

---

## Estructura del proyecto (resumen)

```
proyecto/
├── app/
│   ├── app.ts                    # Bootstrap (App.run)
│   ├── app.css                   # Tokens de diseño (tipografía, radios, spacing, componentes)
│   ├── app-root.xml              # Frame raíz
│   ├── fonts/                    # PlusJakartaSans-{Regular,SemiBold,Bold}.ttf
│   ├── pages/
│   │   ├── index/                # Lista de 7 pantallas (entry point demo)
│   │   ├── horario/              # Horario (vacío + semanal con chips día + lista + FAB)
│   │   ├── procesando/           # Pasos animados de importación PDF
│   │   ├── vista-previa/         # Revisar clases detectadas + barra confirmar/cancelar
│   │   ├── clase-form/           # Formulario Crear/Editar (validación, pickers nativos)
│   │   └── error/                # Pantalla de error PDF
│   └── services/
│       ├── resources.ts          # str(key,…), color(key), onResourcesChanged()
│       ├── native.ts             # showToast, showAlert, showTimePicker, showSingleChoice (android.*)
│       └── theme.ts              # readThemeColors(), applySystemBars()
├── App_Resources/Android/
│   ├── src/main/
│   │   ├── AndroidManifest.xml   # configChanges + localeConfig
│   │   ├── res/
│   │   │   ├── values/           # ES · vertical
│   │   │   ├── values-en/        # EN · vertical
│   │   │   ├── values-land/      # ES · horizontal
│   │   │   └── values-en-land/   # EN · horizontal
│   │   │       ├── strings.xml   (77 claves c/u)
│   │   │       └── colors.xml    (12 colores c/u)
│   │   └── xml/locales_config.xml
│   ├── before-plugins.gradle
│   └── app.gradle
├── nativescript.config.ts        # appId = ec.edu.epn.campuspocket.proyecto
├── package.json
├── tsconfig.json                 # "strict": true
├── webpack.config.js             # NS default
└── gradle.properties             # android.overridePathCheck=true
```

---

## Flujo de pantallas (modo demo P1–P2)

```
index
 ├─► Horario (vacío) ──► Importar PDF ──► Procesando ──► Vista previa ──► Horario (semanal)
 │       │                    │
 │       │                    └─► (cancel) ──► Horario (vacío)
 │       │
 │       └─► Agregar manual ──► Formulario Crear ──► (guardar) ──► Horario (semanal)
 │
 ├─► Horario (semanal) ──► Tarjeta clase ──► Formulario Editar ──► (guardar/eliminar) ──► Horario (semanal)
 │       │
 │       └─► FAB + ──► Formulario Crear
 │
 ├─► Procesando ──► (auto) ──► Vista previa
 ├─► Vista previa ──► (confirmar) ──► Horario (semanal)
 │       │
 │       └─► (cancelar) ──► Horario (vacío)
 ├─► Formulario Crear
 ├─► Formulario Editar
 └─► Error ──► (elegir otro) ──► Procesando
        │
        └─► (volver) ──► Horario (vacío)
```

---

## Sistema de recursos (idioma/orientación)

- **Cero `if` por idioma/orientación** en TypeScript/XML.
- Los textos y colores viven en 4 `strings.xml` / `colors.xml`:
  - `values/` → ES vertical (fondo `#F4F8F8`, texto `#10222A`)
  - `values-en/` → EN vertical (fondo `#E6F1F3`, texto `#10222A`)
  - `values-land/` → ES horizontal (fondo `#EAF3F1`, texto `#10222A`)
  - `values-en-land/` → EN horizontal (fondo `#0B2A33`, texto `#FFFFFF`)
- Primario `#044455`, acento `#F5B301`, error `#B3261E`, éxito `#2E7D32` son **idénticos** en las 4.
- En código: `str('clave', args…)` y `color('clave')` resuelven por `getIdentifier` sobre el contexto fusionado (app locale + activity orientation).
- `onResourcesChanged(listener)` suscribe a cambios; se dispara en `orientationChangedEvent`, `resumeEvent` y `ComponentCallbacks2.onConfigurationChanged`.

> **Limitación conocida:** cambiar el idioma *en caliente* (`adb shell cmd locale set-app-locales …`) **no** refresca la UI sin reiniciar la app (`force-stop` + `am start`), porque Android no propaga el nuevo locale a la Activity cuando `locale` está en `configChanges`. La orientación **sí** refresca en caliente.

---

## Convenciones de código

- TypeScript **strict** (`noImplicitAny`, `strictNullChecks`, etc.).
- Funciones pequeñas, lógica de negocio en `domain/` (en `examen/`), UI en `pages/`.
- ViewModels heredan de `Observable`; `onResourcesChanged` para reactividad a recursos.
- Navegación: `Frame.topmost().navigate({ moduleName, context, animated, clearHistory })`.
- Colores siempre via `color('clave')` → `#RRGGBB` / `#RRGGBBAA` para `backgroundColor`, `color`, `borderColor`.
- Textos siempre via `str('clave', …)` con marcadores `%1$s`, `%1$d`.
- Diálogos/pickers: `native.ts` → `android.app.AlertDialog.Builder`, `android.widget.Toast`, `android.app.TimePickerDialog`, `setSingleChoiceItems`.

---

## Próximos pasos (fases siguientes)

| Fase | Qué | Dónde |
|------|-----|-------|
| **P3** | Documentación (`README.md`, `COMPONENTES.md`) | `proyecto/docs/` ✅ |
| **E1** | Copia a `examen/`, `domain/Clase`, validaciones, detección cruces, repo `ApplicationSettings` | `examen/` |
| **E2** | Conectar UI al CRUD, estado preservado (rotación, idioma, reinicio) | `examen/` |
| **E3** | Parser TypeScript portado de `ScheduleTableParser.kt` + tests Node | `examen/import/parser/` |
| **E4** | PdfBox-Android + Java extractor + selector PDF real | `examen/` |

---

## Licencia / Autor

Taller 5 — Aplicaciones Móviles 2026-B — EPN  
Marco David Ríos Condoy — `marco.rios@epn.edu.ec`