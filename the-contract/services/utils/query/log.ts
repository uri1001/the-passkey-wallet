import { type HardhatRuntimeEnvironment } from 'hardhat/types/hre'
import { getAbiItem, type Log } from 'viem'

import { logQuery } from '../../logs/query.js'
import { type reqLog } from '../../types.js'
import { getContractDetails } from '../system.js'

import { reqSizeLogs } from '../query.js'

const extractLogs = async (req: reqLog, hre: HardhatRuntimeEnvironment): Promise<Log[]> => {
    console.log(`\n--- Logs Extraction Initialized ---\n`)

    // set up

    const connection = await hre.network.connect()
    const publicClient = await connection.viem.getPublicClient()

    const details = await getContractDetails(req.contract, req.instance, publicClient.chain.id)
    const contract = await connection.viem.getContractAt(req.contractImpl, details.address)

    const abiItem = getAbiItem({ abi: contract.abi, name: req.target })

    // validations

    if (abiItem == undefined) throw new Error(`contract event not found`)
    if (abiItem.type != 'event') throw new Error(`contract abi item not supported`)

    if (req.fromBlock != undefined && req.toBlock != undefined && req.fromBlock > req.toBlock)
        throw new Error(`invalid extract from block - to block values`)

    if (req.toBlock != undefined && req.toBlock < details.deployBlock)
        throw new Error(`invalid extract to block value`)

    // parameters

    const startTime = Date.now()
    let reqRpc = 0

    const latestBlockNumber = await publicClient.getBlockNumber()
    reqRpc = reqRpc + 1

    const extFromBlock =
        req.fromBlock == undefined || req.fromBlock < details.deployBlock
            ? details.deployBlock
            : req.fromBlock
    const extToBlock =
        req.toBlock == undefined || req.toBlock > latestBlockNumber ? latestBlockNumber : req.toBlock

    const logs: Log[] = []

    let reqFromBlock = extFromBlock
    let reqToBlock = 0n

    // extraction

    while (reqFromBlock <= extToBlock) {
        reqToBlock =
            extToBlock - reqFromBlock <= reqSizeLogs ? extToBlock : reqFromBlock + reqSizeLogs

        const extraction = await publicClient.getLogs({
            address: details.address,
            event: abiItem,
            fromBlock: reqFromBlock,
            toBlock: reqToBlock,
        })

        reqRpc = reqRpc + 1
        reqFromBlock = reqToBlock + 1n

        logs.push(...extraction)
    }

    // log

    const endTime = Date.now()
    const timeInSeconds = (endTime - startTime) / 1000

    logQuery(
        {
            reqElements: logs.length,
            reqRpc,
            reqSize: reqSizeLogs,
            initialBlock: extFromBlock,
            finalBlock: extToBlock,
            timeInSeconds,
        },
        req,
        details,
    )

    return logs
}

export default extractLogs
