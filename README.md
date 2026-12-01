# PortalN

Revista editorial con catálogo de contenidos digitales administrable. Astro 7 + Tailwind CSS 4.3 + adaptador Node (SSR).

## Rutas

| Ruta                        | Descripción                                                       |
| :-------------------------- | :---------------------------------------------------------------- |
| `/`                         | Portal editorial dinámico: destacados, últimas publicaciones, categorías, series, autorías y estados. |
| `/catalogo`                 | Consulta pública con búsqueda y filtros por categoría, etiqueta, serie, estado y orden. |
| `/catalogo/:id`             | Ficha con todas las entidades relacionadas y artículos afines.     |
| `/cruces`                   | Tabla cruzada de dos dimensiones (categoría, autor, serie, estado, etiqueta, año). |
| `/api/externo/metricas`     | Segunda fuente (analítica, `data/metricas.json`): `GET`, de solo lectura. |
| `/cruzar`                   | Combina dos fuentes (catálogo, analítica, autores, categorías, series) por un campo común. |
| `/admin`                    | Alta, edición y borrado de contenidos. Sin autenticación.         |
| `/api/externo/catalogo`     | API externa simulada: `GET` (listado) y `POST` (crear).           |
| `/api/externo/catalogo/:id` | API externa simulada: `GET`, `PUT` (editar) y `DELETE` (borrar).  |

Las páginas y el panel **no acceden al JSON directamente**: consumen la API simulada por HTTP, con latencia artificial y respuestas con envelope:

```json
{
  "ok": true,
  "data": { "actualizado": "…", "items": [] },
  "meta": { "source": "mock-api-catalogo", "total": 6 }
}
```

En caso de error: `{ "ok": false, "error": { "code": "…", "message": "…" } }` con el código HTTP correspondiente.

## Fuente de datos

`data/catalogo.json`:

```json
{
  "actualizado": "2026-12-01T09:00:00.000Z",
  "entidades": {
    "autores": [{ "id": "marina-vidal", "nombre": "Marina Vidal", "bio": "…" }],
    "categorias": [{ "id": "diseno", "nombre": "Diseño", "descripcion": "…" }],
    "etiquetas": [{ "id": "tipografia", "nombre": "tipografía" }],
    "series": [{ "id": "cuadernos-de-edicion", "nombre": "Cuadernos de edición", "descripcion": "…" }],
    "estados": [{ "id": "publicado", "nombre": "Publicado", "descripcion": "…" }]
  },
  "items": [
    {
      "id": "manual-de-tipografia",
      "titulo": "Manual de tipografía para editores",
      "categoria": "diseno",
      "autor": "marina-vidal",
      "descripcion": "…",
      "anio": 2026,
      "etiquetas": ["tipografia", "edicion"],
      "serie": "cuadernos-de-edicion",
      "relacionados": ["guia-de-ritmo-editorial"],
      "estado": "publicado",
      "enlace": "",
      "portada": "",
      "destacado": true
    }
  ]
}
```

Cada artículo referencia entidades por `id`: autor, categoría, etiquetas, serie/colección, estado de publicación y artículos relacionados. Los campos están definidos en `src/lib/catalogo.js` (`CAMPOS`); el formulario, la tabla, los filtros y las fichas se generan desde ahí.

## Comandos

```sh
npm install
npm run dev      # servidor de desarrollo en http://localhost:4321
npm run build    # genera el servidor en ./dist
npm run start    # ejecuta la versión compilada (lee/escribe data/catalogo.json)
```

> El proyecto funciona en modo servidor porque el panel debe escribir en el JSON. Ejecuta la app desde la raíz del proyecto para que `data/catalogo.json` se resuelva correctamente. El panel `/admin` no tiene protección de acceso.
