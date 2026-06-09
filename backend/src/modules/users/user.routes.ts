import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { deleteAccountSchema, updateProfileSchema } from './user.schema.js';
import * as userController from './user.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/me', asyncHandler(userController.getMe));
router.patch('/me', validate(updateProfileSchema), asyncHandler(userController.updateMe));
router.get('/me/export', asyncHandler(userController.exportData));
router.delete('/me', validate(deleteAccountSchema), asyncHandler(userController.deleteAccount));

export default router;
