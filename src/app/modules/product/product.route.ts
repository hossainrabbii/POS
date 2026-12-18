import { Router } from "express";
import authMiddleware from "../../middlewares/authMiddleware.js";
import shopContextMiddleware from "../../middlewares/shopContext.middleware.js";

import {
  createProductController,
  deleteProductController,
  getAllProductsController,
  getProductByIdController,
  updateProductController,
} from "./product.controller.js";

const router = Router();

router.use(authMiddleware);
router.use(shopContextMiddleware);

router.post("/", createProductController);
router.get("/", getAllProductsController);
router.get("/:id", getProductByIdController);
router.patch("/:id", updateProductController);
router.delete("/:id", deleteProductController);

export default router;