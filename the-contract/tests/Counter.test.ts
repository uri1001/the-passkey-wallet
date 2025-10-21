/**
 * Counter Contract Tests - Hardhat V3 + Viem (Optimized Pattern)
 *
 * This test demonstrates the OPTIMIZED Hardhat V3 testing pattern:
 * - Creates network connection ONCE at the describe block level
 * - Reuses the same connection across all tests (CRITICAL for performance)
 * - Uses viem for type-safe contract interactions
 * - Uses node:test and node:assert/strict
 *
 * KEY PERFORMANCE IMPROVEMENT:
 * Instead of creating a new connection in each test (slow), we create
 * one connection per describe block and reuse it (fast).
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { connectWithFork } from './utils/fork-helper.js'

describe('Counter', async function () {
    // CRITICAL: Create connection ONCE at describe level, not in each test
    const { viem } = await connectWithFork()
    const publicClient = await viem.getPublicClient()

    it('Should emit the Increment event when calling the inc() function', async function () {
        const counter = await viem.deployContract('Counter')

        await viem.assertions.emitWithArgs(counter.write.inc(), counter, 'Increment', [1n])
    })

    it('The sum of the Increment events should match the current value', async function () {
        const counter = await viem.deployContract('Counter')
        const deploymentBlockNumber = await publicClient.getBlockNumber()

        // run a series of increments
        for (let i = 1n; i <= 10n; i++) {
            await counter.write.incBy([i])
        }

        const events = await publicClient.getContractEvents({
            address: counter.address,
            abi: counter.abi,
            eventName: 'Increment',
            fromBlock: deploymentBlockNumber,
            strict: true,
        })

        // check that the aggregated events match the current value
        let total = 0n
        for (const event of events) {
            total += event.args.by
        }

        assert.equal(total, await counter.read.x())
    })

    it('Should increment by 1 when calling inc()', async function () {
        const counter = await viem.deployContract('Counter')

        const initialValue = await counter.read.x()
        await counter.write.inc()
        const newValue = await counter.read.x()

        assert.equal(newValue, initialValue + 1n)
    })

    it('Should increment by specified amount when calling incBy()', async function () {
        const counter = await viem.deployContract('Counter')

        const incrementAmount = 5n
        await counter.write.incBy([incrementAmount])
        const value = await counter.read.x()

        assert.equal(value, incrementAmount)
    })

    it('Should revert when calling incBy(0)', async function () {
        const counter = await viem.deployContract('Counter')

        await assert.rejects(
            async () => {
                await counter.write.incBy([0n])
            },
            /incBy: increment should be positive/,
            'incBy should revert when called with 0',
        )
    })
})
