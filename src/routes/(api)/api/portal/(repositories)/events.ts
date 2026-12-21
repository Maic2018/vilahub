import { prisma } from '$lib/db/prisma';

const AREA = { select: { slug: true, name: true } } as const;

const EVENT_INCLUDE = {
	area: AREA,
	place: { select: { id: true, name: true, areas: { select: { area: AREA }, take: 1 } } }
} as const;

export interface DateRange {
	from?: Date;
	to?: Date;
}

// Evento da área: marcado nela ou num local que fica nela. range/take: só um pedaço (mural, "próximos eventos").
export const findEvents = (areaId: string | null, { from, to }: DateRange = {}, take?: number) =>
	prisma.event.findMany({
		where: {
			...(areaId ? { OR: [{ areaId }, { place: { areas: { some: { areaId } } } }] } : {}),
			...(from || to ? { startsAt: { ...(from && { gte: from }), ...(to && { lte: to }) } } : {})
		},
		orderBy: { startsAt: 'asc' },
		include: EVENT_INCLUDE,
		take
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
