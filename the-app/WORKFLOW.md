# PASSKEY WALLET - FRONTEND WORKFLOW

Concise documentation of key processes in prysm-client-app for the passkey wallet demo.

---

## SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│  BROWSER                                                    │
│  - WebAuthn API (Touch ID/Face ID)                         │
│  - React Frontend (Next.js 15 + TypeScript + Viem)         │
└─────────────────────────────────────────────────────────────┘
                         ↕ HTTPS (Server Actions)
┌─────────────────────────────────────────────────────────────┐
│  SERVER (Next.js)                                           │
│  - Deployer Private Key (pays ALL gas)                     │
│  - Viem Wallet Client                                       │
└─────────────────────────────────────────────────────────────┘
                         ↕ JSON-RPC
┌─────────────────────────────────────────────────────────────┐
│  POLYGON AMOY TESTNET (Chain ID: 80002)                    │
│  - PasskeyFactory7212: 0xa0e951982a746dd56fa37a6ad8436c93  │
│  - PasskeyWallet7212: (deployed per user)                   │
│  - P256Verifier: 0xc2b78104... (RIP-7212 fallback)         │
└─────────────────────────────────────────────────────────────┘
```

**Key Insight:** User pays $0 in gas. Server pays ALL gas costs.

---

## GAS PAYMENT MODEL

| Operation | Gas Cost | Paid By | User Pays |
|-----------|----------|---------|-----------|
| Wallet Deployment | ~934k | Server | $0 |
| Transaction Execute | ~126k | Server | $0 |
| ETH Transfer Amount | 0 gas | User | Transfer amount ONLY |

**Example:** Send 0.04 POL → User loses 0.04 POL (no gas!), Server pays ~0.0044 POL gas

---

## PROCESS 1: WALLET DISCOVERY (Auto-Load)

**Purpose:** Load user's wallets on page reload without re-deploying

**Flow:**
```
1. User logs in → Get session email
2. Load passkeys from better-auth
3. Check localStorage: prysm_wallets_{email}
   ├─ Found → Load wallets (INSTANT)
   │         Refresh balances in background
   └─ Not found → Discover from blockchain:
                  For each passkey:
                    - Compute address (CREATE2)
                    - Check if deployed (getBytecode)
                    - If deployed: fetch balance, add to list
                  Save to localStorage

4. Display: wallet.address, wallet.balance, wallet.passkeyName
```

**Files:**
- `src/lib/blockchain/wallet-discovery.ts` - Discovery logic
- `src/lib/blockchain/wallet-checker.ts` - Bytecode check
- `src/lib/storage/wallet-storage.ts` - localStorage helpers
- `src/hooks/useWallet.ts` - Auto-discovery on mount

**Technical:**
```typescript
// Compute deterministic address
const salt = keccak256(toBytes(userEmail))
const address = await factory.computeAddress(publicKeyX, publicKeyY, salt)

// Check if deployed
const code = await publicClient.getBytecode({ address })
const deployed = code && code !== '0x' && code.length > 10

// Save to localStorage
localStorage.setItem(`prysm_wallets_${email}`, JSON.stringify(wallets))
```

**Result:** Wallet auto-loads on page reload, shows correct balance

---

## PROCESS 2: WALLET DEPLOYMENT

**Purpose:** Deploy PasskeyWallet7212 contract controlled by user's passkey

**Flow:**
```
1. User clicks "Create Wallet"
2. Frontend: Extract P-256 public key from passkey (COSE format)
3. Frontend: Compute predicted address (CREATE2)
4. Server: Deploy via factory.createWallet(publicKeyX, publicKeyY, salt)
   - Server pays gas (~934k gas)
5. Frontend: Verify deployed address matches prediction
6. Frontend: Add to wallets array + save to localStorage
```

**Key Code:**
```typescript
// Public key extraction
const decoded = decodeCredentialPublicKey(Buffer.from(cosePublicKey, 'base64'))
const x = '0x' + Buffer.from(decoded.get(-2)).toString('hex')
const y = '0x' + Buffer.from(decoded.get(-3)).toString('hex')

// Salt generation
const salt = keccak256(toBytes(userEmail))

