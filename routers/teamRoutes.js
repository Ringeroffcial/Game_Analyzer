import express from "express";
import {
    getAllTeams,
    getTeamById,
    createTeam,
    updateTeam,
    deleteTeam,
    getTeamStats
} from "../controller/TeamController.js";

import { AuthMiddleware } from "../middlewares/Auth/AuthMiddleware.js";
import { AdminMiddleware } from "../middlewares/Auth/AuthMiddleware.js";

const router = express.Router();

// ============================================
// TEAM ROUTES (Public routes first)
// ============================================

// Get all teams - Public
router.get("/", getAllTeams);

// Get team statistics - Public
router.get("/stats/:id", getTeamStats);

// Get team by ID - Public
router.get("/:id", getTeamById);

// ============================================
// ADMIN ONLY TEAM MANAGEMENT ROUTES
// ============================================

// Create team - Admin only
router.post("/", AuthMiddleware, AdminMiddleware, createTeam);

// Update team - Admin only
router.put("/:id", AuthMiddleware, AdminMiddleware, updateTeam);

// Delete team - Admin only
router.delete("/:id", AuthMiddleware, AdminMiddleware, deleteTeam);

export default router;