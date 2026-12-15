// Aglomerados não têm contorno no OpenStreetMap: o import junta as vilas listadas aqui num contorno só.
// Nomes como estão no OSM (bairros de nível 10 ou áreas marcadas como assentamento informal).
// Vila que não for encontrada aparece no log do import ("vila não encontrada"); corrija o nome aqui.
// Composição conferida em Wikipedia, PBH/URBEL e Favela É Isso Aí (as fontes divergem em 1 ou 2 vilas).
export const AGLOMERADOS: Record<string, string[]> = {
	'Aglomerado da Serra': [
		'Vila Nossa Senhora da Conceição',
		'Vila Nossa Senhora de Fátima',
		'Vila Nossa Senhora Aparecida',
		'Vila Santana do Cafezal',
		'Vila Novo São Lucas',
		'Vila Fazendinha',
		'Vila Chácara',
		'Vila Marçola'
	],
	'Aglomerado Morro das Pedras': [
		'Vila Chácara Leonina',
		'Vila Leonina',
		'Vila Pantanal',
		'Vila Santa Sofia',
		'Vila São Jorge 1ª Seção',
		'Vila São Jorge 2ª Seção',
		'Vila São Jorge 3ª Seção',
		'Vila Antena'
	],
	'Aglomerado Santa Lúcia': ['Vila Estrela', 'Vila Santa Rita de Cássia', 'Vila Barragem Santa Lúcia', 'Vila São Bento']
};

// Favelas conhecidas que o OSM tem como bairro comum (sem a marca de assentamento informal).
export const KNOWN_COMMUNITIES = ['Pedreira Prado Lopes', 'Cabana do Pai Tomás'];
