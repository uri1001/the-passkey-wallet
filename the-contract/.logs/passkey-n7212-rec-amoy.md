================================================================================
PASSKEY WALLET SYSTEM - END-TO-END DEMO
================================================================================

--------------------------------------------------------------------------------
📌 Setup & Network Configuration
--------------------------------------------------------------------------------
   📊 Network: polygonAmoy
   📊 Chain ID: 80002
   📊 Block Number: 28219190
   📊 RIP-7212 Mode: DISABLED (Testing fallback)
   📊 Deployer Address: 0xD05F17414236007a223c5D32AAEAAe3E38306369
   📊 Manager Address: 0xD05F17414236007a223c5D32AAEAAe3E38306369
   📊 Deployer Balance: 1.804321372068316816 ETH
   📊 Manager Balance: 1.804321372068316816 ETH
   📊 Keypair Mode: HARDCODED (Recoverable)

   ⚠️  WARNING: Using publicly known P-256 keypair!
   ⚠️  Private Key: deadbeefdeadbeefdeadbeefdeadbeefcafebabecafebabecafebabecafebabe
   ⚠️  Funds can be recovered, but anyone can access this wallet!
   ⚠️  TESTNET ONLY - Never use on mainnet!

   📊 RIP-7212 Precompile (0x0100): Not found
   📊 P256Verifier Fallback (0xc2b7...): AVAILABLE ✅
   ✅ Will deploy: PasskeyFactory + PasskeyWallet

--------------------------------------------------------------------------------
📌 Phase 1: Factory Deployment (Deployer Role)
--------------------------------------------------------------------------------

1. Deploy PasskeyFactory
   ✅ Factory deployed at: 0xd1c358059ab95835b15e2d321de053c5bd39dbf5

--------------------------------------------------------------------------------
📌 Phase 2: Wallet Creation (Manager Role)
--------------------------------------------------------------------------------

1. Load hardcoded P-256 keypair (recoverable)
   📊 User Public Key X: 0x9207bd12bfe0671d...
   📊 User Public Key Y: 0x4aff4e171253d06c...
   📊 Private Key: 0xdeadbeefdeadbeefdeadbeefdeadbeefcafebabecafebabecafebabecafebabe
   ✅ Hardcoded keypair loaded (funds can be recovered later)

2. Compute deterministic wallet address (CREATE2)
   📊 Predicted Address: 0x230990760547043257DB54130efE27f2e2EFFA4B
   ✅ Address computed before deployment

3. Create wallet via factory (manager submits transaction)
   ⛽ Gas Used: 736469 (736469 Gwei at 1 Gwei gas price)
   🔗 View Transaction: https://amoy.polygonscan.com/tx/0x1d1b6644209a3edac98bf8bc8fc24386e103f9f56f3409b8cb33d88822727c5f
   ✅ Wallet created at: 0x230990760547043257DB54130efE27f2e2EFFA4B

- Tx Receipt Log -

      - Target: PasskeyWallet Creation
      - Tx Hash: 0x1d1b6644209a3edac98bf8bc8fc24386e103f9f56f3409b8cb33d88822727c5f
      - Tx Status: success

   Details
      - From: 0xd05f17414236007a223c5d32aaeaae3e38306369
      - To: 0xd1c358059ab95835b15e2d321de053c5bd39dbf5
      - Contract: null

   Gas
      - Gas Used: 736469
      - Cumulative Gas Used: 1199766
      - Effective Gas Price: 30060428380


4. Manager funds user wallet (simulates initial funding)
   📊 Manager Balance Before: 1.751205518374674308 ETH
   📊 Wallet Balance Before: 0 ETH
   📊 Sending: 0.5 ETH to user wallet
   ⛽ Gas Used: 21072 (21072 Gwei at 1 Gwei gas price)
   🔗 View Transaction: https://amoy.polygonscan.com/tx/0xa2c43c8935c5b0fd4d1ccf5844e57ac35c7e8ac178bc0b93272ae5182827085c
   📊 Wallet Balance After: 0.5 ETH
   📊 Manager Balance After: 1.250572085027850948 ETH
   ✅ User wallet funded with 0.5 ETH

--------------------------------------------------------------------------------
📌 Phase 3: Valid Passkey Transaction - User Sends Funds Back
--------------------------------------------------------------------------------

