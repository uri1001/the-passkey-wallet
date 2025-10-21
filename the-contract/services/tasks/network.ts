import { task } from 'hardhat/config'
import { ArgumentType } from 'hardhat/types/arguments'
import type { HardhatRuntimeEnvironment } from 'hardhat/types/hre'
import { formatUnits } from 'viem'

import { logAccount, logInfo } from '../logs/network.js'
import { logBlock } from '../logs/query/block.js'
import { selectWalletClient } from '../utils/system.js'

/*
 * Network Tasks
 *
 * Description - Network State & Parameters Information
 * Functionality - Provide Network State, Parameters, & Account Info
 *
 */

task(['network', 'account'], 'Information on account address [params: target | block]')
    .addOption({
        name: 'account',
        description: 'Account targeted to retreive info from [address | name]',
        defaultValue: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266', // account 0 - hh
    })
    .addOption({
        name: 'block',
        description: 'Block number targeted to retreive info from [latest by default]',
        type: ArgumentType.BIGINT,
        defaultValue: 0n,
    })
    .setAction(async () => ({
        default: async (
            taskArgs: { account: string; block?: bigint },
            hre: HardhatRuntimeEnvironment,
        ) => {
            const { account, block } = taskArgs

            const connection = await hre.network.connect()
            const client = await connection.viem.getPublicClient()

            const selectedAccount = await selectWalletClient('block', account, {}, 0n, account, hre)
            const address = selectedAccount.account.address

            const latestBlock = await client.getBlockNumber()
            const blockNumber = block === 0n ? latestBlock : block

            const balanceBaseUnits = await client.getBalance({ address, blockNumber })
            const balance = formatUnits(balanceBaseUnits, client.chain.nativeCurrency.decimals)

            const txCount = await client.getTransactionCount({ address, blockNumber })

            logAccount(latestBlock, balance, txCount, client.chain)
        },
    }))
    .build()

task(['network', 'block'], 'Information on network block [params: number]')
    .addOption({
        name: 'number',
        description: 'Block number targeted to retreive info from',
        type: ArgumentType.BIGINT,
        defaultValue: 0n,
    })
    .setAction(async () => ({
        default: async (taskArgs: { number: bigint }, hre: HardhatRuntimeEnvironment) => {
            const { number } = taskArgs

            const connection = await hre.network.connect()
            const client = await connection.viem.getPublicClient()

            const block = await client.getBlock({ blockNumber: number === 0n ? undefined : number })

            logBlock(block)
        },
    }))
    .build()

task(['network', 'info'], 'Information on network parameters & state [params: -]')
    .setAction(async () => ({
        default: async (_taskArgs: unknown, hre: HardhatRuntimeEnvironment) => {
            const connection = await hre.network.connect()
            const client = await connection.viem.getPublicClient()

            const network = client.chain

            const rpcNodes = Object.keys(network.rpcUrls).length
            const blockExplorers = network.blockExplorers
                ? Object.keys(network.blockExplorers).length
                : 0
            const contracts = network.contracts ? Object.keys(network.contracts).length : 0

            const blockNumber = await client.getBlockNumber()
            const blockTxCount = await client.getBlockTransactionCount()

            const gasPrice = await client.getGasPrice()
            const { maxFeePerGas, maxPriorityFeePerGas } = await client.estimateFeesPerGas()

            logInfo(
                blockNumber,
                blockTxCount,
                gasPrice,
                maxFeePerGas,
                maxPriorityFeePerGas,
                rpcNodes,
                blockExplorers,
                contracts,
                network,
                connection.networkName,
            )
        },
    }))
    .build()
