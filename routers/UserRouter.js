import express from "express";
import { 
    getAllUsers,
    GetUserById, 
    CreateUser, 
    updateUserPart, 
    DeleteUser, 
    loginUser,
    ForgotPassword,
    ResetPassword
} from "../controller/UserController.js";

import { 
    AuthMiddleware, 
    AdminMiddleware, 
    authorizeRoles 
} from "../middlewares/Auth/AuthMiddleware.js";

import { 
    SignupLimiter, 
    LoginLimiter,
    PasswordResetLimiter,  // Add this
    AdminLimiter,          // Add this
    GeneralLimiter         // Add this
} from "../middlewares/RateLimiter/SignupRateLimit.js";

const router = express.Router();

// ============================================
// PUBLIC ROUTES
// ============================================

// Signup - Strict rate limiting
router.post("/createuser", SignupLimiter, CreateUser);

// Login - Moderate rate limiting
router.post("/login", LoginLimiter, loginUser);

// Forgot Password - Very strict rate limiting
router.post("/forgot-password", PasswordResetLimiter, ForgotPassword);

// Reset Password - No rate limit needed (token-based)
router.post("/reset-password/:token", ResetPassword);

// ============================================
// PROTECTED ROUTES - Authentication Required
// ============================================

// Apply general rate limiting to protected routes
router.get("/getuserbyid/:id", AuthMiddleware, GeneralLimiter, GetUserById);
router.patch("/updateuser/:id", AuthMiddleware, GeneralLimiter, updateUserPart);
router.delete("/deleteuser/:id", AuthMiddleware, GeneralLimiter, DeleteUser);

// ============================================
// ADMIN ONLY ROUTES - Stricter rate limiting
// ============================================
router.get("/getallusers", AuthMiddleware, AdminMiddleware, AdminLimiter, getAllUsers);

export default router;