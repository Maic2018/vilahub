import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// /virada: quem digita "virada" cai na página do Réveillon. Uma página só (301) para o Google não ver conteúdo
// repetido; a palavra "virada" está no título e no texto de /reveillon.
export const load: PageServerLoad = () => redirect(301, '/reveillon');
