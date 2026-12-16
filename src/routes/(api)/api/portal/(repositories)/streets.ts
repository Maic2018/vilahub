import { prisma } from '$lib/db/prisma';

const STREET_FIELDS = { name: true, neighborhood: true, south: true, west: true, north: true, east: true } as const;

export const findAreaStreets = (areaId: string) =>
	prisma.street.findMany({ where: { areas: { some: { areaId } } }, select: STREET_FIELDS, orderBy: { name: 'asc' } });

export const findStreetByName = (name: string) =>
	prisma.street.findFirst({ where: { name }, select: STREET_FIELDS });

export const searchStreets = (searchName: string, areaId: string | null, take: number) =>
	prisma.street.findMany({
		where: { searchName: { contains: searchName }, ...(areaId ? { areas: { some: { areaId } } } : {}) },
		select: STREET_FIELDS,
		orderBy: { name: 'asc' },
		take
	});
