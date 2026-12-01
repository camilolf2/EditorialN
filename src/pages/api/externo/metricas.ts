import type { APIRoute } from 'astro';
import { leerMetricas } from '../../../lib/metricas.js';
import { respuestaCorrecta, simularLatencia } from '../../../lib/api-externa.js';

/** GET /api/externo/metricas — segunda fuente (analítica), de solo lectura. */
export const GET: APIRoute = async () => {
	await simularLatencia();

	const metricas = await leerMetricas();
	return respuestaCorrecta(metricas, 200, { total: metricas.registros.length });
};
