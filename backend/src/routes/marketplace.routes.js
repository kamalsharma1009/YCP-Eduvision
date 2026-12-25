import { Router } from 'express';
import {
  listCategories,
  listListings,
  getListingDetail,
  createListing,
  updateListing,
  deleteListing,
  toggleWishlist,
  getWishlist,
  reportListing,
  createListingSchema,
  updateListingSchema,
  reportListingSchema,
} from '../controllers/marketplace.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadMarketplaceImage } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/categories', asyncHandler(listCategories));
router.get('/listings', asyncHandler(listListings));
router.get('/listings/:id', asyncHandler(getListingDetail));
router.post('/listings', authorize('STUDENT', 'ADMIN'), uploadMarketplaceImage.array('images', 4), validate(createListingSchema), asyncHandler(createListing));
router.patch('/listings/:id', authorize('STUDENT', 'ADMIN'), validate(updateListingSchema), asyncHandler(updateListing));
router.delete('/listings/:id', authorize('STUDENT', 'ADMIN'), asyncHandler(deleteListing));

router.get('/wishlist', asyncHandler(getWishlist));
router.post('/listings/:id/wishlist', asyncHandler(toggleWishlist));
router.post('/listings/:id/report', validate(reportListingSchema), asyncHandler(reportListing));

export default router;
