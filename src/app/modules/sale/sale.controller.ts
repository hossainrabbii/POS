import type { Response } from "express";
import type { ShopRequest } from "../../middlewares/shopContext.middleware.js";

import {
  addSalePaymentValidation,
  createSaleValidation,
  getAllSalesValidation,
  getSalesStatisticsValidation,
} from "./sale.validation.js";
import {
  addSalePayment,
  createSale,
  getAllSales,
  getSaleById,
  getSalesStatistics,
} from "./sale.service.js";

// ======================================================
// CREATE SALE
// ======================================================

export const createSaleController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.userId || !req.shopContext) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const data = createSaleValidation.parse(req.body);
  const result = await createSale(req.shopContext.shopId, data, req.userId);

  return res.status(201).json({
    success: true,
    message: "Sale created successfully",
    data: result,
  });
};

// ======================================================
// GET ALL SALES
// ======================================================

export const getAllSalesController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.userId || !req.shopContext) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const query = getAllSalesValidation.parse(req.query);
  const result = await getAllSales(
    req.shopContext.shopId,
    query.page,
    query.limit,
    query.search,
    query.paymentStatus,
    query.soldBy,
    query.from,
    query.to,
  );

  return res.status(200).json({
    success: true,
    message: "Sales fetched successfully",
    data: result,
  });
};

// ======================================================
// GET SALES STATISTICS
// ======================================================

export const getSalesStatisticsController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.userId || !req.shopContext) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const query = getSalesStatisticsValidation.parse(req.query);
  const result = await getSalesStatistics(
    req.shopContext.shopId,
    query.period,
    query.year,
    query.from,
    query.to,
  );

  return res.status(200).json({
    success: true,
    message: "Sales statistics fetched successfully",
    data: result,
  });
};

// ======================================================
// GET SINGLE SALE
// ======================================================

export const getSaleByIdController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.userId || !req.shopContext) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const saleId = Array.isArray(req.params.saleId)
    ? req.params.saleId[0]
    : req.params.saleId;

  if (!saleId) {
    return res.status(400).json({
      success: false,
      message: "Sale ID is required",
    });
  }

  const result = await getSaleById(req.shopContext.shopId, saleId);
  return res.status(200).json({
    success: true,
    message: "Sale fetched successfully",
    data: result,
  });
};

// ======================================================
// ADD SALE PAYMENT
// ======================================================

export const addSalePaymentController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.userId || !req.shopContext) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const saleId = Array.isArray(req.params.saleId)
    ? req.params.saleId[0]
    : req.params.saleId;

  if (!saleId) {
    return res.status(400).json({
      success: false,
      message: "Sale ID is required",
    });
  }

  const data = addSalePaymentValidation.parse(req.body);
  const result = await addSalePayment(
    req.shopContext.shopId,
    saleId,
    data,
    req.userId,
  );

  return res.status(200).json({
    success: true,
    message: "Payment received successfully",
    data: result,
  });
};