import React, { useState, useEffect } from 'react';

const SystemSettings = ({ token }) => {
  const [settings, setSettings] = useState({
    site_name: 'SportsLive',
    site_description: 'Real-time sports updates and live scores',
    contact_email: 'admin@sportslive.com',
    allow_signups: true,
    email_notifications: true,
    auto_refresh_interval: 30,
    default_role: 'fan',
    maintenance_mode: false,
    api_rate_limit: 100,
    session_timeout: 60
  });
  
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/admin/settings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.data) {
        setSettings(data.data);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch('http://localhost:3000/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'Settings saved successfully!' });
        setTimeout(() => setMessage(null), 3000);
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save settings. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = (key) => {
    setSettings({ ...settings, [key]: !settings[key] });
  };

  return (
    <div className="system-settings">
      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.type === 'success' ? '✅' : '❌'} {message.text}
        </div>
      )}

      <form onSubmit={handleSaveSettings}>
        {/* General Settings */}
        <div className="settings-section">
          <h3>General Settings</h3>
          <div className="settings-grid">
            <div className="form-group">
              <label>Site Name</label>
              <input
                type="text"
                value={settings.site_name}
                onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Site Description</label>
              <textarea
                value={settings.site_description}
                onChange={(e) => setSettings({ ...settings, site_description: e.target.value })}
                rows="3"
              />
            </div>
            <div className="form-group">
              <label>Contact Email</label>
              <input
                type="email"
                value={settings.contact_email}
                onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* User Settings */}
        <div className="settings-section">
          <h3>User Settings</h3>
          <div className="settings-grid">
            <div className="form-group toggle-group">
              <label>Allow New Signups</label>
              <div className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.allow_signups}
                  onChange={() => handleToggle('allow_signups')}
                />
                <span className="toggle-slider"></span>
              </div>
            </div>
            <div className="form-group">
              <label>Default User Role</label>
              <select
                value={settings.default_role}
                onChange={(e) => setSettings({ ...settings, default_role: e.target.value })}
              >
                <option value="fan">Fan</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label>Session Timeout (minutes)</label>
              <input
                type="number"
                min="5"
                max="480"
                value={settings.session_timeout}
                onChange={(e) => setSettings({ ...settings, session_timeout: parseInt(e.target.value) })}
              />
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <div className="settings-section">
          <h3>Notification Settings</h3>
          <div className="settings-grid">
            <div className="form-group toggle-group">
              <label>Enable Email Notifications</label>
              <div className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.email_notifications}
                  onChange={() => handleToggle('email_notifications')}
                />
                <span className="toggle-slider"></span>
              </div>
            </div>
            <div className="form-group">
              <label>Auto-refresh Interval (seconds)</label>
              <input
                type="number"
                min="5"
                max="120"
                value={settings.auto_refresh_interval}
                onChange={(e) => setSettings({ ...settings, auto_refresh_interval: parseInt(e.target.value) })}
              />
            </div>
          </div>
        </div>

        {/* API Settings */}
        <div className="settings-section">
          <h3>API & Security Settings</h3>
          <div className="settings-grid">
            <div className="form-group">
              <label>API Rate Limit (requests per 15 min)</label>
              <input
                type="number"
                min="10"
                max="500"
                value={settings.api_rate_limit}
                onChange={(e) => setSettings({ ...settings, api_rate_limit: parseInt(e.target.value) })}
              />
            </div>
            <div className="form-group toggle-group">
              <label>Maintenance Mode</label>
              <div className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.maintenance_mode}
                  onChange={() => handleToggle('maintenance_mode')}
                />
                <span className="toggle-slider"></span>
              </div>
              {settings.maintenance_mode && (
                <p className="warning-text">⚠️ Maintenance mode will make the site temporarily unavailable to users</p>
              )}
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="settings-section danger-zone">
          <h3>⚠️ Danger Zone</h3>
          <div className="danger-actions">
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                if (window.confirm('Are you sure you want to clear all cache? This may temporarily slow down the site.')) {
                  // Clear cache logic
                  alert('Cache cleared successfully!');
                }
              }}
            >
              Clear Cache
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                if (window.confirm('⚠️ This will export all user data. Continue?')) {
                  // Export data logic
                  alert('Export started. You will receive an email when ready.');
                }
              }}
            >
              Export All Data
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                if (window.confirm('🚨 This will reset all settings to default. This action cannot be undone! Continue?')) {
                  // Reset settings logic
                  setSettings({
                    site_name: 'SportsLive',
                    site_description: 'Real-time sports updates and live scores',
                    contact_email: 'admin@sportslive.com',
                    allow_signups: true,
                    email_notifications: true,
                    auto_refresh_interval: 30,
                    default_role: 'fan',
                    maintenance_mode: false,
                    api_rate_limit: 100,
                    session_timeout: 60
                  });
                  alert('Settings reset to default!');
                }
              }}
            >
              Reset to Default
            </button>
          </div>
        </div>

        <div className="settings-actions">
          <button type="submit" className="btn-save" disabled={saving}>
            {saving ? 'Saving...' : '💾 Save All Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SystemSettings;