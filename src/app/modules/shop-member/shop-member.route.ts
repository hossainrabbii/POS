import { Router } from "express";
import authMiddleware from "../../middlewares/authMiddleware.js";
import shopContextMiddleware from "../../middlewares/shopContext.middleware.js";
import {
  addShopMemberController,
  deactivateShopMemberController,
  getShopMemberByIdController,
  listShopMembersController,
  removeShopMemberController,
  requestToJoinShopController,
  updateShopMemberController,
} from "./shop-member.controller.js";

const router = Router();

// Authenticated user routes (no x-shop-id required yet)
router.use(authMiddleware);
router.post("/join-request", requestToJoinShopController);

// Shop-scoped routes (requires valid x-shop-id + ACTIVE ShopMember)
router.use(shopContextMiddleware);
router.post("/", addShopMemberController);
router.get("/", listShopMembersController);
router.get("/:memberId", getShopMemberByIdController);
router.patch("/:memberId", updateShopMemberController);
router.patch("/:memberId/deactivate", deactivateShopMemberController);
router.delete("/:memberId", removeShopMemberController);

export default router;