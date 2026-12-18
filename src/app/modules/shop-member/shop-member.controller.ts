import type { Response } from "express";
import type { ShopRequest } from "../../middlewares/shopContext.middleware.js";
import type { IShopMemberStatus } from "./shop-member.interface.js";
import { joinShopRequestValidation } from "./shop-member.validation.js";
import { requestToJoinShop } from "./shop-member.service.js";
import {
  addShopMember,
  deactivateShopMember,
  getShopMemberById,
  listShopMembers,
  removeShopMember,
  updateShopMember,
} from "./shop-member.service.js";
import {
  addShopMemberValidation,
  updateShopMemberValidation,
} from "./shop-member.validation.js";
import type { AuthenticatedRequest } from "../../middlewares/authMiddleware.js";

const VALID_STATUSES: IShopMemberStatus[] = [
  "ACTIVE",
  "PENDING_INVITE",
  "PENDING_REQUEST",
  "SUSPENDED",
];

export const addShopMemberController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.userId || !req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const parsed = addShopMemberValidation.parse(req.body);
  const member = await addShopMember(
    req.shopContext.shopId,
    req.userId,
    req.shopContext.role,
    parsed,
  );

  return res.status(201).json({
    success: true,
    message: "Shop member saved successfully",
    data: member,
  });
};

export const listShopMembersController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const rawStatus = req.query.status;
  const statusFilter =
    typeof rawStatus === "string" &&
    VALID_STATUSES.includes(rawStatus as IShopMemberStatus)
      ? (rawStatus as IShopMemberStatus)
      : undefined;

  const members = await listShopMembers(req.shopContext.shopId, statusFilter);

  return res.status(200).json({
    success: true,
    message: "Shop members retrieved successfully",
    data: members,
  });
};

export const getShopMemberByIdController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const memberId = req.params.memberId as string;
  const member = await getShopMemberById(req.shopContext.shopId, memberId);

  return res.status(200).json({
    success: true,
    message: "Shop member retrieved successfully",
    data: member,
  });
};

export const updateShopMemberController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const memberId = req.params.memberId as string;
  const parsed = updateShopMemberValidation.parse(req.body);

  const updated = await updateShopMember(
    req.shopContext.shopId,
    memberId,
    req.shopContext.role,
    parsed,
  );

  return res.status(200).json({
    success: true,
    message: "Shop member updated successfully",
    data: updated,
  });
};

export const deactivateShopMemberController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.userId || !req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const memberId = req.params.memberId as string;
  const deactivated = await deactivateShopMember(
    req.shopContext.shopId,
    memberId,
    req.userId,
    req.shopContext.role,
  );

  return res.status(200).json({
    success: true,
    message: "Shop member deactivated successfully",
    data: deactivated,
  });
};

export const removeShopMemberController = async (
  req: ShopRequest,
  res: Response,
) => {
  if (!req.userId || !req.shopContext) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const memberId = req.params.memberId as string;
  const result = await removeShopMember(
    req.shopContext.shopId,
    memberId,
    req.userId,
    req.shopContext.role,
  );

  return res.status(200).json({
    success: true,
    message: "Shop member removed successfully",
    data: result,
  });
};



export const requestToJoinShopController = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  if (!req.userId) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const { joinCode } = joinShopRequestValidation.parse(req.body);
  const result = await requestToJoinShop(req.userId, joinCode);

  return res.status(201).json({
    success: true,
    message: "Join request sent successfully",
    data: result,
  });
};