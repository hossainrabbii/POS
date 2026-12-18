import type { Response } from "express";
import type { ShopRequest } from "../../middlewares/shopContext.middleware.js";

import {
  createProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
  updateProduct,
} from "./product.service.js";
import {
  createProductValidation,
  updateProductValidation,
} from "./product.validation.js";

// ======================================================
// CREATE
// ======================================================

export const createProductController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const data = createProductValidation.parse(req.body);
  const product = await createProduct(req.shopContext.shopId, data);

  res.status(201).json({
    success: true,
    message: "Product created successfully",
    data: product,
  });
};

// ======================================================
// GET ALL
// ======================================================

export const getAllProductsController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const products = await getAllProducts(req.shopContext.shopId);

  res.status(200).json({
    success: true,
    message: "Products retrieved successfully",
    data: products,
  });
};

// ======================================================
// GET SINGLE
// ======================================================

export const getProductByIdController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const product = await getProductById(
    req.shopContext.shopId,
    req.params.id as string,
  );

  res.status(200).json({
    success: true,
    message: "Product retrieved successfully",
    data: product,
  });
};

// ======================================================
// UPDATE
// ======================================================

export const updateProductController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const data = updateProductValidation.parse(req.body);
  const product = await updateProduct(
    req.shopContext.shopId,
    req.params.id as string,
    data,
  );

  res.status(200).json({
    success: true,
    message: "Product updated successfully",
    data: product,
  });
};

// ======================================================
// DELETE / DEACTIVATE
// ======================================================

export const deleteProductController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  await deleteProduct(req.shopContext.shopId, req.params.id as string);

  res.status(200).json({
    success: true,
    message: "Product deactivated successfully",
  });
};