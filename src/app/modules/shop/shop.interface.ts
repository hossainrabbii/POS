// shop.interface.ts
import type { Document, Types } from "mongoose";

export interface IShop extends Document {
  name: string;
  joinCode: string;
  createdBy: Types.ObjectId;
  logo?: string | undefined;
  phone?: string | undefined;
  alternativePhone?: string | undefined;
  email?: string | undefined;
  address?: string | undefined;
  city?: string | undefined;
  website?: string | undefined;
  receiptFooter?: string | undefined;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICreateShopPayload {
  name: string;
  logo?: string | undefined;
  phone?: string | undefined;
  alternativePhone?: string | undefined;
  email?: string | undefined;
  address?: string | undefined;
  city?: string | undefined;
  website?: string | undefined;
  receiptFooter?: string | undefined;
}

export type IUpdateShopPayload = {
  [K in keyof ICreateShopPayload]?: ICreateShopPayload[K] | undefined;
};