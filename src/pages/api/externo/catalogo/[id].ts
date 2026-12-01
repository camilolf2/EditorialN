import type { APIRoute } from 'astro';
import {
	actualizarItem,
	eliminarItem,
	leerCatalogo,
} from '../../../../lib/catalogo.js';
import {
	respuestaCorrecta,
	respuestaError,
	simularLatencia,
} from '../../../../lib/api-externa.js';

export const GET: APIRoute = async ({ params }) => {
	await simularLatencia();

	const { items } = await leerCatalogo();
	const item = items.find((entrada) => entrada.id === String(params.id ?? ''));

	if (!item) return respuestaError('Contenido no encontrado.', 404, 'NOT_FOUND');

	return respuestaCorrecta(item, 200);
};

export const PUT: APIRoute = async ({ params, request }) => {
	await simularLatencia();

	const entrada = await request.json().catch(() => null);

	if (!entrada || !String(entrada.titulo ?? '').trim()) {
		return respuestaError('El título es obligatorio.', 400, 'VALIDATION_ERROR');
	}

	const item = await actualizarItem(String(params.id ?? ''), entrada);

	if (!item) return respuestaError('Contenido no encontrado.', 404, 'NOT_FOUND');

	return respuestaCorrecta(item, 200, { accion: 'editar' });
};

export const DELETE: APIRoute = async ({ params }) => {
	await simularLatencia();

	const id = String(params.id ?? '');
	const eliminado = await eliminarItem(id);

	if (!eliminado) return respuestaError('Contenido no encontrado.', 404, 'NOT_FOUND');

	return respuestaCorrecta({ id }, 200, { accion: 'borrar' });
};
