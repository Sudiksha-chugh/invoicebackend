import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createInvoiceSchema,
  invoiceIdParamSchema,
  listInvoicesSchema,
  updateInvoiceSchema,
  updateStatusSchema,
} from './invoice.schema.js';
import * as invoiceController from './invoice.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/stats', asyncHandler(invoiceController.stats));
router.post('/', validate(createInvoiceSchema), asyncHandler(invoiceController.create));
router.get('/', validate(listInvoicesSchema, 'query'), asyncHandler(invoiceController.list));
router.get('/:id', validate(invoiceIdParamSchema, 'params'), asyncHandler(invoiceController.getOne));
router.patch(
  '/:id',
  validate(invoiceIdParamSchema, 'params'),
  validate(updateInvoiceSchema),
  asyncHandler(invoiceController.update),
);
router.patch(
  '/:id/status',
  validate(invoiceIdParamSchema, 'params'),
  validate(updateStatusSchema),
  asyncHandler(invoiceController.updateStatus),
);
router.delete(
  '/:id',
  validate(invoiceIdParamSchema, 'params'),
  asyncHandler(invoiceController.remove),
);

export default router;
