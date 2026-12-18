import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/authMiddleware.js";
import {
  createShop,
  getMyShops,
  getShopById,
  updateShop,
} from "./shop.service.js";
import {
  createShopValidation,
  updateShopValidation,
} from "./shop.validation.js";

// ======================================================
// CREATE SHOP
// ======================================================

export const createShopController = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  if (!req.userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const parsed = createShopValidation.parse(req.body);
  const result = await createShop(req.userId, parsed);

  return res.status(201).json({
    success: true,
    message: "Shop created successfully",
    data: result,
  });
};

// ======================================================
// MY SHOPS
// ======================================================

export const getMyShopsController = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  if (!req.userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const shops = await getMyShops(req.userId);

  return res.status(200).json({
    success: true,
    message: "Shops retrieved successfully",
    data: shops,
  });
};

// ======================================================
// GET SINGLE SHOP
// ======================================================

export const getShopByIdController = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const shopId = req.params.shopId as string;
  const shop = await getShopById(shopId);

  return res.status(200).json({
    success: true,
    message: "Shop retrieved successfully",
    data: shop,
  });
};

// ======================================================
// UPDATE SHOP
// ======================================================

export const updateShopController = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const shopId = req.params.shopId as string;
  const parsed = updateShopValidation.parse(req.body);
  const updated = await updateShop(shopId, parsed);

  return res.status(200).json({
    success: true,
    message: "Shop updated successfully",
    data: updated,
  });
};