// Server deploys (pays gas)
const txHash = await walletClient.writeContract({
  address: FACTORY_ADDRESS,
  abi: PASSKEY_FACTORY_ABI,
  functionName: 'createWallet',
  args: [BigInt(x), BigInt(y), salt],
})
```

**Gas Cost:** ~934k gas (PAID BY SERVER)

---

## PROCESS 3: TRANSACTION EXECUTION

**Purpose:** Send ETH signed with passkey (user pays transfer amount, server pays gas)

**Flow:**
```
1. User enters: recipient, amount
2. Frontend: Get nonce, calculate deadline
3. Frontend: Create message hash (EIP-191, 9 parameters)
4. Browser: Sign with WebAuthn (Touch ID prompt)
5. Frontend: Parse signature (ASN.1 DER → r, s)
6. Frontend: Normalize s (prevent malleability)
7. Frontend: Format WebAuthnAuth struct
8. Server: Call wallet.execute(..., webAuthnSignature)
   - Server pays gas (~126k gas)
9. Contract: Validate signature, execute transfer
10. Frontend: Load transaction history
```

**Message Hash (CRITICAL - must match contract):**
```typescript
const packed = concat([
  toBytes('0x1901'),                          // EIP-191 prefix
  numberToBytes(BigInt(chainId), {size: 32}), // Chain ID: 80002
  toBytes(walletAddress.toLowerCase()),       // Wallet address
  toBytes(to.toLowerCase()),                  // Recipient
  numberToBytes(value, {size: 32}),           // Amount (wei)
  new Uint8Array(0),                          // Data (empty)
  numberToBytes(gasLimit, {size: 32}),        // Gas limit (0 = all)
  numberToBytes(BigInt(deadline), {size: 32}),// Deadline (timestamp + 3600)
  numberToBytes(nonce, {size: 32}),           // Nonce (replay protection)
])
const messageHash = keccak256(packed)
```

**WebAuthnAuth Struct:**
```typescript
{
  authenticatorData: hex,           // 37 bytes: rpIdHash(32) + flags(1) + signCount(4)
  clientDataJSON: string,            // JSON: {"type":"webauthn.get","challenge":"...","origin":"..."}
  challengeLocation: bigint,         // Byte offset of "challenge" key
  responseTypeLocation: bigint,      // Byte offset of "type" key
  r: bigint,                         // Signature r
  s: bigint,                         // Signature s (normalized, s ≤ n/2)
}
```

**Gas Cost:** ~126k gas (PAID BY SERVER)

---

## PROCESS 4: TRANSACTION HISTORY LOADING

**Purpose:** Load past transactions from blockchain events

**Flow:**
```
1. User's wallet address known
2. Get current block number
3. Calculate fromBlock (current - 1M blocks = ~23 days)
4. Query TransactionExecuted events
5. Parse into transaction list
6. Display in UI
```

**Block Range Optimization:**
```typescript
// CRITICAL: Query recent blocks only (not 'earliest')
const currentBlock = await publicClient.getBlockNumber()
const fromBlock = currentBlock > BigInt(1000000)
  ? currentBlock - BigInt(1000000)  // Last 1M blocks (~23 days)
  : BigInt(0)

const logs = await publicClient.getLogs({
  address: walletAddress,
  event: { name: 'TransactionExecuted', /* ... */ },
  fromBlock,      // ✅ Fast (<1 second)
  toBlock: 'latest',
})
// vs fromBlock: 'earliest' → ❌ Timeout (30+ seconds)
```

**Why:** Public RPC can't scan 28M+ blocks. 1M blocks is fast and covers recent history.

**Files:** `src/hooks/useTransactions.ts`

---

## PROCESS 5: PERSISTENCE STRATEGY

**localStorage Schema:**
```
Key: prysm_wallets_{userEmail}
Value: JSON array of Wallet objects

Example:
prysm_wallets_j.fourier@prysm-labs.com = [{
  "address": "0x46c069a21e64b4f0a457d83d4de1b2a20cd552bc",
  "balance": "0.025",
  "deployed": true,
  "publicKey": { "x": "0xaaec...", "y": "0xa6e6..." },
  "passkeyId": "LrvpmO8wLgxU4mk2PV7F3bLAa9LpJNr22O-LK7ISMP0",
  "passkeyName": "Unnamed Passkey"
}]
```

**Strategy:**
- **Save:** After deployment, after discovery
- **Load:** On page mount (instant reload)
- **Clear:** On logout
- **Refresh:** Balances updated in background

**Benefits:**
- ✅ Instant page reload (no blockchain queries)
- ✅ Survives browser refresh
- ✅ Multi-wallet support (array of wallets)

**Files:** `src/lib/storage/wallet-storage.ts`

---

## MULTI-WALLET SUPPORT

**How it works:**
```
User has 2 passkeys (Phone + Laptop):
1. Deploy wallet with Phone passkey
   → Wallet A: 0xabc... (passkeyName: "iPhone Touch ID")

