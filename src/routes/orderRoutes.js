import { Router } from "express";
import { body } from "express-validator";
import { createOrder, trackOrder } from "../controllers/orderController.js";
import { optionalCustomer } from "../middleware/customerAuth.js";

const router = Router();

// Validation rules for creating an order
const orderValidation = [
    body("items")
        .isArray({ min: 1 })
        .withMessage("At least one item required"),
    body("items.*.product")
        .notEmpty()
        .withMessage("Product ID required"),
    body("items.*.size")
        .notEmpty()
        .withMessage("Size required"),
    body("items.*.quantity")
        .isInt({ min: 1 })
        .withMessage("Quantity must be at least 1"),
    body("shipping.fullName")
        .notEmpty()
        .withMessage("Name required"),
    body("shipping.email")
        .isEmail()
        .withMessage("Valid email required"),
    body("shipping.phone")
        .notEmpty()
        .withMessage("Phone required"),
    body("shipping.address")
        .notEmpty()
        .withMessage("Address required"),
    body("shipping.city")
        .notEmpty()
        .withMessage("City required"),
    body("shipping.state")
        .notEmpty()
        .withMessage("State required"),
    body("shipping.pincode")
        .matches(/^[1-9][0-9]{5}$/)
        .withMessage("Valid 6-digit pincode required"),
];

// Public routes
router.post("/", optionalCustomer, orderValidation, createOrder);
router.get("/track/:orderNumber", trackOrder);

// Listing orders, full order details and status changes are admin-only and live
// under /api/admin/orders (behind `protect`). They used to be exposed here
// without auth, leaking every customer's name, phone and address.

export default router;