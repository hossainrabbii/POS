import { Router } from "express";
import authMiddleware from "../../middlewares/authMiddleware.js";
import shopContextMiddleware from "../../middlewares/shopContext.middleware.js";
import {
  createCategoryController,
  deleteCategoryController,
  getAllCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
} from "./category.controller.js";

const router = Router();

router.use(authMiddleware);
router.use(shopContextMiddleware);

router.post("/", createCategoryController);
router.get("/", getAllCategoriesController);
router.get("/:id", getCategoryByIdController);
router.patch("/:id", updateCategoryController);
router.delete("/:id", deleteCategoryController);

export default router;