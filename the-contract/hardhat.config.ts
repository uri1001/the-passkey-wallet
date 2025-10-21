import hardhatToolboxViemPlugin from '@nomicfoundation/hardhat-toolbox-viem'
import { type HardhatUserConfig } from 'hardhat/config'

// import './services/tasks/account'
// import './services/tasks/network'
// import './services/tasks/query'
// import './services/tasks/system.js'

import { accounts, apiKeys } from './services/config.js'

/**
 * Dynamic Fork Configuration
 *
 * Detects environment variables to enable forking of testnets:
 * - FORK_BASE_SEPOLIA=true: Fork Base Sepolia (has P256Verifier fallback at 0xc2b7...)
 * - FORK_POLYGON_AMOY=true: Fork Polygon Amoy (has RIP-7212 precompile at 0x0100)
 * - Neither set: No forking (default - fastest for local tests)
 *
 * Usage:
 *   npm test                        # Local tests (no fork)
 *   npm run test:base               # Fork Base Sepolia
 *   npm run test:amoy               # Fork Polygon Amoy
 *
 * Note: In Hardhat V3, we must return undefined (not enabled:false) to disable forking
 */
const getForkConfig = () => {
    if (process.env.FORK_BASE_SEPOLIA === 'true') {
        return {
            url: 'https://sepolia.base.org',
        }
    }

    if (process.env.FORK_POLYGON_AMOY === 'true') {
        // Use custom RPC URL from environment variable, or fall back to Alchemy endpoint
        // Get your own API key at: https://www.alchemy.com/
        const rpcUrl =
            process.env.POLYGON_AMOY_RPC_URL ||
            'https://polygon-amoy.g.alchemy.com/v2/GFiZ2yqrWWhzAumJpAnvy'

        return {
            url: rpcUrl,
        }
    }

    // Default: no forking (return undefined to disable)
    return undefined
}

// Cache the fork configuration to avoid calling getForkConfig() multiple times
const forkConfig = getForkConfig()

