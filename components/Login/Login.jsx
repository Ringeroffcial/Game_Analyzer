import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../Context/AuthContext';
import loginImage from "../../src/assets/Login_image.jpg";
import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext); // ✅ use AuthContext here

  // Local state for inputs
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Call login from AuthContext
    const result = await login(email, password);

    setLoading(false);

    if (result.success) {
      navigate("/dashboard"); // redirect to dashboard if login succeeds
    } else {
      setError(result.message || "Login failed");
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        {/* Left Image */}
        <div className="login-image">
          <img src={loginImage} alt="Login Illustration" className="image" />
        </div>

        {/* Right Form */}
        <div className="login-form">
          <h2>Welcome Back!</h2>
          <p>Login to your account to continue</p>

          {error && <p style={{ color: "red" }}>{error}</p>} {/* show errors */}

          <form onSubmit={handleSubmit}>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="options">
              <label>
                <input type="checkbox" /> Remember me
              </label>
              <a href="#">Forgot password?</a>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="signup">
            Don't have an account? <Link to="/signup">Sign Up</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;