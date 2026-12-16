<script lang="ts">
	import 'leaflet/dist/leaflet.css';
	import { onMount } from 'svelte';

	// Mapinha da página do lugar, com o mesmo mapa do site. Substitui o mapa embutido do OpenStreetMap,
	// que ficava pequeno quando a tela mudava de tamanho e tinha os créditos cobrindo metade dele.
	interface Props {
		latitude: number;
		longitude: number;
		/** Nome do lugar, para quem usa leitor de tela. */
		label: string;
		color: string;
		emoji: string;
	}

	let { latitude, longitude, label, color, emoji }: Props = $props();

	const ZOOM = 17;
	let container: HTMLDivElement;

	onMount(() => {
		let map: import('leaflet').Map | undefined;
		let observer: ResizeObserver | undefined;
		let cancelled = false;

		(async () => {
			const L = await import('leaflet');
			if (cancelled) return;
			map = L.map(container, {
				center: [latitude, longitude],
				zoom: ZOOM,
				scrollWheelZoom: false,
				// No celular, um dedo rola a página (não prende a pessoa no mapa); dois dedos dão zoom.
				dragging: !L.Browser.mobile
			});
			L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
				maxZoom: 19,
				attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
			}).addTo(map);
			map.attributionControl.setPrefix(false);
			L.marker([latitude, longitude], {
				icon: L.divIcon({
					className: '',
					html: `<div class="flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white text-xl shadow-lg" style="background:${color}">${emoji}</div>`,
					iconSize: [40, 40],
					iconAnchor: [20, 20]
				}),
				keyboard: false
			}).addTo(map);
			// A tela mudou de tamanho (girar o celular, abrir o teclado): o mapa se ajusta e o ponto continua no meio.
			observer = new ResizeObserver(() => {
				map?.invalidateSize();
				map?.setView([latitude, longitude], map.getZoom(), { animate: false });
			});
			observer.observe(container);
		})();

		return () => {
			cancelled = true;
			observer?.disconnect();
			map?.remove();
		};
	});
</script>

<div bind:this={container} role="img" aria-label={`Mapa: ${label}`} class="isolate z-0 h-64 w-full overflow-hidden rounded-xl bg-gray-100"></div>