💡 Flow: User wallet sends ETH back to Manager (circular, no funds lost)


1. Check balances before transaction
   📊 User Wallet Balance: 0.5 ETH
   📊 Manager Balance: 1.250572085027850948 ETH

2. USER (Client-Side): Generate passkey signature with biometric

   🔐 Passkey Signature Generation:
   ─────────────────────────────────────────
   📊 Current Nonce: 0
   📊 Transfer Amount: 0.2 ETH
   📊 Recipient: 0xD05F17414236007a223c5D32AAEAAe3E38306369 (Manager)
   📊 Deadline: 2025-10-26T17:29:25.000Z
   📊 Message Hash: 0x1ad9d5e146f0ecb13b5b1cc3027be5713fa1953d4114ee788eda34a7289c011d
   📊 Signature (r): 0x41de0e9e17c1e3728eb43bb36da73935e601a3d7e4f66a8ea3beb5599d33bab6
   📊 Signature (s): 0x21540b7d9076896f8e4408138ab0541864f52dee4056afc18ade108d67626640
   📊 Authenticator Data: 2b04a8179dc3521ece4027862619b4aac1ccfd441ccb68d1f495c77fd1a53ca81d00000001
   📊 Client Data JSON: {"type":"webauthn.get","challenge":"GtnV4Ubw7LE7WxzDAnvlcT-hlT1BFO54jto0pyicAR0","origin":"https://app.prysm-labs.com"}
   ✅ Passkey signature generated (non-malleable, ready to submit)

3. MANAGER (Server-Side): Submit transaction to blockchain

   📡 Transaction Submission:
   ─────────────────────────────────────────
   ⚠️  Manager pays gas for this transaction
   ⚠️  User wallet only loses the transfer amount, NOT gas

   ⛽ Gas Used: 463871 (463871 Gwei at 1 Gwei gas price)
   🔗 View Transaction: https://amoy.polygonscan.com/tx/0xeb1f84f13c1894723cb3f2b32328467f251bb0cecab4f0a5e339796e95cc13d1

- Tx Receipt Log -

      - Target: PasskeyWallet Execute
      - Tx Hash: 0xeb1f84f13c1894723cb3f2b32328467f251bb0cecab4f0a5e339796e95cc13d1
      - Tx Status: success

   Details
      - From: 0xd05f17414236007a223c5d32aaeaae3e38306369
      - To: 0x230990760547043257db54130efe27f2e2effa4b
      - Contract: null

   Gas
      - Gas Used: 463871
      - Cumulative Gas Used: 463871
      - Effective Gas Price: 34986781789


4. Verify transaction results

   📊 Balance Changes:
   ─────────────────────────────────────────
   📊 Wallet Decrease: 0.2 ETH
   📊 Manager Increase: 0.183770646544754781 ETH (minus gas paid)
   📊 Wallet Balance After: 0.3 ETH
   📊 Manager Balance After: 1.434342731572605729 ETH
   📊 Nonce After: 1
   ✅ Transaction executed successfully!
   ✅ Funds sent back to manager (circular flow - no funds lost)

--------------------------------------------------------------------------------
📌 Phase 4: Security Tests (Bad Actor Scenarios)
--------------------------------------------------------------------------------

1. Test: Invalid signature (tampered r value)
   🧪 Attempting to execute with tampered signature (r + 1)...
   📋 Contract Reverted: YES
   📋 Error Message: The contract function "execute" reverted.
   📋 Error Type: InvalidSignature()
   ✅ ✅ Correctly rejected invalid signature

2. Test: Expired deadline (time-based replay protection)
   🧪 Attempting transaction with deadline 1 hour in the past...
   📊 Current time: 2025-10-26T16:29:33.158Z
   📊 Deadline: 2025-10-26T15:29:33.000Z
   📋 Contract Reverted: YES
   📋 Error Message: The contract function "execute" reverted.
   📋 Error Type: TransactionExpired()
   ✅ ✅ Correctly rejected expired transaction

