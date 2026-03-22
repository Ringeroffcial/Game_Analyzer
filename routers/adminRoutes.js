import express from "express";
import {
    getSystemStats,
    getActivityLogs,
    getSystemSettings,
    updateSystemSettings,
    getDashboardOverview
} from "../controller/AdminController.js";

import { AuthMiddleware } from "../middlewares/Auth/AuthMiddleware.js";
import { AdminMiddleware } from "../middlewares/Auth/AuthMiddleware.js";

const router = express.Router();

// ============================================
// ADMIN DASHBOARD ROUTES (Admin only)
// ============================================

// Get system statistics
router.get("/stats", AuthMiddleware, AdminMiddleware, getSystemStats);

// Get dashboard overview data
router.get("/overview", AuthMiddleware, AdminMiddleware, getDashboardOverview);

// Get activity logs with filters
router.get("/logs", AuthMiddleware, AdminMiddleware, getActivityLogs);

// Get system settings
router.get("/settings", AuthMiddleware, AdminMiddleware, getSystemSettings);

// Update system settings
router.put("/settings", AuthMiddleware, AdminMiddleware, updateSystemSettings);

export default router;