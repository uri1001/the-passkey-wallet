import { type HardhatRuntimeEnvironment } from 'hardhat/types/hre'
import { type Chain } from 'viem'

import { type BalanceData, type reqBalance } from '../../types.js'

import { logQuery } from '../../logs/query.js'

const extractBalances = async (
    req: reqBalance,
    hre: HardhatRuntimeEnvironment,
): Promise<{
    balances: BalanceData[]
    network: Chain
}> => {
    console.log(`\n--- Balances Extraction Initialized ---\n`)

    // set up

    const connection = await hre.network.connect()
    const publicClient = await connection.viem.getPublicClient()

    // validations

    if (
        req.blocks != undefined &&
        req.accounts != undefined &&
        req.blocks.length !== req.accounts.length
    )
        throw new Error(`request blocks and accounts do not match`)

    // parameters

    const startTime = Date.now()

    const balances: BalanceData[] = []

    for (let i = 0; i < req.blocks.length; i++) {
        const balanceBaseUnits = await publicClient.getBalance({
            address: req.accounts[i] as `0x${string}`,
            blockNumber: req.blocks[i],
        })

        balances.push({
            blockNumber: req.blocks[i],
            account: req.accounts[i],
            balance: balanceBaseUnits,
        })
    }

    // log

    const endTime = Date.now()
    const timeInSeconds = (endTime - startTime) / 1000

    logQuery(
        {
            reqElements: req.blocks.length,
            reqRpc: req.blocks.length,
            reqSize: 1n,
            initialBlock: req.blocks[0],
            finalBlock: req.blocks[req.blocks.length - 1],
            timeInSeconds,
        },
        req,
    )

    return { balances, network: publicClient.chain }
}

export default extractBalances
