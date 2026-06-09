import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  clientIdParamSchema,
  createClientSchema,
  listClientsSchema,
  updateClientSchema,
} from './client.schema.js';
import * as clientController from './client.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createClientSchema), asyncHandler(clientController.create));
router.get('/', validate(listClientsSchema, 'query'), asyncHandler(clientController.list));
router.get('/:id', validate(clientIdParamSchema, 'params'), asyncHandler(clientController.getOne));
router.patch(
  '/:id',
  validate(clientIdParamSchema, 'params'),
  validate(updateClientSchema),
  asyncHandler(clientController.update),
);
router.delete(
  '/:id',
  validate(clientIdParamSchema, 'params'),
  asyncHandler(clientController.remove),
);

export default router;
