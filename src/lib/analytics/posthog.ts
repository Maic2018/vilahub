// PostHog: comportamento de quem usa o app (páginas, cliques, buscas, sugestões).
// Sem PUBLIC_POSTHOG_KEY, em desenvolvimento (npm run dev) ou no próprio computador (localhost, build local)
// nada é enviado: track() não faz nada. Assim os testes não entram nas métricas do site.
// Os eventos passam pelo próprio site (/ingest, ver hooks.server.ts) para bloqueador de anúncio não cortar.
import { browser, dev } from '$app/environment';
import { env } from '$env/dynamic/public';
import type posthogType from 'posthog-js';
import type { AnalyticsEvent, AnalyticsEvents } from './events';

type PostHog = typeof posthogType;

let client: PostHog | null = null;
let loading: Promise<PostHog | null> | null = null;
// Eventos disparados antes da biblioteca carregar (ela é importada sob demanda, fora do pacote inicial).
const queue: [string, Record<string, unknown>][] = [];

// Endereços de teste: o próprio computador e a rede local (celular testando no Wi-Fi de casa).
const LOCAL_HOST = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|0\.0\.0\.0|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$|\.local$/;

export const isLocalHost = (hostname: string) => LOCAL_HOST.test(hostname);

export const analyticsEnabled = () => browser && !dev && Boolean(env.PUBLIC_POSTHOG_KEY) && !isLocalHost(location.hostname);

/** Carrega e inicia o PostHog uma vez só. Chamado pelo layout; track() também chama, por garantia. */
export function initAnalytics(): Promise<PostHog | null> {
	if (!analyticsEnabled()) return Promise.resolve(null);
	loading ??= import('posthog-js').then(({ default: posthog }) => {
		posthog.init(env.PUBLIC_POSTHOG_KEY!, {
			api_host: '/ingest',
			ui_host: uiHost(),
			// Páginas contadas à mão no layout (o SvelteKit troca de página sem recarregar).
			capture_pageview: false,
			capture_pageleave: true,
			// Só o comportamento dentro do app, sem dado pessoal:
			// - todo clique em botão/link, envio de formulário e troca de opção (autocapture), cliques repetidos de irritação
			//   e cliques que não fazem nada; leva o texto do botão ("WhatsApp", "Sugerir ponto"), nunca o que a pessoa digitou;
			// - mapa de calor (posição dos cliques) e os eventos do catálogo (events.ts).
			// Fora: gravação de sessão, texto copiado, desempenho e pesquisas.
			autocapture: { capture_copied_text: false },
			rageclick: true,
			capture_dead_clicks: true,
			enable_heatmaps: true,
			disable_session_recording: true,
			capture_performance: false,
			disable_surveys: true,
			// Sem cookie: o identificador anônimo fica só no localStorage do aparelho (para ligar as visitas da mesma pessoa).
			persistence: 'localStorage',
			// Sem login no app: as pessoas são anônimas, sem perfil.
			person_profiles: 'identified_only',
			// Corta o IP, o endereço completo de onde a pessoa veio e os ids de anúncio; ficam só o domínio de origem e as UTMs.
			before_send: stripExtraData,
			debug: false
		});
		// $geoip_disable: o PostHog não deduz cidade/país.
		posthog.register({ app_installed: isInstalledApp(), $geoip_disable: true });
		client = posthog;
		for (const [event, properties] of queue.splice(0)) posthog.capture(event, properties);
		return posthog;
	});
	return loading;
}

/** Envia um evento do catálogo (src/lib/analytics/events.ts). */
export function track<E extends AnalyticsEvent>(event: E, ...[properties]: AnalyticsEvents[E] extends Record<string, never> ? [] : [AnalyticsEvents[E]]) {
	capture(event, (properties ?? {}) as Record<string, unknown>);
}

/** Página vista (chamado a cada navegação pelo layout). */
export function trackPageview(properties: Record<string, unknown>) {
	capture('$pageview', properties);
}

/** Propriedades que vão junto em todos os eventos dali em diante (ex.: bairro aberto). */
export function setSuperProperties(properties: Record<string, unknown>) {
	if (!analyticsEnabled()) return;
	initAnalytics().then((posthog) => posthog?.register(properties));
}

function capture(event: string, properties: Record<string, unknown>) {
	if (!analyticsEnabled()) return;
	if (client) return client.capture(event, properties);
	queue.push([event, properties]);
	initAnalytics();
}

/**
 * Atributos para links que saem do site (WhatsApp, Como chegar, agenda...): o clique é contado pelo layout,
 * que escuta cliques em [data-ph-event]. Serve também para HTML montado à mão (popup do Leaflet), via trackAttributesHtml.
 * Uso: <a href=... {...trackAttributes('place_contact_clicked', {...})}>
 */
export function trackAttributes<E extends AnalyticsEvent>(event: E, properties: AnalyticsEvents[E]) {
	return { 'data-ph-event': event, 'data-ph-props': JSON.stringify(properties) };
}

export function trackAttributesHtml<E extends AnalyticsEvent>(event: E, properties: AnalyticsEvents[E], escape: (text: string) => string) {
	return `data-ph-event="${escape(event)}" data-ph-props="${escape(JSON.stringify(properties))}"`;
}

/** Clique em qualquer elemento com data-ph-event (ligado uma vez no layout). */
export function captureTaggedClick(target: EventTarget | null) {
	const element = (target as Element | null)?.closest?.<HTMLElement>('[data-ph-event]');
	if (!element?.dataset.phEvent) return;
	let properties: Record<string, unknown> = {};
	try {
		properties = JSON.parse(element.dataset.phProps ?? '{}');
	} catch {
		// Atributo malformado: conta o clique sem as propriedades.
	}
	capture(element.dataset.phEvent, properties);
}

// Origem do tráfego sem dado pessoal: fica só o domínio de onde a pessoa veio ($referring_domain: google.com,
// instagram.com...) e as UTMs dos links (utm_source=compartilhar nos links do botão Compartilhar).
// Sai: IP, o endereço completo da página de origem (pode ter busca ou dado da pessoa) e ids de clique de anúncio.
const EXTRA_DATA = /^\$(initial_)?(referrer|ip)$|^\$?(initial_)?(gclid|fbclid|msclkid|gbraid|wbraid|ttclid|twclid|li_fat_id)$/;

function stripExtraData<T extends { properties?: Record<string, unknown>; $set?: Record<string, unknown>; $set_once?: Record<string, unknown> } | null>(event: T): T {
	if (!event) return event;
	for (const bag of [event.properties, event.$set, event.$set_once]) {
		for (const key of Object.keys(bag ?? {})) if (EXTRA_DATA.test(key)) delete bag![key];
	}
	return event;
}

export function isInstalledApp() {
	if (!browser) return false;
	return matchMedia('(display-mode: standalone)').matches || Boolean((navigator as { standalone?: boolean }).standalone);
}

// https://us.i.posthog.com -> https://us.posthog.com (links do painel, ex.: barra de ferramentas).
function uiHost() {
	return (env.PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com').replace('.i.posthog.com', '.posthog.com');
}
