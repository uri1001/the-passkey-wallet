/**
 * Base64URL Encoding Tests - TypeScript
 *
 * Test suite for Base64URL encoding utility:
 * - RFC 4648 Base64URL encoding validation
 * - Padding removal verification
 * - URL-safe character replacement
 * - Cross-validation with Solidity Base64URL contract
 * - Scure test vector validation
 *
 * Complements contracts/passkey/utils/Base64URL.t.sol Solidity tests
 * by providing TypeScript-level validation and integration testing.
 */

import { base64, base64url } from '@scure/base'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { loadScureBase64URLVectors } from './utils/p256.js'

/**
 * Base64URL encode following RFC 4648
 * Matches Solidity Base64URL.encode() implementation
 */
const base64urlEncode = (data: Uint8Array | Buffer): string => {
    const encoded = base64.encode(data)
    // Remove padding and replace URL-unsafe characters
    return encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

describe('Base64URL Encoding', () => {
    describe('Basic Encoding', () => {
        it('Should encode simple string correctly', () => {
            const data = Buffer.from('hello world', 'utf-8')
            const encoded = base64urlEncode(data)

            assert.equal(encoded, 'aGVsbG8gd29ybGQ', 'Should match expected encoding')
        })

        it('Should encode empty string', () => {
            const data = Buffer.from('', 'utf-8')
            const encoded = base64urlEncode(data)

            assert.equal(encoded, '', 'Empty string should encode to empty string')
        })

        it('Should encode binary data', () => {
            const data = Buffer.from([0xde, 0xad, 0xbe, 0xef])
            const encoded = base64urlEncode(data)

            assert.equal(encoded, '3q2-7w', 'Binary data should encode correctly')
        })
    })

    describe('Padding Removal', () => {
        it('Should remove single padding character', () => {
            // "light work." encodes to "bGlnaHQgd29yay4=" in base64
            const data = Buffer.from('light work.', 'utf-8')
            const encoded = base64urlEncode(data)

            assert.equal(encoded, 'bGlnaHQgd29yay4', 'Should remove = padding')
            assert.ok(!encoded.includes('='), 'Should not contain = character')
        })

        it('Should remove double padding characters', () => {
            // "light work" encodes to "bGlnaHQgd29yaw==" in base64
            const data = Buffer.from('light work', 'utf-8')
            const encoded = base64urlEncode(data)

            assert.equal(encoded, 'bGlnaHQgd29yaw', 'Should remove == padding')
            assert.ok(!encoded.includes('='), 'Should not contain = characters')
        })
    })

    describe('URL-Safe Characters', () => {
        it('Should replace + with -', () => {
            // Binary data that produces + in base64
            const data = Buffer.from([0xff, 0xef])
            const standard = base64.encode(data)
            const urlSafe = base64urlEncode(data)

            assert.ok(standard.includes('+'), 'Standard base64 should contain +')
            assert.ok(!urlSafe.includes('+'), 'Base64URL should not contain +')
            assert.ok(urlSafe.includes('-'), 'Base64URL should contain -')
        })

        it('Should replace / with _', () => {
            // Binary data that produces / in base64
            const data = Buffer.from([0xff, 0xff])
            const standard = base64.encode(data)
            const urlSafe = base64urlEncode(data)

            assert.ok(standard.includes('/'), 'Standard base64 should contain /')
            assert.ok(!urlSafe.includes('/'), 'Base64URL should not contain /')
            assert.ok(urlSafe.includes('_'), 'Base64URL should contain _')
        })
    })

    describe('Edge Cases', () => {
        it('Should handle single byte', () => {
            const data = Buffer.from([0x00])
            const encoded = base64urlEncode(data)

            assert.equal(encoded, 'AA', 'Single byte should encode correctly')
        })

        it('Should handle max bytes (no padding)', () => {
            const data = Buffer.from([0x00, 0x00, 0x00]) // 3 bytes = no padding
            const encoded = base64urlEncode(data)

            assert.equal(encoded, 'AAAA', 'Should not have padding')
            assert.ok(!encoded.includes('='), 'Should not contain padding')
        })

        it('Should handle various lengths', () => {
            for (let len = 1; len <= 10; len++) {
                const data = Buffer.alloc(len, 0xaa)
                const encoded = base64urlEncode(data)

                assert.ok(!encoded.includes('='), `Length ${len} should not have padding`)
                assert.ok(!encoded.includes('+'), `Length ${len} should not have +`)
                assert.ok(!encoded.includes('/'), `Length ${len} should not have /`)
            }
        })
    })

    describe('Match @scure/base Implementation', () => {
        it('Should match @scure/base base64url encoding', () => {
            const testCases = ['hello world', 'test', '', 'a', 'ab', 'abc', '\x00\x01\x02\x03']

            for (const testCase of testCases) {
                const data = Buffer.from(testCase, 'utf-8')
                const ourEncode = base64urlEncode(data)

                // @scure/base base64url may include padding by default
                // Our implementation removes it (RFC 4648 base64url standard)
                const scureEncode = base64url.encode(data).replace(/=/g, '')

                assert.equal(
                    ourEncode,
                    scureEncode,
                    `Encoding should match @scure/base for "${testCase}"`,
                )
            }
        })
    })

    describe('Cross-Validation', () => {
        it('Should match expected Solidity output for common inputs', () => {
            // Cross-validate against known outputs from Solidity Base64URL.t.sol
            const testCases = [
                { input: 'hello world', expected: 'aGVsbG8gd29ybGQ' },
                { input: 'test', expected: 'dGVzdA' },
                { input: '', expected: '' },
            ]

            for (const testCase of testCases) {
                const data = Buffer.from(testCase.input, 'utf-8')
                const encoded = base64urlEncode(data)

                assert.equal(
                    encoded,
                    testCase.expected,
                    `Should match Solidity output for "${testCase.input}"`,
                )
            }
        })
    })

    describe('Scure Test Vectors', () => {
        it('Should pass first 100 scure vectors', () => {
            const vectors = loadScureBase64URLVectors(100)

            assert.ok(vectors.length >= 100, 'Should load at least 100 vectors')

            for (const vector of vectors) {
                const data = Buffer.from(vector.data.replace('0x', ''), 'hex')
                const encoded = base64urlEncode(data)

                assert.equal(
                    encoded,
                    vector.base64url,
                    `Vector should encode correctly: ${vector.data}`,
                )
            }
        })

        it('Should pass all scure vectors', () => {
            const vectors = loadScureBase64URLVectors()

            console.log(`Testing ${vectors.length} scure Base64URL vectors`)

            let passed = 0
            for (const vector of vectors) {
                const data = Buffer.from(vector.data.replace('0x', ''), 'hex')
                const encoded = base64urlEncode(data)

                assert.equal(encoded, vector.base64url, `Failed at vector ${passed}`)
                passed++
            }

            console.log(`✓ All ${passed} scure vectors passed`)
        })
    })

    describe('Integration Tests', () => {
        it('Should encode WebAuthn challenge correctly', () => {
            // Test encoding used in WebAuthn flow
            const challenge = Buffer.from('test', 'utf-8')
            const encoded = base64urlEncode(challenge)

            assert.equal(encoded, 'dGVzdA', 'Should encode challenge as expected by WebAuthn')
        })

        it('Should handle challenge with special characters', () => {
            const challenge = Buffer.from([0xff, 0xfe, 0xfd, 0xfc])
            const encoded = base64urlEncode(challenge)

            // Should not contain +, /, or =
            assert.ok(!encoded.includes('+'), 'Should not contain +')
            assert.ok(!encoded.includes('/'), 'Should not contain /')
            assert.ok(!encoded.includes('='), 'Should not contain =')
        })
    })
})
