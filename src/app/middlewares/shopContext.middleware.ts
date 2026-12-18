import type { NextFunction, Response } from "express";
import { Types } from "mongoose";
import type { AuthenticatedRequest } from "./authMiddleware.js";
import { ShopMember } from "../modules/shop-member/shop-member.model.js";
import type { IShopMemberRole } from "../modules/shop-member/shop-member.interface.js";

export interface IShopContext {
  shopId: string;
  memberId: string;
  role: IShopMemberRole;
}

export interface ShopRequest extends AuthenticatedRequest {
  shopContext?: IShopContext | undefined;
}

const shopContextMiddleware = async (
  req: ShopRequest,
  res: Response,
  next: NextFunction,
) => {
  if (!req.userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const rawShopId = req.headers["x-shop-id"];
  const shopId = Array.isArray(rawShopId) ? rawShopId[0] : rawShopId;

  if (!shopId || typeof shopId !== "string" || !Types.ObjectId.isValid(shopId)) {
    return res.status(400).json({
      success: false,
      message: "Valid x-shop-id header is required",
    });
  }

  const membership = await ShopMember.findOne({
    userId: new Types.ObjectId(req.userId),
    shopId: new Types.ObjectId(shopId),
    status: "ACTIVE",
  });

  if (!membership) {
    return res.status(403).json({
      success: false,
      message: "You do not have active access to this shop",
    });
  }

  req.shopContext = {
    shopId: membership.shopId.toString(),
    memberId: membership._id.toString(),
    role: membership.role,
  };

  next();
};

export default shopContextMiddleware;