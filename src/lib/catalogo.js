import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const RUTA_CATALOGO = join(process.cwd(), 'data', 'catalogo.json');
const TIPOS_ENTIDAD = ['autores', 'categorias', 'etiquetas', 'series', 'estados'];

/** Esquema único: formularios, tabla y filtros se generan desde aquí. */
export const CAMPOS = [
	{ clave: 'titulo', etiqueta: 'Título', tipo: 'text', obligatorio: true },
	{ clave: 'categoria', etiqueta: 'Categoría', tipo: 'entidad', entidad: 'categorias' },
	{ clave: 'autor', etiqueta: 'Autor', tipo: 'entidad', entidad: 'autores' },
	{ clave: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea' },
	{ clave: 'anio', etiqueta: 'Año', tipo: 'number' },
	{
		clave: 'etiquetas',
		etiqueta: 'Etiquetas',
		tipo: 'entidades',
		entidad: 'etiquetas',
		ayuda: 'Selecciona una o varias',
	},
	{ clave: 'serie', etiqueta: 'Serie o colección', tipo: 'entidad', entidad: 'series' },
	{
		clave: 'relacionados',
		etiqueta: 'Artículos relacionados',
		tipo: 'articulos',
		ayuda: 'Selecciona uno o varios',
	},
	{ clave: 'estado', etiqueta: 'Estado de publicación', tipo: 'entidad', entidad: 'estados' },
	{ clave: 'enlace', etiqueta: 'Enlace', tipo: 'url' },
	{ clave: 'portada', etiqueta: 'URL de portada', tipo: 'url' },
	{ clave: 'destacado', etiqueta: 'Destacado en la portada', tipo: 'checkbox' },
];

function texto(valor) {
	return valor == null ? '' : String(valor).trim();
}

function slugificar(valor) {
	return texto(valor)
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 48);
}

export function entidadesVacias() {
	return Object.fromEntries(TIPOS_ENTIDAD.map((tipo) => [tipo, []]));
}

function normalizarEntidades(entidades = {}) {
	const resultado = entidadesVacias();

	for (const tipo of TIPOS_ENTIDAD) {
		resultado[tipo] = Array.isArray(entidades[tipo]) ? entidades[tipo] : [];
	}

	return resultado;
}

function indice(lista) {
	return new Map(lista.map((entidad) => [String(entidad?.id ?? ''), entidad]));
}

export function indiceEntidades(entidades = {}) {
	const normalizadas = normalizarEntidades(entidades);
	return Object.fromEntries(TIPOS_ENTIDAD.map((tipo) => [tipo, indice(normalizadas[tipo])]));
}

export function nombreEntidad(entidades, tipo, id, defecto = '—') {
	return indiceEntidades(entidades)[tipo]?.get(String(id ?? ''))?.nombre ?? defecto;
}

/** Convierte las referencias por id en nombres y objetos listos para mostrar. */
export function resolverItem(item = {}, entidades = {}, items = []) {
	const idx = indiceEntidades(entidades);
	const autor = idx.autores.get(String(item.autor ?? ''));
	const categoria = idx.categorias.get(String(item.categoria ?? ''));
	const serie = idx.series.get(String(item.serie ?? ''));
	const estado = idx.estados.get(String(item.estado ?? ''));

	const etiquetasNombres = (Array.isArray(item.etiquetas) ? item.etiquetas : [])
		.map((id) => idx.etiquetas.get(String(id))?.nombre)
		.filter(Boolean);

	const relacionados = (Array.isArray(item.relacionados) ? item.relacionados : [])
		.map((id) => items.find((otro) => otro.id === id))
		.filter(Boolean);

	return {
		...item,
		autorNombre: autor?.nombre ?? 'Autoría colectiva',
		autorBio: autor?.bio ?? '',
		categoriaNombre: categoria?.nombre ?? 'General',
		categoriaDescripcion: categoria?.descripcion ?? '',
		etiquetasNombres,
		serieNombre: serie?.nombre ?? '',
		serieDescripcion: serie?.descripcion ?? '',
		estadoNombre: estado?.nombre ?? 'Sin estado',
		estadoDescripcion: estado?.descripcion ?? '',
		relacionados,
	};
}

export async function leerCatalogo() {
	try {
		const contenido = await readFile(RUTA_CATALOGO, 'utf8');
		const datos = JSON.parse(contenido);

		return {
			actualizado: texto(datos.actualizado),
			entidades: normalizarEntidades(datos.entidades),
			items: Array.isArray(datos.items) ? datos.items : [],
		};
	} catch (error) {
		if (error?.code === 'ENOENT') {
			return { actualizado: '', entidades: entidadesVacias(), items: [] };
		}
		throw error;
	}
}

export async function guardarCatalogo(datos) {
	await mkdir(dirname(RUTA_CATALOGO), { recursive: true });

	const contenido = {
		actualizado: new Date().toISOString(),
		entidades: normalizarEntidades(datos.entidades),
		items: Array.isArray(datos.items) ? datos.items : [],
	};

	const temporal = `${RUTA_CATALOGO}.tmp`;
	await writeFile(temporal, `${JSON.stringify(contenido, null, 2)}\n`, 'utf8');
	await rename(temporal, RUTA_CATALOGO);

	return contenido.actualizado;
}

