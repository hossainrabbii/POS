import type { Document, Types } from "mongoose";

export interface ISalePayment {
  amount: number;
  receivedBy: Types.ObjectId;
  paidAt: Date;
}

export interface ISaleItem {
  product: Types.ObjectId;
  quantity: number;
  purchasePrice: number;
  unitPrice: number;
  warrantyMonths?: number | undefined;
  subtotal: number;
}

// ======================================================
// CUSTOMER
// ======================================================

export interface ISaleCustomer {
  name: string;
  phone?: string | undefined;
  address?: string | undefined;
}

// ======================================================
// SALE
// ======================================================

export interface ISale extends Document {
  shopId: Types.ObjectId;
  invoiceNumber: string;
  soldBy: Types.ObjectId;
  customer: ISaleCustomer;
  items: ISaleItem[];
  warrantyConditions?: string[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  dueCommitmentMonths?: number | undefined;
  payments: ISalePayment[];
  createdAt?: Date;
  updatedAt?: Date;
}

// ======================================================
// CREATE SALE
// ======================================================

export interface ICreateSale {
  customer: ISaleCustomer;
  items: {
    productId: string;
    quantity: number;
    warrantyMonths?: number | undefined;
  }[];
  warrantyConditions?: string[] | undefined;
  discount?: number | undefined;
  paidAmount: number;
  dueCommitmentMonths?: number | undefined;
}

// ======================================================
// ADD SALE PAYMENT
// ======================================================

export interface IAddSalePayment {
  amount: number;
}
