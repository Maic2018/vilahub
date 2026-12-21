import { prisma } from '$lib/db/prisma';

const AREA = { select: { slug: true, name: true } } as const;

const EVENT_INCLUDE = {
	area: AREA,
	place: { select: { id: true, name: true, areas: { select: { area: AREA }, take: 1 } } }
} as const;

// Evento da área: marcado nela ou num local que fica nela.
export const findEvents = (areaId: string | null) =>
	prisma.event.findMany({
		where: areaId ? { OR: [{ areaId }, { place: { areas: { some: { areaId } } } }] } : {},
		orderBy: { startsAt: 'asc' },
		include: EVENT_INCLUDE
	});

export const findEventsByIdPrefix = (prefix: string) =>
	prisma.event.findMany({ where: { id: { startsWith: prefix } }, take: 2, include: EVENT_INCLUDE });

// Mapa: só eventos de hoje em diante com alfinete, e só os campos do balão.
export const findMapEvents = (areaId: string | null, from: Date) =>
	prisma.event.findMany({
		where: {
			startsAt: { gte: from },
			latitude: { not: null },
			...(areaId ? { OR: [{ areaId }, { place: { areas: { some: { areaId } } } }] } : {})
		},
		orderBy: { startsAt: 'asc' },
		select: {
			id: true,
			title: true,
			description: true,
			startsAt: true,
			location: true,
			latitude: true,
			longitude: true,
			geocodedFrom: true,
			area: { select: { name: true } },
			place: { select: { areas: { select: { area: { select: { name: true } } }, take: 1 } } }
		}
	});
