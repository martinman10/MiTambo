# Mi Tambo — versión móvil simple

Base de aplicación enfocada en celular. Archivos separados para continuar desarrollando:

- `index.html`
- `app.js`
- `style.css`
- `manifest.json`
- `sw.js`

## Publicar en GitHub Pages

1. Subí todos los archivos a la raíz del repositorio.
2. GitHub → Settings → Pages.
3. Deploy from a branch → `main` → `/ (root)`.
4. Abrí la URL de Pages desde el celular.

## Instalar en el celular

- Android: abrir el sitio en Chrome y elegir “Instalar aplicación” o “Agregar a pantalla principal”.
- iPhone: abrir el sitio en Safari → botón Compartir → “Agregar a pantalla de inicio”.

## Incluye

- Inicio con acciones rápidas.
- Rodeo y búsqueda por caravana.
- Ficha individual.
- Lista próxima a parir.
- Lista próxima a secar.
- Lista de vacas en ordeñe.
- Registro de parto y resultado.
- Alta automática de ternera hembra, vinculada a su madre.
- Datos de ejemplo editables.

## Limitaciones

Los datos se guardan en el navegador del dispositivo (`localStorage`). No se sincronizan entre usuarios ni dispositivos. Para un uso real compartido, después hay que conectar una base de datos y autenticación. Los datos de ejemplo son ficticios.
