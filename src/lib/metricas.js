import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const RUTA_METRICAS = join(process.cwd(), 'data', 'metricas.json');

function texto(valor) {
	return valor == null ? '' : String(valor).trim();
}

/** Segunda fuente independiente: analítica por contenido, unida al catálogo por `contenidoId`. */
export async function leerMetricas() {
	try {
		const datos = JSON.parse(await readFile(RUTA_METRICAS, 'utf8'));

		return {
			fuente: texto(datos.fuente),
			actualizado: texto(datos.actualizado),
			registros: Array.isArray(datos.registros) ? datos.registros : [],
		};
	} catch (error) {
		if (error?.code === 'ENOENT') {
			return { fuente: '', actualizado: '', registros: [] };
		}
		throw error;
	}
}
