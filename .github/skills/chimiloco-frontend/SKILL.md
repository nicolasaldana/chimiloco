---
name: chimiloco-frontend
description: 'Diseña, mejora o revisa la interfaz frontend de Chimiloco: UI/UX, navegación, layout, estilos, responsive, accesibilidad, componentes, microinteracciones y consistencia visual. Úsalo para cambios en React y CSS del cliente que deban verse profesionales en escritorio, tablet y móvil sin romper el catálogo ni el panel administrativo.'
argument-hint: 'Describe la pantalla o flujo de Chimiloco que quieres mejorar y el resultado esperado.'
user-invocable: true
---

# Chimiloco Frontend

## Objetivo

Mejorar la experiencia visual y de uso de Chimiloco con cambios claros, coherentes con la marca y utilizables en escritorio, tablet y móvil. Entrega código frontend limpio y mantenible, y conserva las funciones, datos, contratos de API y estructura existente salvo que el usuario pida cambiarlos.

## Cuándo usar

- Rediseñar o pulir la landing, el catálogo, la navegación o el flujo de pedidos.
- Mejorar el panel administrativo, sus tablas, filtros, formularios o diálogos.
- Corregir problemas de responsive, jerarquía visual, legibilidad, accesibilidad o consistencia.
- Añadir o ajustar componentes, estados visuales, transiciones y microinteracciones del cliente.

## Contexto del proyecto

- El cliente está en `client/` y usa React, JavaScript, Vite y `lucide-react`; sigue los patrones y las dependencias ya instaladas.
- `client/src/App.jsx` concentra la vista principal y su lógica; no la dividas ni reestructures en componentes nuevos salvo que el alcance lo justifique claramente.
- `client/src/main.jsx` importa la hoja de entrada y varias hojas CSS específicas. El orden de importación afecta la cascada; identifica qué hoja controla el elemento antes de añadir reglas.
- Conviven la experiencia pública de marca, el catálogo, los pedidos y la administración. Comprueba qué vista se toca y evita que los estilos de una invadan las demás.
- El idioma y los formatos visibles existentes son español y, para dinero, pesos colombianos.

## Procedimiento

1. **Delimita el resultado.** Identifica pantalla, usuarios, tarea principal y dispositivos relevantes. Si falta un dato que cambiaría sustancialmente la solución (por ejemplo, el flujo o la referencia visual), pregunta algo concreto; si no, usa el diseño y comportamiento existentes como base.
2. **Encuentra el punto de control.** Lee el componente, los estilos que realmente lo afectan y los controles o estados cercanos. Sigue la cascada desde `main.jsx`; busca reglas existentes antes de duplicarlas. Formula una hipótesis comprobable sobre el problema y el cambio mínimo que la pondrá a prueba.
3. **Protege el comportamiento.** Antes de cambiar UI, registra las acciones y estados involucrados. Conserva navegación, formularios, filtros, validaciones, diálogos, persistencia, llamadas a API, datos y mensajes. No alteres servidor, esquema o contratos para resolver un problema exclusivamente visual.
4. **Diseña para el uso real.** Prioriza jerarquía clara, navegación predecible, lectura rápida, acciones principales visibles y estados de carga, vacío, éxito y error cuando apliquen. Mantén diferenciadas la experiencia de compra y la herramienta administrativa, con la identidad de Chimiloco y sus convenciones visuales existentes.
5. **Implementa en pequeño.** Reutiliza componentes, clases, variables y utilidades locales. Mantén los selectores CSS acotados a la vista o componente; evita resets, overrides globales y duplicación de reglas. Usa iconos existentes de `lucide-react` cuando ayuden a reconocer una acción. No añadas dependencias ni hagas refactors ajenos al objetivo.
6. **Asegura responsive y accesibilidad.** Comprueba anchos de móvil, tablet y escritorio. Evita desbordamiento, controles apretados, texto cortado y navegación inaccesible. Usa HTML semántico, etiquetas asociadas, foco visible, contraste legible y controles utilizables por teclado. Respeta `prefers-reduced-motion` para animaciones no esenciales.
7. **Valida la hipótesis.** Ejecuta desde `client/` `npm run build` y `npm run lint` para los cambios de frontend. Si la vista puede abrirse en navegador, recórrela en un ancho móvil y uno de escritorio, y prueba las acciones afectadas; corrige cualquier regresión visual o funcional antes de cerrar. Si una validación no está disponible, indícalo con claridad.
8. **Cierra con precisión.** Resume la mejora y los archivos principales tocados; reporta las validaciones ejecutadas y cualquier riesgo o comprobación pendiente. No afirmes que un flujo funciona si solo se verificó su compilación.

## Criterios de calidad

- La pantalla se siente coherente con Chimiloco y con el resto de la aplicación, sin sacrificar claridad por decoración.
- La tarea principal sigue siendo fácil de descubrir y completar en móvil y escritorio.
- La implementación está acotada, evita CSS conflictivo y conserva la lógica y estructura del proyecto.
- Los controles se entienden, son accesibles y muestran estados pertinentes.
- Build y lint terminan correctamente, o se reportan sus fallos sin ocultarlos.
