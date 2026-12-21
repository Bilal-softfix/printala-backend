import { Router } from "express";
import { requireCustomer } from "../middleware/customerAuth.js";
import { firebaseLogin, getMe, getMyOrders } from "../controllers/customerAuthController.js";

// Storefront customer login (phone OTP via Firebase). Contract: Printala docs/AUTH_API.md
const router = Router();

router.post("/firebase", firebaseLogin);
router.get("/me", requireCustomer, getMe);
router.get("/me/orders", requireCustomer, getMyOrders);

export default router;
