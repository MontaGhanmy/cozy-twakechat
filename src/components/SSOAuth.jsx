import React, { useState, useEffect } from "react";
import flag from "cozy-flags";

const API_BASE = flag('chat.api-base')

/**
 * SSO Authentication component that handles top-level redirect flow
 * Always assumes user is not authenticated and redirects to SSO login
 */
const SSOAuth = ({ onAuthenticated, children }) => {
  const [, setHomeserver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check for error parameters in URL
    const urlParams = new URLSearchParams(window.location.search);
    const urlError = urlParams.get("error");
    const errorDescription = urlParams.get("error_description");
    const authSuccess = urlParams.get("auth") === "success";

    if (urlError) {
      console.error("[SSOAuth] Error in URL:", urlError, errorDescription);
      setError({
        error: urlError,
        description: errorDescription,
      });
      setLoading(false);
      return;
    }

    // If we have auth=success parameter, we're returning from successful callback
    // Fetch homeserver and show iframe
    if (authSuccess) {
      console.log(
        "[SSOAuth] Returning from successful authentication callback",
      );
      fetchHomeserverForIframe();
    } else {
      // Initial load or no auth success - always redirect to login
      console.log("[SSOAuth] Initial load, redirecting to SSO login...");
      fetchHomeserverAndRedirect();
    }
  }, []);

  const fetchHomeserverForIframe = async () => {
    try {
      const homeserverResponse = await fetch(`${API_BASE}/api/homeserver`, {
        credentials: "include",
      });

      if (!homeserverResponse.ok) {
        throw new Error(
          `Failed to fetch homeserver: ${homeserverResponse.status}`,
        );
      }

      const homeserverData = await homeserverResponse.json();
      const fetchedHomeserver = homeserverData.homeserver;

      console.log("[SSOAuth] Homeserver fetched:", fetchedHomeserver);
      setHomeserver(fetchedHomeserver);
      setIsAuthenticated(true);
      setLoading(false);

      // Notify parent component
      if (onAuthenticated) {
        onAuthenticated(fetchedHomeserver);
      }

      // Clean up URL by removing auth parameter
      const url = new URL(window.location.href);
      url.searchParams.delete("auth");
      window.history.replaceState({}, "", url.toString());
    } catch (err) {
      console.error("[SSOAuth] Error fetching homeserver:", err);
      setError({
        error: "homeserver_fetch_error",
        description: err.message,
      });
      setLoading(false);
    }
  };

  const fetchHomeserverAndRedirect = async () => {
    try {
      // First, get homeserver from API
      const homeserverResponse = await fetch(`${API_BASE}/api/homeserver`, {
        credentials: "include",
      });

      if (!homeserverResponse.ok) {
        throw new Error(
          `Failed to fetch homeserver: ${homeserverResponse.status}`,
        );
      }

      const homeserverData = await homeserverResponse.json();
      const fetchedHomeserver = homeserverData.homeserver;

      console.log("[SSOAuth] Homeserver fetched:", fetchedHomeserver);
      setHomeserver(fetchedHomeserver);

      // Get login URL and redirect
      const loginUrlResponse = await fetch(`${API_BASE}/api/auth/login-url`, {
        credentials: "include",
      });

      if (!loginUrlResponse.ok) {
        throw new Error(`Failed to get login URL: ${loginUrlResponse.status}`);
      }

      const loginData = await loginUrlResponse.json();
      const loginUrl = loginData.loginUrl;

      console.log("[SSOAuth] Redirecting to SSO login:", loginUrl);

      // Top-level redirect to Matrix SSO
      window.location.href = loginUrl;
    } catch (err) {
      console.error("[SSOAuth] Error:", err);
      setError({
        error: "initialization_error",
        description: err.message,
      });
      setLoading(false);
    }
  };

  // Show loading state
  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          flexDirection: "column",
        }}
      >
        <p>Initializing authentication...</p>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div
        style={{
          padding: "20px",
          maxWidth: "600px",
          margin: "0 auto",
        }}
      >
        <h2>Authentication Error</h2>
        <p>
          <strong>Error:</strong> {error.error}
        </p>
        {error.description && <p>{error.description}</p>}
        <button
          onClick={() => (window.location.href = "/")}
          style={{
            marginTop: "15px",
            padding: "10px 20px",
            background: "#2196f3",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  // If authenticated, render children (the iframe)
  if (isAuthenticated) {
    console.log("THE USER HAS BEEN AUTHENTICATED, showing iframe.");
    return children;
  }

  return null;
};

export default SSOAuth;
