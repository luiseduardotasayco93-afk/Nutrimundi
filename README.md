# Nutrimundi (por LuisEntrenaPE) — Proyecto Web v2026

Atlas práctico y gratuito de nutrición con enfoque en Perú:
- **6 secciones:** Calculadora científica (Mifflin-St Jeor / Cunningham), Catálogo de **108 comidas reales** (Opción A: 6 categorías × 3 objetivos × 6 platos), Armador del día + Lista de compras consolidada, Equivalencias rápidas, Suplementos / Mitos / Base científica v2026 y Foro didáctico.
- **Estilo:** Clínico Fresco (`#F8F7F4` / `#FFFFFF` / `#0F766E`) + Plus Jakarta Sans con números tabulares (`tabular-nums`).
- **Monetización lista desde el día 1:** bloque **Aliado del mes**, enlaces sugeridos en recetas / lista de compras y sección **Alianzas y Publicidad** hacia WhatsApp `+51 922 370 682`.

## Archivos incluidos
- `index.html` — Estructura principal de la web.
- `styles.css` — Estilos visuales Clínico Fresco (responsive móvil/PC).
- `app.js` — Lógica completa (calculadora, filtros, armador, lista de compras, equivalencias, ciencia y foro).
- `comidas.json` — Base de datos separada con las **108 comidas** (lista para crecer a 200–500+).
- `firebase-config.js` — Configuración opcional para conectar **Firebase Firestore** (foro en tiempo real).
- `firestore.rules` — Reglas de seguridad iniciales para Firestore.

## Cómo probarlo y subirlo gratis (S/ 0)

### Opción 1: Subir en 2 minutos con Netlify Drop (permite uso comercial en plan Free)
1. Ve a https://app.netlify.com/drop
2. Arrastra la carpeta completa con `index.html`, `styles.css`, `app.js`, `comidas.json` y `firebase-config.js`.
3. En segundos tendrás un link HTTPS público listo para compartir en TikTok/Instagram.

*(Nota: si abres `index.html` con doble clic local en Windows/Mac, algunos navegadores bloquean `fetch('comidas.json')`. Para pruebas sin servidor local usa el archivo único `nutrimundi.html`.)*

### Opción 2: Vercel o GitHub + Vercel
1. Sube esta carpeta a un repositorio en GitHub.
2. Impórtalo en Vercel (Framework: *Other*). *(Recuerda: Vercel Hobby es para uso personal/no comercial; si monetizas fuerte con patrocinios, usa Netlify Free o Vercel Pro).*

## Cómo agregar más comidas a `comidas.json`
Solo copia un objeto existente en `comidas.json`, cambia el `"id"` (ej. `"ALM-M7"`), `"nombre"`, `"macros"`, `"ingredientes"`, `"pasos"` y `"reemplazos"`. La web actualiza los contadores, filtros, buscador y Armador del Día automáticamente.

## Cómo activar el Foro Real con Firebase Firestore (S/ 0)
1. Entra a https://console.firebase.google.com/ y crea un proyecto nuevo.
2. Activa **Cloud Firestore** (región cercana, ej. `southamerica-east1` São Paulo).
3. Copia el contenido de `firestore.rules` en la pestaña **Reglas**.
4. Registra una App Web, pega tus credenciales en `firebase-config.js` y cambia `enabled: true`.
5. **Importante seguridad:** antes de lanzar en público, cambia el PIN de moderación local (`MOD_PIN` en `app.js`, por defecto `1234`) y configura Firebase Authentication con rol admin para acciones de borrado/verificación definitivas.

## Cómo actualizar el Criterio Científico
En `app.js`, edita el objeto `SCIENTIFIC_CONFIG` (arriba del archivo): automáticamente actualiza tanto los cálculos de la calculadora como la tabla informativa en la pestaña **Ciencia**.

## Cómo agregar marcas patrocinadoras ("Aliados")
En `app.js`, edita el objeto `ALIADOS_CONFIG`:
- `aliadoDelMes`: marca, copy, código de descuento y URL rastreable con UTM.
- `productosLista`: enlaces discretos junto a ingredientes clave en recetas y Lista de Compras (siempre con la etiqueta `Aliado`).
