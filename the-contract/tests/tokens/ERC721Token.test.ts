/**
 * ERC721Token Contract Tests - Hardhat V3 + Viem
 *
 * Test suite for ERC721Token with OpenZeppelin extensions:
 * - ERC721: Base NFT functionality
 * - ERC721Enumerable: Token enumeration support
 * - ERC721URIStorage: Token metadata URI storage
 * - ERC721Pausable: Pausable transfers
 * - ERC721Burnable: Token burning capability
 * - Ownable: Contract ownership management
 *
 * Hardhat V3 Features Demonstrated:
 * - Viem-based contract interactions (type-safe)
 * - Multiple account management with wallet clients
 * - Hardhat Ignition for deployment testing
 * - Fixture pattern for test isolation
 * - Event emission testing
 * - Access control validation
 *
 * @see {@link https://docs.openzeppelin.com/contracts/5.x/erc721|OpenZeppelin ERC721}
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getAddress, type Address } from 'viem'

import ERC20TokenModule from '../../ignition/modules/tokens/ERC20Token.js'
import ERC721TokenModule from '../../ignition/modules/tokens/ERC721Token.js'
import { connectWithFork } from '../utils/fork-helper.js'

describe('ERC721Token', () => {
    /**
     * Test fixture for deploying ERC721Token contract.
     *
     * Setup:
     * - Deploys contract with deployer account
     * - Sets owner as the contract owner
     * - Returns contract instance connected as owner
     * - Provides additional test accounts (user, otherUser)
     *
     * @returns Contract instances, test accounts, and connection
     */
    const deployTokenFixture = async () => {
        // Hardhat V3: Explicit network connection
        const connection = await connectWithFork()

        // Get test accounts - Hardhat provides 20+ accounts by default
        const [deployer, owner, user, otherUser] = await connection.viem.getWalletClients()

        // Deploy contract with deployer account
        // Owner is set to a different account to test ownership properly
        const erc721Deploy = await connection.viem.deployContract(
            'ERC721Token',
            ['Token', 'T', owner.account.address],
            {
                client: {
                    wallet: deployer,
                },
            },
        )

        // Connect to contract as owner for most operations
        // This demonstrates Hardhat V3 + Viem's multi-account pattern
        const erc721 = await connection.viem.getContractAt('ERC721Token', erc721Deploy.address, {
            client: {
                wallet: owner,
            },
        })

        return { erc721, deployer, owner, user, otherUser, connection }
    }

    describe('Deployment', () => {
        it('Should set the correct name, symbol, and owner', async () => {
            // Hardhat V3 + Ignition: Declarative deployment testing
            const connection = await connectWithFork()
            const { erc721 } = await connection.ignition.deploy(ERC721TokenModule)

            // Verify token metadata
            const name = await erc721.read.name()
            const symbol = await erc721.read.symbol()

            assert.equal(name, 'Token', 'Token name should be "Token"')
            assert.equal(symbol, 'T', 'Token symbol should be "T"')

            // Verify ownership
            // Hardhat account 1 address (from default mnemonic)
            const expectedOwner: Address = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
            const actualOwner = await erc721.read.owner()

            assert.equal(
                getAddress(actualOwner),
                getAddress(expectedOwner),
                'Contract owner should be account 1',
            )
        })

        it('Should start with zero total supply', async () => {
            const { erc721 } = await deployTokenFixture()

            const totalSupply = await erc721.read.totalSupply()

            assert.equal(totalSupply, 0n, 'Initial total supply should be 0')
        })

        it('Should not be paused on deployment', async () => {
            const { erc721 } = await deployTokenFixture()

            const paused = await erc721.read.paused()

            assert.equal(paused, false, 'Contract should not be paused on deployment')
        })
    })

    describe('Minting', () => {
        it('Should allow minting tokens with URI', async () => {
            const { erc721, owner } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Mint token to owner with metadata URI
            const txHash = await erc721.write.safeMint([owner.account.address, tokenURI])

            // Verify transaction succeeded
            assert.ok(txHash, 'Mint transaction should return a hash')

            // Verify owner's balance increased
            const balance = await erc721.read.balanceOf([owner.account.address])
            assert.equal(balance, 1n, 'Owner should have 1 token')

            // Verify token ownership
            const ownerOfToken = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(ownerOfToken),
                getAddress(owner.account.address),
                'Token should be owned by the minter',
            )

            // Verify token URI is correctly stored
            const retrievedTokenURI = await erc721.read.tokenURI([tokenId])
            assert.equal(retrievedTokenURI, tokenURI, 'Token URI should match the minted URI')
        })

        it('Should increment token IDs sequentially', async () => {
            const { erc721, owner } = await deployTokenFixture()

            // Mint multiple tokens
            const tokenCount = 3
            for (let i = 0; i < tokenCount; i++) {
                await erc721.write.safeMint([
                    owner.account.address,
                    `https://example.com/token/${i}`,
                ])
            }

            // Verify sequential token IDs
            for (let i = 0; i < tokenCount; i++) {
                const ownerOfToken = await erc721.read.ownerOf([BigInt(i)])
                assert.equal(
                    getAddress(ownerOfToken),
                    getAddress(owner.account.address),
                    `Token ${i} should exist and be owned by minter`,
                )
            }

            // Verify total supply
            const totalSupply = await erc721.read.totalSupply()
            assert.equal(totalSupply, BigInt(tokenCount), 'Total supply should match minted count')
        })

        it('Should allow anyone to mint tokens', async () => {
            // Note: The safeMint function has no access control,
            // so anyone can mint tokens. This is intentional in this contract.
            const { erc721, user, connection } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'

            // Connect to contract as non-owner user
            const erc721AsUser = await connection.viem.getContractAt('ERC721Token', erc721.address, {
                client: { wallet: user },
            })

            // Mint token as regular user (no access control on safeMint)
            await erc721AsUser.write.safeMint([user.account.address, tokenURI])

            // Verify the mint succeeded
            const balance = await erc721.read.balanceOf([user.account.address])
            assert.equal(balance, 1n, 'User should be able to mint tokens')

            const ownerOfToken = await erc721.read.ownerOf([0n])
            assert.equal(
                getAddress(ownerOfToken),
                getAddress(user.account.address),
                'Token should be owned by the user who minted it',
            )

            const retrievedTokenURI = await erc721.read.tokenURI([0n])
            assert.equal(retrievedTokenURI, tokenURI, 'Token URI should be correctly stored')
        })
    })

    describe('Transfers', () => {
        it('Should allow transfers between accounts', async () => {
            const { erc721, owner, user } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Mint token to owner
            await erc721.write.safeMint([owner.account.address, tokenURI])

            // Get initial balances
            const ownerBalanceBefore = await erc721.read.balanceOf([owner.account.address])
            const userBalanceBefore = await erc721.read.balanceOf([user.account.address])

            // Transfer token from owner to user
            const txHash = await erc721.write.transferFrom([
                owner.account.address,
                user.account.address,
                tokenId,
            ])

            assert.ok(txHash, 'Transfer should return transaction hash')

            // Verify new owner
            const newOwner = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(newOwner),
                getAddress(user.account.address),
                'Token should be owned by the recipient',
            )

            // Verify balance changes
            const ownerBalanceAfter = await erc721.read.balanceOf([owner.account.address])
            const userBalanceAfter = await erc721.read.balanceOf([user.account.address])

            assert.equal(
                ownerBalanceAfter,
                ownerBalanceBefore - 1n,
                'Sender balance should decrease by 1',
            )
            assert.equal(
                userBalanceAfter,
                userBalanceBefore + 1n,
                'Recipient balance should increase by 1',
            )
        })

        it('Should not allow transfers when paused', async () => {
            const { erc721, owner, user } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Mint token to owner
            await erc721.write.safeMint([owner.account.address, tokenURI])

            // Pause contract (only owner can pause)
            await erc721.write.pause()

            // Verify contract is paused
            const isPaused = await erc721.read.paused()
            assert.equal(isPaused, true, 'Contract should be paused')

            // Attempt transfer while paused - should fail
            await assert.rejects(
                async () => {
                    await erc721.write.transferFrom([
                        owner.account.address,
                        user.account.address,
                        tokenId,
                    ])
                },
                /EnforcedPause/,
                'Transfer should revert when contract is paused',
            )

            // Unpause contract
            await erc721.write.unpause()

            // Verify contract is unpaused
            const isStillPaused = await erc721.read.paused()
            assert.equal(isStillPaused, false, 'Contract should be unpaused')

            // Transfer should succeed after unpausing
            await erc721.write.transferFrom([owner.account.address, user.account.address, tokenId])

            const newOwner = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(newOwner),
                getAddress(user.account.address),
                'Transfer should succeed after unpausing',
            )
        })
    })

    describe('Safe Transfers', () => {
        it('Should perform safe transfers to EOAs correctly', async () => {
            const { erc721, owner, user } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Mint token to owner
            await erc721.write.safeMint([owner.account.address, tokenURI])

            // Safe transfer token from owner to user (EOA)
            // Safe transfer checks if recipient can receive ERC721 tokens
            const txHash = await erc721.write.safeTransferFrom([
                owner.account.address,
                user.account.address,
                tokenId,
            ])

            assert.ok(txHash, 'Safe transfer should return transaction hash')

            // Verify transfer succeeded
            const newOwner = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(newOwner),
                getAddress(user.account.address),
                'Safe transfer to EOA should succeed',
            )
        })

        it('Should revert safe transfers to non-receiver contracts', async () => {
            const { erc721, owner, connection } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Mint token to owner
            await erc721.write.safeMint([owner.account.address, tokenURI])

            // Deploy ERC20 contract (doesn't implement ERC721Receiver)
            const { erc20 } = await connection.ignition.deploy(ERC20TokenModule)
            const nonReceiverContractAddress = erc20.address

            // Attempt safe transfer to non-receiver contract - should fail
            await assert.rejects(
                async () => {
                    await erc721.write.safeTransferFrom([
                        owner.account.address,
                        nonReceiverContractAddress,
                        tokenId,
                    ])
                },
                /ERC721InvalidReceiver/,
                'Safe transfer to non-receiver contract should revert',
            )

            // Verify token ownership unchanged
            const currentOwner = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(currentOwner),
                getAddress(owner.account.address),
                'Token should remain with original owner after failed safe transfer',
            )
        })
    })

    describe('Burnable', () => {
        it('Should allow token owners to burn their tokens', async () => {
            const { erc721, owner } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Mint token to owner
            await erc721.write.safeMint([owner.account.address, tokenURI])

            // Verify token exists and get initial supply
            const balanceBefore = await erc721.read.balanceOf([owner.account.address])
            const totalSupplyBefore = await erc721.read.totalSupply()

            // Burn token
            const txHash = await erc721.write.burn([tokenId])
            assert.ok(txHash, 'Burn should return transaction hash')

            // Verify token no longer exists
            await assert.rejects(
                async () => {
                    await erc721.read.ownerOf([tokenId])
                },
                /ERC721NonexistentToken/,
                'Burned token should not exist',
            )

            // Verify balance decreased
            const balanceAfter = await erc721.read.balanceOf([owner.account.address])
            assert.equal(
                balanceAfter,
                balanceBefore - 1n,
                'Owner balance should decrease after burn',
            )

            // Verify total supply decreased
            const totalSupplyAfter = await erc721.read.totalSupply()
            assert.equal(
                totalSupplyAfter,
                totalSupplyBefore - 1n,
                'Total supply should decrease after burn',
            )
        })

        it('Should prevent non-owners from burning tokens', async () => {
            const { erc721, owner, user, connection } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Mint token to owner
            await erc721.write.safeMint([owner.account.address, tokenURI])

            // Connect to contract as non-owner user
            const erc721AsUser = await connection.viem.getContractAt('ERC721Token', erc721.address, {
                client: { wallet: user },
            })

            // Attempt to burn token as non-owner - should fail
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.burn([tokenId])
                },
                /ERC721InsufficientApproval/,
                'Non-owner should not be able to burn token',
            )

            // Verify token still exists
            const currentOwner = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(currentOwner),
                getAddress(owner.account.address),
                'Token should still belong to original owner',
            )
        })
    })

    describe('Approvals', () => {
        it('Should allow token owners to approve others', async () => {
            const { erc721, owner, user } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Mint token to owner
            await erc721.write.safeMint([owner.account.address, tokenURI])

            // Approve user to manage specific token
            const txHash = await erc721.write.approve([user.account.address, tokenId])
            assert.ok(txHash, 'Approval should return transaction hash')

            // Verify approval was set
            const approvedAddress = await erc721.read.getApproved([tokenId])
            assert.equal(
                getAddress(approvedAddress),
                getAddress(user.account.address),
                'Approved address should match user',
            )
        })

        it('Should allow approved address to transfer token', async () => {
            const { erc721, owner, user, otherUser, connection } = await deployTokenFixture()

            const tokenURI = 'https://example.com/token/0'
            const tokenId = 0n

            // Mint token to owner
            await erc721.write.safeMint([owner.account.address, tokenURI])

            // Approve user to manage the token
            await erc721.write.approve([user.account.address, tokenId])

            // Connect to contract as approved user
            const erc721AsUser = await connection.viem.getContractAt('ERC721Token', erc721.address, {
                client: { wallet: user },
            })

            // Approved user transfers token to another address
            await erc721AsUser.write.transferFrom([
                owner.account.address,
                otherUser.account.address,
                tokenId,
            ])

            // Verify transfer succeeded
            const newOwner = await erc721.read.ownerOf([tokenId])
            assert.equal(
                getAddress(newOwner),
                getAddress(otherUser.account.address),
                'Token should be transferred to new owner by approved address',
            )
        })
    })

    describe('Pausable', () => {
        it('Should allow the owner to pause and unpause the contract', async () => {
            const { erc721 } = await deployTokenFixture()

            // Pause contract
            const pauseTxHash = await erc721.write.pause()
            assert.ok(pauseTxHash, 'Pause should return transaction hash')

            // Verify paused state
            const isPaused = await erc721.read.paused()
            assert.equal(isPaused, true, 'Contract should be paused')

            // Unpause contract
            const unpauseTxHash = await erc721.write.unpause()
            assert.ok(unpauseTxHash, 'Unpause should return transaction hash')

            // Verify unpaused state
            const isStillPaused = await erc721.read.paused()
            assert.equal(isStillPaused, false, 'Contract should be unpaused')
        })

        it('Should prevent non-owners from pausing or unpausing', async () => {
            const { erc721, user, connection } = await deployTokenFixture()

            // Connect to contract as non-owner user
            const erc721AsUser = await connection.viem.getContractAt('ERC721Token', erc721.address, {
                client: { wallet: user },
            })

            // Attempt to pause as non-owner - should fail
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.pause()
                },
                /OwnableUnauthorizedAccount/,
                'Non-owner should not be able to pause',
            )

            // Attempt to unpause as non-owner - should fail
            await assert.rejects(
                async () => {
                    await erc721AsUser.write.unpause()
                },
                /OwnableUnauthorizedAccount/,
                'Non-owner should not be able to unpause',
            )
        })
    })

    describe('Token URI', () => {
        it('Should return correct token URI for each token', async () => {
            const { erc721, owner } = await deployTokenFixture()

            const tokenURIs = [
                'https://example.com/token/0',
                'https://example.com/token/1',
                'ipfs://QmTest123',
            ]

            // Mint multiple tokens with different URIs
            for (let i = 0; i < tokenURIs.length; i++) {
                await erc721.write.safeMint([owner.account.address, tokenURIs[i]])
            }

            // Verify each token has correct URI
            for (let i = 0; i < tokenURIs.length; i++) {
                const retrievedTokenURI = await erc721.read.tokenURI([BigInt(i)])
                assert.equal(
                    retrievedTokenURI,
                    tokenURIs[i],
                    `Token ${i} URI should match minted URI`,
                )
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

    describe('Ownership', () => {
        it('Should allow owner to transfer contract ownership', async () => {
            const { erc721, owner, user } = await deployTokenFixture()

            // Verify initial owner
            const initialOwner = await erc721.read.owner()
            assert.equal(
                getAddress(initialOwner),
                getAddress(owner.account.address),
                'Initial owner should be correct',
            )

            // Transfer ownership to user
            const txHash = await erc721.write.transferOwnership([user.account.address])
            assert.ok(txHash, 'Transfer ownership should return transaction hash')

            // Verify new owner
            const newOwner = await erc721.read.owner()
            assert.equal(
                getAddress(newOwner),
                getAddress(user.account.address),
                'Ownership should be transferred to new owner',
            )
        })

        it('Should restrict owner-only functions after ownership transfer', async () => {
            const { erc721, user, connection } = await deployTokenFixture()

            // Transfer ownership to user
            await erc721.write.transferOwnership([user.account.address])

            // Original owner should no longer be able to pause
            await assert.rejects(
                async () => {
                    await erc721.write.pause()
                },
                /OwnableUnauthorizedAccount/,
                'Previous owner should not have owner privileges',
            )

            // Connect to contract as new owner
            const erc721AsNewOwner = await connection.viem.getContractAt(
                'ERC721Token',
                erc721.address,
                {
                    client: { wallet: user },
                },
            )

            // New owner should be able to pause
            await erc721AsNewOwner.write.pause()

            const isPaused = await erc721.read.paused()
            assert.equal(isPaused, true, 'New owner should be able to pause contract')
        })
    })

    describe('Enumerable', () => {
        it('Should track total supply correctly', async () => {
            const { erc721, owner, user } = await deployTokenFixture()

            // Initial supply should be zero
            let totalSupply = await erc721.read.totalSupply()
            assert.equal(totalSupply, 0n, 'Initial total supply should be 0')

            // Mint 3 tokens
            const tokenCount = 3
            for (let i = 0; i < tokenCount; i++) {
                await erc721.write.safeMint([
                    owner.account.address,
                    `https://example.com/token/${i}`,
                ])
            }

            // Verify total supply increased
            totalSupply = await erc721.read.totalSupply()
            assert.equal(totalSupply, BigInt(tokenCount), `Total supply should be ${tokenCount}`)

            // Burn one token
            await erc721.write.burn([0n])

            // Verify total supply decreased
            totalSupply = await erc721.read.totalSupply()
            assert.equal(
                totalSupply,
                BigInt(tokenCount - 1),
                'Total supply should decrease after burn',
            )

            // Transfer doesn't change total supply
            await erc721.write.transferFrom([owner.account.address, user.account.address, 1n])
            totalSupply = await erc721.read.totalSupply()
            assert.equal(
                totalSupply,
                BigInt(tokenCount - 1),
                'Total supply should not change on transfer',
            )
        })

        it('Should enumerate all tokens correctly', async () => {
            const { erc721, owner } = await deployTokenFixture()

            const tokenURIs = [
                'https://example.com/token/0',
                'https://example.com/token/1',
                'https://example.com/token/2',
            ]

            // Mint multiple tokens
            for (const uri of tokenURIs) {
                await erc721.write.safeMint([owner.account.address, uri])
            }

            const totalSupply = await erc721.read.totalSupply()
            assert.equal(
                totalSupply,
                BigInt(tokenURIs.length),
                'Total supply should match mint count',
            )

            // Enumerate all tokens by index
            const tokenIds: bigint[] = []
            for (let i = 0; i < Number(totalSupply); i++) {
                const tokenId = await erc721.read.tokenByIndex([BigInt(i)])
                tokenIds.push(tokenId)
            }

            assert.deepEqual(tokenIds, [0n, 1n, 2n], 'Token IDs should be enumerable by index')
        })

        it('Should enumerate tokens by owner correctly', async () => {
            const { erc721, owner, user } = await deployTokenFixture()

            // Mint tokens to owner
            for (let i = 0; i < 3; i++) {
                await erc721.write.safeMint([
                    owner.account.address,
                    `https://example.com/token/owner-${i}`,
                ])
            }

            // Mint tokens to user
            for (let i = 0; i < 2; i++) {
                await erc721.write.safeMint([
                    user.account.address,
                    `https://example.com/token/user-${i}`,
                ])
            }

            // Enumerate owner's tokens
            const ownerBalance = await erc721.read.balanceOf([owner.account.address])
            const ownerTokenIds: bigint[] = []
            for (let i = 0; i < Number(ownerBalance); i++) {
                const tokenId = await erc721.read.tokenOfOwnerByIndex([
                    owner.account.address,
                    BigInt(i),
                ])
                ownerTokenIds.push(tokenId)
            }

            assert.deepEqual(ownerTokenIds, [0n, 1n, 2n], 'Owner should have tokens 0, 1, 2')

            // Enumerate user's tokens
            const userBalance = await erc721.read.balanceOf([user.account.address])
            const userTokenIds: bigint[] = []
            for (let i = 0; i < Number(userBalance); i++) {
                const tokenId = await erc721.read.tokenOfOwnerByIndex([
                    user.account.address,
                    BigInt(i),
                ])
                userTokenIds.push(tokenId)
            }

            assert.deepEqual(userTokenIds, [3n, 4n], 'User should have tokens 3, 4')
        })
    })
})
