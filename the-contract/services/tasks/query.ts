import { task } from 'hardhat/config'
import type { HardhatRuntimeEnvironment } from 'hardhat/types/hre'

import extractBalances from '../utils/query/balance.js'
import extractBlocks from '../utils/query/block.js'
import extractLogs from '../utils/query/log.js'
import extractReads from '../utils/query/read.js'
import executeTxs from '../utils/query/tx.js'
import executeWrites from '../utils/query/write.js'

import { logBlock } from '../logs/query/block.js'
import { logLog } from '../logs/query/log.js'
import { logRead } from '../logs/query/read.js'
import { logTx, logTxReceipt } from '../logs/query/tx.js'

import {
    queryBalances,
    queryBlocks,
    queryLogs,
    queryReads,
    queryTxs,
    queryWrites,
} from '../utils/query.js'

import ERC721SoulboundProxyV0Module from '../../ignition/modules/tokens/ERC721SoulboundProxyV0.js'
import { logBalance } from '../logs/query/balance.js'

/*
 * Query Tasks
 *
 * Description - Network Query Functionalities
 * Functionality - Provide Functionality to Query the Network [blocks | logs | reads | txs | writes | test]
 *
 */

task(['query', 'balances'], 'Extract accounts balance data')
    .addOption({
        name: 'target',
        description: 'Query to be executed from query file',
        defaultValue: '',
    })
    .setAction(async () => ({
        default: async (taskArgs: { target: string }, hre: HardhatRuntimeEnvironment) => {
            const { target } = taskArgs
            // @ts-expect-error error
            const { balances, network } = await extractBalances(queryBalances[target], hre)
            for (let i = 0; i < balances.length; i++) logBalance(balances[i], network)
        },
    }))
    .build()

task(['query', 'blocks'], 'Extract blocks data')
    .addOption({
        name: 'target',
        description: 'Query to be executed from query file',
        defaultValue: '',
    })
    .setAction(async () => ({
        default: async (taskArgs: { target: string }, hre: HardhatRuntimeEnvironment) => {
            const { target } = taskArgs
            // @ts-expect-error error
            const blocks = await extractBlocks(queryBlocks[target], hre)
            for (let i = 0; i < blocks.length; i++) logBlock(blocks[i])
        },
    }))
    .build()

task(['query', 'logs'], 'Extract contract logs data')
    .addOption({
        name: 'target',
        description: 'Query to be executed from query file',
        defaultValue: '',
    })
    .setAction(async () => ({
        default: async (taskArgs: { target: string }, hre: HardhatRuntimeEnvironment) => {
            const { target } = taskArgs
            // @ts-expect-error error
            const logs = await extractLogs(queryLogs[target], hre)
            for (let i = 0; i < logs.length; i++) logLog(logs[i])
        },
    }))
    .build()

task(['query', 'reads'], 'Extract contract read data')
    .addOption({
        name: 'target',
        description: 'Query to be executed from query file',
        defaultValue: '',
    })
    .setAction(async () => ({
        default: async (taskArgs: { target: string }, hre: HardhatRuntimeEnvironment) => {
            const { target } = taskArgs
            // @ts-expect-error error
            const reads = await extractReads(queryReads[target], hre)
            // @ts-expect-error error
            for (let i = 0; i < reads.length; i++) logRead(queryReads[target].target, reads[i])
        },
    }))
    .build()

task(['query', 'txs'], 'Execute network transactions')
    .addOption({
        name: 'target',
        description: 'Query to be executed from query file',
        defaultValue: '',
    })
    .setAction(async () => ({
        default: async (taskArgs: { target: string }, hre: HardhatRuntimeEnvironment) => {
            const { target } = taskArgs
            // @ts-expect-error error
            const { txs, txReceipts } = await executeTxs(queryTxs[target], hre)

            for (let i = 0; i < txs.length; i++) {
                // @ts-expect-error error
                logTx(queryTxs[target].target, txs[i])
                // @ts-expect-error error
                logTxReceipt(queryTxs[target].target, txReceipts[i])
            }
        },
    }))
    .build()

task(['query', 'writes'], 'Execute contract transactions')
    .addOption({
        name: 'target',
        description: 'Query to be executed from query file',
        defaultValue: '',
    })
    .setAction(async () => ({
        default: async (taskArgs: { target: string }, hre: HardhatRuntimeEnvironment) => {
            const { target } = taskArgs
            // @ts-expect-error error
            const { txs, txReceipts, abi } = await executeWrites(queryWrites[target], hre)

            for (let i = 0; i < txs.length; i++) {
                // @ts-expect-error error
                logTx(queryWrites[target].target, txs[i])
                // @ts-expect-error error
                logTxReceipt(queryWrites[target].target, txReceipts[i], abi)
            }
        },
    }))
    .build()

