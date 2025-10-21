import { type HardhatRuntimeEnvironment } from 'hardhat/types/hre'
import { getAbiItem, type AbiFunction } from 'viem'

import { logQuery } from '../../logs/query.js'
import { type ReadData, type reqRead } from '../../types.js'
import { getContractDetails } from '../system.js'

const addInputs = (
    r: ReadData,
    item: AbiFunction,
    args?: unknown[],
    inputs?: string[],
): ReadData => {
    if (args == null) return r
    if (inputs == undefined) {
        for (let n = 0; n < item.inputs.length; n++) {
            const inputName = item.inputs[n].name
            if (inputName == undefined || inputName === '') {
                r.inputs[`unnamed${n}`] = args[n]
            } else {
                r.inputs[inputName] = args[n]
            }
        }
    } else {
        for (let n = 0; n < inputs.length; n++) r.inputs[inputs[n]] = args[n]
    }

    return r
}

const addOutputs = (r: ReadData, item: AbiFunction, data: unknown, outputs?: string[]): ReadData => {
    if (outputs == undefined) {
        for (let n = 0; n < item.outputs.length; n++) {
            const outputName = item.outputs[n].name
            if (outputName == undefined || outputName === '') {
                r.outputs[`unnamed${n}`] = !Array.isArray(data) ? data : data[n]
            } else {
                r.outputs[outputName] = !Array.isArray(data) ? data : data[n]
            }
        }
    } else {
        if (!Array.isArray(data)) {
            r.outputs[outputs[0]] = data
        } else {
            for (let n = 0; n < outputs.length; n++) r.outputs[outputs[n]] = data[n]
        }
    }

    return r
}

const extractReads = async (req: reqRead, hre: HardhatRuntimeEnvironment): Promise<ReadData[]> => {
    console.log(`\n--- Reads Extraction Initialized ---\n`)

    // set up

    const connection = await hre.network.connect()
    const publicClient = await connection.viem.getPublicClient()

    const details = await getContractDetails(req.contract, req.instance, publicClient.chain.id)
    const contract = await connection.viem.getContractAt(req.contractImpl, details.address)

    const abiItem = getAbiItem({ abi: contract.abi, name: req.target })

    // validations

    if (abiItem == undefined) throw new Error(`contract read function not found`)
    if (abiItem.type != 'function') throw new Error(`contract item not supported`)

    if (
        req.blocks != undefined &&
        req.inputs != undefined &&
        req.blocks.length !== req.inputs.length
    )
        throw new Error(`request inputs data and contract read function inputs do not match`)

    if (req.inputs != undefined && Object.keys(req.inputs[0]).length !== abiItem.inputs.length)
        throw new Error(`request inputs and contract read function inputs do not match`)

    if (req.outputs != undefined && req.outputs.length !== abiItem.outputs.length)
        throw new Error(`request outputs and contract read function outputs do not match`)

    // parameters

    const startTime = Date.now()
    let reqRpc = 0

    const reads: ReadData[] = []

    const blocks = req.blocks == null ? [await publicClient.getBlockNumber()] : req.blocks

    // extraction

    for (let b = 0; b < blocks.length; b++) {
        let extraction: ReadData = {
            blockNumber: blocks[b],
            inputs: {},
            outputs: {},
        }

        const args = req.inputs == null ? undefined : Object.values(req.inputs[b])

        const data = await publicClient.readContract({
            address: details.address,
            abi: contract.abi,
            functionName: req.target,
            args,
            blockNumber: blocks[b],
        })

        reqRpc = reqRpc + 1

        if (!(req.inputs == null))
            extraction = addInputs(extraction, abiItem, args, Object.keys(req.inputs[b]))

        extraction = addOutputs(extraction, abiItem, data, req.outputs)

        reads.push(extraction)
    }

    // log

    const endTime = Date.now()
    const timeInSeconds = (endTime - startTime) / 1000

    logQuery(
        {
            reqElements: reads.length,
            reqRpc,
            reqSize: 1n,
            initialBlock: blocks[0],
            finalBlock: blocks[blocks.length - 1],
            timeInSeconds,
        },
        req,
        details,
    )

    return reads
}

export default extractReads
