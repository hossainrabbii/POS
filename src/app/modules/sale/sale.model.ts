import { Schema, model } from "mongoose";

import type { ISale } from "./sale.interface.js";

// ======================================================
// SALE PAYMENT SCHEMA
// ======================================================

const salePaymentSchema = new Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    receivedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    paidAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    _id: true,
  },
);

// ======================================================
// SALE ITEM SCHEMA
// ======================================================

const saleItemSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    purchasePrice: {
      type: Number,
      required: true,
      min: 0,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    warrantyMonths: {
      type: Number,
      min: 0,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    _id: false,
  },
);

// ======================================================
// CUSTOMER SCHEMA
// ======================================================

const saleCustomerSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  {
    _id: false,
  },
);

// ======================================================
// SALE SCHEMA
// ======================================================

const saleSchema = new Schema<ISale>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },

    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    soldBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    customer: {
      type: saleCustomerSchema,
      required: true,
    },

    items: {
      type: [saleItemSchema],
      required: true,
      validate: {
        validator: (value: unknown[]) => value.length > 0,
        message: "A sale must contain at least one product.",
      },
    },
    warrantyConditions: {
      type: [String],
      default: [],
      validate: {
        validator: (arr: string[]) =>
          arr.length <= 20 && arr.every((item) => item.trim().length <= 250),
        message:
          "Warranty conditions must have at most 20 items (max 250 chars each).",
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    discount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    paidAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    dueAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    dueCommitmentMonths: {
      type: Number,
      min: 0,
    },

    payments: {
      type: [salePaymentSchema],
      required: true,
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

saleSchema.index({ shopId: 1, invoiceNumber: 1 }, { unique: true });
saleSchema.index({ shopId: 1, createdAt: -1 });

export const Sale = model<ISale>("Sale", saleSchema);
