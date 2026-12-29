// Catálogo de eventos do PostHog: cada evento enviado pelo app está aqui, com as propriedades dele.
// Nome no formato objeto_ação (snake_case). Mudar um nome quebra os gráficos já montados no PostHog: prefira criar um novo.
import type { Category, PlaceFilter, EventTheme } from '$lib/types/portal/places';
import type { EventPeriod } from '$lib/types/portal/events';

/** Onde, na tela, a ação aconteceu (o mesmo botão existe em vários lugares). */
export type Surface = 'map_popup' | 'map_sheet' | 'place_page' | 'mural' | 'event_page' | 'reveillon';

export interface AnalyticsEvents {
	// --- Navegação ---
	/** Trocou de bairro/comunidade (seletor do topo, contorno no mapa ou link "voltar para"). */
	area_changed: { area: string; previous_area: string; source: 'picker' | 'map_outline'; page: 'map' | 'mural' };
	/** Barra de baixo do app instalado. */
	tab_bar_clicked: { tab: 'map' | 'places' | 'suggest' | 'mural' | 'more' };

	// --- Mapa ---
	/** Marcou/desmarcou um filtro (categoria ou ocasião: date, noite, crianças). */
	map_filter_changed: { filter: PlaceFilter; previous_filter: PlaceFilter; area: string };
	/** "+N filtros" no computador. */
	map_filters_expanded: { expanded: boolean };
	/** Atalho "🥂 Réveillon em BH" (só na época, 26/12 a 06/01) para a página /reveillon. */
	reveillon_link_clicked: { surface: 'map' | 'mural' };
	/** Celular: botão Filtros (no lugar do Todos) abriu o modal com todos os filtros. */
	map_filters_modal_opened: { filter: string };
	/** Busca por nome no mapa (enviada quando a pessoa para de digitar). */
	map_searched: { query: string; results_count: number; area: string; whole_city: boolean };
	/** A busca virou sugestão de ocasião ("lugar pra date") e a pessoa aceitou. */
	map_occasion_suggestion_clicked: { occasion: string; query: string };
	/** Escolheu uma rua na busca de rua. */
	map_street_selected: { street: string; outside_area: boolean; area: string };
	/** Abriu um lugar no mapa (popup no computador, painel de baixo no celular). */
	map_place_opened: { place_id: string; place_name: string; category: Category; surface: 'map_popup' | 'map_sheet' };
	/** Ícone com vários lugares no mesmo endereço aberto. */
	map_stack_expanded: { count: number };
	/** Bolinha da cidade toda clicada (aproxima). */
	map_dot_clicked: { category: Category };
	/** Alfinete de evento (🏃 Corrida / 🎄 Natal) aberto; count = eventos naquele lugar. */
	map_event_pin_opened: { theme: EventTheme; count: number; event_id: string; event_title: string };
	/** Botão "Onde estou". */
	map_locate_clicked: { result: 'success' | 'error' | 'unsupported' };
	/** Localização automática ao abrir o mapa. */
	map_user_located: { near_area: boolean };
	/** Marcou um local para ponto novo (botão direito / segurar o dedo, ou arrastando o pino). */
	map_point_picked: { method: 'long_press' | 'drag' };
	/** Painel de baixo do celular fechado. */
	map_sheet_closed: { method: 'button' | 'drag' | 'map_click' | 'escape' };

	// --- Contato com o lugar (o que mais importa para quem está no mapa) ---
	place_contact_clicked: {
		place_id: string;
		place_name: string;
		category: Category;
		channel: 'whatsapp' | 'phone' | 'directions';
		surface: Surface;
	};

	// --- Eventos (mural) ---
	mural_period_changed: { period: EventPeriod; area: string };
	/** Tipo de evento escolhido no mural (all = desmarcou). */
	mural_kind_changed: { kind: string; period: EventPeriod; area: string };
	/** Horário no mural. */
	mural_filter_changed: { filter: string; value: string; period: EventPeriod; area: string };
	mural_filters_toggled: { open: boolean; area: string };
	mural_filters_cleared: { area: string };
	/** "Mostrar mais" no fim da lista do mural (40 em 40). */
	map_agenda_clicked: { area: string; agenda: string; nearby: boolean };
	mural_show_more_clicked: { shown: number; total: number; period: EventPeriod; area: string };
	mural_searched: { query: string; results_count: number; area: string };
	event_calendar_clicked: { event_id: string; event_title: string; surface: Surface };
	event_source_clicked: { event_id: string; surface: Surface };

	// --- Lugares (listas) ---
	places_searched: { query: string; places_count: number; areas_count: number };

	// --- Compartilhar ---
	share_clicked: { content_type: 'place' | 'event'; content_id: string; title: string };
	share_completed: { content_type: 'place' | 'event'; content_id: string; method: 'native' | 'whatsapp' | 'copy' };

	// --- Sugestões e contato (conversões) ---
	place_suggestion_opened: { mode: 'new' | 'edit'; source: 'header_button' | 'tab_bar' | 'url' | 'popup' | 'sheet' | 'long_press'; place_id?: string };
	place_suggestion_mode_changed: { mode: 'new' | 'edit' };
	place_suggestion_gps_clicked: { result: 'success' | 'denied' | 'error' | 'unsupported'; accuracy_m?: number };
	place_suggestion_submitted: {
		mode: 'new' | 'edit';
		success: boolean;
		error?: string;
		category: string;
		neighborhood: string;
		has_location: boolean;
		marked_closed?: boolean;
		place_id?: string;
	};
	event_suggestion_submitted: { success: boolean; error?: string; neighborhood: string; has_place: boolean; has_time: boolean };
	contact_submitted: { success: boolean; error?: string; kind: string; left_contact: boolean };

	// --- App instalado (enviados por posthog.ts) ---
	/** Android/Chrome: a pessoa aceitou instalar. */
	app_installed: { via: 'browser_prompt' };
	/** Primeira vez que o site abre como app da tela inicial neste aparelho (pega também o iPhone). */
	app_first_opened_installed: Record<string, never>;

	// --- Instalar o app (iPhone) ---
	install_hint_shown: Record<string, never>;
	install_hint_guide_opened: Record<string, never>;
	install_hint_dismissed: { from: 'card' | 'guide' };
}

export type AnalyticsEvent = keyof AnalyticsEvents;
