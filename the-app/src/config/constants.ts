// Shared constants used across client and server contexts
// These values are safe to expose publicly

/**
 * deployer wallet address (public, safe to expose)
 * this is where test funds are returned to via the "Return Funds" button
 *
 * NOTE: This address is public information on the blockchain anyway
 */
export const DEPLOYER_ADDRESS = '0xD05F17414236007a223c5D32AAEAAe3E38306369' as `0x${string}`
