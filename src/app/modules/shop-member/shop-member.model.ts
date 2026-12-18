import { Schema, model } from "mongoose";
import type {
  IShopMember,
  IShopMemberRole,
  IShopMemberStatus,
} from "./shop-member.interface.js";

const shopMemberSchema = new Schema<IShopMember>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["OWNER", "ADMIN", "MEMBER"] satisfies IShopMemberRole[],
      default: "MEMBER",
    },
    status: {
      type: String,
      enum: [
        "ACTIVE",
        "PENDING_INVITE",
        "PENDING_REQUEST",
        "SUSPENDED",
      ] satisfies IShopMemberStatus[],
      default: "PENDING_INVITE",
    },
    designation: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    salary: {
      type: Number,
      min: 0,
    },
    joiningDate: {
      type: Date,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
);

shopMemberSchema.index({ userId: 1, shopId: 1 }, { unique: true });

export const ShopMember = model<IShopMember>("ShopMember", shopMemberSchema);