import React, { useState } from "react";

import { useExternalBridge } from "cozy-external-bridge/container";
import flag from 'cozy-flags'

import SSOAuth from "./SSOAuth";

const App = () => {
  const embeddedAppRootUrl = flag('chat.chat-url')
  const [, setHomeserver] = useState(null);

  const { isReady, urlToLoad } = useExternalBridge(embeddedAppRootUrl);

  const handleAuthenticated = (fetchedHomeserver) => {
    console.log(
      "[App] Authentication successful, homeserver:",
      fetchedHomeserver,
    );
    setHomeserver(fetchedHomeserver);
  };

  // Wrap the iframe with SSO authentication
  // SSOAuth handles the redirect flow and only renders children when authenticated
  return (
    <>
      <SSOAuth onAuthenticated={handleAuthenticated}></SSOAuth>
      <iframe
        id="embeddedApp"
        src={isReady ? urlToLoad : null}
        allow="clipboard-read; clipboard-write"
      ></iframe>
    </>
  );
};

export default App;