3. Test: Nonce replay attack
   🧪 Attempting to replay transaction with old nonce (0)...
   📊 Current nonce: 1
   📊 Replay nonce: 0 (old)
   📋 Contract Reverted: YES
   📋 Error Message: The contract function "execute" reverted.
   📋 Error Type: InvalidSignature() (nonce mismatch in signature)
   ✅ ✅ Correctly rejected nonce replay attack

4. Test: Insufficient balance
   🧪 Attempting to send more ETH than wallet has...
   📊 Wallet balance: 0.3 ETH
   📊 Trying to send: 100 ETH
   📋 Contract Reverted: YES
   📋 Error Message: The contract function "execute" reverted.
   📋 Error Type: TransactionFailed() (insufficient balance)
   ✅ ✅ Correctly rejected insufficient balance

5. Test: Transfer to zero address
   🧪 Attempting to send ETH to zero address...
   📊 Recipient: 0x0000000000000000000000000000000000000000
   📋 Contract Reverted: YES
   📋 Error Message: The contract function "execute" reverted.
   📋 Error Type: ZeroAddressNotAllowed()
   ✅ ✅ Correctly rejected zero address transfer

--------------------------------------------------------------------------------
📌 Gas Cost Summary
--------------------------------------------------------------------------------

📊 Operation Gas Costs:
────────────────────────────────────────────────────────────────────────────────
   Wallet Creation                    736469 gas
   Fund Wallet                         21072 gas
   Execute (Passkey)                  463871 gas
────────────────────────────────────────────────────────────────────────────────

💡 Using Solidity Fallback Contract:
   ℹ️  Execute cost: ~330,000 gas
   ℹ️  On RIP-7212 chains, this would be ~3,500 gas (98% cheaper)

================================================================================
DEMO COMPLETE ✅
================================================================================

📝 Deployment Summary:
────────────────────────────────────────────────────────────────────────────────
🔐 Passkey Wallet: 0x230990760547043257DB54130efE27f2e2EFFA4B
🏭 Factory: 0xd1c358059ab95835b15e2d321de053c5bd39dbf5
👤 User Public Key X: 0x9207bd12bfe0671d1014c76947770bc4db8d60447012f1dacfd0c936c5445666
👤 User Public Key Y: 0x4aff4e171253d06cbf8307a704d5bc4d55fb90f8fcfd95b882c94896705bf948

📝 Transaction Links:
────────────────────────────────────────────────────────────────────────────────
Wallet Creation: https://amoy.polygonscan.com/tx/0x1d1b6644209a3edac98bf8bc8fc24386e103f9f56f3409b8cb33d88822727c5f
Manager Funding: https://amoy.polygonscan.com/tx/0xa2c43c8935c5b0fd4d1ccf5844e57ac35c7e8ac178bc0b93272ae5182827085c
Passkey Execute: https://amoy.polygonscan.com/tx/0xeb1f84f13c1894723cb3f2b32328467f251bb0cecab4f0a5e339796e95cc13d1

📝 Test Results:
────────────────────────────────────────────────────────────────────────────────
   ✅ Factory deployed successfully
   ✅ Wallet created with CREATE2 determinism
   ✅ Manager funded user wallet
   ✅ Passkey transaction executed
   ✅ Funds returned to manager (circular flow)
   ✅ All 5 security tests passed
   ✅ Gas costs measured

📝 Final Balances:
────────────────────────────────────────────────────────────────────────────────
   User Wallet: 0.3 ETH
   Manager: 1.434342731572605729 ETH

💡 Key Insights:
────────────────────────────────────────────────────────────────────────────────
   🔐 User NEVER signs EVM transactions (only passkey assertions)
   ⛽ Manager pays ALL gas costs (user pays $0 in gas)
   📱 User only needs: device with biometric (Touch ID, Face ID, etc.)
   ✅ User wallet balance decreased by transfer amount ONLY

💰 Fund Recovery:
────────────────────────────────────────────────────────────────────────────────
   ✅ Funds CAN be recovered from this wallet!
   📋 Private Key: 0xdeadbeefdeadbeefdeadbeefdeadbeefcafebabecafebabecafebabecafebabe
   📋 Wallet Address: 0x230990760547043257DB54130efE27f2e2EFFA4B
   📋 Remaining Balance: 0.3 ETH

   To recover funds, use this private key with createWebAuthnAssertion()
   and send remaining balance back to deployer.

✅ Demo completed successfully!
