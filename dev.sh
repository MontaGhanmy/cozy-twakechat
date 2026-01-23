#!/bin/bash

# CSP Allowlist Configuration
# Add domains you want to whitelist in the Content Security Policy
export COZY_CSP_ALLOWLIST_CONNECT="https://sso-proxy.example.com"
export COZY_CSP_ALLOWLIST_FRAME="https://sso-proxy.example.com"
export COZY_CSP_ALLOWLIST_SCRIPT="https://sso-proxy.example.com"
# Uncomment and add more as needed:
# export COZY_CSP_ALLOWLIST_IMG="https://sso-proxy.example.com"
# export COZY_CSP_ALLOWLIST_FORM="https://sso-proxy.example.com"

# Docker Configuration
DOCKER_IMAGE="cozy/cozy-app-dev"
CONTAINER_NAME="cozydev"
APP_PATH="$HOME/Desktop/synapse-proxy/chat-proxy/cozy-twakechat/build"

# Ports
HOST_PORT_APP=8080
HOST_PORT_MAIL=8025
CONTAINER_PORT_APP=8080
CONTAINER_PORT_MAIL=8025

# Run the container
docker run --rm -it \
    -p "${HOST_PORT_APP}:${CONTAINER_PORT_APP}" \
    -p "${HOST_PORT_MAIL}:${CONTAINER_PORT_MAIL}" \
    --name "${CONTAINER_NAME}" \
    -v "${APP_PATH}:/data/cozy-app" \
    -e COZY_CSP_ALLOWLIST_CONNECT \
    -e COZY_CSP_ALLOWLIST_FRAME \
    -e COZY_CSP_ALLOWLIST_SCRIPT \
    -e COZY_DISABLE_CSP=true \
    "${DOCKER_IMAGE}"