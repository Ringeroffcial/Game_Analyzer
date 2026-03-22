import React, { useState, useContext } from 'react';
import signupImage from "../../src/assets/Login_image.jpg"; // reuse image
import "./Signup.css";
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../Context/AuthContext'

const Signup = () => {
  const navigate = useNavigate();
  const { signup } = useContext(AuthContext); // get signup method from context

  // Input state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!role) {
      setError("Please select a role");
      return;
    }

    setLoading(true);

    const result = await signup(name, email, password, role.toLowerCase());

    setLoading(false);

    if (result.success) {
      navigate("/Login"); // redirect after successful signup
    } else {
      setError(result.message || "Signup failed");
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">

        {/* Left Image */}
        <div className="login-image">
          <img src={signupImage} alt="Signup Illustration" className="image" />
        </div>

        {/* Right Form */}
        <div className="login-form">
          <h2>Create Account</h2>
          <p>Sign up to get started with your account</p>

          {error && <p style={{ color: "red" }}>{error}</p>} {/* show errors */}

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <select
              className='Choice'
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            >
              <option value="" disabled>Please select below</option>
              <option value="Fan">Fan</option>
              <option value="Admin">Admin</option>
            </select>

            <div className="options">
              <label>
                <input type="checkbox" required /> I agree to the Terms & Conditions
              </label>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? "Signing up..." : "Sign Up"}
            </button>
          </form>

          <p className="signup">
            Already have an account? <Link to="/login">Go To Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;