import crypto from "crypto";
import mongoose, { Types } from "mongoose";
import { Shop } from "./shop.model.js";
import { ShopMember } from "../shop-member/shop-member.model.js";
import type {
  ICreateShopPayload,
  IShop,
  IUpdateShopPayload,
} from "./shop.interface.js";
import type { IShopMember } from "../shop-member/shop-member.interface.js";

const generateJoinCode = (shopName: string): string => {
  const prefix =
    shopName
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, 4) || "SHOP";
  const suffix = crypto.randomInt(1000, 9999);
  return `${prefix}-${suffix}`;
};

const createUniqueJoinCode = async (
  shopName: string,
  session?: mongoose.ClientSession,
): Promise<string> => {
  let code = generateJoinCode(shopName);
  let attempts = 0;

  while (attempts < 10) {
    const query = Shop.exists({ joinCode: code });
    if (session) {
      query.session(session);
    }
    const exists = await query;
    if (!exists) {
      return code;
    }
    code = generateJoinCode(shopName);
    attempts += 1;
  }

  return `${
    shopName
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, 4) || "SHOP"
  }-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
};

const cleanShopPayload = <T extends object>(payload: T): Partial<T> => {
  const cleaned: Partial<T> = {};

  for (const [key, value] of Object.entries(payload) as Array<
    [keyof T, T[keyof T]]
  >) {
    if (value !== undefined && value !== "") {
      cleaned[key] = value;
    }
  }

  return cleaned;
};

// ======================================================
// CREATE SHOP + OWNER MEMBERSHIP
// ======================================================

export const createShop = async (
  userId: string,
  payload: ICreateShopPayload,
) => {
  const creatorObjectId = new Types.ObjectId(userId);
  const cleaned = cleanShopPayload(payload);
  const shopName = String(cleaned.name ?? payload.name).trim();

  const session = await mongoose.startSession();

  let createdShop: IShop | undefined;
  let createdMembership: IShopMember | undefined;

  try {
    await session.withTransaction(async () => {
      const joinCode = await createUniqueJoinCode(shopName, session);

      const [shopDoc] = await Shop.create(
        [
          {
            ...cleaned,
            name: shopName,
            joinCode,
            createdBy: creatorObjectId,
          },
        ],
        { session },
      );

      if (!shopDoc) {
        throw new Error("Failed to create shop");
      }

      const [memberDoc] = await ShopMember.create(
        [
          {
            userId: creatorObjectId,
            shopId: shopDoc._id,
            role: "OWNER",
            status: "ACTIVE",
            joiningDate: new Date(),
          },
        ],
        { session },
      );

      if (!memberDoc) {
        throw new Error("Failed to create owner membership");
      }

      createdShop = shopDoc;
      createdMembership = memberDoc;
    });

    if (!createdShop || !createdMembership) {
      throw new Error("Failed to initialize shop and owner membership");
    }

    return {
      shop: createdShop,
      membership: createdMembership,
    };
  } finally {
    await session.endSession();
  }
};

// ======================================================
// LIST CURRENT USER'S SHOPS & MEMBERSHIP STATUSES
// ======================================================

export const getMyShops = async (userId: string) => {
  const memberships = await ShopMember.find({
    userId: new Types.ObjectId(userId),
    status: { $in: ["ACTIVE", "PENDING_INVITE", "PENDING_REQUEST"] },
  })
    .populate("shopId")
    .sort({ createdAt: -1 });

  return memberships
    .filter((m) => m.shopId)
    .map((m) => ({
      membershipId: m._id,
      role: m.role,
      status: m.status,
      joiningDate: m.joiningDate,
      shop: m.shopId,
    }));
};

// ======================================================
// GET SHOP BY ID (FOR VERIFIED MEMBER)
// ======================================================

export const getShopById = async (shopId: string) => {
  if (!Types.ObjectId.isValid(shopId)) {
    throw new Error("Invalid shop ID");
  }

  const shop = await Shop.findById(shopId);
  if (!shop) {
    throw new Error("Shop not found");
  }

  return shop;
};

// ======================================================
// UPDATE SHOP BY ID (OWNER / ADMIN ONLY)
// ======================================================

export const updateShop = async (
  shopId: string,
  payload: IUpdateShopPayload,
) => {
  if (!Types.ObjectId.isValid(shopId)) {
    throw new Error("Invalid shop ID");
  }

  const cleaned = cleanShopPayload(payload);

  const updated = await Shop.findByIdAndUpdate(
    shopId,
    { $set: cleaned },
    { new: true, runValidators: true },
  );

  if (!updated) {
    throw new Error("Shop not found");
  }

  return updated;
};