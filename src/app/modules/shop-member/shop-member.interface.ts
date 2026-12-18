import type { Document, Types } from "mongoose";

export type IShopMemberRole = "OWNER" | "ADMIN" | "MEMBER";
export type IShopMemberStatus =
  | "ACTIVE"
  | "PENDING_INVITE"
  | "PENDING_REQUEST"
  | "SUSPENDED";

export interface IShopMember extends Document {
  userId: Types.ObjectId;
  shopId: Types.ObjectId;
  role: IShopMemberRole;
  status: IShopMemberStatus;
  designation?: string;
  salary?: number;
  joiningDate?: Date;
  invitedBy?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}