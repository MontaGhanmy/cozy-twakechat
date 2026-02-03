import React, { useState, useEffect } from 'react'

import flag from 'cozy-flags'

/**
 * SSO Authentication component with hybrid auth support
 * 
 * Hybrid flow:
 * 1. If loginToken in URL → fresh login, use auth.html with token
 * 2. Else check /api/auth/status:
 *    - If authenticated (session exists) → load chat directly (skip SSO)
 *    - If not authenticated → redirect to SSO login
 * 
 * This allows:
 * - Fast subsequent visits when session cookies work (non-incognito)
 * - Full SSO flow when cookies are blocked (incognito)
 */
const SSOAuth = ({ onAuthenticated }) => {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Get API_BASE inside component to ensure flags are loaded
  const getApiBase = () => flag('chat.api-base')

  useEffect(() => {
    // Check for error parameters in URL
    const urlParams = new URLSearchParams(window.location.search)
    const urlError = urlParams.get('error')
    const errorDescription = urlParams.get('error_description')
    const loginToken = urlParams.get('loginToken')
    const homeserver = urlParams.get('homeserver')

    if (urlError) {
      console.error('[SSOAuth] Error in URL:', urlError, errorDescription)
      setError({
        error: urlError,
        description: errorDescription
      })
      setLoading(false)
      return
    }

    // If we have loginToken and homeserver, we're returning from SSO callback
    // This is a fresh login - pass token to iframe's auth.html
    if (loginToken && homeserver) {
      console.log('[SSOAuth] Received loginToken from callback (fresh login)')
      handleFreshLogin(loginToken, homeserver)
    } else {
      // No loginToken - check if user has an existing session (hybrid auth)
      console.log('[SSOAuth] No loginToken, checking existing session...')
      waitForFlagsAndProceed()
    }
  }, [])

  // Wait for flags to be loaded before making API calls
  const waitForFlagsAndProceed = () => {
    const apiBase = getApiBase()
    
    if (apiBase) {
      console.log('[SSOAuth] API_BASE ready:', apiBase)
      checkSessionAndDecide()
    } else {
      console.log('[SSOAuth] Waiting for flags to load...')
      // Retry after a short delay
      setTimeout(waitForFlagsAndProceed, 100)
    }
  }

  const handleFreshLogin = (loginToken, homeserver) => {
    console.log('[SSOAuth] Fresh login with loginToken, homeserver:', homeserver)
    setLoading(false)

    // Clean up URL by removing loginToken and homeserver parameters
    const url = new URL(window.location.href)
    url.searchParams.delete('loginToken')
    url.searchParams.delete('homeserver')
    window.history.replaceState({}, '', url.toString())

    // Notify parent component - fresh login needs auth.html
    if (onAuthenticated) {
      onAuthenticated({
        loginToken,
        homeserver,
        useFreshLogin: true // Tell App to use auth.html with loginToken
      })
    }
  }

  const checkSessionAndDecide = async () => {
    try {
      const apiBase = getApiBase()
      // Check if user has an existing session (works when cookies are available)
      const statusResponse = await fetch(`${apiBase}/api/auth/status`, {
        credentials: 'include'
      })

      if (!statusResponse.ok) {
        throw new Error(`Failed to check auth status: ${statusResponse.status}`)
      }

      const statusData = await statusResponse.json()
      console.log('[SSOAuth] Auth status:', statusData)

      if (statusData.authenticated && statusData.homeserver) {
        // User has valid session - load chat directly (skip SSO)
        console.log(
          '[SSOAuth] Valid session found, loading chat directly, homeserver:',
          statusData.homeserver
        )
        setLoading(false)

        if (onAuthenticated) {
          onAuthenticated({
            homeserver: statusData.homeserver,
            useFreshLogin: false // Tell App to load chat directly (no auth.html)
          })
        }
      } else {
        // No valid session - redirect to SSO login
        console.log('[SSOAuth] No valid session, redirecting to SSO login...')
        redirectToLogin()
      }
    } catch (err) {
      console.error('[SSOAuth] Error checking session:', err)
      // On error (e.g., cookies blocked), fall back to SSO login
      console.log('[SSOAuth] Falling back to SSO login...')
      redirectToLogin()
    }
  }

  const redirectToLogin = async () => {
    try {
      const apiBase = getApiBase()
      // Get login URL from API
      const loginUrlResponse = await fetch(`${apiBase}/api/auth/login-url`, {
        credentials: 'include'
      })

      if (!loginUrlResponse.ok) {
        throw new Error(`Failed to get login URL: ${loginUrlResponse.status}`)
      }

      const loginData = await loginUrlResponse.json()
      const loginUrl = loginData.loginUrl

      console.log('[SSOAuth] Redirecting to SSO login:', loginUrl)

      // Top-level redirect to Matrix SSO
      window.location.href = loginUrl
    } catch (err) {
      console.error('[SSOAuth] Error:', err)
      setError({
        error: 'initialization_error',
        description: err.message
      })
      setLoading(false)
    }
  }

  // Log loading state
  if (loading) {
    console.log('[SSOAuth] Loading...')
    return null
  }

  // Log error state
  if (error) {
    console.log('[SSOAuth] Error state:', error.error, error.description)
    return null
  }

  return null
}

export default SSOAuth