2. Deploy wallet with Laptop passkey
   → Wallet B: 0xdef... (passkeyName: "MacBook Pro Touch ID")

3. Page reload:
   → Discovery finds BOTH wallets
   → localStorage saves BOTH
   → UI shows first wallet by default
   → Can switch between wallets (future: dropdown)
```

**Storage:**
```json
prysm_wallets_user@email.com = [
  { "address": "0xabc...", "passkeyName": "iPhone Touch ID", ... },
  { "address": "0xdef...", "passkeyName": "MacBook Pro Touch ID", ... }
]
```

**Files:** `src/hooks/useWallet.ts` (wallets array, selectWallet function)

---

## SECURITY MECHANISMS

### 1. Replay Protection (Nonce)
- Nonce included in message hash
- Nonce incremented after each transaction
- Old signatures rejected (InvalidSignature)

### 2. Expiration (Deadline)
- Transaction expires after 1 hour
- Contract checks: `block.timestamp > deadline`
- Old signatures rejected (TransactionExpired)

### 3. Signature Malleability Protection
- Normalize s: if `s > n/2`, flip to `s = n - s`
- Ensures only ONE valid signature per message
- Contract rejects malleable signatures

### 4. RP_ID Validation
- Creation (better-auth): `rpId = 'localhost'` (dev)
- Signing (frontend): `rpId = 'localhost'` (MUST match!)
- Mismatch = authenticatorData hash differs = signature fails

---

## TECHNICAL REFERENCE

### Configuration
```
Network: Polygon Amoy Testnet
Chain ID: 80002
RPC: https://rpc-amoy.polygon.technology
Explorer: https://amoy.polygonscan.com

Factory: 0xa0e951982a746dd56fa37a6ad8436c939c4d46b8
Deployer: 0xD05F17414236007a223c5D32AAEAAe3E38306369
Private Key: 1f0b9c635d23a58b9da21c9f32e5276acf42f3520259a279005ce88f9bea3324
```

### WebAuthn Config
```typescript
Development:
  RP_ID: 'localhost'
  Origin: 'http://localhost:9001'

Production:
  RP_ID: 'app.prysm-labs.com'
  Origin: 'https://app.prysm-labs.com'
```

### Contract ABIs
- PasskeyFactory7212: `createWallet(uint256 x, uint256 y, bytes32 salt)`
- PasskeyWallet7212: `execute(address to, uint256 value, bytes data, uint256 gasLimit, uint256 deadline, bytes webAuthnSig)`

### P-256 Constants
```typescript
P256_N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n
P256_N_DIV_2 = P256_N / 2n  // For malleability check
```

---

## KEY IMPLEMENTATION DETAILS

### Message Hash (9 Parameters)
```
keccak256(
  0x1901 +           // EIP-191 prefix
  chainId +          // 80002
  walletAddress +    // User's wallet
  to +               // Recipient
  value +            // Amount
  data +             // Call data (0x for simple transfer)
  gasLimit +         // 0 (forward all)
  deadline +         // timestamp + 3600
  nonce              // Current nonce
)
```
**CRITICAL:** Use `numberToBytes` and `toBytes`, NOT `toHex`. Use `toLowerCase()` on addresses.

### Signature Parsing
```typescript
// Parse ASN.1 DER → (r, s)
const { r, s } = parseASN1Signature(assertion.signature)

