import React, { useState } from 'react'

import flag from 'cozy-flags'

import SSOAuth from './SSOAuth'

const App = () => {
  const embeddedAppRootUrl = flag('chat.embedded-app-url')
  const [authData, setAuthData] = useState(null)

  const handleAuthenticated = fetchedAuthData => {
    console.log(
      '[App] Authentication successful, homeserver:',
      fetchedAuthData.homeserver,
      'useFreshLogin:',
      fetchedAuthData.useFreshLogin
    )
    setAuthData(fetchedAuthData)
  }

  // Build iframe URL based on authentication type
  // - Fresh login (useFreshLogin=true): Use auth.html with loginToken
  // - Returning user (useFreshLogin=false): Load chat directly (it has its own session)
  const getIframeUrl = () => {
    if (!embeddedAppRootUrl || !authData) {
      return null
    }

    try {
      const baseUrl = new URL(embeddedAppRootUrl)

      if (authData.useFreshLogin && authData.loginToken) {
        // Fresh login - use auth.html with loginToken
        // Format: https://chat.example.com/web/auth.html?homeserver=...&loginToken=...
        const authUrl = new URL('/web/auth.html', baseUrl.origin)
        authUrl.searchParams.set('homeserver', authData.homeserver)
        authUrl.searchParams.set('loginToken', authData.loginToken)

        console.log('[App] Fresh login - using auth.html:', authUrl.toString())
        return authUrl.toString()
      } else {
        // Returning user - load chat directly (assumes chat client has its own session)
        // Format: https://chat.example.com/web/ (or the configured embeddedAppRootUrl)
        console.log(
          '[App] Returning user - loading chat directly:',
          embeddedAppRootUrl
        )
        return embeddedAppRootUrl
      }
    } catch (err) {
      console.error('[App] Error building iframe URL:', err)
      return null
    }
  }

  const iframeUrl = getIframeUrl()

  // Wrap the iframe with SSO authentication
  // SSOAuth handles the redirect flow and determines auth type
  return (
    <>
      <SSOAuth onAuthenticated={handleAuthenticated} />
      <iframe
        id="embeddedApp"
        src={iframeUrl}
        allow="clipboard-read; clipboard-write"
      ></iframe>
    </>
  )
}

export default App
