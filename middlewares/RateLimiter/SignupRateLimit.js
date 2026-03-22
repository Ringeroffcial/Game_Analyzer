import rateLimit from "express-rate-limit";

// Helper function to get client IP (handles IPv6 properly)
const getClientIp = (req) => {
    // Get IP from various sources
    const ip = req.ip || 
               req.connection?.remoteAddress || 
               req.socket?.remoteAddress || 
               req.headers['x-forwarded-for']?.split(',')[0];
    
    // Handle IPv6 localhost
    if (ip === '::1' || ip === '::ffff:127.0.0.1') {
        return '127.0.0.1';
    }
    
    return ip || 'unknown';
};

// Signup Limiter - Stricter limits for account creation
export const SignupLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 5, // 5 attempts per 5 minutes
    message: {
        error: "Too many signup attempts",
        message: "Please try again after 5 minutes"
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
    // Simplified keyGenerator to avoid IPv6 issues
    keyGenerator: (req) => {
        // Use IP only (more reliable)
        return getClientIp(req);
    }
});

// Login Limiter - Slightly more lenient
export const LoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 attempts per 15 minutes
    message: {
        error: "Too many login attempts",
        message: "Please try again after 15 minutes"
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
        // Use IP only for rate limiting
        return getClientIp(req);
    }
});

// Password Reset Limiter - Very strict
export const PasswordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // Only 3 attempts per hour
    message: {
        error: "Too many password reset attempts",
        message: "Please try again after 1 hour"
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
    keyGenerator: (req) => {
        return getClientIp(req);
    }
});

// Admin Route Limiter - Stricter for sensitive operations
export const AdminLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 30, // 30 requests per 5 minutes
    message: {
        error: "Too many admin requests",
        message: "Please try again after 5 minutes"
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        return getClientIp(req);
    }
});

// General API Limiter - Default for all routes
export const GeneralLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per 15 minutes
    message: {
        error: "Too many requests",
        message: "Please try again later"
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        return getClientIp(req);
    }
});

// Optional: Custom error handler for rate limiters
export const rateLimitHandler = (req, res, next, options) => {
    res.status(options.statusCode || 429).json({
        error: options.message?.error || "Rate limit exceeded",
        message: options.message?.message || "Too many requests, please try again later",
        retryAfter: Math.ceil(options.windowMs / 1000)
    });
};