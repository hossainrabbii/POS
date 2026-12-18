import { Schema, model } from "mongoose";
import type { IShop } from "./shop.interface.js";

const shopSchema = new Schema<IShop>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    joinCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    logo: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    alternativePhone: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    website: {
      type: String,
      trim: true,
    },
    receiptFooter: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "Thank you for your purchase!",
    },
  },
  {
    timestamps: true,
  },
);

export const Shop = model<IShop>("Shop", shopSchema);
