import pool from '../lib/databaseConnection.js';
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import crypto from 'crypto'; // ADD THIS - missing import
import nodemailer from 'nodemailer'; // ADD THIS - missing import

dotenv.config();

// Validator function
const validateEmail = (email) => {
    if (!email?.length) {
        return { isValid: false, message: "Email is required" };
    } 
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return {
        isValid: emailRegex.test(email),
        message: emailRegex.test(email) ? "Email is valid" : "Invalid email format"
    };
} 

const PasswordCheck = (password) => {
    if (!password) {
        return { isValid: false, message: "Password is required" };
    }
    
    if (password.length < 8) {
        return { isValid: false, message: "Password must be at least 8 characters long" };
    }
    
    if (!/[A-Z]/.test(password)) {
        return { isValid: false, message: "Password must contain at least one uppercase letter" };
    }

    if (!/[a-z]/.test(password)) {
        return { isValid: false, message: "Password must contain at least one lowercase letter" };
    }
    
    if (!/[0-9]/.test(password)) {
        return { isValid: false, message: "Password must contain at least one number" };
    }
    
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        return { isValid: false, message: "Password must contain at least one special character" };
    }
    
    return { isValid: true, message: "Password is valid" };
};

const HashPassword = async (plainPassword) => {
    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(plainPassword, salt);
        return hashedPassword;
    } catch (error) {
        throw new Error('Error hashing password');
    }
};

// 1. Get all users
export const getAllUsers = async (req, res) => {
    try {
        const result = await pool.query("SELECT userid, username, email, role, created_at FROM users");
        return res.status(200).json({
            message: "Data Fetched Successfully",
            data: result.rows 
        });  
    }
    catch (err) {
        console.error(`Error fetching users: ${err.message}`);
        return res.status(500).json({
            error: "There are problems with the server"
        });
    }
}

// Get Users by Id
export const GetUserById = async (req, res) => {
    try {
        const userID = req.params.id;
        const result = await pool.query("SELECT userid, username, email, role, created_at FROM users WHERE userid = $1", [userID]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "User was not found"
            });
        }

        res.status(200).json({
            message: "Data fetch by Id was found successfully",
            data: result.rows[0]
        });
    }
    catch(err) {
        console.log(err.message);
        res.status(500).json({
            error: "Internal Server Error"
        });
    }
}

