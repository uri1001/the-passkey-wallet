import { type Log } from 'viem'

export const logLog = (log: Log): void => {
    console.log(`\n- Log Log -\n`)
    // @ts-expect-error non-existent type
    console.log(`      - Name: ${log.eventName}`)
    console.log(`      - Index: ${log.logIndex}`)
    console.log(`\n   Inputs`)
    // @ts-expect-error non-existent type
    for (const k of Object.keys(log.args)) console.log(`      - ${k}: ${log.args[k]}`)
    console.log(`\n   Details`)
    console.log(`      - Contract Address: ${log.address}`)
    console.log(`      - Block Number: ${log.blockNumber}`)
    console.log(`      - Tx Index: ${log.transactionIndex}`)
    console.log(`      - Block Hash: ${log.blockHash}`)
    console.log(`      - Tx Hash: ${log.transactionHash}\n`)
}
