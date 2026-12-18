import { Types } from "mongoose";
import { User } from "../user/user.model.js";
import { ShopMember } from "./shop-member.model.js";
import type {
  IShopMemberRole,
  IShopMemberStatus,
} from "./shop-member.interface.js";

export interface IAddMemberInput {
  email: string;
  role?: "ADMIN" | "MEMBER" | undefined;
  designation?: string | undefined;
  salary?: number | undefined;
  joiningDate?: Date | undefined;
  activateImmediately?: boolean | undefined;
}

export interface IUpdateMemberInput {
  role?: "ADMIN" | "MEMBER" | undefined;
  status?: IShopMemberStatus | undefined;
  designation?: string | null | undefined;
  salary?: number | null | undefined;
  joiningDate?: Date | null | undefined;
}

const assertCanManageMembers = (actorRole: IShopMemberRole) => {
  if (actorRole !== "OWNER" && actorRole !== "ADMIN") {
    throw new Error("Only shop owners or admins can manage members");
  }
};

const assertOwnerOnly = (actorRole: IShopMemberRole, actionLabel: string) => {
  if (actorRole !== "OWNER") {
    throw new Error(`Only the shop owner can ${actionLabel}`);
  }
};

// ======================================================
// CREATE / ADD MEMBER TO SHOP
// ======================================================

export const addShopMember = async (
  shopId: string,
  actorUserId: string,
  actorRole: IShopMemberRole,
  payload: IAddMemberInput,
) => {
  assertCanManageMembers(actorRole);

  const targetRole = payload.role ?? "MEMBER";
  if (targetRole === "ADMIN" && actorRole !== "OWNER") {
    throw new Error("Only the shop owner can assign the ADMIN role");
  }

  const user = await User.findOne({ email: payload.email.trim().toLowerCase() });
  if (!user) {
    throw new Error("No user found with this email");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("Target user account is not active");
  }

  const shopObjectId = new Types.ObjectId(shopId);
  const existing = await ShopMember.findOne({
    userId: user._id,
    shopId: shopObjectId,
  });

  const nextStatus: IShopMemberStatus =
    payload.activateImmediately === false ? "PENDING_INVITE" : "ACTIVE";
  const nextJoiningDate =
    payload.joiningDate ?? (nextStatus === "ACTIVE" ? new Date() : undefined);

  if (existing) {
    if (existing.role === "OWNER") {
      throw new Error("Cannot modify owner membership via add-member");
    }

    if (existing.status === "ACTIVE") {
      throw new Error("User is already an active member of this shop");
    }

    existing.role = targetRole;
    existing.status = nextStatus;
    existing.invitedBy = new Types.ObjectId(actorUserId);

    if (payload.designation !== undefined) {
      existing.designation = payload.designation;
    }
    if (payload.salary !== undefined) {
      existing.salary = payload.salary;
    }
    if (nextJoiningDate !== undefined) {
      existing.joiningDate = nextJoiningDate;
    }

    await existing.save();
    return existing.populate("userId", "name email phone status");
  }

  const created = await ShopMember.create({
    userId: user._id,
    shopId: shopObjectId,
    role: targetRole,
    status: nextStatus,
    invitedBy: new Types.ObjectId(actorUserId),
    ...(payload.designation !== undefined ? { designation: payload.designation } : {}),
    ...(payload.salary !== undefined ? { salary: payload.salary } : {}),
    ...(nextJoiningDate !== undefined ? { joiningDate: nextJoiningDate } : {}),
  });

  return created.populate("userId", "name email phone status");
};

// ======================================================
// LIST SHOP MEMBERS
// ======================================================

export const listShopMembers = async (
  shopId: string,
  statusFilter?: IShopMemberStatus,
) => {
  const query: {
    shopId: Types.ObjectId;
    status?: IShopMemberStatus;
  } = {
    shopId: new Types.ObjectId(shopId),
  };

  if (statusFilter) {
    query.status = statusFilter;
  }

  return ShopMember.find(query)
    .populate("userId", "name email phone status")
    .populate("invitedBy", "name email")
    .sort({ createdAt: -1 });
};

// ======================================================
// GET SINGLE SHOP MEMBER
// ======================================================

export const getShopMemberById = async (shopId: string, memberId: string) => {
  if (!Types.ObjectId.isValid(memberId)) {
    throw new Error("Invalid member ID");
  }

  const member = await ShopMember.findOne({
    _id: new Types.ObjectId(memberId),
    shopId: new Types.ObjectId(shopId),
  })
    .populate("userId", "name email phone status")
    .populate("invitedBy", "name email");

  if (!member) {
    throw new Error("Shop member not found");
  }

  return member;
};

// ======================================================
// UPDATE SHOP MEMBER (ROLE, STATUS, DESIGNATION, SALARY)
// ======================================================

