import express from "express";
import {
    getAllMatches,
    getMatchById,
    createMatch,
    updateMatchScore,
    addMatchEvent,
    updateMatchStatus,
    deleteMatch,
    getLiveMatches
} from "../controller/MatchController.js";

import { AuthMiddleware } from "../middlewares/Auth/AuthMiddleware.js";
import { AdminMiddleware } from "../middlewares/Auth/AuthMiddleware.js";

const router = express.Router();

// ============================================
// MATCH ROUTES (Public routes first)
// ============================================

// Get all matches with filters - Public
router.get("/", getAllMatches);

// Get live matches - Public
router.get("/live", getLiveMatches);

// Get match by ID - Public
router.get("/:id", getMatchById);

// ============================================
// ADMIN ONLY MATCH MANAGEMENT ROUTES
// ============================================

// Create match - Admin only
router.post("/", AuthMiddleware, AdminMiddleware, createMatch);

// Update match score - Admin only
router.patch("/:id/score", AuthMiddleware, AdminMiddleware, updateMatchScore);

// Add match event - Admin only
router.post("/:id/events", AuthMiddleware, AdminMiddleware, addMatchEvent);

// Update match status - Admin only
router.patch("/:id/status", AuthMiddleware, AdminMiddleware, updateMatchStatus);

// Delete match - Admin only
router.delete("/:id", AuthMiddleware, AdminMiddleware, deleteMatch);

export default router;