const config: HardhatUserConfig = {
    plugins: [hardhatToolboxViemPlugin],
    test: {
        solidity: {
            fsPermissions: {
                readFile: [
                    'contracts/passkey/p256/test-vectors/vectors_wycheproof.jsonl',
                    'contracts/passkey/p256/test-vectors/vectors_scure_base64url.jsonl',
                ],
            },
        },
    },
    solidity: {
        compilers: [
            {
                version: '0.8.28',
                settings: {
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                },
            },
            {
                version: '0.8.21',
                settings: {
                    evmVersion: 'paris',
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                },
            },
        ],
        overrides: {
            'contracts/passkey/PasskeyFactory.sol': {
                version: '0.8.21',
                settings: {
                    evmVersion: 'paris',
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                    viaIR: true,
                },
            },
            'contracts/passkey/PasskeyWallet.sol': {
                version: '0.8.21',
                settings: {
                    evmVersion: 'paris',
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                    viaIR: true,
                },
            },
            'contracts/passkey/p256/P256Verifier.sol': {
                version: '0.8.21',
                settings: {
                    evmVersion: 'paris',
                    optimizer: {
                        enabled: true,
                        runs: 999999,
                    },
                    viaIR: true,
                },
            },
            'contracts/passkey/p256/P256Verifier.t.sol': {
                version: '0.8.21',
                settings: {
                    evmVersion: 'paris',
                    optimizer: {
                        enabled: true,
                        runs: 999999,
                    },
                    viaIR: true,
                },
            },
            'contracts/passkey/p256/P256.t.sol': {
                version: '0.8.21',
                settings: {
                    evmVersion: 'paris',
                    optimizer: {
                        enabled: true,
                        runs: 999999,
                    },
                    viaIR: true,
                },
            },
            'contracts/passkey/p256/WebAuthn.t.sol': {
                version: '0.8.21',
                settings: {
                    evmVersion: 'paris',
                    optimizer: {
                        enabled: true,
                        runs: 999999,
                    },
                    viaIR: true,
                },
            },
            'contracts/passkey/p256/utils/Base64URL.t.sol': {
                version: '0.8.21',
                settings: {
                    evmVersion: 'paris',
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                },
            },
        },
    },
    networks: {
        hardhat: {
            type: 'edr-simulated',
            chainType: 'l1',
            ...(forkConfig && { forking: forkConfig }),
        },
        arbitrumSepolia: {
            type: 'http',
            chainType: 'generic',
            url: 'https://sepolia-rollup.arbitrum.io/rpc',
            chainId: 421614,
            accounts: accounts.testnet.map(a => a.key),
        },
        baseSepolia: {
            type: 'http',
            chainType: 'generic',
            url: 'https://sepolia.base.org',
            chainId: 84532,
            accounts: accounts.testnet.map(a => a.key),
        },
        bscTestnet: {
            type: 'http',
            chainType: 'l1',
            url: 'https://data-seed-prebsc-1-s1.binance.org:8545',
            chainId: 97,
            accounts: accounts.testnet.map(a => a.key),
        },
        cronosTestnet: {
            type: 'http',
            chainType: 'l1',
            url: 'https://evm-t3.cronos.org',
            chainId: 338,
            accounts: accounts.testnet.map(a => a.key),
        },
        lineaSepolia: {
            type: 'http',
            chainType: 'generic',
            url: 'https://rpc.sepolia.linea.build',
            chainId: 59141,
            accounts: accounts.testnet.map(a => a.key),
        },
        localhost: {
            type: 'http',
            chainType: 'l1',
            url: 'http://127.0.0.1:8545',
            chainId: 31337,
            accounts: accounts.localhost.map(a => a.key),
        },
        optimismSepolia: {
            type: 'http',
            chainType: 'op',
            url: 'https://sepolia.optimism.io',
            chainId: 11155420,
            accounts: accounts.testnet.map(a => a.key),
        },
        polygonAmoy: {
            type: 'http',
            chainType: 'l1',
            url: 'https://polygon-amoy.g.alchemy.com/v2/GFiZ2yqrWWhzAumJpAnvy',
            chainId: 80002,
            accounts: accounts.testnet.map(a => a.key),
        },
        sepolia: {
            type: 'http',
            chainType: 'l1',
            url: 'https://ethereum-sepolia-rpc.publicnode.com',
            chainId: 11155111,
            accounts: accounts.testnet.map(a => a.key),
        },
    },
    ...(apiKeys.etherscan && {
        verify: {
            etherscan: {
                apiKey: apiKeys.etherscan,
            },
        },
    }),
    chainDescriptors: {
        421614: {
            name: 'Arbitrum Sepolia',
            blockExplorers: {
                etherscan: {
                    name: 'Arbiscan',
                    url: 'https://sepolia.arbiscan.io',
                    apiUrl: 'https://api-sepolia.arbiscan.io/api',
                },
            },
        },
        84532: {
            name: 'Base Sepolia',
            blockExplorers: {
                etherscan: {
                    name: 'Basescan',
                    url: 'https://sepolia.basescan.org',
                    apiUrl: 'https://api-sepolia.basescan.org/api',
                },
            },
        },
        97: {
            name: 'BSC Testnet',
            blockExplorers: {
                etherscan: {
                    name: 'BscScan',
                    url: 'https://testnet.bscscan.com',
                    apiUrl: 'https://api-testnet.bscscan.com/api',
                },
            },
        },
        338: {
            name: 'Cronos Testnet',
            blockExplorers: {
                etherscan: {
                    name: 'Cronoscan',
                    url: 'https://testnet.cronoscan.com',
                    apiUrl: 'https://api-testnet.cronoscan.com/api',
                },
            },
        },
        59141: {
            name: 'Linea Sepolia',
            blockExplorers: {
                etherscan: {
                    name: 'Lineascan',
                    url: 'https://sepolia.lineascan.build',
                    apiUrl: 'https://api-sepolia.lineascan.build/api',
                },
            },
        },
        11155420: {
            name: 'Optimism Sepolia',
            blockExplorers: {
                etherscan: {
                    name: 'Optimistic Etherscan',
                    url: 'https://sepolia-optimistic.etherscan.io',
                    apiUrl: 'https://api-sepolia-optimistic.etherscan.io/api',
                },
            },
        },
        80002: {
            name: 'Polygon Amoy',
            blockExplorers: {
                etherscan: {
                    name: 'Polygonscan',
                    url: 'https://amoy.polygonscan.com',
                    apiUrl: 'https://api-amoy.polygonscan.com/api',
                },
            },
        },
        11155111: {
            name: 'Sepolia',
            blockExplorers: {
                etherscan: {
                    name: 'Etherscan',
                    url: 'https://sepolia.etherscan.io',
                    apiUrl: 'https://api-sepolia.etherscan.io/api',
                },
            },
        },
    },
    paths: {
        sources: './contracts',
        tests: './tests',
        cache: './cache',
        artifacts: './artifacts',
    },
}

export default config
