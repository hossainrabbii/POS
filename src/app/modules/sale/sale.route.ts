import { Router } from "express";
import authMiddleware from "../../middlewares/authMiddleware.js";
import shopContextMiddleware from "../../middlewares/shopContext.middleware.js";
import {
  createSaleController,
  addSalePaymentController,
  getAllSalesController,
  getSaleByIdController,
  getSalesStatisticsController,
} from "./sale.controller.js";

const router = Router();

router.use(authMiddleware);
router.use(shopContextMiddleware);

router.post("/", createSaleController);
router.post("/:saleId/payment", addSalePaymentController);
router.get("/", getAllSalesController);
router.get("/statistics", getSalesStatisticsController);
router.get("/:saleId", getSaleByIdController);

export default router;