import { Types } from "mongoose";
import { Category } from "./category.model.js";
import type { ICreateCategory, IUpdateCategory } from "./category.interface.js";

const toObjectId = (id: string, label: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ${label} ID`);
  }
  return new Types.ObjectId(id);
};

// ======================================================
// CREATE CATEGORY
// ======================================================

export const createCategory = async (
  shopId: string,
  payload: ICreateCategory,
) => {
  const shopObjectId = toObjectId(shopId, "shop");

  const existingCategory = await Category.findOne({
    shopId: shopObjectId,
    name: payload.name,
  });

  if (existingCategory) {
    throw new Error("Category already exists in this shop");
  }

  const category = await Category.create({
    shopId: shopObjectId,
    name: payload.name,
    ...(payload.description !== undefined
      ? { description: payload.description }
      : {}),
  });

  return category;
};

// ======================================================
// GET ALL CATEGORIES
// ======================================================

export const getAllCategories = async (shopId: string) => {
  const shopObjectId = toObjectId(shopId, "shop");

  const categories = await Category.find({
    shopId: shopObjectId,
  }).sort({
    name: 1,
  });

  return categories;
};

// ======================================================
// GET SINGLE CATEGORY
// ======================================================

export const getCategoryById = async (shopId: string, categoryId: string) => {
  const shopObjectId = toObjectId(shopId, "shop");
  const categoryObjectId = toObjectId(categoryId, "category");

  const category = await Category.findOne({
    _id: categoryObjectId,
    shopId: shopObjectId,
  });

  if (!category) {
    throw new Error("Category not found");
  }

  return category;
};

// ======================================================
// UPDATE CATEGORY
// ======================================================

export const updateCategory = async (
  shopId: string,
  categoryId: string,
  payload: IUpdateCategory,
) => {
  const shopObjectId = toObjectId(shopId, "shop");
  const categoryObjectId = toObjectId(categoryId, "category");

  if (payload.name !== undefined) {
    const existingCategory = await Category.findOne({
      shopId: shopObjectId,
      name: payload.name,
      _id: {
        $ne: categoryObjectId,
      },
    });

    if (existingCategory) {
      throw new Error("Category already exists in this shop");
    }
  }

  const updateDoc: Record<string, unknown> = {};
  if (payload.name !== undefined) updateDoc.name = payload.name;
  if (payload.description !== undefined) {
    updateDoc.description = payload.description;
  }
  if (payload.isActive !== undefined) updateDoc.isActive = payload.isActive;

  const category = await Category.findOneAndUpdate(
    {
      _id: categoryObjectId,
      shopId: shopObjectId,
    },
    updateDoc,
    {
      new: true,
      runValidators: true,
    },
  );

  if (!category) {
    throw new Error("Category not found");
  }

  return category;
};

// ======================================================
// DELETE / DEACTIVATE CATEGORY
// ======================================================

export const deleteCategory = async (shopId: string, categoryId: string) => {
  const shopObjectId = toObjectId(shopId, "shop");
  const categoryObjectId = toObjectId(categoryId, "category");

  const category = await Category.findOne({
    _id: categoryObjectId,
    shopId: shopObjectId,
  });

  if (!category) {
    throw new Error("Category not found");
  }

  category.isActive = false;
  await category.save();

  return category;
};