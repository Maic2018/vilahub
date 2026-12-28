import type { Prisma } from '@prisma/client';
import { prisma } from '$lib/db/prisma';

// Áreas de cada ponto, para dizer bairro e comunidade sem calcular polígono a cada pedido.
const WITH_AREAS = { areas: { select: { area: { select: { slug: true, name: true, kind: true } } } } } as const;

const findPlaces = (where: Prisma.PlaceWhereInput, take?: number) =>
	prisma.place.findMany({ where, include: WITH_AREAS, orderBy: { name: 'asc' }, take });

export type PlaceWithAreas = Awaited<ReturnType<typeof findPlaces>>[number];

export const findAllPlaces = () => findPlaces({});

export const findPlaceDots = () => prisma.place.findMany({ select: { name: true, latitude: true, longitude: true, category: true, description: true } });

export const findPlacesInArea = (areaId: string) => findPlaces({ areas: { some: { areaId } } });

export const findPlacesInBounds = (south: number, west: number, north: number, east: number, take: number) =>
	findPlaces({ latitude: { gte: south, lte: north }, longitude: { gte: west, lte: east } }, take);

export const searchPlaces = (searchText: string, take: number) => findPlaces({ searchText: { contains: searchText } }, take);

export const findPlacesByIdPrefix = (prefix: string) => findPlaces({ id: { startsWith: prefix } }, 2);

export const findRelatedPlaces = (category: string, areaSlug: string | null, excludeId: string, take: number) =>
	findPlaces({ category, id: { not: excludeId }, ...(areaSlug && { areas: { some: { area: { slug: areaSlug } } } }) }, take);

export const findPlaceName = async (id: string) =>
	(await prisma.place.findUnique({ where: { id }, select: { name: true } }))?.name ?? null;

export const findPlaceById = (id: string) => prisma.place.findUnique({ where: { id } });
