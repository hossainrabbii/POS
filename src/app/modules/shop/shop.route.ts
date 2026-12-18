import { Router } from "express";
import authMiddleware from "../../middlewares/authMiddleware.js";
import { createShopController, getMyShopsController, getShopByIdController, updateShopController } from "./shop.controller.js";

const router = Router();

router.use(authMiddleware);

router.post("/", createShopController);
router.get("/my-shops", getMyShopsController);
router.get("/:shopId", getShopByIdController);
router.patch("/:shopId", updateShopController);

export default router;