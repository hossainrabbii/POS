import mongoose, { Types } from "mongoose";

import { Category } from "../category/category.model.js";
import { Product } from "./product.model.js";
import type { ICreateProduct, IUpdateProduct } from "./product.interface.js";

const toObjectId = (id: string, label: string): Types.ObjectId => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ${label} ID`);
  }
  return new mongoose.Types.ObjectId(id);
};

// ======================================================
// GENERATE SKU
// ======================================================

const generateSku = (productName: string): string => {
  const prefix =
    productName
      .replace(/[^a-zA-Z0-9]/g, "")
      .substring(0, 3)
      .toUpperCase() || "PRD";

  const randomPart = Math.floor(100000 + Math.random() * 900000).toString();

  return `${prefix}-${randomPart}`;
};

// ======================================================
// CREATE PRODUCT
// ======================================================

export const createProduct = async (
  shopId: string,
  payload: ICreateProduct,
) => {
  const shopObjectId = toObjectId(shopId, "shop");
  const categoryObjectId = toObjectId(payload.categoryId, "category");

  // ----------------------------------------------------
  // Check category exists in this shop and is active
  // ----------------------------------------------------

  const category = await Category.findOne({
    _id: categoryObjectId,
    shopId: shopObjectId,
    isActive: true,
  });

  if (!category) {
    throw new Error("Category not found or inactive in this shop");
  }

  // ----------------------------------------------------
  // Prevent duplicate active product names in this shop
  // ----------------------------------------------------

  const existingProduct = await Product.findOne({
    shopId: shopObjectId,
    name: payload.name,
    isActive: true,
  });

  if (existingProduct) {
    throw new Error("A product with this name already exists in this shop");
  }

  // ----------------------------------------------------
  // Generate unique SKU within this shop
  // ----------------------------------------------------

  let sku = generateSku(payload.name);

  let skuExists = await Product.findOne({
    shopId: shopObjectId,
    sku,
  });

  while (skuExists) {
    sku = generateSku(payload.name);
    skuExists = await Product.findOne({
      shopId: shopObjectId,
      sku,
    });
  }

  // ----------------------------------------------------
  // Create product
  // ----------------------------------------------------

  const product = await Product.create({
    shopId: shopObjectId,
    name: payload.name,
    categoryId: categoryObjectId,
    purchasePrice: payload.purchasePrice,
    sellingPrice: payload.sellingPrice,
    quantity: payload.quantity,
    lowStockThreshold: payload.lowStockThreshold ?? 5,
    ...(payload.description !== undefined
      ? { description: payload.description }
      : {}),
    ...(payload.image !== undefined ? { image: payload.image } : {}),
    sku,
    isActive: true,
  });

  return product.populate({
    path: "categoryId",
    select: "name isActive",
  });
};

// ======================================================
// GET ALL PRODUCTS
// ======================================================

export const getAllProducts = async (shopId: string) => {
  const shopObjectId = toObjectId(shopId, "shop");

  const products = await Product.find({
    shopId: shopObjectId,
  })
    .populate({
      path: "categoryId",
      select: "name isActive",
    })
    .sort({
      createdAt: -1,
    });

  return products;
};

// ======================================================
// GET SINGLE PRODUCT
// ======================================================

export const getProductById = async (shopId: string, productId: string) => {
  const shopObjectId = toObjectId(shopId, "shop");
  const productObjectId = toObjectId(productId, "product");

  const product = await Product.findOne({
    _id: productObjectId,
    shopId: shopObjectId,
  }).populate({
    path: "categoryId",
    select: "name isActive",
  });

  if (!product) {
    throw new Error("Product not found");
  }

  return product;
};

// ======================================================
// UPDATE PRODUCT
// ======================================================

export const updateProduct = async (
  shopId: string,
  productId: string,
  payload: IUpdateProduct,
) => {
  const shopObjectId = toObjectId(shopId, "shop");
  const productObjectId = toObjectId(productId, "product");

  const currentProduct = await Product.findOne({
    _id: productObjectId,
    shopId: shopObjectId,
  });

  if (!currentProduct) {
    throw new Error("Product not found");
  }

  // ----------------------------------------------------
  // Prevent duplicate active product names in this shop
  // ----------------------------------------------------

  if (payload.name !== undefined) {
    const existingProduct = await Product.findOne({
      shopId: shopObjectId,
      name: payload.name,
      isActive: true,
      _id: {
        $ne: productObjectId,
      },
    });

    if (existingProduct) {
      throw new Error("A product with this name already exists in this shop");
    }
  }

  // ----------------------------------------------------
  // Check category if category is being changed
  // ----------------------------------------------------

  let nextCategoryId: Types.ObjectId | undefined;
  if (payload.categoryId !== undefined) {
    nextCategoryId = toObjectId(payload.categoryId, "category");

    const category = await Category.findOne({
      _id: nextCategoryId,
      shopId: shopObjectId,
      isActive: true,
    });

    if (!category) {
      throw new Error("Category not found or inactive in this shop");
    }
  }

  // ----------------------------------------------------
  // Validate sellingPrice >= purchasePrice when updated
  // ----------------------------------------------------

  const nextPurchasePrice =
    payload.purchasePrice !== undefined
      ? payload.purchasePrice
      : currentProduct.purchasePrice;
  const nextSellingPrice =
    payload.sellingPrice !== undefined
      ? payload.sellingPrice
      : currentProduct.sellingPrice;

  if (nextSellingPrice < nextPurchasePrice) {
    throw new Error("Selling price cannot be lower than purchase price");
  }

  // ----------------------------------------------------
  // Prepare update data
  // ----------------------------------------------------

  const updateData: Record<string, unknown> = {};
  if (payload.name !== undefined) updateData.name = payload.name;
  if (nextCategoryId !== undefined) updateData.categoryId = nextCategoryId;
  if (payload.purchasePrice !== undefined) {
    updateData.purchasePrice = payload.purchasePrice;
  }
  if (payload.sellingPrice !== undefined) {
    updateData.sellingPrice = payload.sellingPrice;
  }
  if (payload.quantity !== undefined) updateData.quantity = payload.quantity;
  if (payload.lowStockThreshold !== undefined) {
    updateData.lowStockThreshold = payload.lowStockThreshold;
  }
  if (payload.description !== undefined) {
    updateData.description = payload.description;
  }
  if (payload.image !== undefined) updateData.image = payload.image;
  if (payload.isActive !== undefined) updateData.isActive = payload.isActive;

  // ----------------------------------------------------
  // Update product
  // ----------------------------------------------------

  const product = await Product.findOneAndUpdate(
    {
      _id: productObjectId,
      shopId: shopObjectId,
    },
    updateData,
    {
      new: true,
      runValidators: true,
    },
  ).populate({
    path: "categoryId",
    select: "name isActive",
  });

  if (!product) {
    throw new Error("Product not found");
  }

  return product;
};

// ======================================================
// DEACTIVATE PRODUCT
// ======================================================

export const deleteProduct = async (shopId: string, productId: string) => {
  const shopObjectId = toObjectId(shopId, "shop");
  const productObjectId = toObjectId(productId, "product");

  const product = await Product.findOneAndUpdate(
    {
      _id: productObjectId,
      shopId: shopObjectId,
      isActive: true,
    },
    {
      isActive: false,
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!product) {
    throw new Error("Product not found");
  }

  return product;
};