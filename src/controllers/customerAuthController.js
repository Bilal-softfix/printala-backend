import Customer from "../models/Customer.js";
import Order from "../models/Order.js";
import { firebaseAuth } from "../config/firebase.js";
import { signCustomerToken } from "../middleware/customerAuth.js";

const toPublic = (c) => ({
    _id: c._id,
    phone: c.phone,
    name: c.name,
    email: c.email,
    lastShipping: c.lastShipping,
    createdAt: c.createdAt,
});

// "+919876543210" → "9876543210"; null if not an Indian mobile.
const indianMobile = (e164) => {
    const m = /^\+91([6-9]\d{9})$/.exec(e164 || "");
    return m ? m[1] : null;
};

// POST /api/auth/firebase  { idToken }
// Firebase has already sent and checked the OTP on the client; we verify its
// ID token, then find-or-create the customer and issue our own session.
export const firebaseLogin = async (req, res, next) => {
    try {
        const auth = firebaseAuth();
        if (!auth) {
            return res.status(503).json({ success: false, message: "Login isn't available yet." });
        }

        const { idToken } = req.body || {};
        if (!idToken || typeof idToken !== "string") {
            return res.status(400).json({ success: false, message: "Missing login token." });
        }

        let decoded;
        try {
            decoded = await auth.verifyIdToken(idToken);
        } catch {
            return res.status(401).json({ success: false, message: "Login expired. Please try again." });
        }

        const phone = indianMobile(decoded.phone_number);
        if (!phone) {
            return res.status(400).json({ success: false, message: "Please log in with an Indian mobile number." });
        }

        const customer = await Customer.findOneAndUpdate(
            { phone },
            { $set: { firebaseUid: decoded.uid, lastLoginAt: new Date() } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        );

        // Phone is now verified: attach earlier guest orders placed with it,
        // so "My orders" shows the full history straight away.
        await Order.updateMany(
            {
                customer: { $exists: false },
                "shipping.phone": { $in: [phone, `+91${phone}`, `91${phone}`, `0${phone}`, `+91 ${phone}`] },
            },
            { $set: { customer: customer._id } }
        );

        res.json({
            success: true,
            data: { token: signCustomerToken(customer._id), customer: toPublic(customer) },
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/auth/me
export const getMe = (req, res) => {
    res.json({ success: true, data: toPublic(req.customer) });
};

// GET /api/auth/me/orders
export const getMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({ customer: req.customer._id })
            .sort({ createdAt: -1 })
            .limit(50)
            .select("orderNumber createdAt orderStatus paymentStatus total items.name items.size items.quantity items.price")
            .lean();
        res.json({ success: true, data: orders });
    } catch (error) {
        next(error);
    }
};

/** Called after a logged-in customer places an order: remember details for next time. */
export const rememberShipping = async (customer, shipping) => {
    try {
        customer.lastShipping = shipping;
        if (!customer.name) customer.name = shipping.fullName;
        if (!customer.email) customer.email = shipping.email;
        await customer.save();
    } catch (err) {
        console.error("❌ Couldn't save customer shipping:", err.message);
    }
};
