================================================================================
PASSKEY WALLET SYSTEM - END-TO-END DEMO
================================================================================

--------------------------------------------------------------------------------
📌 Setup & Network Configuration
--------------------------------------------------------------------------------
   📊 Network: polygonAmoy
   📊 Chain ID: 80002
   📊 Block Number: 28219315
   📊 RIP-7212 Mode: ENABLED (Testing precompile)
   📊 Deployer Address: 0xD05F17414236007a223c5D32AAEAAe3E38306369
   📊 Manager Address: 0xD05F17414236007a223c5D32AAEAAe3E38306369
   📊 Deployer Balance: 1.434342731572605729 ETH
   📊 Manager Balance: 1.434342731572605729 ETH
   📊 Keypair Mode: HARDCODED (Recoverable)

   ⚠️  WARNING: Using publicly known P-256 keypair!
   ⚠️  Private Key: deadbeefdeadbeefdeadbeefdeadbeefcafebabecafebabecafebabecafebabe
   ⚠️  Funds can be recovered, but anyone can access this wallet!
   ⚠️  TESTNET ONLY - Never use on mainnet!

   📊 RIP-7212 Precompile (0x0100): Not found
   📊 P256Verifier Fallback (0xc2b7...): AVAILABLE ✅
   ✅ Will deploy: PasskeyFactory7212 + PasskeyWallet7212

--------------------------------------------------------------------------------
📌 Phase 1: Factory Deployment (Deployer Role)
--------------------------------------------------------------------------------

1. Deploy PasskeyFactory7212
   ✅ Factory deployed at: 0xa0e951982a746dd56fa37a6ad8436c939c4d46b8

--------------------------------------------------------------------------------
📌 Phase 2: Wallet Creation (Manager Role)
--------------------------------------------------------------------------------

1. Load hardcoded P-256 keypair (recoverable)
   📊 User Public Key X: 0x9207bd12bfe0671d...
   📊 User Public Key Y: 0x4aff4e171253d06c...
   📊 Private Key: 0xdeadbeefdeadbeefdeadbeefdeadbeefcafebabecafebabecafebabecafebabe
   ✅ Hardcoded keypair loaded (funds can be recovered later)

2. Compute deterministic wallet address (CREATE2)
   📊 Predicted Address: 0x58a6d0D302613843d33255F7eDA7b9D90c304de7
   ✅ Address computed before deployment

3. Create wallet via factory (manager submits transaction)
   ⛽ Gas Used: 934630 (934630 Gwei at 1 Gwei gas price)
   🔗 View Transaction: https://amoy.polygonscan.com/tx/0x75a13915cea574b4b2c94ed7a3cb015df1254d89a014f3c791b286507a91469f
   ✅ Wallet created at: 0x58a6d0D302613843d33255F7eDA7b9D90c304de7

- Tx Receipt Log -

      - Target: PasskeyWallet Creation
      - Tx Hash: 0x75a13915cea574b4b2c94ed7a3cb015df1254d89a014f3c791b286507a91469f
      - Tx Status: success

   Details
      - From: 0xd05f17414236007a223c5d32aaeaae3e38306369
      - To: 0xa0e951982a746dd56fa37a6ad8436c939c4d46b8
      - Contract: null

   Gas
      - Gas Used: 934630
      - Cumulative Gas Used: 934630
      - Effective Gas Price: 35361487524


4. Manager funds user wallet (simulates initial funding)
   📊 Manager Balance Before: 1.357768744370075772 ETH
   📊 Wallet Balance Before: 0 ETH
   📊 Sending: 0.5 ETH to user wallet
   ⛽ Gas Used: 21055 (21055 Gwei at 1 Gwei gas price)
   🔗 View Transaction: https://amoy.polygonscan.com/tx/0x8ca4c12ed4c878ac337cc9397f3578c0cd837e3b33780f7ca2f874dee5190f29
   📊 Wallet Balance After: 0.5 ETH
   📊 Manager Balance After: 0.857024208250257952 ETH
   ✅ User wallet funded with 0.5 ETH

--------------------------------------------------------------------------------
📌 Phase 3: Valid Passkey Transaction - User Sends Funds Back
--------------------------------------------------------------------------------

💡 Flow: User wallet sends ETH back to Manager (circular, no funds lost)


1. Check balances before transaction
   📊 User Wallet Balance: 0.5 ETH
   📊 Manager Balance: 0.857024208250257952 ETH

