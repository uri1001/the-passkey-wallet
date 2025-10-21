export const logQuery = (
    res: {
        reqElements: number
        reqRpc: number
        reqSize: bigint
        initialBlock: bigint
        finalBlock: bigint
        timeInSeconds: number
    },
    req?: {
        contract?: string
        instance?: string
        target: string
        fromBlock?: bigint
        toBlock?: bigint
    },
    details?: {
        address: `0x${string}`
        deployBlock: bigint
        deployTxHash: string
    },
): void => {
    console.log(`\n- Query Log -\n`)
    if (req !== undefined) console.log(`      - Target: ${req.target}`)
    if (req !== undefined && details !== undefined) {
        console.log(`      - Block Limits: ${req.fromBlock} - ${req.toBlock}`)
        console.log(`\n   Contract`)
        console.log(`      - Instance: ${req.contract}-${req.instance}`)
        console.log(`      - Address: ${details.address}`)
        console.log(`      - Deploy Block: ${details.deployBlock}`)
        console.log(`      - Deploy Tx Hash: ${details.deployTxHash}`)
    }
    console.log(`\n   Receipt`)
    console.log(`      - Elements: ${res.reqElements}`)
    console.log(`      - RPC Requests: ${res.reqRpc} - ${res.reqRpc / res.timeInSeconds} req/s`)
    console.log(`      - RPC Requests Size: ${res.reqSize}`)
    console.log(`      - Initial Block: ${res.initialBlock}`)
    console.log(`      - Final Block: ${res.finalBlock}`)
    console.log(`      - Time: ${res.timeInSeconds} s\n`)
}