// Create User
export const CreateUser = async (req, res) => {
    try {
        const { username, email, password, role } = req.body;

        // 1. Validate inputs
        if (!username?.trim() || !email?.trim() || !password?.trim()) {
            return res.status(400).json({ error: "Missing input fields" });
        }

        const emailValidation = validateEmail(email);
        if (!emailValidation.isValid) {
            return res.status(400).json({ error: emailValidation.message });
        }

        const passwordValidation = PasswordCheck(password);
        if (!passwordValidation.isValid) {
            return res.status(400).json({ error: passwordValidation.message });
        }

        // Set default role if not provided
        const userRole = role ? role.toLowerCase() : "fan";
        const allowedRoles = ["fan", "admin"];
        if (!allowedRoles.includes(userRole)) {
            return res.status(400).json({ error: "Invalid role. Allowed roles are fan and admin" });
        }

        // 2. Check if user exists
        const existingUser = await pool.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase()]);
        if (existingUser.rows.length > 0) {
            return res.status(409).json({ error: "User with that email already exists" });
        }

        // 3. Hash password
        const hashedPassword = await HashPassword(password);

        // 4. Insert user into database
        const result = await pool.query(
            `INSERT INTO users (username, email, password, role)
             VALUES ($1, $2, $3, $4)
             RETURNING userid, username, email, role`,
            [username, email.toLowerCase(), hashedPassword, userRole]
        );

        const newUser = result.rows[0];

        // 5. Create JWT token
        const token = jwt.sign(
            { userId: newUser.userid, role: newUser.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(201).json({
            message: "User Created Successfully",
            token,
            user: newUser
        });

    } catch (err) {
        if (err.code === "23505") {
            return res.status(409).json({ error: "Email already exists" });
        }
        console.error("Create user error:", err);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

// FIXED: Update User Function - was using wrong column names
export const updateUserPart = async (req, res) => {
    try {
        const userID = req.params.id;
        const { username, email, password } = req.body; // Changed from 'name' to 'username'
        
        // First check if user exists - using userid, not id
        const userCheck = await pool.query(
            "SELECT userid FROM users WHERE userid = $1", 
            [userID]
        );
        
        if (userCheck.rows.length === 0) {
            return res.status(404).json({
                error: "User not found",
                code: "NOT_FOUND"
            });
        }
        
        // Build dynamic update query based on provided fields
        const updates = [];
        const values = [];
        let paramCounter = 1;

        if (username !== undefined) {
            updates.push(`username = $${paramCounter++}`);
            values.push(username);
        }
        if (email !== undefined) {
            updates.push(`email = $${paramCounter++}`);
            values.push(email);
        }
        if (password !== undefined) {
            const hashedPassword = await bcrypt.hash(password, 10);
            updates.push(`password = $${paramCounter++}`);
            values.push(hashedPassword);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                error: "No fields provided to update",
                code: "NO_FIELDS"
            });
        }

        // Add the userID as the last parameter
        values.push(userID);
        
        // Construct and execute the update query - using userid, not id
        const query = `
            UPDATE users 
            SET ${updates.join(', ')} 
            WHERE userid = $${paramCounter}
            RETURNING userid, username, email, role
        `;
        
        const result = await pool.query(query, values);
        
        return res.status(200).json({
            message: "User updated successfully",
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Update error:", err.message);
        
        if (err.code === '23505') {
            return res.status(409).json({
                error: "Email already exists",
                code: "DUPLICATE_EMAIL"
            });
        }
        
        return res.status(500).json({
            error: "Internal Server Error - when trying to update",
            code: "SERVER_ERROR"
        });
    }
};

// FIXED: Delete User - using userid, not id
export const DeleteUser = async (req, res) => {
    try {
        const userID = req.params.id;
        
        const result = await pool.query("DELETE FROM users WHERE userid = $1", [userID]);
        
        if (result.rowCount === 0) {
            return res.status(404).json({
                error: "User not found"
            });
        }
        return res.status(200).json({
            message: `Successfully deleted user with ID: ${userID}`
        });
    } catch (err) {
        console.log("Delete error: " + err.message);
        res.status(500).json({
            error: "Internal server Error when trying to delete - try again later"
        });
    }
};

// Login User
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: "Email and password are required" });
        }

        // 1. Check if user exists
        const result = await pool.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase()]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const user = result.rows[0];

        // 2. Compare password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        // 3. Create JWT token
        const token = jwt.sign(
            { userId: user.userid, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // 4. Return user info + token
        return res.status(200).json({
            message: "Login successful",
            token,
            user: { 
                userid: user.userid, 
                username: user.username, 
                email: user.email, 
                role: user.role 
            }
        });
    } catch (err) {
        console.error("Login error:", err);
        return res.status(500).json({ error: "Internal server error" });
    }
};

// Generate reset token
const generateResetToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

