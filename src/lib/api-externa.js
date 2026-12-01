import { json } from './catalogo.js';

export const FUENTE_API = 'mock-api-catalogo';

const LATENCIA_MS = 140;

/** Simula el tiempo de ida y vuelta de un servicio remoto. */
export async function simularLatencia() {
	await new Promise((resolver) => setTimeout(resolver, LATENCIA_MS));
}

export function respuestaCorrecta(datos, estado = 200, meta = {}) {
	return json(
		{
			ok: true,
			data: datos,
			meta: { source: FUENTE_API, ...meta },
		},
		estado,
	);
}

export function respuestaError(mensaje, estado = 400, codigo = 'ERROR') {
	return json(
		{
			ok: false,
			error: { code: codigo, message: mensaje },
			meta: { source: FUENTE_API },
		},
		estado,
	);
}
