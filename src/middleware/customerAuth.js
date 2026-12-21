import jwt from "jsonwebtoken";
import Customer from "../models/Customer.js";

// Customer sessions are JWTs with audience "customer", so they can never be
// confused with admin tokens (admin `protect` rejects this audience).
export const CUSTOMER_AUDIENCE = "customer";

const secret = () => process.env.CUSTOMER_JWT_SECRET || process.env.JWT_SECRET;

export const signCustomerToken = (customerId) =>
    jwt.sign({ id: String(customerId) }, secret(), {
        audience: CUSTOMER_AUDIENCE,
        expiresIn: process.env.CUSTOMER_JWT_EXPIRES_IN || "30d",
    });

const bearer = (req) => {
    const h = req.headers.authorization || "";
    return h.startsWith("Bearer ") ? h.slice(7) : null;
};

const loadCustomer = async (token) => {
    const decoded = jwt.verify(token, secret(), { audience: CUSTOMER_AUDIENCE });
    return Customer.findById(decoded.id);
};

// Routes that need a logged-in customer → 401 otherwise.
export const requireCustomer = async (req, res, next) => {
    const token = bearer(req);
    if (!token) {
        return res.status(401).json({ success: false, message: "Please log in." });
    }
    try {
        const customer = await loadCustomer(token);
        if (!customer) {
            return res.status(401).json({ success: false, message: "Please log in again." });
        }
        req.customer = customer;
        next();
    } catch {
        return res.status(401).json({ success: false, message: "Session expired. Please log in again." });
    }
};

// Checkout: attach the customer if the token is valid, otherwise continue as a
// guest. Never fails the request — losing an order over a stale session is worse.
export const optionalCustomer = async (req, res, next) => {
    const token = bearer(req);
    if (token) {
        try {
            req.customer = (await loadCustomer(token)) || undefined;
        } catch {
            /* guest */
        }
    }
    next();
};