// Send email helper function
const sendResetEmail = async (email, resetToken, username) => {
    try {
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
        
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: process.env.SMTP_PORT || 587,
            secure: false,
            auth: {
                user: process.env.SMTP_EMAIL,
                pass: process.env.SMTP_PASSWORD
            }
        });

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Password Reset Request</title>
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        background-color: #f4f4f4;
                        margin: 0;
                        padding: 0;
                    }
                    .container {
                        max-width: 600px;
                        margin: 40px auto;
                        padding: 20px;
                        background-color: #ffffff;
                        border-radius: 10px;
                        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                    }
                    .header {
                        text-align: center;
                        padding: 20px 0;
                        border-bottom: 2px solid #3b82f6;
                    }
                    .header h1 {
                        color: #3b82f6;
                        margin: 0;
                        font-size: 28px;
                    }
                    .content {
                        padding: 30px 20px;
                    }
                    .greeting {
                        font-size: 18px;
                        margin-bottom: 20px;
                    }
                    .message {
                        margin-bottom: 30px;
                        color: #666;
                    }
                    .button {
                        display: inline-block;
                        padding: 12px 30px;
                        background-color: #3b82f6;
                        color: white !important;
                        text-decoration: none;
                        border-radius: 5px;
                        font-weight: bold;
                        margin: 20px 0;
                        text-align: center;
                    }
                    .link {
                        margin: 20px 0;
                        padding: 10px;
                        background-color: #f8f9fa;
                        border-radius: 5px;
                        word-break: break-all;
                        font-size: 12px;
                        color: #666;
                    }
                    .footer {
                        text-align: center;
                        padding: 20px;
                        border-top: 1px solid #eee;
                        font-size: 12px;
                        color: #999;
                    }
                    .warning {
                        color: #ef4444;
                        font-size: 12px;
                        margin-top: 20px;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🏆 SportsLive</h1>
                    </div>
                    <div class="content">
                        <div class="greeting">
                            Hello ${username || 'User'},
                        </div>
                        <div class="message">
                            We received a request to reset your password for your SportsLive account. 
                            Click the button below to create a new password:
                        </div>
                        <div style="text-align: center;">
                            <a href="${resetUrl}" class="button">Reset Password</a>
                        </div>
                        <div class="link">
                            Or copy and paste this link into your browser:<br>
                            ${resetUrl}
                        </div>
                        <div class="warning">
                            ⚠️ This link will expire in 1 hour for security reasons.
                        </div>
                        <div class="message" style="margin-top: 30px;">
                            If you didn't request this password reset, please ignore this email.
                        </div>
                    </div>
                    <div class="footer">
                        &copy; ${new Date().getFullYear()} SportsLive. All rights reserved.
                    </div>
                </div>
            </body>
            </html>
        `;

        await transporter.sendMail({
            from: `"SportsLive" <${process.env.SMTP_EMAIL}>`,
            to: email,
            subject: 'Password Reset Request - SportsLive',
            html: htmlContent
        });

        return true;
    } catch (error) {
        console.error('Email sending error:', error);
        throw new Error('Failed to send reset email');
    }
};

// Forgot Password Function
export const ForgotPassword = async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { email } = req.body;

        if (!email || !email.trim()) {
            return res.status(400).json({
                success: false,
                error: "Email is required"
            });
        }

        const emailValidation = validateEmail(email);
        if (!emailValidation.isValid) {
            return res.status(400).json({
                success: false,
                error: emailValidation.message
            });
        }

        const userResult = await client.query(
            "SELECT userid, username, email FROM users WHERE email = $1",
            [email.toLowerCase()]
        );

        if (userResult.rows.length === 0) {
            return res.status(200).json({
                success: true,
                message: "If your email is registered, you will receive a password reset link"
            });
        }

        const user = userResult.rows[0];
        const resetToken = generateResetToken();
        const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
        const expiresAt = new Date(Date.now() + 3600000);

        await client.query('BEGIN');

        await client.query(
            "DELETE FROM password_resets WHERE userid = $1",
            [user.userid]
        );

        await client.query(
            `INSERT INTO password_resets (userid, token, expires_at, created_at)
             VALUES ($1, $2, $3, CURRENT_TIMESTAMP)`,
            [user.userid, hashedToken, expiresAt]
        );

        await client.query('COMMIT');

        await sendResetEmail(user.email, resetToken, user.username);

        return res.status(200).json({
            success: true,
            message: "Password reset email sent successfully"
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error("Forgot password error:", error);
        return res.status(500).json({
            success: false,
            error: "Internal server error. Please try again later."
        });
    } finally {
        client.release();
    }
};

// Reset Password Function
export const ResetPassword = async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { token } = req.params;
        const { password, confirmPassword } = req.body;

        if (!password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                error: "Password and confirm password are required"
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                error: "Passwords do not match"
            });
        }

        const passwordValidation = PasswordCheck(password);
        if (!passwordValidation.isValid) {
            return res.status(400).json({
                success: false,
                error: passwordValidation.message
            });
        }

        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        const resetResult = await client.query(
            `SELECT userid, expires_at 
             FROM password_resets 
             WHERE token = $1 AND expires_at > CURRENT_TIMESTAMP`,
            [hashedToken]
        );

        if (resetResult.rows.length === 0) {
            return res.status(400).json({
                success: false,
                error: "Invalid or expired reset token"
            });
        }

        const { userid } = resetResult.rows[0];
        const hashedPassword = await HashPassword(password);

        await client.query('BEGIN');

        await client.query(
            "UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE userid = $2",
            [hashedPassword, userid]
        );

        await client.query(
            "DELETE FROM password_resets WHERE userid = $1",
            [userid]
        );

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: "Password has been reset successfully. You can now login with your new password."
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error("Reset password error:", error);
        return res.status(500).json({
            success: false,
            error: "Internal server error. Please try again later."
        });
    } finally {
        client.release();
    }
};