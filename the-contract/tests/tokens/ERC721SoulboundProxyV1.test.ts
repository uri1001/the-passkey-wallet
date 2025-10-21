/**
 * ERC721SoulboundProxyV1 Contract Tests - Hardhat V3 + Viem
 *
 * Test suite for upgradeable ERC721Soulbound V1 - Contract Upgrade Testing:
 * - Tests upgrading from V0 to V1 using TransparentUpgradeableProxy
 * - V1 adds ERC721BurnableUpgradeable extension (burn functionality)
 * - Validates state preservation across upgrades
 * - Tests new burn functionality after upgrade
 * - Ensures upgrade security and access control
 *
 * Contract Versions:
 * - V0: Base soulbound token (no burn)
 * - V1: Adds ERC721BurnableUpgradeable (burn functionality)
 *
 * Upgrade Flow:
 * 1. Deploy V0 implementation
 * 2. Deploy TransparentUpgradeableProxy pointing to V0
 * 3. Initialize proxy
 * 4. Mint tokens using V0
 * 5. Deploy V1 implementation
 * 6. Upgrade proxy to V1
 * 7. Test new burn functionality
 * 8. Verify all V0 data preserved
 *
 * Hardhat V3 Features Demonstrated:
 * - Viem-based upgradeable contract testing
 * - ProxyAdmin contract interaction
 * - State preservation validation across upgrades
 * - Multi-version contract testing
 * - Hardhat Ignition deployment of upgradeable contracts
 * - Event-based ProxyAdmin address retrieval
 *
 * @see {@link https://docs.openzeppelin.com/contracts/5.x/upgradeable|OpenZeppelin Upgradeable}
 * @see {@link https://docs.openzeppelin.com/upgrades-plugins/1.x/|OpenZeppelin Upgrades}
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getAddress, type Address } from 'viem'

import ERC721SoulboundProxyV1Module from '../../ignition/modules/tokens/ERC721SoulboundProxyV1.js'
import { connectWithFork } from '../utils/fork-helper.js'

describe('ERC721SoulboundProxyV1', () => {
    /**
     * Test fixture for deploying V0 of ERC721SoulboundProxy.
     *
     * This sets up the initial V0 deployment which will later be upgraded to V1.
     *
     * Setup:
     * 1. Deploys V0 implementation contract
     * 2. Deploys TransparentUpgradeableProxy
     * 3. Retrieves ProxyAdmin from AdminChanged event
     * 4. Initializes proxy with roles
     *
     * @returns V0 contract instance, proxy, proxyAdmin, and test accounts
     */
    const deployTokenFixture = async () => {
        // Hardhat V3: Explicit network connection
        const connection = await connectWithFork()

        // Get test accounts
        const [deployer, admin, pauser, minter, transferrer, user, otherUser] =
            await connection.viem.getWalletClients()

        // Deploy V0 implementation contract
        const erc721Impl = await connection.viem.deployContract('ERC721SoulboundProxyV0', [], {
            client: {
                wallet: deployer,
            },
        })

        // Deploy transparent proxy pointing to V0 implementation
        // admin.account.address is the proxy admin owner
        const proxy = await connection.viem.deployContract(
            'TransparentUpgradeableProxy',
            [erc721Impl.address, admin.account.address, '0x'],
            {
                client: {
                    wallet: deployer,
                },
            },
        )

        // Get ProxyAdmin contract address from AdminChanged event
        // TransparentUpgradeableProxy automatically deploys a ProxyAdmin
        const adminChangedEvent = await proxy.getEvents.AdminChanged()
        const proxyAdminAddress = adminChangedEvent[0].args.newAdmin as Address

        // Get ProxyAdmin contract instance
        const proxyAdmin = await connection.viem.getContractAt('ProxyAdmin', proxyAdminAddress, {
            client: { wallet: deployer },
        })

        // Get V0 contract instance at proxy address
        const erc721 = await connection.viem.getContractAt('ERC721SoulboundProxyV0', proxy.address, {
            client: { wallet: deployer },
        })

        // Initialize the proxy with roles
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
            proxy,
            proxyAdmin,
            deployer,
            admin,
            pauser,
            minter,
            transferrer,
            user,
            otherUser,
        }
    }

    /**
     * Test fixture for upgrading from V0 to V1.
     *
     * This fixture:
     * 1. Deploys V0 (via deployTokenFixture)
     * 2. Deploys V1 implementation
     * 3. Upgrades proxy from V0 to V1
     * 4. Returns V1 contract instance
     *
     * @returns V1 contract instance, proxy, proxyAdmin, and test accounts
     */
    const upgradeTokenFixture = async () => {
        // First deploy V0
        const fixtureData = await deployTokenFixture()
        const {
            connection,
            proxy,
            proxyAdmin,
            deployer,
            admin,
            pauser,
            minter,
            transferrer,
            user,
            otherUser,
        } = fixtureData

        // Deploy V1 implementation contract
        const erc721V1Impl = await connection.viem.deployContract('ERC721SoulboundProxyV1', [], {
            client: {
                wallet: deployer,
            },
        })

        // Upgrade proxy from V0 to V1
        // Only the proxy admin owner can perform upgrades
        await proxyAdmin.write.upgradeAndCall([proxy.address, erc721V1Impl.address, '0x'], {
            account: admin.account.address,
        })

        // Get V1 contract instance at proxy address
        const erc721 = await connection.viem.getContractAt('ERC721SoulboundProxyV1', proxy.address, {
            client: { wallet: deployer },
        })

        return {
            connection,
            erc721,
            proxy,
            proxyAdmin,
            deployer,
            admin,
            pauser,
            minter,
            transferrer,
            user,
            otherUser,
        }
    }

    describe('Deploy and Upgrade', () => {
        it('Should deploy V1 via Hardhat Ignition and set correct properties', async () => {
            // Hardhat V3 + Ignition: Declarative deployment of upgradeable V1
            const connection = await connectWithFork()
            const { erc721 } = await connection.ignition.deploy(ERC721SoulboundProxyV1Module)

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

            // Verify roles were assigned correctly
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

        it('Should prevent re-initialization of V1', async () => {
            const connection = await connectWithFork()
            const { erc721 } = await connection.ignition.deploy(ERC721SoulboundProxyV1Module)

            // Hardhat default account addresses
            const adminAddress: Address = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8' // account 1
            const pauserAddress: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' // account 2
            const minterAddress: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' // account 2
            const transferrerAddress: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' // account 2

            // Attempt to re-initialize - should fail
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
                'Re-initialization should be prevented',
            )
        })
    })

    describe('Upgrade Security', () => {
        it('Should prevent re-initialization after upgrade from V0 to V1', async () => {
            const { connection, proxy, proxyAdmin, deployer, admin, pauser, minter, transferrer } =
                await deployTokenFixture()

            // Deploy V1 implementation
            const erc721V1Impl = await connection.viem.deployContract('ERC721SoulboundProxyV1', [], {
                client: {
                    wallet: deployer,
                },
            })

            // Upgrade contract from V0 to V1
            await proxyAdmin.write.upgradeAndCall([proxy.address, erc721V1Impl.address, '0x'], {
                account: admin.account.address,
            })

            // Connect to V1 contract
            const erc721V1 = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                proxy.address,
                {
                    client: { wallet: admin },
                },
            )

            // Attempt to re-initialize after upgrade - should fail
            await assert.rejects(
                async () => {
                    await erc721V1.write.initialize([
                        'Token',
                        'T',
                        admin.account.address,
                        pauser.account.address,
                        minter.account.address,
                        transferrer.account.address,
                    ])
                },
                /InvalidInitialization/,
                'Re-initialization should be prevented even after upgrade',
            )
        })

        it('Should prevent unauthorized accounts from upgrading the contract', async () => {
            const { connection, proxy, proxyAdmin, deployer, user } = await deployTokenFixture()

            // Deploy V1 implementation
            const erc721V1Impl = await connection.viem.deployContract('ERC721SoulboundProxyV1', [], {
                client: {
                    wallet: deployer,
                },
            })

            // Attempt to upgrade as non-admin - should fail
            await assert.rejects(
                async () => {
                    await proxyAdmin.write.upgradeAndCall(
                        [proxy.address, erc721V1Impl.address, '0x'],
                        {
                            account: user.account.address,
                        },
                    )
                },
                /OwnableUnauthorizedAccount/,
                'Non-admin should not be able to upgrade',
            )
        })

        it('Should allow only proxy admin owner to upgrade', async () => {
            const { connection, proxy, proxyAdmin, deployer, admin } = await deployTokenFixture()

            // Deploy V1 implementation
            const erc721V1Impl = await connection.viem.deployContract('ERC721SoulboundProxyV1', [], {
                client: {
                    wallet: deployer,
                },
            })

            // Connect to ProxyAdmin as admin (owner)
            const proxyAdminAsAdmin = await connection.viem.getContractAt(
                'ProxyAdmin',
                proxyAdmin.address,
                {
                    client: { wallet: admin },
                },
            )

            // Upgrade as admin - should succeed
            const txHash = await proxyAdminAsAdmin.write.upgradeAndCall([
                proxy.address,
                erc721V1Impl.address,
                '0x',
            ])

            assert.ok(txHash, 'Upgrade should succeed when called by admin')
        })
    })

    describe('Upgrade Data Persistence', () => {
        it('Should preserve all data and state variables after upgrade', async () => {
            const {
                connection,
                erc721,
                proxy,
                proxyAdmin,
                deployer,
                admin,
                minter,
                user,
                otherUser,
            } = await deployTokenFixture()

            const tokenURI0 = 'https://example.com/token/0'
            const tokenURI1 = 'https://example.com/token/1'

            // Connect to V0 contract as minter
            const erc721V0AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint tokens using V0
            await erc721V0AsMinter.write.safeMint([user.account.address, tokenURI0])
            await erc721V0AsMinter.write.safeMint([otherUser.account.address, tokenURI1])

            // Record state before upgrade
            const userBalanceBefore = await erc721.read.balanceOf([user.account.address])
            const otherUserBalanceBefore = await erc721.read.balanceOf([otherUser.account.address])
            const ownerOfToken0Before = await erc721.read.ownerOf([0n])
            const ownerOfToken1Before = await erc721.read.ownerOf([1n])
            const tokenURI0Before = await erc721.read.tokenURI([0n])
            const tokenURI1Before = await erc721.read.tokenURI([1n])
            const totalSupplyBefore = await erc721.read.totalSupply()

            // Deploy V1 implementation
            const erc721V1Impl = await connection.viem.deployContract('ERC721SoulboundProxyV1', [], {
                client: {
                    wallet: deployer,
                },
            })

            // Upgrade proxy to V1
            await proxyAdmin.write.upgradeAndCall([proxy.address, erc721V1Impl.address, '0x'], {
                account: admin.account.address,
            })

            // Connect to upgraded V1 contract
            const erc721V1 = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                proxy.address,
                {
                    client: { wallet: deployer },
                },
            )

            // Verify all state preserved after upgrade
            const userBalanceAfter = await erc721V1.read.balanceOf([user.account.address])
            const otherUserBalanceAfter = await erc721V1.read.balanceOf([otherUser.account.address])
            const ownerOfToken0After = await erc721V1.read.ownerOf([0n])
            const ownerOfToken1After = await erc721V1.read.ownerOf([1n])
            const tokenURI0After = await erc721V1.read.tokenURI([0n])
            const tokenURI1After = await erc721V1.read.tokenURI([1n])
            const totalSupplyAfter = await erc721V1.read.totalSupply()

            assert.equal(userBalanceAfter, userBalanceBefore, 'User balance should be preserved')
            assert.equal(
                otherUserBalanceAfter,
                otherUserBalanceBefore,
                'Other user balance should be preserved',
            )
            assert.equal(
                ownerOfToken0After,
                ownerOfToken0Before,
                'Token 0 owner should be preserved',
            )
            assert.equal(
                ownerOfToken1After,
                ownerOfToken1Before,
                'Token 1 owner should be preserved',
            )
            assert.equal(tokenURI0After, tokenURI0Before, 'Token 0 URI should be preserved')
            assert.equal(tokenURI1After, tokenURI1Before, 'Token 1 URI should be preserved')
            assert.equal(totalSupplyAfter, totalSupplyBefore, 'Total supply should be preserved')
        })

        it('Should preserve roles after upgrade', async () => {
            const {
                connection,
                erc721,
                proxy,
                proxyAdmin,
                deployer,
                admin,
                minter,
                pauser,
                transferrer,
            } = await deployTokenFixture()

            // Get role identifiers from V0
            const DEFAULT_ADMIN_ROLE = await erc721.read.DEFAULT_ADMIN_ROLE()
            const MINT_ROLE = await erc721.read.MINT_ROLE()
            const PAUSE_ROLE = await erc721.read.PAUSE_ROLE()
            const TRANSFER_ROLE = await erc721.read.TRANSFER_ROLE()

            // Deploy V1 implementation
            const erc721V1Impl = await connection.viem.deployContract('ERC721SoulboundProxyV1', [], {
                client: {
                    wallet: deployer,
                },
            })

            // Upgrade to V1
            await proxyAdmin.write.upgradeAndCall([proxy.address, erc721V1Impl.address, '0x'], {
                account: admin.account.address,
            })

            // Connect to V1
            const erc721V1 = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                proxy.address,
                {
                    client: { wallet: deployer },
                },
            )

            // Verify all roles preserved after upgrade
            assert.equal(
                await erc721V1.read.hasRole([DEFAULT_ADMIN_ROLE, admin.account.address]),
                true,
                'Admin role should be preserved',
            )
            assert.equal(
                await erc721V1.read.hasRole([MINT_ROLE, minter.account.address]),
                true,
                'Minter role should be preserved',
            )
            assert.equal(
                await erc721V1.read.hasRole([PAUSE_ROLE, pauser.account.address]),
                true,
                'Pauser role should be preserved',
            )
            assert.equal(
                await erc721V1.read.hasRole([TRANSFER_ROLE, transferrer.account.address]),
                true,
                'Transferrer role should be preserved',
            )
        })
    })

    describe('Minting (V1)', () => {
        it('Should allow addresses with MINT_ROLE to mint tokens after upgrade', async () => {
            const { connection, erc721, minter, user } = await upgradeTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Connect to V1 contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint token to user
            const txHash = await erc721AsMinter.write.safeMint([user.account.address, tokenURI])
            assert.ok(txHash, 'Mint should return transaction hash')

            // Verify minting worked
            const balance = await erc721.read.balanceOf([user.account.address])
            assert.equal(balance, 1n, 'User should have 1 token')

            const ownerOfToken = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(ownerOfToken),
                getAddress(user.account.address),
                'Token should be owned by user',
            )

            const retrievedTokenURI = await erc721.read.tokenURI([tokenId])
            assert.equal(retrievedTokenURI, tokenURI, 'Token URI should match')
        })
    })

    describe('Burning (V1 New Feature)', () => {
        it('Should allow token owners to burn their tokens', async () => {
            const { connection, erc721, minter, user } = await upgradeTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint a token to user
            await erc721AsMinter.write.safeMint([user.account.address, tokenURI])

            // Get balances before burn
            const balanceBefore = await erc721.read.balanceOf([user.account.address])
            const totalSupplyBefore = await erc721.read.totalSupply()

            // Connect to contract as user (token owner)
            const erc721AsUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: user },
                },
            )

            // Burn user's token - V1 new feature!
            const txHash = await erc721AsUser.write.burn([tokenId])
            assert.ok(txHash, 'Burn should return transaction hash')

            // Verify balance decreased
            const balanceAfter = await erc721.read.balanceOf([user.account.address])
            assert.equal(balanceAfter, balanceBefore - 1n, 'Balance should decrease after burn')

            // Verify total supply decreased
            const totalSupplyAfter = await erc721.read.totalSupply()
            assert.equal(
                totalSupplyAfter,
                totalSupplyBefore - 1n,
                'Total supply should decrease after burn',
            )

            // Verify token no longer exists
            await assert.rejects(
                async () => {
                    await erc721.read.ownerOf([tokenId])
                },
                /ERC721NonexistentToken/,
                'Burned token should not exist',
            )
        })

        it('Should not allow others to burn tokens they do not own', async () => {
            const { connection, erc721, minter, user, otherUser } = await upgradeTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint a token to user
            await erc721AsMinter.write.safeMint([user.account.address, tokenURI])

            // Connect to contract as otherUser (not the owner)
            const erc721AsOtherUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: otherUser },
                },
            )

            // Attempt to burn someone else's token - should fail
            await assert.rejects(
                async () => {
                    await erc721AsOtherUser.write.burn([tokenId])
                },
                /ERC721InsufficientApproval/,
                'Non-owner should not be able to burn token',
            )

            // Verify token still exists
            const currentOwner = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(currentOwner),
                getAddress(user.account.address),
                'Token should still belong to original owner',
            )
        })
    })

    describe('Approvals and Burning (V1)', () => {
        it('Should allow approved addresses to burn tokens', async () => {
            const { connection, erc721, minter, user, otherUser } = await upgradeTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint a token to user
            await erc721AsMinter.write.safeMint([user.account.address, tokenURI])

            // Connect to contract as user
            const erc721AsUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: user },
                },
            )

            // User approves otherUser to manage token
            const approveTxHash = await erc721AsUser.write.approve([
                otherUser.account.address,
                tokenId,
            ])
            assert.ok(approveTxHash, 'Approval should return transaction hash')

            // Connect to contract as otherUser (approved address)
            const erc721AsOtherUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: otherUser },
                },
            )

            // Burn token as approved address - should succeed
            const burnTxHash = await erc721AsOtherUser.write.burn([tokenId])
            assert.ok(burnTxHash, 'Approved address should be able to burn')

            // Verify token no longer exists
            await assert.rejects(
                async () => {
                    await erc721.read.ownerOf([tokenId])
                },
                /ERC721NonexistentToken/,
                'Burned token should not exist',
            )
        })
    })

    describe('Pausable (V1)', () => {
        it('Should prevent burning tokens when the contract is paused', async () => {
            const { connection, erc721, minter, pauser, user } = await upgradeTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint a token to user
            await erc721AsMinter.write.safeMint([user.account.address, tokenURI])

            // Connect to contract as pauser
            const erc721AsPauser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: pauser },
                },
            )

            // Pause the contract
            await erc721AsPauser.write.pause()

            // Verify paused state
            const isPaused = await erc721.read.paused()
            assert.equal(isPaused, true, 'Contract should be paused')

            // Connect to contract as user
            const erc721AsUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: user },
                },
            )

            // Attempt to burn while paused - should fail
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.burn([tokenId])
                },
                /EnforcedPause/,
                'Burning should fail when paused',
            )

            // Unpause the contract
            await erc721AsPauser.write.unpause()

            // Burn should succeed after unpause
            const txHash = await erc721AsUser.write.burn([tokenId])
            assert.ok(txHash, 'Burn should succeed after unpause')

            // Verify token no longer exists
            await assert.rejects(
                async () => {
                    await erc721.read.ownerOf([tokenId])
                },
                /ERC721NonexistentToken/,
                'Token should be burned',
            )
        })
    })

    describe('Enumerable (V1)', () => {
        it('Should update totalSupply and indices correctly after burning tokens', async () => {
            const { connection, erc721, minter, user, otherUser } = await upgradeTokenFixture()

            const tokenURI0 = 'https://example.com/token/0'
            const tokenURI1 = 'https://example.com/token/1'
            const tokenURI2 = 'https://example.com/token/2'

            // Connect to contract as minter
            const erc721AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            // Mint tokens to different owners
            await erc721AsMinter.write.safeMint([user.account.address, tokenURI0])
            await erc721AsMinter.write.safeMint([otherUser.account.address, tokenURI1])
            await erc721AsMinter.write.safeMint([minter.account.address, tokenURI2])

            // Verify initial total supply
            let totalSupply = await erc721.read.totalSupply()
            assert.equal(totalSupply, 3n, 'Total supply should be 3 before burn')

            // Connect to contract as user
            const erc721AsUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                erc721.address,
                {
                    client: { wallet: user },
                },
            )

            // Burn user's token (tokenId 0)
            await erc721AsUser.write.burn([0n])

            // Verify total supply decreased
            totalSupply = await erc721.read.totalSupply()
            assert.equal(totalSupply, 2n, 'Total supply should be 2 after burn')

            // Enumerate remaining tokens by global index
            const tokenIds: bigint[] = []
            for (let i = 0n; i < totalSupply; i++) {
                const tokenId = await erc721.read.tokenByIndex([i])
                tokenIds.push(tokenId)
            }

            // After burning token 0, indices are rearranged
            assert.deepEqual(tokenIds, [2n, 1n], 'Remaining tokens should be enumerable')

            // Enumerate otherUser's tokens
            const otherUserBalance = await erc721.read.balanceOf([otherUser.account.address])
            const otherUserTokenIds: bigint[] = []
            for (let i = 0n; i < otherUserBalance; i++) {
                const tokenId = await erc721.read.tokenOfOwnerByIndex([otherUser.account.address, i])
                otherUserTokenIds.push(tokenId)
            }

            assert.deepEqual(otherUserTokenIds, [1n], 'Other user should still have token 1')
        })
    })

    describe('Interface Support (V1)', () => {
        it('Should support all interfaces after upgrade including any new ones', async () => {
            const { connection, erc721, proxy, proxyAdmin, deployer, admin } =
                await deployTokenFixture()

            // ERC165 Interface IDs
            const IERC721InterfaceId = '0x80ac58cd'
            const IERC721EnumerableInterfaceId = '0x780e9d63'
            const IERC721MetadataInterfaceId = '0x5b5e139f'
            const IAccessControlInterfaceId = '0x7965db0b'

            // Check interfaces before upgrade (V0)
            const supportsERC721V0 = await erc721.read.supportsInterface([IERC721InterfaceId])
            const supportsEnumerableV0 = await erc721.read.supportsInterface([
                IERC721EnumerableInterfaceId,
            ])
            const supportsMetadataV0 = await erc721.read.supportsInterface([
                IERC721MetadataInterfaceId,
            ])
            const supportsAccessControlV0 = await erc721.read.supportsInterface([
                IAccessControlInterfaceId,
            ])

            assert.equal(supportsERC721V0, true, 'V0 should support IERC721')
            assert.equal(supportsEnumerableV0, true, 'V0 should support IERC721Enumerable')
            assert.equal(supportsMetadataV0, true, 'V0 should support IERC721Metadata')
            assert.equal(supportsAccessControlV0, true, 'V0 should support IAccessControl')

            // Deploy V1 implementation
            const erc721V1Impl = await connection.viem.deployContract('ERC721SoulboundProxyV1', [], {
                client: {
                    wallet: deployer,
                },
            })

            // Upgrade to V1
            await proxyAdmin.write.upgradeAndCall([proxy.address, erc721V1Impl.address, '0x'], {
                account: admin.account.address,
            })

            // Connect to V1 contract
            const erc721V1 = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                proxy.address,
                {
                    client: { wallet: deployer },
                },
            )

            // Check interfaces after upgrade (V1) - should be same plus any new ones
            const supportsERC721V1 = await erc721V1.read.supportsInterface([IERC721InterfaceId])
            const supportsEnumerableV1 = await erc721V1.read.supportsInterface([
                IERC721EnumerableInterfaceId,
            ])
            const supportsMetadataV1 = await erc721V1.read.supportsInterface([
                IERC721MetadataInterfaceId,
            ])
            const supportsAccessControlV1 = await erc721V1.read.supportsInterface([
                IAccessControlInterfaceId,
            ])

            assert.equal(supportsERC721V1, true, 'V1 should support IERC721')
            assert.equal(supportsEnumerableV1, true, 'V1 should support IERC721Enumerable')
            assert.equal(supportsMetadataV1, true, 'V1 should support IERC721Metadata')
            assert.equal(supportsAccessControlV1, true, 'V1 should support IAccessControl')
        })
    })

    describe('Upgrade Workflow Integration', () => {
        it('Should support full workflow: mint on V0, upgrade to V1, burn on V1', async () => {
            const { connection, erc721, proxy, proxyAdmin, deployer, admin, minter, user } =
                await deployTokenFixture()

            const tokenURI0 = 'https://example.com/token/0'
            const tokenURI1 = 'https://example.com/token/1'

            // Phase 1: Mint tokens on V0
            const erc721V0AsMinter = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV0',
                erc721.address,
                {
                    client: { wallet: minter },
                },
            )

            await erc721V0AsMinter.write.safeMint([user.account.address, tokenURI0])
            await erc721V0AsMinter.write.safeMint([user.account.address, tokenURI1])

            const balanceBeforeUpgrade = await erc721.read.balanceOf([user.account.address])
            assert.equal(balanceBeforeUpgrade, 2n, 'User should have 2 tokens on V0')

            // Phase 2: Upgrade to V1
            const erc721V1Impl = await connection.viem.deployContract('ERC721SoulboundProxyV1', [], {
                client: {
                    wallet: deployer,
                },
            })

            await proxyAdmin.write.upgradeAndCall([proxy.address, erc721V1Impl.address, '0x'], {
                account: admin.account.address,
            })

            // Phase 3: Connect to V1 and verify data preserved
            const erc721V1 = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                proxy.address,
                {
                    client: { wallet: deployer },
                },
            )

            const balanceAfterUpgrade = await erc721V1.read.balanceOf([user.account.address])
            assert.equal(balanceAfterUpgrade, 2n, 'User should still have 2 tokens after upgrade')

            // Phase 4: Burn token on V1 (new feature)
            const erc721V1AsUser = await connection.viem.getContractAt(
                'ERC721SoulboundProxyV1',
                proxy.address,
                {
                    client: { wallet: user },
                },
            )

            await erc721V1AsUser.write.burn([0n])

            const balanceAfterBurn = await erc721V1.read.balanceOf([user.account.address])
            assert.equal(balanceAfterBurn, 1n, 'User should have 1 token after burning')

            // Verify we can still read the remaining token
            const owner = await erc721V1.read.ownerOf([1n])
            assert.equal(
                getAddress(owner),
                getAddress(user.account.address),
                'Token 1 should still exist',
            )
        })
    })
})
