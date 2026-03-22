// Custom error class for API errors
export class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true;
        
        Error.captureStackTrace(this, this.constructor);
    }
}

// Handle 404 - Route not found
export const notFound = (req, res, next) => {
    const error = new AppError(`Route not found: ${req.originalUrl}`, 404);
    next(error);
};

// Main error handler middleware
export const errorHandler = (err, req, res, next) => {
    // Log error for debugging
    console.error('Error:', {
        message: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        ip: req.ip,
        timestamp: new Date().toISOString()
    });

    // Default error values
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';
    let errorCode = err.code || 'INTERNAL_ERROR';

    // Handle specific error types
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = err.message;
        errorCode = 'VALIDATION_ERROR';
    }

    // Handle JWT errors
    if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'Invalid token. Please login again.';
        errorCode = 'INVALID_TOKEN';
    }

    if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Token expired. Please login again.';
        errorCode = 'TOKEN_EXPIRED';
    }

    // Handle PostgreSQL errors
    if (err.code === '23505') { // Unique violation
        statusCode = 409;
        message = 'Duplicate entry found';
        errorCode = 'DUPLICATE_ENTRY';
        
        // Extract field from error message if possible
        const match = err.detail?.match(/\(([^)]+)\)/);
        if (match) {
            message = `${match[1]} already exists`;
        }
    }

    if (err.code === '23503') { // Foreign key violation
        statusCode = 400;
        message = 'Referenced record does not exist';
        errorCode = 'FOREIGN_KEY_ERROR';
    }

    if (err.code === '23502') { // Not null violation
        statusCode = 400;
        message = 'Required field is missing';
        errorCode = 'NOT_NULL_ERROR';
    }

    if (err.code === '22P02') { // Invalid input syntax
        statusCode = 400;
        message = 'Invalid data format';
        errorCode = 'INVALID_FORMAT';
    }

    // Handle rate limit errors
    if (err.name === 'RateLimitError' || err.statusCode === 429) {
        statusCode = 429;
        message = err.message || 'Too many requests. Please try again later.';
        errorCode = 'RATE_LIMIT_EXCEEDED';
    }

    // Handle multer file upload errors
    if (err.name === 'MulterError') {
        statusCode = 400;
        errorCode = 'FILE_UPLOAD_ERROR';
        
        if (err.code === 'LIMIT_FILE_SIZE') {
            message = 'File size too large';
        } else if (err.code === 'LIMIT_FILE_COUNT') {
            message = 'Too many files';
        } else {
            message = 'File upload error';
        }
    }

    // Development vs Production error response
    if (process.env.NODE_ENV === 'development') {
        // Detailed error response for development
        return res.status(statusCode).json({
            success: false,
            error: {
                code: errorCode,
                message: message,
                statusCode: statusCode,
                stack: err.stack,
                details: err.details || null,
                path: req.path,
                method: req.method,
                timestamp: new Date().toISOString()
            }
        });
    } else {
        // Clean error response for production
        return res.status(statusCode).json({
            success: false,
            error: {
                code: errorCode,
                message: statusCode === 500 ? 'Internal Server Error' : message,
                statusCode: statusCode,
                timestamp: new Date().toISOString()
            }
        });
    }
};

// Async wrapper to catch errors in async functions
export const catchAsync = (fn) => {
    return (req, res, next) => {
        fn(req, res, next).catch(next);
    };
};

// Validation error handler for express-validator
export const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const error = new AppError('Validation Error', 400);
        error.details = errors.array();
        return next(error);
    }
    next();
};