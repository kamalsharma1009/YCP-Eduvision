import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { uploadFile } from '../services/storage.service.js';
import { logAudit } from '../services/audit.service.js';
import { sanitizeText } from '../utils/sanitize.js';

export const createListingSchema = z.object({
  title: z.string().min(3).max(140),
  description: z.string().min(10).max(2000),
  price: z.coerce.number().min(0).max(500000),
  condition: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR']).default('GOOD'),
  categoryId: z.string(),
  campusLocation: z.string().max(120).optional(),
  contactNote: z.string().max(300).optional(),
  imageUrls: z.array(z.string()).optional(),
});

export const updateListingSchema = createListingSchema.partial().extend({
  status: z.enum(['ACTIVE', 'RESERVED', 'SOLD']).optional(),
});

export const reportListingSchema = z.object({
  reason: z.string().min(3).max(120),
  details: z.string().max(1000).optional(),
});

export async function listCategories(_req, res) {
  const categories = await prisma.marketplaceCategory.findMany({
    include: { _count: { select: { listings: { where: { status: 'ACTIVE' } } } } },
    orderBy: { name: 'asc' },
  });
  res.json({ categories });
}

export async function listListings(req, res) {
  const { search = '', category = '', condition = '', minPrice = '', maxPrice = '', sort = 'newest', sellerId = '', page = 1, limit = 16 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const priceFilter = {};
  if (minPrice !== '' && !Number.isNaN(Number(minPrice))) priceFilter.gte = Number(minPrice);
  if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) priceFilter.lte = Number(maxPrice);

  const where = {
    status: { not: 'REMOVED' },
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(category && category !== 'all' ? { category: { slug: category } } : {}),
    ...(condition && condition !== 'ALL' ? { condition } : {}),
    ...(Object.keys(priceFilter).length > 0 ? { price: priceFilter } : {}),
    ...(sellerId ? { sellerId } : {}),
  };

  let orderBy = { createdAt: 'desc' };
  if (sort === 'price_asc') orderBy = { price: 'asc' };
  else if (sort === 'price_desc') orderBy = { price: 'desc' };

  const [listings, total, wishlist] = await Promise.all([
    prisma.marketplaceListing.findMany({
      where,
      include: {
        category: true,
        seller: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            studentProfile: { select: { department: { select: { name: true, code: true } }, semester: true } },
          },
        },
      },
      orderBy,
      skip,
      take: Number(limit),
    }),
    prisma.marketplaceListing.count({ where }),
    prisma.wishlistItem.findMany({
      where: { userId: req.user.id },
      select: { listingId: true },
    }),
  ]);

  const wishSet = new Set(wishlist.map((w) => w.listingId));
  const enriched = listings.map((l) => ({
    ...l,
    isWishlisted: wishSet.has(l.id),
  }));

  res.json({
    listings: enriched,
    pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
    notice: 'Payments and physical handovers are arranged directly between students outside the platform in v1.',
  });
}

export async function getListingDetail(req, res) {
  const { id } = req.params;
  const listing = await prisma.marketplaceListing.findUnique({
    where: { id },
    include: {
      category: true,
      seller: {
        select: {
          id: true,
          fullName: true,
          avatarUrl: true,
          createdAt: true,
          studentProfile: { select: { department: true, semester: true } },
        },
      },
    },
  });

  if (!listing || listing.status === 'REMOVED') {
    throw new AppError('Listing not found', 404);
  }

  const wishlisted = await prisma.wishlistItem.findUnique({
    where: { userId_listingId: { userId: req.user.id, listingId: id } },
  });

  res.json({
    listing: { ...listing, isWishlisted: Boolean(wishlisted) },
    notice: 'Payments and delivery are handled directly outside YCP EduVision v1. Meet in safe campus areas.',
  });
}

export async function createListing(req, res) {
  let imageUrls = req.body.imageUrls || [];
  if (req.files?.length) {
    const uploads = await Promise.all(req.files.map((f) => uploadFile(f, 'marketplace')));
    imageUrls = [...imageUrls, ...uploads.map((u) => u.url)];
  }

  const listing = await prisma.marketplaceListing.create({
    data: {
      title: sanitizeText(req.body.title),
      description: sanitizeText(req.body.description),
      price: req.body.price,
      condition: req.body.condition,
      categoryId: req.body.categoryId,
      sellerId: req.user.id,
      campusLocation: req.body.campusLocation ? sanitizeText(req.body.campusLocation) : null,
      contactNote: req.body.contactNote ? sanitizeText(req.body.contactNote) : null,
      imageUrls,
    },
    include: { category: true },
  });

  res.status(201).json({ listing });
}

export async function updateListing(req, res) {
  const { id } = req.params;
  const existing = await prisma.marketplaceListing.findUnique({ where: { id } });
  if (!existing) throw new AppError('Listing not found', 404);
  if (existing.sellerId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('Forbidden: you can only edit your own listings', 403);
  }

  const data = {};
  if (req.body.title !== undefined) data.title = sanitizeText(req.body.title);
  if (req.body.description !== undefined) data.description = sanitizeText(req.body.description);
  if (req.body.price !== undefined) data.price = req.body.price;
  if (req.body.condition !== undefined) data.condition = req.body.condition;
  if (req.body.status !== undefined) data.status = req.body.status;
  if (req.body.categoryId !== undefined) data.categoryId = req.body.categoryId;
  if (req.body.campusLocation !== undefined) data.campusLocation = sanitizeText(req.body.campusLocation);
  if (req.body.contactNote !== undefined) data.contactNote = sanitizeText(req.body.contactNote);

  const listing = await prisma.marketplaceListing.update({
    where: { id },
    data,
    include: { category: true },
  });

  res.json({ listing });
}

export async function deleteListing(req, res) {
  const { id } = req.params;
  const existing = await prisma.marketplaceListing.findUnique({ where: { id } });
  if (!existing) throw new AppError('Listing not found', 404);
  if (existing.sellerId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('Forbidden: you can only remove your own listings', 403);
  }

  await prisma.marketplaceListing.update({
    where: { id },
    data: { status: 'REMOVED' },
  });

  res.json({ message: 'Listing removed' });
}

export async function toggleWishlist(req, res) {
  const { id } = req.params;
  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_listingId: { userId: req.user.id, listingId: id } },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return res.json({ wishlisted: false });
  }

  await prisma.wishlistItem.create({
    data: { userId: req.user.id, listingId: id },
  });
  res.json({ wishlisted: true });
}

export async function getWishlist(req, res) {
  const items = await prisma.wishlistItem.findMany({
    where: { userId: req.user.id, listing: { status: { not: 'REMOVED' } } },
    include: {
      listing: {
        include: {
          category: true,
          seller: { select: { id: true, fullName: true, avatarUrl: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ items });
}

export async function reportListing(req, res) {
  const { id } = req.params;
  const listing = await prisma.marketplaceListing.findUnique({ where: { id } });
  if (!listing) throw new AppError('Listing not found', 404);

  const report = await prisma.marketplaceReport.create({
    data: {
      listingId: id,
      reporterId: req.user.id,
      reason: sanitizeText(req.body.reason),
      details: req.body.details ? sanitizeText(req.body.details) : null,
    },
  });

  await logAudit({
    actorId: req.user.id,
    action: 'LISTING_REPORTED',
    entityType: 'MarketplaceListing',
    entityId: id,
    ipAddress: req.ip,
  });

  res.status(201).json({ report, message: 'Report submitted for administrator review.' });
}
