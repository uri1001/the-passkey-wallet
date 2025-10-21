import { type HardhatRuntimeEnvironment } from 'hardhat/types/hre'
import { type Transaction, type TransactionReceipt } from 'viem'

import { logQuery } from '../../logs/query.js'
import { type reqTx } from '../../types.js'
import { selectWalletClient, timeout } from '../system.js'

const executeTxs = async (
    req: reqTx,
    hre: HardhatRuntimeEnvironment,
): Promise<{
    txs: Transaction[]
    txReceipts: TransactionReceipt[]
}> => {
    console.log(`\n--- Transactions Execution Initialized ---\n`)

    // set up

    const connection = await hre.network.connect()
    const publicClient = await connection.viem.getPublicClient()

    // validations

    if (req.tos == null || req.values == null || req.wallets == null)
        throw new Error(`request inputs undefined`)

    if (
        req.tos.length !== req.values.length ||
        req.tos.length !== req.wallets.length ||
        req.values.length !== req.wallets.length
    )
        throw new Error(`request inputs do not match`)

    // parameters

    const startTime = Date.now()
    let reqRpc = 0

    const txs: Transaction[] = []
    const txReceipts: TransactionReceipt[] = []

    // extraction

    for (let i = 0; i < req.tos.length; i++) {
        const walletClient = await selectWalletClient(
            req.target,
            req.tos[i],
            {},
            req.values[i],
            req.wallets[i],
            hre,
        )

        const hash = await walletClient.sendTransaction({
            to: req.tos[i] as `0x${string}`,
            value: req.values[i],
            account: walletClient.account,
        })

        reqRpc = reqRpc + 1

        await timeout(3000)

        const tx = await publicClient.getTransaction({ hash })
        reqRpc = reqRpc + 1
        const txReceipt = await publicClient.getTransactionReceipt({ hash })
        reqRpc = reqRpc + 1

        txs.push(tx)
        txReceipts.push(txReceipt)
    }

    // log

    const endTime = Date.now()
    const timeInSeconds = (endTime - startTime) / 1000

    logQuery(
        {
            reqElements: txs.length,
            reqRpc,
            reqSize: 1n,
            initialBlock: txs[0].blockNumber == null ? 0n : txs[0].blockNumber,
            finalBlock: txs[0].blockNumber == null ? 0n : txs[0].blockNumber,
            timeInSeconds,
        },
        req,
    )

    return {
        txs,
        txReceipts,
    }
}

export default executeTxs
