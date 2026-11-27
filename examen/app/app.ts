import { Application, Frame } from '@nativescript/core';
import { repo } from './data/repository';

/**
 * Restaura el estado de navegación guardado (pantalla activa + contexto)
 * al iniciar la app, para cumplir el requisito de E2:
 * "Estado preservado: al rotar, cambiar idioma o cerrar y abrir la app,
 * se conservan clases, pantalla activa y borrador."
 */
function restoreNavState(): void {
  const saved = repo.getNavState();
  if (!saved) return;

  // Pequeño delay para asegurar que el Frame esté listo
  setTimeout(() => {
    const frame = Frame.topmost();
    if (frame) {
      frame.navigate({
        moduleName: saved.screen,
        context: saved.context,
        animated: false,
        clearHistory: true,
      });
    }
  }, 100);
}

// Ejecutar restauración después de que la app inicie
Application.run({ moduleName: 'app-root' });

// Restaurar navegación en el primer frame disponible
setTimeout(restoreNavState, 200);