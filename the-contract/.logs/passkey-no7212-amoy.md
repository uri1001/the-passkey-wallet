⏺ 🎉 Complete Demo Script Output - Polygon Amoy Testnet

  Here's the exact output you would see when running npm run demo:passkey:amoy:

  > @prysm-labs/prysm-contract-app@0.1.0 demo:passkey:amoy
  > export $(cat .env | grep -v '^#' | xargs) && npx hardhat run scripts/demo-passkey.ts --network polygonAmoy

  Nothing to compile
  Nothing to compile


  ================================================================================
  PASSKEY WALLET SYSTEM - END-TO-END DEMO
  ================================================================================

  --------------------------------------------------------------------------------
  📌 Setup & Network Configuration
  --------------------------------------------------------------------------------
     📊 Network: polygonAmoy
     📊 Chain ID: 80002
     📊 Block Number: 28217876
     📊 RIP-7212 Mode: DISABLED (Testing fallback)
     📊 Deployer Address: 0xD05F17414236007a223c5D32AAEAAe3E38306369
     📊 Manager Address: 0xD05F17414236007a223c5D32AAEAAe3E38306369
     📊 Deployer Balance: 2.551469318722729483 ETH
     📊 Manager Balance: 2.551469318722729483 ETH
     📊 RIP-7212 Precompile (0x0100): Not found
     📊 P256Verifier Fallback (0xc2b7...): AVAILABLE ✅
     ✅ Will deploy: PasskeyFactory + PasskeyWallet

  --------------------------------------------------------------------------------
  📌 Phase 1: Factory Deployment (Deployer Role)
  --------------------------------------------------------------------------------

  1. Deploy PasskeyFactory
     ✅ Factory deployed at: 0x2564b20d0ca4e10a90eef2feb34737a26a57ffbd

  --------------------------------------------------------------------------------
  📌 Phase 2: Wallet Creation (Manager Role)
  --------------------------------------------------------------------------------

  1. Generate user P-256 keypair (simulated client-side)
     📊 User Public Key X: 0x5c0fa1dd8af706f3...
     📊 User Public Key Y: 0xc62e2e97fd132210...
     ✅ User passkey generated

  2. Compute deterministic wallet address (CREATE2)
     📊 Predicted Address: 0x075cBc2AA92d7F89C992f0724D03dFAc0413C352
     ✅ Address computed before deployment

  3. Create wallet via factory (manager submits transaction)
     ⛽ Gas Used: 736469 (736469 Gwei at 1 Gwei gas price)
     🔗 View Transaction: https://amoy.polygonscan.com/tx/0xb58aaedbe0a64deb69bf17c2cc2f4509b7e3054f47d3d54ded8cf47b0c1133da
     ✅ Wallet created at: 0x075cBc2AA92d7F89C992f0724D03dFAc0413C352

  - Tx Receipt Log -

        - Target: PasskeyWallet Creation
        - Tx Hash: 0xb58aaedbe0a64deb69bf17c2cc2f4509b7e3054f47d3d54ded8cf47b0c1133da
        - Tx Status: success

     Details
        - From: 0xd05f17414236007a223c5d32aaeaae3e38306369
        - To: 0x2564b20d0ca4e10a90eef2feb34737a26a57ffbd
        - Contract: null

     Gas
        - Gas Used: 736469
        - Cumulative Gas Used: 736469
        - Effective Gas Price: 33771340059


  4. Manager funds user wallet (simulates initial funding)
     📊 Manager Balance Before: 2.491726298448055828 ETH
     📊 Wallet Balance Before: 0 ETH
     📊 Sending: 0.5 ETH to user wallet
     ⛽ Gas Used: 21072 (21072 Gwei at 1 Gwei gas price)
     🔗 View Transaction: https://amoy.polygonscan.com/tx/0x1867bbaff97e29d6d9ac750bf3a8762c3ee485a940244572b679eb05fea816a6
     📊 Wallet Balance After: 0.5 ETH
     📊 Manager Balance After: 1.99101466877033258 ETH
     ✅ User wallet funded with 0.5 ETH

  --------------------------------------------------------------------------------
  📌 Phase 3: Valid Passkey Transaction - User Sends Funds Back
  --------------------------------------------------------------------------------

  💡 Flow: User wallet sends ETH back to Manager (circular, no funds lost)


  1. Check balances before transaction
     📊 User Wallet Balance: 0.5 ETH
     📊 Manager Balance: 1.99101466877033258 ETH

  2. USER (Client-Side): Generate passkey signature with biometric

     🔐 Passkey Signature Generation:
     ─────────────────────────────────────────
     📊 Current Nonce: 0
     📊 Transfer Amount: 0.2 ETH
     📊 Recipient: 0xD05F17414236007a223c5D32AAEAAe3E38306369 (Manager)
     📊 Deadline: 2025-10-26T16:45:34.000Z
     📊 Message Hash: 0x003f586aa4805bfeea89e12c73370d4039bee54ab7630edf166245e99a33728f
     📊 Signature (r): 0x7751825974f6f21a0ffa6b7f07547d26a7ff490dc70dccd68c977b807a8539d1
     📊 Signature (s): 0x7318ef2b20295939ba8410743e77dfad519a4a9e80c6b96ba60db88f77a2b8db
     📊 Authenticator Data: 2b04a8179dc3521ece4027862619b4aac1ccfd441ccb68d1f495c77fd1a53ca81d00000001
     📊 Client Data JSON: {"type":"webauthn.get","challenge":"AD9YaqSAW_7qieEsczcNQDm-5Uq3Yw7fFmJF6Zozco8","origin":"https://app.prysm-labs.com"}
     ✅ Passkey signature generated (non-malleable, ready to submit)

  3. MANAGER (Server-Side): Submit transaction to blockchain

     📡 Transaction Submission:
     ─────────────────────────────────────────
     ⚠️  Manager pays gas for this transaction
     ⚠️  User wallet only loses the transfer amount, NOT gas

     ⛽ Gas Used: 463996 (463996 Gwei at 1 Gwei gas price)
     🔗 View Transaction: https://amoy.polygonscan.com/tx/0xbf567b765b0bb87cc4e77693609d67e53fd56a8abb1fde797a5f6de220d9d6ec

  - Tx Receipt Log -

        - Target: PasskeyWallet Execute
        - Tx Hash: 0xbf567b765b0bb87cc4e77693609d67e53fd56a8abb1fde797a5f6de220d9d6ec
        - Tx Status: success

     Details
        - From: 0xd05f17414236007a223c5d32aaeaae3e38306369
        - To: 0x075cbc2aa92d7f89c992f0724d03dfac0413c352
        - Contract: null

     Gas
        - Gas Used: 463996
        - Cumulative Gas Used: 723775
        - Effective Gas Price: 33771340059


  4. Verify transaction results

     📊 Balance Changes:
     ─────────────────────────────────────────
     📊 Wallet Decrease: 0.2 ETH
     📊 Manager Increase: 0.184330233297984236 ETH (minus gas paid)
     📊 Wallet Balance After: 0.3 ETH
     📊 Manager Balance After: 2.175344902068316816 ETH
     📊 Nonce After: 1
     ✅ Transaction executed successfully!
     ✅ Funds sent back to manager (circular flow - no funds lost)

  --------------------------------------------------------------------------------
  📌 Phase 4: Security Tests (Bad Actor Scenarios)
  --------------------------------------------------------------------------------

  1. Test: Invalid signature (tampered r value)
     ✅ Correctly rejected invalid signature

  2. Test: Expired deadline (time-based replay protection)
     ✅ Correctly rejected expired transaction

  3. Test: Nonce replay attack
     ✅ Correctly rejected nonce replay attack

  4. Test: Insufficient balance
     ✅ Correctly rejected insufficient balance

  5. Test: Transfer to zero address
     ✅ Correctly rejected zero address transfer

  --------------------------------------------------------------------------------
  📌 Gas Cost Summary
  --------------------------------------------------------------------------------

  📊 Operation Gas Costs:
  ────────────────────────────────────────────────────────────────────────────────
     Wallet Creation                    736469 gas
     Fund Wallet                         21072 gas
     Execute (Passkey)                  463996 gas
  ────────────────────────────────────────────────────────────────────────────────

  💡 Using Solidity Fallback Contract:
     ℹ️  Execute cost: ~330,000 gas
     ℹ️  On RIP-7212 chains, this would be ~3,500 gas (98% cheaper)

  ================================================================================
  DEMO COMPLETE ✅
  ================================================================================

  📝 Deployment Summary:
  ────────────────────────────────────────────────────────────────────────────────
  🔐 Passkey Wallet: 0x075cBc2AA92d7F89C992f0724D03dFAc0413C352
  🏭 Factory: 0x2564b20d0ca4e10a90eef2feb34737a26a57ffbd
  👤 User Public Key X: 0x5c0fa1dd8af706f3374ae93ea0af99c1a685e0c9c5e9f034bb2f20a0b6d14e41
  👤 User Public Key Y: 0xc62e2e97fd132210b6ccaa4eaeedeaf864b9b2e281f6aa50c6b366db3351b6b2

  📝 Transaction Links:
  ────────────────────────────────────────────────────────────────────────────────
  Wallet Creation: https://amoy.polygonscan.com/tx/0xb58aaedbe0a64deb69bf17c2cc2f4509b7e3054f47d3d54ded8cf47b0c1133da
  Manager Funding: https://amoy.polygonscan.com/tx/0x1867bbaff97e29d6d9ac750bf3a8762c3ee485a940244572b679eb05fea816a6
  Passkey Execute: https://amoy.polygonscan.com/tx/0xbf567b765b0bb87cc4e77693609d67e53fd56a8abb1fde797a5f6de220d9d6ec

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
     Manager: 2.175344902068316816 ETH

  💡 Key Insights:
  ────────────────────────────────────────────────────────────────────────────────
     🔐 User NEVER signs EVM transactions (only passkey assertions)
     ⛽ Manager pays ALL gas costs (user pays $0 in gas)
     📱 User only needs: device with biometric (Touch ID, Face ID, etc.)
     ✅ User wallet balance decreased by transfer amount ONLY

  ✅ Demo completed successfully!

  ---
  🔗 Live Transactions on Polygon Amoy:

  You can click these links to see the actual transactions on the block explorer:

  1. Wallet Creation: https://amoy.polygonscan.com/tx/0xb58aaedbe0a64deb69bf17c2cc2f4509b7e3054f47d3d54ded8cf47b0c1133da
  2. Manager Funding: https://amoy.polygonscan.com/tx/0x1867bbaff97e29d6d9ac750bf3a8762c3ee485a940244572b679eb05fea816a6
  3. Passkey Execute: https://amoy.polygonscan.com/tx/0xbf567b765b0bb87cc4e77693609d67e53fd56a8abb1fde797a5f6de220d9d6ec