// Normalize s to prevent malleability
if (s > P256_N_DIV_2) {
  s = P256_N - s
}
```

### Challenge Location
```typescript
// Find byte offset of "challenge" KEY (not value!)
const challengeLocation = findByteOffset(clientDataJSON, '"challenge"')
const responseTypeLocation = findByteOffset(clientDataJSON, '"type"')
```

---

## DEMO EXECUTION

### Example User (from server logs)
```
Email: j.fourier@prysm-labs.com
Wallet: 0x46c069a21e64b4f0a457d83d4de1b2a20cd552bc
Public Key X: 0xaaec74957f3ffbfbb8ee8988145fe0d589efff632ca0889a231bc8658073b974
Public Key Y: 0xa6e6d9c3eb5e6a64ddc46c109e55b222d3fd56f2bf713e105f2a6602bc6c00fa
Salt: 0x287bb45ad29231cba5515c5fee07abbb68104f5206c4367c5324c26781bd4b39
Deployment Tx: 0xb9d93a7cf7324083b8458059e6b93215d95efbd8ddf921649c5dbd338d71bb50
Gas Used: 934,618
```

### Test Funding
```
Request Test Funds: 0.05 POL
Enough for: Multiple transactions
Suggested test: Send 0.001 - 0.04 POL back to deployer
Deployer address: 0xD05F17414236007a223c5D32AAEAAe3E38306369
```

---

## DATA FLOW DIAGRAMS

### Wallet Discovery (Page Load)
```
USER DEVICE          FRONTEND                    BLOCKCHAIN
═══════════          ═══════════                 ═══════════

1. Page loads
                     │
                     ├─→ Get session (email)
                     │
                     ├─→ Load passkeys (better-auth)
                     │
                     ├─→ Check localStorage
                     │   ├─ Found → Display wallet ✅
                     │   └─ Not found ↓
                     │
                     ├─→ For each passkey:
                     │   ├─→ Compute address
                     │   │   (salt + publicKey)
                     │   │
                     │   ├─→ Check if deployed ──→ getBytecode(address)
                     │   │                              │
                     │   │                              └→ code.length > 10?
                     │   │                                 ├─ Yes → Deployed ✅
                     │   │                                 └─ No → Skip
                     │   │
                     │   └─→ Fetch balance ──────→ getBalance(address)
                     │
                     ├─→ Save to localStorage
                     │
                     └─→ Display wallet

2. Wallet shown
   (instant reload!)
```

### Transaction Execution
```
USER DEVICE          FRONTEND             SERVER              BLOCKCHAIN
═══════════          ═══════════          ═══════════         ═══════════

1. Enter amount
                     │
2. Click "Send"      │
                     ├─→ Get nonce ──────────────────────→ wallet.nonce()
                     │
                     ├─→ Calculate deadline
                     │   (now + 3600 sec)
                     │
                     ├─→ Create message hash
                     │   (9 parameters)
                     │
                     ├─→ Request signature
                     │   navigator.credentials.get()
                     │   rpId: 'localhost'
                     │
3. Touch ID! →   [SIGN WITH P-256]
   (biometric)       │
                     │
4. Return sig    ←── │
                     │
                     ├─→ Parse r, s (ASN.1)
                     │
                     ├─→ Normalize s (s ≤ n/2)
                     │
                     ├─→ Format WebAuthnAuth
                     │
                     ├─→ Server Action ──→ Execute on contract
                     │                     (server pays gas)
                     │                                   │
                     │                                   ├→ Verify signature
                     │                                   ├→ Transfer ETH
                     │                                   └→ Emit event
                     │
                     ←─ Transaction hash
                     │
5. Success! ✅       │
   Balance updated   │
```

**Gas Cost:** ~126k gas (PAID BY SERVER)

---

## TRANSACTION HISTORY LOADING

**Purpose:** Show past transactions from blockchain events

**Flow:**
```
1. Wallet address known
2. Get current block number
3. Calculate fromBlock (current - 1M blocks)
4. Query TransactionExecuted events in range
5. Parse and display
```

**Block Range Strategy:**
```typescript
// Problem: fromBlock: 'earliest' → Timeout (28M blocks)
// Solution: Query recent blocks only

const currentBlock = await publicClient.getBlockNumber()
const fromBlock = currentBlock > BigInt(1000000)
  ? currentBlock - BigInt(1000000)  // Last 1M blocks (~23 days)
  : BigInt(0)

// Query: fromBlock → latest (fast!)
```

**Why:** Public RPC limits. 1M blocks = <1 second, catches all recent txs.

---

## CRITICAL IMPLEMENTATION NOTES

### 1. Viem Function Usage
```typescript
✅ CORRECT:
numberToBytes(value, {size: 32})  // For uint256
toBytes(address.toLowerCase())     // For addresses
new Uint8Array(0)                  // For empty bytes

