/**
 * ERC721SoulboundProxyV0 Contract Tests - Hardhat V3 + Viem
 *
 * Test suite for upgradeable ERC721Soulbound using Transparent Proxy pattern:
 * - Soulbound tokens are non-transferable NFTs (unless you have TRANSFER_ROLE)
 * - Uses OpenZeppelin's upgradeable contracts
 * - Uses TransparentUpgradeableProxy for upgradeability
 * - Uses AccessControl for role-based permissions
 * - Implements initializer pattern instead of constructor
 *
 * Contract Extensions (Upgradeable):
 * - ERC721Upgradeable: Base NFT functionality
 * - ERC721EnumerableUpgradeable: Token enumeration support
 * - ERC721URIStorageUpgradeable: Token metadata URI storage
 * - ERC721PausableUpgradeable: Pausable minting/transfers
 * - AccessControlUpgradeable: Role-based access control
 * - Initializable: Prevents re-initialization
 *
 * Roles:
 * - DEFAULT_ADMIN_ROLE: Can grant/revoke all other roles
 * - MINT_ROLE: Can mint new tokens
 * - TRANSFER_ROLE: Can transfer tokens (overrides soulbound restriction)
 * - PAUSE_ROLE: Can pause/unpause the contract
 *
 * Hardhat V3 Features Demonstrated:
 * - Viem-based contract interactions (type-safe)
 * - Proxy pattern testing (implementation + proxy)
 * - Initializer testing (upgradeable contracts)
 * - Multiple account management with role-based testing
 * - AccessControl pattern testing
 * - Hardhat Ignition for deployment testing
 *
 * @see {@link https://docs.openzeppelin.com/contracts/5.x/upgradeable|OpenZeppelin Upgradeable}
 * @see {@link https://docs.openzeppelin.com/contracts/5.x/api/proxy#TransparentUpgradeableProxy|Transparent Proxy}
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getAddress, type Address } from 'viem'

import ERC721SoulboundProxyV0Module from '../../ignition/modules/tokens/ERC721SoulboundProxyV0.js'
import { connectWithFork } from '../utils/fork-helper.js'

describe('ERC721SoulboundProxyV0', () => {
    /**
     * Test fixture for deploying upgradeable ERC721SoulboundProxyV0.
     *
     * Setup:
     * 1. Deploys implementation contract
     * 2. Deploys TransparentUpgradeableProxy pointing to implementation
     * 3. Initializes proxy with roles
     * 4. Returns proxy contract instance (not implementation)
     *
     * Roles assigned:
     * - admin: DEFAULT_ADMIN_ROLE (can manage roles)
     * - pauser: PAUSE_ROLE (can pause/unpause)
     * - minter: MINT_ROLE (can mint tokens)
     * - transferrer: TRANSFER_ROLE (can transfer tokens)
     *
     * @returns Contract instance, connection, and all test accounts
     */
    const deployTokenFixture = async () => {
        // Hardhat V3: Explicit network connection
        const connection = await connectWithFork()

        // Get test accounts
        const [deployer, admin, pauser, minter, transferrer, user, otherUser] =
            await connection.viem.getWalletClients()

        // Deploy implementation contract
        const erc721Impl = await connection.viem.deployContract('ERC721SoulboundProxyV0', [], {
            client: {
                wallet: deployer,
            },
        })

        // Deploy transparent proxy pointing to implementation
        // admin is the proxy admin (can upgrade)
        // '0x' means no initialization data (we'll call initialize separately)
        const proxy = await connection.viem.deployContract(
            'TransparentUpgradeableProxy',
            [erc721Impl.address, admin.account.address, '0x'],
            {
                client: {
                    wallet: deployer,
                },
            },
        )

        // Get contract instance at proxy address
        // All interactions go through the proxy
        const erc721 = await connection.viem.getContractAt('ERC721SoulboundProxyV0', proxy.address, {
            client: { wallet: deployer },
        })

        // Initialize the proxy with roles
        // This can only be called once due to Initializable
        await erc721.write.initialize([
            'Token',
            'T',
            admin.account.address,
            pauser.account.address,
            minter.account.address,
            transferrer.account.address,
        ])

        return {
            connection,
            erc721,
            erc721Impl, // Implementation address (for reference)
            proxy, // Proxy contract (for reference)
            deployer,
            admin,
            pauser,
            minter,
            transferrer,
            user,
            otherUser,
        }
    }

    describe('Deployment and Initialization', () => {
        it('Should deploy via Hardhat Ignition and set correct properties', async () => {
            // Hardhat V3 + Ignition: Declarative deployment of upgradeable contracts
            const connection = await connectWithFork()
            const { erc721 } = await connection.ignition.deploy(ERC721SoulboundProxyV0Module)

            // Verify token metadata
            const name = await erc721.read.name()
            const symbol = await erc721.read.symbol()

            assert.equal(name, 'Token', 'Token name should be "Token"')
            assert.equal(symbol, 'T', 'Token symbol should be "T"')

            // Hardhat default account addresses
            const adminAddress: Address = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8' // account 1
            const pauserAddress: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' // account 2
            const minterAddress: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' // account 2
            const transferrerAddress: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' // account 2

            // Get role identifiers
            const DEFAULT_ADMIN_ROLE = await erc721.read.DEFAULT_ADMIN_ROLE()
            const PAUSE_ROLE = await erc721.read.PAUSE_ROLE()
            const MINT_ROLE = await erc721.read.MINT_ROLE()
            const TRANSFER_ROLE = await erc721.read.TRANSFER_ROLE()

            // Verify roles were assigned correctly during initialization
            assert.equal(
                await erc721.read.hasRole([DEFAULT_ADMIN_ROLE, adminAddress]),
                true,
                'Admin should have DEFAULT_ADMIN_ROLE',
            )
            assert.equal(
                await erc721.read.hasRole([PAUSE_ROLE, pauserAddress]),
                true,
                'Pauser should have PAUSE_ROLE',
            )
            assert.equal(
                await erc721.read.hasRole([MINT_ROLE, minterAddress]),
                true,
                'Minter should have MINT_ROLE',
            )
            assert.equal(
                await erc721.read.hasRole([TRANSFER_ROLE, transferrerAddress]),
                true,
                'Transferrer should have TRANSFER_ROLE',
            )
        })

        it('Should prevent re-initialization', async () => {
            // Connect and deploy via Ignition
            const connection = await connectWithFork()
            const { erc721 } = await connection.ignition.deploy(ERC721SoulboundProxyV0Module)

            // Hardhat default account addresses
            const adminAddress: Address = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8' // account 1
            const pauserAddress: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' // account 2
            const minterAddress: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' // account 2
            const transferrerAddress: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' // account 2

            // Attempt to re-initialize - should fail
            // This validates the Initializable security feature
            await assert.rejects(
                async () => {
                    await erc721.write.initialize([
                        'TokenX',
                        'TX',
                        adminAddress,
                        pauserAddress,
                        minterAddress,
                        transferrerAddress,
                    ])
                },
                /InvalidInitialization/,
                'Re-initialization should be prevented by Initializable',
            )
        })

        it('Should start with zero total supply after initialization', async () => {
            const { erc721 } = await deployTokenFixture()

            const totalSupply = await erc721.read.totalSupply()

            assert.equal(totalSupply, 0n, 'Initial total supply should be 0')
        })

        it('Should not be paused after initialization', async () => {
            const { erc721 } = await deployTokenFixture()

            const paused = await erc721.read.paused()

            assert.equal(paused, false, 'Contract should not be paused after initialization')
        })
    })

    describe('Minting', () => {
        it('Should allow addresses with MINT_ROLE to mint tokens', async () => {
            const { erc721, minter, user, connection } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint token to user
            const txHash = await erc721AsMinter.write.safeMint([user.account.address, tokenURI])
            assert.ok(txHash, 'Mint should return transaction hash')

            // Verify balance
            const balance = await erc721.read.balanceOf([user.account.address])
            assert.equal(balance, 1n, 'User should have 1 token')

            // Verify ownership
            const ownerOfToken = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(ownerOfToken),
                getAddress(user.account.address),
                'Token should be owned by user',
            )

            // Verify token URI
            const retrievedTokenURI = await erc721.read.tokenURI([tokenId])
            assert.equal(retrievedTokenURI, tokenURI, 'Token URI should match')
        })

        it('Should not allow addresses without MINT_ROLE to mint tokens', async () => {
            const { erc721, user, connection } = await deployTokenFixture()

            // Connect to contract as user (without MINT_ROLE)
            const erc721AsUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: user },
                },
            )

            // Attempt to mint without MINT_ROLE - should fail
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.safeMint([
                        user.account.address,
                        'https://example.com/token/0',
                    ])
                },
                /AccessControlUnauthorizedAccount/,
                'Minting should fail without MINT_ROLE',
            )
        })

        it('Should increment token IDs sequentially', async () => {
            const { erc721, minter, user, connection } = await deployTokenFixture()

            // Connect as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint multiple tokens
            const tokenCount = 3
            for (let i = 0; i < tokenCount; i++) {
                await erc721AsMinter.write.safeMint([
                    user.account.address,
                    `https://example.com/token/${i}`,
                ])
            }

            // Verify sequential token IDs
            for (let i = 0; i < tokenCount; i++) {
                const owner = await erc721.read.ownerOf([BigInt(i)])
                assert.equal(
                    getAddress(owner),
                    getAddress(user.account.address),
                    `Token ${i} should exist`,
                )
            }

            // Verify total supply
            const totalSupply = await erc721.read.totalSupply()
            assert.equal(totalSupply, BigInt(tokenCount), 'Total supply should match minted count')
        })
    })

    describe('Transfers', () => {
        it('Should allow addresses with TRANSFER_ROLE to transfer tokens', async () => {
            const { erc721, minter, transferrer, user, connection } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint a token to user
            await erc721AsMinter.write.safeMint([user.account.address, tokenURI])

            // Connect to contract as transferrer (has TRANSFER_ROLE)
            const erc721AsTransferrer = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: transferrer },
                },
            )

            // Transfer token from user to transferrer
            const txHash = await erc721AsTransferrer.write.transferFrom([
                user.account.address,
                transferrer.account.address,
                tokenId,
            ])

            assert.ok(txHash, 'Transfer should return transaction hash')

            // Verify new owner
            const newOwner = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(newOwner),
                getAddress(transferrer.account.address),
                'Token should be transferred to transferrer',
            )
        })

        it('Should not allow token owners without TRANSFER_ROLE to transfer tokens', async () => {
            const { erc721, minter, user, otherUser, connection } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint a token to user
            await erc721AsMinter.write.safeMint([user.account.address, tokenURI])

            // Connect to contract as user (token owner but no TRANSFER_ROLE)
            const erc721AsUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: user },
                },
            )

            // Attempt to transfer own token without TRANSFER_ROLE - should fail
            // This is the core "soulbound" behavior
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.transferFrom([
                        user.account.address,
                        otherUser.account.address,
                        tokenId,
                    ])
                },
                /AccessControl/,
                'Token owner without TRANSFER_ROLE should not be able to transfer',
            )

            // Verify token ownership unchanged
            const currentOwner = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(currentOwner),
                getAddress(user.account.address),
                'Token should remain with original owner',
            )
        })
    })

    describe('Pausable', () => {
        it('Should allow addresses with PAUSE_ROLE to pause and unpause', async () => {
            const { erc721, pauser, connection } = await deployTokenFixture()

            // Connect to contract as pauser
            const erc721AsPauser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: pauser },
                },
            )

            // Pause contract
            const pauseTxHash = await erc721AsPauser.write.pause()
            assert.ok(pauseTxHash, 'Pause should return transaction hash')

            // Verify paused state
            const isPaused = await erc721.read.paused()
            assert.equal(isPaused, true, 'Contract should be paused')

            // Unpause contract
            const unpauseTxHash = await erc721AsPauser.write.unpause()
            assert.ok(unpauseTxHash, 'Unpause should return transaction hash')

            // Verify unpaused state
            const isStillPaused = await erc721.read.paused()
            assert.equal(isStillPaused, false, 'Contract should be unpaused')
        })

        it('Should prevent addresses without PAUSE_ROLE from pausing', async () => {
            const { erc721, user, connection } = await deployTokenFixture()

            // Connect to contract as user (no PAUSE_ROLE)
            const erc721AsUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: user },
                },
            )

            // Attempt to pause without PAUSE_ROLE - should fail
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.pause()
                },
                /AccessControlUnauthorizedAccount/,
                'Pause should fail without PAUSE_ROLE',
            )

            // Attempt to unpause without PAUSE_ROLE - should fail
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.unpause()
                },
                /AccessControlUnauthorizedAccount/,
                'Unpause should fail without PAUSE_ROLE',
            )
        })

        it('Should prevent minting and transferring when paused', async () => {
            const { erc721, minter, pauser, user, transferrer, connection } =
                await deployTokenFixture()

            const tokenId = 0n

            // Connect to contract as pauser
            const erc721AsPauser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: pauser },
                },
            )

            // Pause contract
            await erc721AsPauser.write.pause()

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Attempt to mint while paused - should fail
            await assert.rejects(
                async () => {
                    await erc721AsMinter.write.safeMint([
                        user.account.address,
                        'https://example.com/token/0',
                    ])
                },
                /EnforcedPause/,
                'Minting should fail when paused',
            )

            // Unpause contract
            await erc721AsPauser.write.unpause()

            // Mint a token to user (should succeed now)
            await erc721AsMinter.write.safeMint([
                user.account.address,
                'https://example.com/token/0',
            ])

            // Connect to contract as transferrer
            const erc721AsTransferrer = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: transferrer },
                },
            )

            // Pause contract again
            await erc721AsPauser.write.pause()

            // Attempt to transfer while paused - should fail
            await assert.rejects(
                async () => {
                    await erc721AsTransferrer.write.transferFrom([
                        user.account.address,
                        transferrer.account.address,
                        tokenId,
                    ])
                },
                /EnforcedPause/,
                'Transferring should fail when paused',
            )
        })
    })

    describe('Token URI', () => {
        it('Should return correct token URI for each token', async () => {
            const { erc721, minter, user, connection } = await deployTokenFixture()

            const tokenURIs = [
                'https://example.com/token/0',
                'https://example.com/token/1',
                'ipfs://QmSoulboundProxy123',
            ]

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint multiple tokens with different URIs
            for (let i = 0; i < tokenURIs.length; i++) {
                await erc721AsMinter.write.safeMint([user.account.address, tokenURIs[i]])
            }

            // Verify each token has correct URI
            for (let i = 0; i < tokenURIs.length; i++) {
                const retrievedTokenURI = await erc721.read.tokenURI([BigInt(i)])
                assert.equal(retrievedTokenURI, tokenURIs[i], `Token ${i} URI should match`)
            }
        })

        it('Should revert when querying URI for non-existent token', async () => {
            const { erc721 } = await deployTokenFixture()

            // Query URI for non-existent token - should fail
            await assert.rejects(
                async () => {
                    await erc721.read.tokenURI([999n])
                },
                /ERC721NonexistentToken/,
                'Should revert for non-existent token',
            )
        })
    })

    describe('Role Management', () => {
        it('Should allow admin to grant and revoke roles', async () => {
            const { erc721, admin, user, connection } = await deployTokenFixture()

            // Connect to contract as admin
            const erc721AsAdmin = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: admin },
                },
            )

            const MINT_ROLE = await erc721.read.MINT_ROLE()

            // Verify user doesn't have role initially
            const hasRoleBefore = await erc721.read.hasRole([MINT_ROLE, user.account.address])
            assert.equal(hasRoleBefore, false, 'User should not have MINT_ROLE initially')

            // Grant MINT_ROLE to user
            const grantTxHash = await erc721AsAdmin.write.grantRole([
                MINT_ROLE,
                user.account.address,
            ])
            assert.ok(grantTxHash, 'Grant role should return transaction hash')

            // Verify user now has role
            const hasRoleAfterGrant = await erc721.read.hasRole([MINT_ROLE, user.account.address])
            assert.equal(hasRoleAfterGrant, true, 'User should have MINT_ROLE after grant')

            // Revoke MINT_ROLE from user
            const revokeTxHash = await erc721AsAdmin.write.revokeRole([
                MINT_ROLE,
                user.account.address,
            ])
            assert.ok(revokeTxHash, 'Revoke role should return transaction hash')

            // Verify user no longer has role
            const hasRoleAfterRevoke = await erc721.read.hasRole([MINT_ROLE, user.account.address])
            assert.equal(hasRoleAfterRevoke, false, 'User should not have MINT_ROLE after revoke')
        })

        it('Should prevent non-admins from granting or revoking roles', async () => {
            const { erc721, user, otherUser, connection } = await deployTokenFixture()

            // Connect to contract as user (no admin role)
            const erc721AsUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: user },
                },
            )

            const MINT_ROLE = await erc721.read.MINT_ROLE()

            // Attempt to grant role without admin privileges - should fail
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.grantRole([MINT_ROLE, otherUser.account.address])
                },
                /AccessControl/,
                'Grant role should fail without admin privileges',
            )

            // Attempt to revoke role without admin privileges - should fail
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.revokeRole([MINT_ROLE, otherUser.account.address])
                },
                /AccessControl/,
                'Revoke role should fail without admin privileges',
            )
        })
    })

    describe('Enumerable', () => {
        it('Should enumerate all tokens globally', async () => {
            const { erc721, minter, user, connection } = await deployTokenFixture()

            const tokenURIs = [
                'https://example.com/token/0',
                'https://example.com/token/1',
                'https://example.com/token/2',
            ]

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint tokens to user
            for (const uri of tokenURIs) {
                await erc721AsMinter.write.safeMint([user.account.address, uri])
            }

            // Verify total supply
            const totalSupply = await erc721.read.totalSupply()
            assert.equal(
                totalSupply,
                BigInt(tokenURIs.length),
                'Total supply should match minted count',
            )

            // Enumerate all tokens by global index
            const tokenIds: bigint[] = []
            for (let i = 0n; i < totalSupply; i++) {
                const tokenId = await erc721.read.tokenByIndex([i])
                tokenIds.push(tokenId)
            }

            assert.deepEqual(
                tokenIds,
                [0n, 1n, 2n],
                'Token IDs should be enumerable by global index',
            )
        })

        it('Should enumerate tokens by owner', async () => {
            const { erc721, minter, user, otherUser, connection } = await deployTokenFixture()

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint tokens to different owners
            await erc721AsMinter.write.safeMint([
                user.account.address,
                'https://example.com/token/0',
            ])
            await erc721AsMinter.write.safeMint([
                user.account.address,
                'https://example.com/token/1',
            ])
            await erc721AsMinter.write.safeMint([
                otherUser.account.address,
                'https://example.com/token/2',
            ])

            // Enumerate user's tokens
            const userBalance = await erc721.read.balanceOf([user.account.address])
            const userTokenIds: bigint[] = []
            for (let i = 0n; i < userBalance; i++) {
                const tokenId = await erc721.read.tokenOfOwnerByIndex([user.account.address, i])
                userTokenIds.push(tokenId)
            }

            assert.deepEqual(userTokenIds, [0n, 1n], 'User should have tokens 0 and 1')

            // Enumerate otherUser's tokens
            const otherUserBalance = await erc721.read.balanceOf([otherUser.account.address])
            const otherUserTokenIds: bigint[] = []
            for (let i = 0n; i < otherUserBalance; i++) {
                const tokenId = await erc721.read.tokenOfOwnerByIndex([otherUser.account.address, i])
                otherUserTokenIds.push(tokenId)
            }

            assert.deepEqual(otherUserTokenIds, [2n], 'Other user should have token 2')
        })
    })

    describe('Interface Support', () => {
        it('Should support all ERC721 and AccessControl interfaces', async () => {
            const { erc721 } = await deployTokenFixture()

            // ERC165 Interface IDs
            const IERC721InterfaceId = '0x80ac58cd'
            const IERC721EnumerableInterfaceId = '0x780e9d63'
            const IERC721MetadataInterfaceId = '0x5b5e139f'
            const IAccessControlInterfaceId = '0x7965db0b'

            // Verify all interface support
            const supportsERC721 = await erc721.read.supportsInterface([IERC721InterfaceId])
            assert.equal(supportsERC721, true, 'Should support IERC721')

            const supportsEnumerable = await erc721.read.supportsInterface([
                IERC721EnumerableInterfaceId,
            ])
            assert.equal(supportsEnumerable, true, 'Should support IERC721Enumerable')

            const supportsMetadata = await erc721.read.supportsInterface([
                IERC721MetadataInterfaceId,
            ])
            assert.equal(supportsMetadata, true, 'Should support IERC721Metadata')

            const supportsAccessControl = await erc721.read.supportsInterface([
                IAccessControlInterfaceId,
            ])
            assert.equal(supportsAccessControl, true, 'Should support IAccessControl')
        })

        it('Should not support random interface IDs', async () => {
            const { erc721 } = await deployTokenFixture()

            // Random interface ID that doesn't exist
            const randomInterfaceId = '0xffffffff'

            const supportsRandom = await erc721.read.supportsInterface([randomInterfaceId])
            assert.equal(supportsRandom, false, 'Should not support random interface')
        })
    })

    describe('Upgradeable Pattern', () => {
        it('Should use proxy pattern correctly', async () => {
            const { erc721, erc721Impl, proxy } = await deployTokenFixture()

            // The contract we interact with should be the proxy
            assert.equal(erc721.address, proxy.address, 'Contract address should be proxy address')

            // The proxy and implementation should be different addresses
            assert.notEqual(
                proxy.address,
                erc721Impl.address,
                'Proxy and implementation should have different addresses',
            )

            // Verify we can interact with the proxy successfully
            const name = await erc721.read.name()
            assert.equal(name, 'Token', 'Should be able to read from proxy')
        })

        it('Should maintain state in proxy storage', async () => {
            const { erc721, minter, user, connection } = await deployTokenFixture()

            // Connect as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint token - state should be stored in proxy
            await erc721AsMinter.write.safeMint([
                user.account.address,
                'https://example.com/token/0',
            ])

            // Verify state is accessible through proxy
            const balance = await erc721.read.balanceOf([user.account.address])
            assert.equal(balance, 1n, 'Proxy should maintain state')

            const totalSupply = await erc721.read.totalSupply()
            assert.equal(totalSupply, 1n, 'Total supply should be tracked in proxy')
        })
    })
})
