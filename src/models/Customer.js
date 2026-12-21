import mongoose from "mongoose";

// Storefront customer. Created on first phone-OTP login (no sign-up form).
// Identity = verified phone number; Firebase handles the OTP itself.
const shippingSchema = new mongoose.Schema(
    {
        fullName: String,
        email: String,
        phone: String,
        address: String,
        city: String,
        state: String,
        pincode: String,
    },
    { _id: false }
);

const customerSchema = new mongoose.Schema(
    {
        // 10-digit Indian mobile, no +91 (same format the checkout form sends)
        phone: { type: String, required: true, unique: true, match: /^[6-9]\d{9}$/ },
        firebaseUid: { type: String, index: true },
        name: { type: String, trim: true },
        email: { type: String, trim: true, lowercase: true },
        // Pre-fills checkout next time
        lastShipping: shippingSchema,
        lastLoginAt: Date,
    },
    { timestamps: true }
);

const Customer = mongoose.model("Customer", customerSchema);
export default Customer;
