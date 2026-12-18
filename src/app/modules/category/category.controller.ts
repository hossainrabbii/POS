import type { Response } from "express";
import type { ShopRequest } from "../../middlewares/shopContext.middleware.js";
import {
  createCategory,
  deleteCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
} from "./category.service.js";
import {
  createCategoryValidation,
  updateCategoryValidation,
} from "./category.validation.js";

// ======================================================
// CREATE
// ======================================================

export const createCategoryController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const data = createCategoryValidation.parse(req.body);
  const category = await createCategory(req.shopContext.shopId, data);

  res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: category,
  });
};

// ======================================================
// GET ALL
// ======================================================

export const getAllCategoriesController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const categories = await getAllCategories(req.shopContext.shopId);

  res.status(200).json({
    success: true,
    message: "Categories retrieved successfully",
    data: categories,
  });
};

// ======================================================
// GET SINGLE
// ======================================================

export const getCategoryByIdController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const category = await getCategoryById(
    req.shopContext.shopId,
    req.params.id as string,
  );

  res.status(200).json({
    success: true,
    message: "Category retrieved successfully",
    data: category,
  });
};

// ======================================================
// UPDATE
// ======================================================

export const updateCategoryController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const data = updateCategoryValidation.parse(req.body);
  const category = await updateCategory(
    req.shopContext.shopId,
    req.params.id as string,
    data,
  );

  res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: category,
  });
};

// ======================================================
// DELETE
// ======================================================

export const deleteCategoryController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  await deleteCategory(req.shopContext.shopId, req.params.id as string);

  res.status(200).json({
    success: true,
    message: "Category deactivated successfully",
  });
};