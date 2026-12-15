import { prisma } from '$lib/db/prisma';

const AREA = { select: { slug: true, name: true } } as const;

// Evento da área: marcado nela ou num local que fica nela.
export const findEvents = (areaId: string | null) =>
	prisma.event.findMany({
		where: areaId ? { OR: [{ areaId }, { place: { areas: { some: { areaId } } } }] } : {},
		orderBy: { startsAt: 'asc' },
		include: {
			area: AREA,
			place: { select: { id: true, name: true, areas: { select: { area: AREA }, take: 1 } } }
		}
	});