export const updateShopMember = async (
  shopId: string,
  memberId: string,
  actorRole: IShopMemberRole,
  payload: IUpdateMemberInput,
) => {
  assertCanManageMembers(actorRole);

  if (!Types.ObjectId.isValid(memberId)) {
    throw new Error("Invalid member ID");
  }

  const member = await ShopMember.findOne({
    _id: new Types.ObjectId(memberId),
    shopId: new Types.ObjectId(shopId),
  });

  if (!member) {
    throw new Error("Shop member not found");
  }

  if (member.role === "OWNER") {
    throw new Error("Owner membership cannot be modified here");
  }

  if (payload.role !== undefined || payload.status === "SUSPENDED") {
    assertOwnerOnly(
      actorRole,
      payload.status === "SUSPENDED" ? "deactivate a member" : "change member roles",
    );
  }

  if (payload.role !== undefined) {
    member.role = payload.role;
  }

  if (payload.status !== undefined) {
    member.status = payload.status;
    if (payload.status === "ACTIVE" && !member.joiningDate) {
      member.joiningDate = new Date();
    }
  }

  if (payload.designation !== undefined) {
    if (payload.designation === null) {
      member.set("designation", undefined);
    } else {
      member.designation = payload.designation;
    }
  }

  if (payload.salary !== undefined) {
    if (payload.salary === null) {
      member.set("salary", undefined);
    } else {
      member.salary = payload.salary;
    }
  }

  if (payload.joiningDate !== undefined) {
    if (payload.joiningDate === null) {
      member.set("joiningDate", undefined);
    } else {
      member.joiningDate = payload.joiningDate;
    }
  }

  await member.save();
  return member.populate("userId", "name email phone status");
};

// ======================================================
// DEACTIVATE (SUSPEND) SHOP MEMBER — OWNER ONLY
// ======================================================

export const deactivateShopMember = async (
  shopId: string,
  memberId: string,
  actorUserId: string,
  actorRole: IShopMemberRole,
) => {
  assertOwnerOnly(actorRole, "deactivate a shop member");

  if (!Types.ObjectId.isValid(memberId)) {
    throw new Error("Invalid member ID");
  }

  const member = await ShopMember.findOne({
    _id: new Types.ObjectId(memberId),
    shopId: new Types.ObjectId(shopId),
  });

  if (!member) {
    throw new Error("Shop member not found");
  }

  if (member.role === "OWNER" || member.userId.toString() === actorUserId) {
    throw new Error("Shop owner cannot be deactivated");
  }

  member.status = "SUSPENDED";
  await member.save();

  return member.populate("userId", "name email phone status");
};

// ======================================================
// REMOVE SHOP MEMBER RECORD — OWNER ONLY
// ======================================================

export const removeShopMember = async (
  shopId: string,
  memberId: string,
  actorUserId: string,
  actorRole: IShopMemberRole,
) => {
  assertOwnerOnly(actorRole, "remove a shop member");

  if (!Types.ObjectId.isValid(memberId)) {
    throw new Error("Invalid member ID");
  }

  const member = await ShopMember.findOne({
    _id: new Types.ObjectId(memberId),
    shopId: new Types.ObjectId(shopId),
  });

  if (!member) {
    throw new Error("Shop member not found");
  }

  if (member.role === "OWNER" || member.userId.toString() === actorUserId) {
    throw new Error("Shop owner cannot be removed");
  }

  await ShopMember.deleteOne({ _id: member._id });
  return { deletedMemberId: memberId };
};
import { Shop } from "../shop/shop.model.js";

export const requestToJoinShop = async (userId: string, joinCode: string) => {
  const shop = await Shop.findOne({
    joinCode: joinCode.trim().toUpperCase(),
  });

  if (!shop) {
    throw new Error("Invalid shop join code");
  }

  const userObjectId = new Types.ObjectId(userId);
  const existing = await ShopMember.findOne({
    userId: userObjectId,
    shopId: shop._id,
  });

  if (existing) {
    if (existing.status === "ACTIVE") {
      throw new Error("You are already an active member of this shop");
    }
    if (existing.status === "PENDING_REQUEST") {
      throw new Error("You already have a pending join request for this shop");
    }
    if (existing.status === "PENDING_INVITE") {
      throw new Error("You already have a pending invite for this shop");
    }
    if (existing.status === "SUSPENDED") {
      throw new Error("Your membership in this shop is suspended");
    }
  }

  const requestRecord = await ShopMember.create({
    userId: userObjectId,
    shopId: shop._id,
    role: "MEMBER",
    status: "PENDING_REQUEST",
  });

  return {
    membership: requestRecord,
    shop: {
      id: shop._id,
      name: shop.name,
      joinCode: shop.joinCode,
    },
  };
};