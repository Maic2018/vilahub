import { prisma } from '$lib/db/prisma';

const SUMMARY_FIELDS = { id: true, slug: true, name: true, kind: true, regional: true } as const;

export const findAreaSummaries = () => prisma.area.findMany({ select: SUMMARY_FIELDS, orderBy: { name: 'asc' } });

export const findAreaOutlines = () =>
	prisma.area.findMany({ select: { ...SUMMARY_FIELDS, boundary: true }, orderBy: { name: 'asc' } });

export const findAreaBySlug = (slug: string) => prisma.area.findUnique({ where: { slug } });

export const countPlacesByArea = () => prisma.placeArea.groupBy({ by: ['areaId'], _count: { _all: true } });
