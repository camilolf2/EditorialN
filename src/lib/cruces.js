const SIN_VALOR = 'Sin asignar';

export const DIMENSIONES = {
	categoria: { nombre: 'Categoría', entidad: 'categorias', valores: (item) => [item.categoria] },
	autor: { nombre: 'Autor', entidad: 'autores', valores: (item) => [item.autor] },
	serie: { nombre: 'Serie o colección', entidad: 'series', valores: (item) => [item.serie] },
	estado: { nombre: 'Estado', entidad: 'estados', valores: (item) => [item.estado] },
	etiqueta: { nombre: 'Etiqueta', entidad: 'etiquetas', valores: (item) => item.etiquetas ?? [] },
	anio: { nombre: 'Año', entidad: null, numerico: true, valores: (item) => [item.anio] },
};

function clave(valor) {
	return valor == null || valor === '' ? '' : String(valor);
}

function nombreDe(dimension, id, entidades) {
	if (id === '') return SIN_VALOR;
	if (!dimension.entidad) return id;

	const entidad = (entidades[dimension.entidad] ?? []).find((e) => String(e.id) === id);
	return entidad?.nombre ?? id;
}

function idsDe(dimension, items) {
	const ids = new Set();
	for (const item of items) {
		for (const valor of dimension.valores(item)) ids.add(clave(valor));
	}
	return [...ids];
}

function ordenarIds(dimension, ids, entidades) {
	return ids.sort((a, b) => {
		if (a === '') return 1;
		if (b === '') return -1;
		if (dimension.numerico) return Number(b) - Number(a);
		return nombreDe(dimension, a, entidades).localeCompare(nombreDe(dimension, b, entidades), 'es');
	});
}

/** Cuenta los contenidos que cumplen a la vez una dimensión de fila y otra de columna. */
export function cruzar(items, entidades, claveFila, claveColumna) {
	const fila = DIMENSIONES[claveFila];
	const columna = DIMENSIONES[claveColumna];
	if (!fila || !columna || claveFila === claveColumna) return null;

	const idsFila = ordenarIds(fila, idsDe(fila, items), entidades);
	const idsColumna = ordenarIds(columna, idsDe(columna, items), entidades);

	const conteo = new Map();
	for (const item of items) {
		for (const f of new Set(fila.valores(item).map(clave))) {
			for (const c of new Set(columna.valores(item).map(clave))) {
				const llave = `${f}\u0000${c}`;
				conteo.set(llave, (conteo.get(llave) ?? 0) + 1);
			}
		}
	}

	const valorDe = (f, c) => conteo.get(`${f}\u0000${c}`) ?? 0;

	const filas = idsFila.map((f) => {
		const celdas = idsColumna.map((c) => ({ id: c, valor: valorDe(f, c) }));
		return {
			id: f,
			nombre: nombreDe(fila, f, entidades),
			celdas,
			total: celdas.reduce((suma, celda) => suma + celda.valor, 0),
		};
	});

	const columnas = idsColumna.map((c, indice) => ({
		id: c,
		nombre: nombreDe(columna, c, entidades),
		total: filas.reduce((suma, f) => suma + f.celdas[indice].valor, 0),
	}));

	return {
		dimensionFila: fila.nombre,
		dimensionColumna: columna.nombre,
		filas,
		columnas,
		total: items.length,
		maximo: Math.max(0, ...conteo.values()),
	};
}

/**
 * Combina dos listas de registros por un campo común.
 * tipo 'izquierda': conserva todos los registros de la izquierda (b puede ser null).
 * tipo 'interna': solo los registros que tienen pareja en ambas fuentes.
 */
export function combinarFuentes(izquierda, derecha, campoIzquierda, campoDerecha, tipo = 'izquierda') {
	const indice = new Map();
	for (const registro of derecha) {
		const valor = clave(registro[campoDerecha]);
		if (valor === '') continue;
		if (!indice.has(valor)) indice.set(valor, []);
		indice.get(valor).push(registro);
	}

	const filas = [];
	for (const a of izquierda) {
		const valor = clave(a[campoIzquierda]);
		const parejas = valor === '' ? [] : (indice.get(valor) ?? []);

		if (parejas.length === 0) {
			if (tipo === 'izquierda') filas.push({ a, b: null });
			continue;
		}
		for (const b of parejas) filas.push({ a, b });
	}

	return {
		filas,
		total: filas.length,
		coinciden: filas.filter((fila) => fila.b).length,
		sinCoincidencia: filas.filter((fila) => !fila.b).length,
	};
}

/**
 * Une dos fuentes por una clave común. Cada registro de la izquierda conserva
 * su información y añade `complemento` con el registro de la derecha, o null.
 */
export function unirFuentes(izquierda, derecha, claveIzquierda, claveDerecha) {
	const indice = new Map();
	for (const registro of derecha) {
		indice.set(clave(registro[claveDerecha]), registro);
	}

	const usados = new Set();
	const unidos = izquierda.map((registro) => {
		const id = clave(registro[claveIzquierda]);
		const complemento = indice.get(id) ?? null;
		if (complemento) usados.add(id);
		return { ...registro, complemento };
	});

	const huerfanos = derecha.filter((registro) => !usados.has(clave(registro[claveDerecha])));

	return {
		unidos,
		coinciden: unidos.filter((registro) => registro.complemento).length,
		sinCoincidencia: unidos.filter((registro) => !registro.complemento).length,
		huerfanos,
	};
}

/** Las combinaciones con más contenidos, de mayor a menor. */
export function celdasDestacadas(cruce, limite = 5) {
	if (!cruce) return [];

	return cruce.filas
		.flatMap((f) =>
			f.celdas.map((celda, indice) => ({
				fila: f.nombre,
				columna: cruce.columnas[indice].nombre,
				valor: celda.valor,
			})),
		)
		.filter((celda) => celda.valor > 0)
		.sort((a, b) => b.valor - a.valor || a.fila.localeCompare(b.fila, 'es'))
		.slice(0, limite);
}
