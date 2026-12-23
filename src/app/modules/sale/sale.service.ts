import { Types } from "mongoose";
import { Product } from "../product/product.model.js";
import { Sale } from "./sale.model.js";
import type { IAddSalePayment, ICreateSale, ISale } from "./sale.interface.js";

const toObjectId = (id: string, label: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ${label} ID`);
  }
  return new Types.ObjectId(id);
};

// ======================================================
// GENERATE INVOICE NUMBER
// ======================================================

const generateInvoiceNumber = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `INV-${year}${month}-${day}-${randomPart}`;
};

// ======================================================
// CREATE SALE
// ======================================================

export const createSale = async (
  shopId: string,
  data: ICreateSale,
  userId: string,
): Promise<ISale> => {
  const shopObjectId = toObjectId(shopId, "shop");
  const userObjectId = toObjectId(userId, "user");

  // --------------------------------------------------
  // Validate duplicate products
  // --------------------------------------------------

  const productIds = data.items.map((item) => item.productId);
  const uniqueProductIds = new Set(productIds);

  if (uniqueProductIds.size !== productIds.length) {
    throw new Error(
      "The same product cannot appear multiple times in one sale",
    );
  }

  for (const productId of productIds) {
    if (!Types.ObjectId.isValid(productId)) {
      throw new Error(`Invalid product ID: ${productId}`);
    }
  }

  const normalizedConditions = Array.from(
    new Set(
      (data.warrantyConditions ?? [])
        .map((condition) => condition.trim())
        .filter((condition) => condition.length > 0),
    ),
  );

  const session = await Sale.startSession();
  session.startTransaction();

  try {
    const saleItems = [];
    let subtotal = 0;

    for (const item of data.items) {
      const product = await Product.findOne({
        _id: new Types.ObjectId(item.productId),
        shopId: shopObjectId,
      }).session(session);

      if (!product) {
        throw new Error(`Product not found in this shop: ${item.productId}`);
      }

      if (!product.isActive) {
        throw new Error(`Product "${product.name}" is inactive`);
      }

      if (product.quantity < item.quantity) {
        throw new Error(
          `Insufficient stock for "${product.name}". Available: ${product.quantity}, requested: ${item.quantity}`,
        );
      }

      const itemSubtotal = product.sellingPrice * item.quantity;

      saleItems.push({
        product: product._id,
        quantity: item.quantity,
        purchasePrice: product.purchasePrice,
        unitPrice: product.sellingPrice,
        ...(item.warrantyMonths !== undefined
          ? {
              warrantyMonths: item.warrantyMonths,
            }
          : {}),
        subtotal: itemSubtotal,
      });

      subtotal += itemSubtotal;

      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: product._id,
          shopId: shopObjectId,
          quantity: {
            $gte: item.quantity,
          },
          isActive: true,
        },
        {
          $inc: {
            quantity: -item.quantity,
          },
        },
        {
          new: true,
          session,
        },
      );

      if (!updatedProduct) {
        throw new Error(`Unable to update stock for "${product.name}"`);
      }
    }

    const discount = data.discount ?? 0;

    if (discount > subtotal) {
      throw new Error("Discount cannot be greater than subtotal");
    }

    const totalAmount = subtotal - discount;
    const paidAmount = data.paidAmount;

    if (paidAmount > totalAmount) {
      throw new Error("Paid amount cannot be greater than total amount");
    }

    const dueAmount = totalAmount - paidAmount;

    if (data.dueCommitmentMonths !== undefined && dueAmount === 0) {
      throw new Error(
        "Due commitment cannot be added when there is no due amount",
      );
    }

    let invoiceNumber = generateInvoiceNumber();
    let invoiceExists = await Sale.findOne({
      shopId: shopObjectId,
      invoiceNumber,
    }).session(session);

    while (invoiceExists) {
      invoiceNumber = generateInvoiceNumber();
      invoiceExists = await Sale.findOne({
        shopId: shopObjectId,
        invoiceNumber,
      }).session(session);
    }

    const payments =
      paidAmount > 0
        ? [
            {
              amount: paidAmount,
              receivedBy: userObjectId,
              paidAt: new Date(),
            },
          ]
        : [];

    const createdSales = await Sale.create(
      [
        {
          shopId: shopObjectId,
          invoiceNumber,
          soldBy: userObjectId,
          customer: data.customer,
          items: saleItems,
          warrantyConditions: normalizedConditions,
          subtotal,
          discount,
          totalAmount,
          paidAmount,
          dueAmount,
          payments,
          ...(data.dueCommitmentMonths !== undefined
            ? {
                dueCommitmentMonths: data.dueCommitmentMonths,
              }
            : {}),
        },
      ],
      {
        session,
      },
    );

    const sale = createdSales[0];

    if (!sale) {
      throw new Error("Failed to create sale");
    }

    await session.commitTransaction();
    await sale.populate([
      {
        path: "soldBy",
        select: "name email role",
      },
      {
        path: "items.product",
        select: "name sku",
      },
      {
        path: "payments.receivedBy",
        select: "name email role",
      },
    ]);

    return sale;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
};

// ======================================================
// ADD SALE PAYMENT
// ======================================================

export const addSalePayment = async (
  shopId: string,
  saleId: string,
  data: IAddSalePayment,
  userId: string,
): Promise<ISale> => {
  const shopObjectId = toObjectId(shopId, "shop");
  const saleObjectId = toObjectId(saleId, "sale");
  const userObjectId = toObjectId(userId, "user");

  const sale = await Sale.findOne({
    _id: saleObjectId,
    shopId: shopObjectId,
  });

  if (!sale) {
    throw new Error("Sale not found");
  }

  if (sale.dueAmount <= 0) {
    throw new Error("This sale has no outstanding due amount");
  }

  if (data.amount > sale.dueAmount) {
    throw new Error(
      `Payment cannot be greater than due amount. Current due: ${sale.dueAmount}`,
    );
  }

  sale.payments.push({
    amount: data.amount,
    receivedBy: userObjectId,
    paidAt: new Date(),
  });
  sale.paidAmount += data.amount;
  sale.dueAmount = sale.totalAmount - sale.paidAmount;

  await sale.save();
  await sale.populate([
    {
      path: "soldBy",
      select: "name email role",
    },
    {
      path: "items.product",
      select: "name sku",
    },
    {
      path: "payments.receivedBy",
      select: "name email role",
    },
  ]);

  return sale;
};

// ======================================================
// GET ALL SALES
// ======================================================

export const getAllSales = async (
  shopId: string,
  page: number,
  limit: number,
  search?: string,
  paymentStatus?: "PAID" | "DUE",
  soldBy?: string,
  from?: string,
  to?: string,
) => {
  const shopObjectId = toObjectId(shopId, "shop");
  const skip = (page - 1) * limit;
  const query: Record<string, unknown> = {
    shopId: shopObjectId,
  };

  if (search) {
    query.$or = [
      {
        invoiceNumber: {
          $regex: search,
          $options: "i",
        },
      },
      {
        "customer.name": {
          $regex: search,
          $options: "i",
        },
      },
      {
        "customer.phone": {
          $regex: search,
          $options: "i",
        },
      },
    ];
  }

  if (paymentStatus === "PAID") {
    query.dueAmount = 0;
  }

  if (paymentStatus === "DUE") {
    query.dueAmount = {
      $gt: 0,
    };
  }

  if (soldBy) {
    query.soldBy = toObjectId(soldBy, "seller");
  }

  if (from || to) {
    const createdAt: Record<string, Date> = {};

    if (from) {
      const fromDate = new Date(from);
      if (Number.isNaN(fromDate.getTime())) {
        throw new Error("Invalid from date");
      }
      fromDate.setHours(0, 0, 0, 0);
      createdAt.$gte = fromDate;
    }

    if (to) {
      const toDate = new Date(to);
      if (Number.isNaN(toDate.getTime())) {
        throw new Error("Invalid to date");
      }
      toDate.setHours(23, 59, 59, 999);
      createdAt.$lte = toDate;
    }

    query.createdAt = createdAt;
  }

  const [sales, total] = await Promise.all([
    Sale.find(query)
      .populate({
        path: "soldBy",
        select: "name email role",
      })
      .populate({
        path: "items.product",
        select: "name sku",
      })
      .populate({
        path: "payments.receivedBy",
        select: "name email role",
      })
      .sort({
        createdAt: -1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),
    Sale.countDocuments(query),
  ]);

  const totalPages = Math.ceil(total / limit);
  return {
    sales,
    pagination: {
      currentPage: page,
      limit,
      totalRecords: total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};

// ======================================================
// GET SINGLE SALE
// ======================================================

export const getSaleById = async (
  shopId: string,
  saleId: string,
): Promise<ISale> => {
  const shopObjectId = toObjectId(shopId, "shop");
  const saleObjectId = toObjectId(saleId, "sale");

  const sale = await Sale.findOne({
    _id: saleObjectId,
    shopId: shopObjectId,
  })
    .populate({
      path: "soldBy",
      select: "name email role",
    })
    .populate({
      path: "items.product",
      select: "name sku",
    })
    .populate({
      path: "payments.receivedBy",
      select: "name email role",
    });

  if (!sale) {
    throw new Error("Sale not found");
  }

  return sale;
};

// ======================================================
// GET SALES STATISTICS
// ======================================================

export const getSalesStatistics = async (
  shopId: string,
  period?: "today" | "week" | "month" | "year" | "custom",
  year?: number,
  from?: string,
  to?: string,
) => {
  const shopObjectId = toObjectId(shopId, "shop");
  const match: Record<string, unknown> = {
    shopId: shopObjectId,
  };

  let fromDate: Date | undefined;
  let toDate: Date | undefined;

  if (period === "today") {
    fromDate = new Date();
    fromDate.setHours(0, 0, 0, 0);
    toDate = new Date();
    toDate.setHours(23, 59, 59, 999);
  }
  if (period === "week") {
    const now = new Date();
    fromDate = new Date(now);
    fromDate.setDate(fromDate.getDate() - 6);
    fromDate.setHours(0, 0, 0, 0);
    toDate = new Date(now);
    toDate.setHours(23, 59, 59, 999);
  }
  if (period === "month") {
    const now = new Date();
    fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
    fromDate.setHours(0, 0, 0, 0);
    toDate = new Date(now);
    toDate.setHours(23, 59, 59, 999);
  }
  if (period === "year") {
    const selectedYear = year ?? new Date().getFullYear();
    fromDate = new Date(selectedYear, 0, 1);
    fromDate.setHours(0, 0, 0, 0);
    toDate = new Date(selectedYear, 11, 31);
    toDate.setHours(23, 59, 59, 999);
  }
  if (period === "custom") {
    if (!from || !to) {
      throw new Error("Both from and to dates are required for custom period");
    }
    fromDate = new Date(from);
    toDate = new Date(to);
    if (Number.isNaN(fromDate.getTime())) {
      throw new Error("Invalid from date");
    }
    if (Number.isNaN(toDate.getTime())) {
      throw new Error("Invalid to date");
    }
    fromDate.setHours(0, 0, 0, 0);
    toDate.setHours(23, 59, 59, 999);
    if (fromDate > toDate) {
      throw new Error("From date cannot be greater than to date");
    }
  }

  if (fromDate || toDate) {
    const createdAt: Record<string, Date> = {};
    if (fromDate) {
      createdAt.$gte = fromDate;
    }
    if (toDate) {
      createdAt.$lte = toDate;
    }
    match.createdAt = createdAt;
  }

  const result = await Sale.aggregate([
    {
      $match: match,
    },
    {
      $addFields: {
        saleProfit: {
          $subtract: [
            {
              $sum: {
                $map: {
                  input: "$items",
                  as: "item",
                  in: {
                    $multiply: [
                      {
                        $subtract: ["$$item.unitPrice", "$$item.purchasePrice"],
                      },
                      "$$item.quantity",
                    ],
                  },
                },
              },
            },
            "$discount",
          ],
        },
      },
    },
    {
      $group: {
        _id: null,
        totalSales: {
          $sum: "$totalAmount",
        },
        totalPaid: {
          $sum: "$paidAmount",
        },
        totalDue: {
          $sum: "$dueAmount",
        },
        totalProfit: {
          $sum: "$saleProfit",
        },
        totalTransactions: {
          $sum: 1,
        },
      },
    },
  ]);

  if (!result[0]) {
    return {
      totalSales: 0,
      totalPaid: 0,
      totalDue: 0,
      totalProfit: 0,
      totalTransactions: 0,
    };
  }

  return {
    totalSales: result[0].totalSales,
    totalPaid: result[0].totalPaid,
    totalDue: result[0].totalDue,
    totalProfit: result[0].totalProfit,
    totalTransactions: result[0].totalTransactions,
  };
};