task(['query', 'test'], 'Test query system')
    .setAction(async () => ({
        default: async (_taskArgs: unknown, hre: HardhatRuntimeEnvironment) => {
            // connect to network
            const connection = await hre.network.connect()
            // check no contracts deployed
            if (connection.networkName === 'localhost')
                console.log(`\n- Requires Ignition Chain 31337 Deployments To Be Deleted -\n`)
            // check balances
            const { balances: b0, network: n0 } = await extractBalances(
                queryBalances.erc721SPLocalhostInitBalances,
                hre,
            )
            for (let i = 0; i < b0.length; i++) logBalance(b0[i], n0)
            // fund wallets
            const { txs: t0, txReceipts: tr0 } = await executeTxs(
                queryTxs.erc721SPLocalhostFundTxs,
                hre,
            )
            for (let i = 0; i < t0.length; i++) {
                logTx(queryTxs.erc721SPLocalhostFundTxs.target, t0[i])
                logTxReceipt(queryTxs.erc721SPLocalhostFundTxs.target, tr0[i])
            }
            // deploy contract
            if (connection.networkName === 'localhost')
                await connection.ignition.deploy(ERC721SoulboundProxyV0Module)
            // mint tokens
            const {
                txs: t1,
                txReceipts: tr1,
                abi: a1,
            } = await executeWrites(queryWrites.erc721SPLocalhostMintWrites, hre)
            console.log(a1)
            for (let i = 0; i < t1.length; i++) {
                logTx(queryWrites.erc721SPLocalhostMintWrites.target, t1[i])
                logTxReceipt(queryWrites.erc721SPLocalhostMintWrites.target, tr1[i], a1)
            }
            // transfer token
            const {
                txs: t2,
                txReceipts: tr2,
                abi: a2,
            } = await executeWrites(queryWrites.erc721SPLocalhostTransferManagerWrites, hre)
            for (let i = 0; i < t2.length; i++) {
                logTx(queryWrites.erc721SPLocalhostTransferManagerWrites.target, t2[i])
                logTxReceipt(queryWrites.erc721SPLocalhostTransferManagerWrites.target, tr2[i], a2)
            }
            // check mint role
            const r1 = await extractReads(queryReads.erc721SPLocalhostTransferRoleReads, hre)
            for (let i = 0; i < r1.length; i++)
                logRead(queryReads.erc721SPLocalhostTransferRoleReads.target, r1[i])
            // update transfer role
            const {
                txs: t3,
                txReceipts: tr3,
                abi: a3,
            } = await executeWrites(queryWrites.erc721SPLocalhostUpdateRoleWrites, hre)
            for (let i = 0; i < t3.length; i++) {
                logTx(queryWrites.erc721SPLocalhostUpdateRoleWrites.target, t3[i])
                logTxReceipt(queryWrites.erc721SPLocalhostUpdateRoleWrites.target, tr3[i], a3)
            }
            // transfer token
            const {
                txs: t4,
                txReceipts: tr4,
                abi: a4,
            } = await executeWrites(queryWrites.erc721SPLocalhostTransferAdminWrites, hre)
            for (let i = 0; i < t4.length; i++) {
                logTx(queryWrites.erc721SPLocalhostTransferAdminWrites.target, t4[i])
                logTxReceipt(queryWrites.erc721SPLocalhostTransferAdminWrites.target, tr4[i], a4)
            }
            // extract tranfer logs
            const l1 = await extractLogs(queryLogs.erc721SPLocalhostTransferLogs, hre)
            for (let i = 0; i < l1.length; i++) logLog(l1[i])
            // extract balances reads
            const r2 = await extractReads(queryReads.erc721SPLocalhostBalanceReads, hre)
            for (let i = 0; i < r2.length; i++)
                logRead(queryReads.erc721SPLocalhostBalanceReads.target, r2[i])
            // extract total supply reads
            const r3 = await extractReads(queryReads.erc721SPLocalhostTotalSupplyReads, hre)
            for (let i = 0; i < r3.length; i++)
                logRead(queryReads.erc721SPLocalhostTotalSupplyReads.target, r3[i])
            // extract token of owner by index reads
            const r4 = await extractReads(queryReads.erc721SPLocalhostTokenOfOwnerByIndexReads, hre)
            for (let i = 0; i < r4.length; i++)
                logRead(queryReads.erc721SPLocalhostTokenOfOwnerByIndexReads.target, r4[i])
            // extract blocks
            const bk1 = await extractBlocks(queryBlocks.erc721SPLocalhostBlocks, hre)
            for (let i = 0; i < bk1.length; i++) logBlock(bk1[i])
            // check balances
            const { balances: b1, network: n1 } = await extractBalances(
                queryBalances.erc721SPLocalhostEndBalances,
                hre,
            )
            for (let i = 0; i < b1.length; i++) logBalance(b1[i], n1)
        },
    }))
    .build()