function listaDeIds(valor) {
	const valores = Array.isArray(valor) ? valor : texto(valor).split(',');
	return [...new Set(valores.map(texto).filter(Boolean))];
}

export function normalizarItem(entrada = {}, id, entidades = {}, items = []) {
	const idx = indiceEntidades(entidades);
	const entidad = (tipo, valor) => {
		const clave = String(valor ?? '');
		return idx[tipo].has(clave) ? clave : '';
	};

	const anio = texto(entrada.anio) === '' ? null : Number(entrada.anio);
	const ids = (tipo) => listaDeIds(entrada[tipo]).filter((valor) => idx[tipo].has(valor));
	const relacionados = listaDeIds(entrada.relacionados).filter(
		(valor) => valor !== id && items.some((item) => item.id === valor),
	);

	return {
		id,
		titulo: texto(entrada.titulo),
		categoria: entidad('categorias', entrada.categoria) || texto(entidades.categorias?.[0]?.id),
		autor: entidad('autores', entrada.autor) || texto(entidades.autores?.[0]?.id),
		descripcion: texto(entrada.descripcion),
		anio: Number.isFinite(anio) ? anio : null,
		etiquetas: ids('etiquetas'),
		serie: entidad('series', entrada.serie),
		relacionados,
		estado: entidad('estados', entrada.estado) || texto(entidades.estados?.[0]?.id),
		enlace: texto(entrada.enlace),
		portada: texto(entrada.portada),
		destacado: Boolean(entrada.destacado),
	};
}

export async function crearItem(entrada) {
	const catalogo = await leerCatalogo();
	const sufijo = randomUUID().replace(/-/g, '').slice(0, 6);
	const id = `${slugificar(entrada?.titulo) || 'contenido'}-${sufijo}`;
	const item = normalizarItem(entrada, id, catalogo.entidades, catalogo.items);

	await guardarCatalogo({ ...catalogo, items: [...catalogo.items, item] });
	return item;
}

export async function actualizarItem(id, entrada) {
	const catalogo = await leerCatalogo();
	const indiceItem = catalogo.items.findIndex((item) => item.id === id);

	if (indiceItem === -1) return null;

	const item = normalizarItem(entrada, id, catalogo.entidades, catalogo.items);
	const siguientes = [...catalogo.items];
	siguientes[indiceItem] = item;
	await guardarCatalogo({ ...catalogo, items: siguientes });

	return item;
}

export async function eliminarItem(id) {
	const catalogo = await leerCatalogo();
	const siguientes = catalogo.items
		.filter((item) => item.id !== id)
		.map((item) => ({
			...item,
			relacionados: (item.relacionados ?? []).filter((relacionado) => relacionado !== id),
		}));

	if (siguientes.length === catalogo.items.length) return false;

	await guardarCatalogo({ ...catalogo, items: siguientes });
	return true;
}

export function filtrarItems(items, filtros = {}, entidades = {}) {
	const {
		q = '',
		categoria = '',
		etiqueta = '',
		serie = '',
		estado = '',
		orden = 'recientes',
	} = filtros;
	const busqueda = texto(q).toLocaleLowerCase('es');
	const categoriaFiltro = texto(categoria) || texto(filtros.tipo);
	const idx = indiceEntidades(entidades);

	const filtrados = items.filter((item) => {
		if (categoriaFiltro && texto(item.categoria) !== categoriaFiltro) return false;
		if (etiqueta && !(item.etiquetas ?? []).includes(texto(etiqueta))) return false;
		if (serie && texto(item.serie) !== texto(serie)) return false;
		if (estado && texto(item.estado) !== texto(estado)) return false;
		if (!busqueda) return true;

		const campos = [
			item.titulo,
			item.descripcion,
			idx.categorias.get(String(item.categoria))?.nombre,
			idx.autores.get(String(item.autor))?.nombre,
			idx.series.get(String(item.serie))?.nombre,
			idx.estados.get(String(item.estado))?.nombre,
			...(item.etiquetas ?? []).map((id) => idx.etiquetas.get(String(id))?.nombre),
		];

		return campos.some((campo) => texto(campo).toLocaleLowerCase('es').includes(busqueda));
	});

	return [...filtrados].sort((a, b) => {
		if (orden === 'titulo') {
			return texto(a.titulo).localeCompare(texto(b.titulo), 'es');
		}
		if (orden === 'categoria') {
			return (
				nombreEntidad(entidades, 'categorias', a.categoria).localeCompare(
					nombreEntidad(entidades, 'categorias', b.categoria),
					'es',
				) || texto(a.titulo).localeCompare(texto(b.titulo), 'es')
			);
		}
		return (Number(b.anio) || 0) - (Number(a.anio) || 0);
	});
}

export function urlSegura(valor) {
	const enlace = texto(valor);

	if (/^https?:\/\//i.test(enlace)) return enlace;
	if (/^\/(?!\/)/.test(enlace)) return enlace;

	return '';
}

export function json(datos, estado = 200) {
	return new Response(JSON.stringify(datos), {
		status: estado,
		headers: { 'content-type': 'application/json; charset=utf-8' },
	});
}
