import { type HardhatRuntimeEnvironment } from 'hardhat/types/hre'
import { getAbiItem, type Abi, type Transaction, type TransactionReceipt } from 'viem'

import { logQuery } from '../../logs/query.js'
import { type reqWrite } from '../../types.js'
import { getContractDetails, selectWalletClient, timeout } from '../system.js'

const executeWrites = async (
    req: reqWrite,
    hre: HardhatRuntimeEnvironment,
): Promise<{
    txs: Transaction[]
    txReceipts: TransactionReceipt[]
    abi: Abi
}> => {
    console.log(`\n--- Writes Execution Initialized ---\n`)

    // set up

    const connection = await hre.network.connect()
    const publicClient = await connection.viem.getPublicClient()

    const details = await getContractDetails(req.contract, req.instance, publicClient.chain.id)
    const contract = await connection.viem.getContractAt(req.contractImpl, details.address)

    const abiItem = getAbiItem({ abi: contract.abi, name: req.target })

    // validations

    if (abiItem == undefined) throw new Error(`contract write function not found`)
    if (abiItem.type != 'function') throw new Error(`contract item not supported`)

    if (req.inputs != undefined && req.inputs.length !== req.executions)
        throw new Error(`request inputs and number of executions inputs do not match`)

    if (req.values != undefined && req.values.length !== req.executions)
        throw new Error(`request values and number of executions do not match`)

    if (req.wallets != undefined && req.wallets.length !== req.executions)
        throw new Error(`request wallets and number of executions do not match`)

    if (req.inputs != undefined && Object.keys(req.inputs[0]).length !== abiItem.inputs.length)
        throw new Error(`request inputs and contract write function inputs do not match`)

    // parameters

    const startTime = Date.now()
    let reqRpc = 0

    const txs: Transaction[] = []
    const txReceipts: TransactionReceipt[] = []

    const inputs = req.inputs == null ? Array(req.executions).fill(null) : req.inputs
    const values = req.values == null ? Array(req.executions).fill(0n) : req.values
    const wallets = req.wallets == null ? Array(req.executions).fill(0n) : req.wallets

    // extraction

    for (let i = 0; i < req.executions; i++) {
        const walletClient = await selectWalletClient(
            req.target,
            details.address,
            inputs[i],
            values[i],
            wallets[i],
            hre,
        )

        const hash = await walletClient.writeContract({
            address: details.address,
            abi: contract.abi,
            functionName: req.target,
            args: Object.values(inputs[i]),
            value: values[i],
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
        details,
    )

    return {
        txs,
        txReceipts,
        abi: contract.abi,
    }
}

export default executeWrites