2. USER (Client-Side): Generate passkey signature with biometric

   🔐 Passkey Signature Generation:
   ─────────────────────────────────────────
   📊 Current Nonce: 0
   📊 Transfer Amount: 0.2 ETH
   📊 Recipient: 0xD05F17414236007a223c5D32AAEAAe3E38306369 (Manager)
   📊 Deadline: 2025-10-26T17:33:30.000Z
   📊 Message Hash: 0x0d5877900a15e7daf367a192ba1900fdbe878b725727190fc8b6570835e2feab
   📊 Signature (r): 0x22b135868192cc947b259d9d669f54937c673dc0c942e5be29381cdfbf3d28a0
   📊 Signature (s): 0x5c42efd888ca63e786ad08868db905af564cf07aaf6b2bedb2f1d72f64870768
   📊 Authenticator Data: 2b04a8179dc3521ece4027862619b4aac1ccfd441ccb68d1f495c77fd1a53ca81d00000001
   📊 Client Data JSON: {"type":"webauthn.get","challenge":"DVh3kAoV59rzZ6GSuhkA_b6Hi3JXJxkPyLZXCDXi_qs","origin":"https://app.prysm-labs.com"}
   ✅ Passkey signature generated (non-malleable, ready to submit)

3. MANAGER (Server-Side): Submit transaction to blockchain

   📡 Transaction Submission:
   ─────────────────────────────────────────
   ⚠️  Manager pays gas for this transaction
   ⚠️  User wallet only loses the transfer amount, NOT gas

   ⛽ Gas Used: 126521 (126521 Gwei at 1 Gwei gas price)
   🔗 View Transaction: https://amoy.polygonscan.com/tx/0xd7706aff65e6fba49b01c3d0a04edd4cacfe223793bab88b4f1477f30ec72634

- Tx Receipt Log -

      - Target: PasskeyWallet Execute
      - Tx Hash: 0xd7706aff65e6fba49b01c3d0a04edd4cacfe223793bab88b4f1477f30ec72634
      - Tx Status: success

   Details
      - From: 0xd05f17414236007a223c5d32aaeaae3e38306369
      - To: 0x58a6d0d302613843d33255f7eda7b9d90c304de7
      - Contract: null

   Gas
      - Gas Used: 126521
      - Cumulative Gas Used: 126521
      - Effective Gas Price: 35361487524


4. Verify transaction results

   📊 Balance Changes:
   ─────────────────────────────────────────
   📊 Wallet Decrease: 0.2 ETH
   📊 Manager Increase: 0.195526029236975996 ETH (minus gas paid)
   📊 Wallet Balance After: 0.3 ETH
   📊 Manager Balance After: 1.052550237487233948 ETH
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
   📊 Current time: 2025-10-26T16:33:36.015Z
   📊 Deadline: 2025-10-26T15:33:36.000Z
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
   Wallet Creation                    934630 gas
   Fund Wallet                         21055 gas
   Execute (Passkey)                  126521 gas
────────────────────────────────────────────────────────────────────────────────

💡 Using Solidity Fallback Contract:
   ℹ️  Execute cost: ~330,000 gas
   ℹ️  On RIP-7212 chains, this would be ~3,500 gas (98% cheaper)

================================================================================
DEMO COMPLETE ✅
================================================================================

📝 Deployment Summary:
────────────────────────────────────────────────────────────────────────────────
🔐 Passkey Wallet: 0x58a6d0D302613843d33255F7eDA7b9D90c304de7
🏭 Factory: 0xa0e951982a746dd56fa37a6ad8436c939c4d46b8
👤 User Public Key X: 0x9207bd12bfe0671d1014c76947770bc4db8d60447012f1dacfd0c936c5445666
👤 User Public Key Y: 0x4aff4e171253d06cbf8307a704d5bc4d55fb90f8fcfd95b882c94896705bf948

📝 Transaction Links:
────────────────────────────────────────────────────────────────────────────────
Wallet Creation: https://amoy.polygonscan.com/tx/0x75a13915cea574b4b2c94ed7a3cb015df1254d89a014f3c791b286507a91469f
Manager Funding: https://amoy.polygonscan.com/tx/0x8ca4c12ed4c878ac337cc9397f3578c0cd837e3b33780f7ca2f874dee5190f29
Passkey Execute: https://amoy.polygonscan.com/tx/0xd7706aff65e6fba49b01c3d0a04edd4cacfe223793bab88b4f1477f30ec72634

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
   Manager: 1.052550237487233948 ETH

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
   📋 Wallet Address: 0x58a6d0D302613843d33255F7eDA7b9D90c304de7
   📋 Remaining Balance: 0.3 ETH

   To recover funds, use this private key with createWebAuthnAssertion()
   and send remaining balance back to deployer.

✅ Demo completed successfully!