❌ WRONG:
toHex(value, {size: 32})          // Wrong type, different hash!
address                            // Missing toLowerCase + toBytes
'0x'                               // Wrong type for empty bytes
```

### 2. RP_ID Matching
```typescript
✅ CORRECT:
Creation (better-auth): rpId = 'localhost'
Signing (frontend):     rpId = 'localhost'  // MUST match!

❌ WRONG:
Creation: rpId = 'localhost'
Signing: rpId = undefined  // Uses origin → mismatch → signature fails!
```

### 3. Signature Malleability
```typescript
✅ CORRECT:
if (s > P256_N_DIV_2) {
  s = P256_N - s  // Normalize
}

❌ WRONG:
// No normalization → contract rejects → InvalidSignature
```

### 4. Challenge Location
```typescript
✅ CORRECT:
findByteOffset(clientDataJSON, '"challenge"')  // Find KEY

❌ WRONG:
findByteOffset(clientDataJSON, challengeB64url)  // Find VALUE
```

---

## FILE STRUCTURE

### Key Files
```
Frontend Logic:
  src/lib/blockchain/passkey-signer.ts     - Message hash, WebAuthn signing
  src/lib/blockchain/asn1-parser.ts        - Signature parsing + malleability
  src/lib/blockchain/webauthn-formatter.ts - Format WebAuthnAuth struct
  src/lib/blockchain/wallet-discovery.ts   - Auto-discovery logic
  src/lib/blockchain/wallet-checker.ts     - Bytecode check
  src/lib/storage/wallet-storage.ts        - localStorage helpers

Hooks:
  src/hooks/useWallet.ts                   - Wallet state + discovery
  src/hooks/useTransactions.ts             - Transaction operations
  src/hooks/usePasskey.ts                  - Passkey management

Server Actions:
  src/server/deploy-wallet.ts              - Gas-sponsored deployment
  src/server/execute-transaction.ts        - Gas-sponsored execution

Config:
  src/config/contracts.ts                  - ABIs (PasskeyFactory7212, PasskeyWallet7212)
  src/config/blockchain.ts                 - Network + WebAuthn config
  .env.development                          - Factory address, deployer key
```

---

## TESTING CHECKLIST

### Wallet Discovery
```
□ Deploy wallet
□ Reload page (F5)
□ Wallet auto-loads ✅
□ Balance correct ✅
□ Can send transaction immediately ✅
```

### Transaction History
```
□ Send transaction
□ Check Transactions tab
□ Past transactions visible ✅
□ No timeout errors ✅
```

### Multi-Wallet
```
□ Add second passkey
□ Deploy second wallet
□ Reload page
□ Both wallets discovered ✅
```

### Inspector
```
□ Reload page
□ Inspector empty (correct - session only)
□ Send transaction
□ Inspector shows signature details ✅
```

---

## COMMON ISSUES & FIXES

### Issue: Transaction History Timeout
```
Problem: fromBlock: 'earliest' times out
Fix: Query last 1M blocks only
```

### Issue: Wallet Not Found After Reload
```
Problem: Discovery not running
Fix: Pass passkeys + email to useWallet(passkeys, email)
```

### Issue: Signature Verification Fails
```
Problem: Message hash mismatch
Fix: Use numberToBytes/toBytes (NOT toHex), add toLowerCase()
```

### Issue: Wrong RP_ID
```
Problem: Production RP_ID in development
Fix: Environment-specific RP_ID (localhost for dev)
```

---

## KEY INSIGHTS

1. **Gas-Free UX:** User pays $0 in gas, only transfer amount
2. **Deterministic:** Same email + passkey = same wallet address
3. **Persistent:** Wallets survive page reload (localStorage)
4. **Multi-Wallet:** Each passkey = separate wallet
5. **Fast Reload:** localStorage cache = instant load
6. **Recent History:** 1M block range = fast queries, no timeout

---

## CONCLUSION

This frontend implements a production-ready passkey wallet with:
- ✅ Auto-discovery (wallets load on page reload)
- ✅ Persistence (localStorage caching)
- ✅ Multi-wallet support (multiple passkeys)
- ✅ Fast transaction history (recent blocks only)
- ✅ Gas-sponsored operations (server pays all gas)
- ✅ KISS principle throughout

**Total complexity:** ~250 lines of core logic across 6 key files.
**User experience:** Web2 simplicity with Web3 security.
