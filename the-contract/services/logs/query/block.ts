import { type Block } from 'viem'

export const logBlock = (block: Block): void => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const l1BlockNumber = (block as any).l1BlockNumber

    console.log(`\n- Block Log -\n`)
    console.log(`      - Block Number: ${block.number}`)
    console.log(`      - Timestamp: ${block.timestamp}`)
    console.log(`      - Date: ${new Date(Number(block.timestamp) * 1000)}`)
    console.log(`\n   Details`)
    console.log(`      - Hash: ${block.hash}`)
    console.log(`      - Miner: ${block.miner}`)
    console.log(`      - Difficulty: ${block.difficulty}`)
    console.log(`      - Total Difficulty: ${block.totalDifficulty}`)
    console.log(`      - Size: ${block.size}`)
    console.log(`      - Nonce: ${block.nonce}`)
    console.log(`      - L1 Block Number: ${l1BlockNumber ? Number(l1BlockNumber) : 'N/A'}`)
    console.log(`\n   Transactions`)
    console.log(`      - Transactions Root: ${block.transactionsRoot}`)
    console.log(`      - Transactions:`)
    for (let i = 0; i < block.transactions.length; i++)
        console.log(`         - ${i}: ${block.transactions[i]}`)
    console.log(`\n   Gas`)
    console.log(`      - Gas Used: ${block.gasUsed}`)
    console.log(`      - Gas Limit: ${block.gasLimit}`)
    console.log(`      - Base Fee Per Gas: ${block.baseFeePerGas}\n`)
}
