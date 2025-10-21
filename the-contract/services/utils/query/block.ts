import { type HardhatRuntimeEnvironment } from 'hardhat/types/hre'
import { type Block } from 'viem'

import { logQuery } from '../../logs/query.js'
import { type reqBlock } from '../../types.js'

const extractBlocks = async (req: reqBlock, hre: HardhatRuntimeEnvironment): Promise<Block[]> => {
    console.log(`\n--- Block Extraction Initialized ---\n`)

    // set up

    const connection = await hre.network.connect()
    const publicClient = await connection.viem.getPublicClient()

    // parameters

    const startTime = Date.now()

    // extraction

    // Try to get all blocks, filter out failures (handles Hardhat in-process network limitations)
    const blockPromises = req.blocks.map(async blockNumber => {
        try {
            return await publicClient.getBlock({ blockNumber })
        } catch {
            // In Hardhat in-process network, old blocks may not be queryable
            console.warn(
                `⚠️  Warning: Block ${blockNumber} not available (Hardhat in-process limitation)`,
            )
            return null
        }
    })

    const blocksOrNull = await Promise.all(blockPromises)
    const blocks = blocksOrNull.filter(b => b !== null) as Block[]

    if (blocks.length === 0) {
        throw new Error('No blocks could be retrieved. Try using a separate Hardhat node.')
    }

    // log

    const endTime = Date.now()

    const timeInSeconds = (endTime - startTime) / 1000

    logQuery(
        {
            reqElements: blocks.length,
            reqRpc: req.blocks.length, // Count all attempted requests
            reqSize: 1n,
            initialBlock: blocks[0].number ?? 0n,
            finalBlock: blocks[blocks.length - 1].number ?? 0n,
            timeInSeconds,
        },
        req,
    )

    return blocks
}

export default extractBlocks
