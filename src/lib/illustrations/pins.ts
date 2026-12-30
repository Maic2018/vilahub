/**
 * Alfinetes do mapa como imagem (data URL): o navegador desenha cada modelo uma vez e repete, em vez de montar
 * o SVG inteiro na página para cada um dos centenas de pontos (deixava o mapa lento no celular).
 */
import { artFor } from './art.ts';

const cache = new Map<string, string>();

function pinUrl(key: string, width: number, height: number, shape: () => string) {
	let url = cache.get(key);
	if (!url) {
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${shape()}</svg>`;
		// encodeURIComponent não troca o apóstrofo, que não atrapalha: a URL vai entre aspas duplas.
		cache.set(key, (url = `data:image/svg+xml,${encodeURIComponent(svg)}`));
	}
	return url;
}

/** Desenho de 24 px centrado em (center, center); sem desenho, o próprio emoji. */
function artAt(emoji: string, center: number) {
	const art = artFor(emoji);
	return art
		? `<svg x="${center - 12}" y="${center - 12}" width="24" height="24" viewBox="0 0 64 64">${art}</svg>`
		: `<text x="${center}" y="${center}" font-size="18" text-anchor="middle" dominant-baseline="central">${emoji}</text>`;
}

/** Bolinha branca com a borda da cor (36 px em 44: a sobra é da sombra, feita sem filtro, que é caro). */
export const roundPinUrl = (emoji: string, color: string) =>
	pinUrl(`round|${emoji}|${color}`, 44, 44, () =>
		`<g fill="#000" fill-opacity=".08"><circle cx="22" cy="24" r="19.5"/><circle cx="22" cy="23.5" r="18.5"/></g>` +
		`<circle cx="22" cy="22" r="16.5" fill="#fff" stroke="${color}" stroke-width="3"/>${artAt(emoji, 22)}`
	);

/** Gota com a ponta embaixo, em (24, 52): os eventos. */
export const dropPinUrl = (emoji: string, color: string) => {
	// Círculo de raio 20 com um canto reto, girado para o canto apontar para baixo.
	const drop = (attributes: string) => `<path d="M24 4a20 20 0 1 0 0 40h20V24A20 20 0 0 0 24 4z" transform="rotate(45 24 24)" ${attributes}/>`;
	return pinUrl(`drop|${emoji}|${color}`, 48, 56, () =>
		`<g transform="translate(0 2)">${drop('fill="#000" fill-opacity=".1" stroke="#000" stroke-opacity=".06" stroke-width="3"')}</g>` +
		`${drop(`fill="${color}" stroke="#fff" stroke-width="2"`)}<circle cx="24" cy="24" r="16" fill="#fff"/>${artAt(emoji, 24)}`
	);
};
