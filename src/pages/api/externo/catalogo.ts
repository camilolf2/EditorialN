import type { APIRoute } from 'astro';
import { crearItem, leerCatalogo } from '../../../lib/catalogo.js';
import {
	respuestaCorrecta,
	respuestaError,
	simularLatencia,
} from '../../../lib/api-externa.js';

/** GET /api/externo/catalogo — simulación de un servicio remoto de solo lectura + alta. */
export const GET: APIRoute = async () => {
	await simularLatencia();

	const catalogo = await leerCatalogo();
	return respuestaCorrecta(catalogo, 200, { total: catalogo.items.length });
};

export const POST: APIRoute = async ({ request }) => {
	await simularLatencia();

	const entrada = await request.json().catch(() => null);

	if (!entrada || !String(entrada.titulo ?? '').trim()) {
		return respuestaError('El título es obligatorio.', 400, 'VALIDATION_ERROR');
	}

	const item = await crearItem(entrada);
	return respuestaCorrecta(item, 201, { accion: 'crear' });
};
