import express from "express";
import {
    getUserSubscriptions,
    subscribe,
    unsubscribe,
    getSubscribers
} from "../controller/SubscriptionController.js";

import { AuthMiddleware } from "../middlewares/Auth/AuthMiddleware.js";
import { AdminMiddleware } from "../middlewares/Auth/AuthMiddleware.js";

const router = express.Router();

// ============================================
// SUBSCRIPTION ROUTES (Authenticated)
// ============================================

// Get user's subscriptions - Authenticated users
router.get("/my-subscriptions", AuthMiddleware, getUserSubscriptions);

// Subscribe to team or match - Authenticated users
router.post("/subscribe", AuthMiddleware, subscribe);

// Unsubscribe from team or match - Authenticated users
router.post("/unsubscribe", AuthMiddleware, unsubscribe);

// ============================================
// ADMIN SUBSCRIPTION MANAGEMENT ROUTES
// ============================================

// Get subscribers for a specific team or match - Admin only
router.get("/subscribers/:type/:id", AuthMiddleware, AdminMiddleware, getSubscribers);

export default router;