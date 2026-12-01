const RUTA_BASE = '/api/externo/catalogo';

async function pedir(ruta, origen, opciones = {}) {
	const respuesta = await fetch(new URL(ruta, origen), {
		...opciones,
		headers: {
			'content-type': 'application/json',
			...(opciones.headers ?? {}),
		},
	});

	const cuerpo = await respuesta.json().catch(() => null);

	if (!respuesta.ok || !cuerpo?.ok) {
		throw new Error(
			cuerpo?.error?.message ??
				`La API externa simulada respondió ${respuesta.status}.`,
		);
	}

	return cuerpo.data;
}

/** Consulta el catálogo a través de la API simulada, no del archivo local. */
export async function obtenerCatalogo(origen) {
	const datos = await pedir(RUTA_BASE, origen);

	return {
		actualizado: datos?.actualizado ?? '',
		entidades: datos?.entidades ?? {},
		items: Array.isArray(datos?.items) ? datos.items : [],
	};
}

/** Segunda fuente: analítica por contenido, servida por su propia API simulada. */
export async function obtenerMetricas(origen) {
	const datos = await pedir('/api/externo/metricas', origen);

	return {
		fuente: datos?.fuente ?? '',
		actualizado: datos?.actualizado ?? '',
		registros: Array.isArray(datos?.registros) ? datos.registros : [],
	};
}

/** Devuelve null cuando la API simulada responde 404. */
export async function obtenerContenido(origen, id) {
	try {
		return await pedir(`${RUTA_BASE}/${encodeURIComponent(id)}`, origen);
	} catch (error) {
		if (/no encontrado/i.test(error instanceof Error ? error.message : '')) {
			return null;
		}
		throw error;
	}
}
