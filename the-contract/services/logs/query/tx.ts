import { decodeEventLog, type Abi, type Transaction, type TransactionReceipt } from 'viem'

export const logTx = (target: string, tx: Transaction): void => {
    console.log(`\n- Tx Log -\n`)
    console.log(`      - Target: ${target}`)
    console.log(`      - Tx Hash: ${tx.hash}`)
    console.log(`\n   Details`)
    console.log(`      - Sender: ${tx.from}`)
    console.log(`      - Recipient: ${tx.to}`)
    console.log(`      - Value: ${tx.value}`)
    console.log(`\n   Network`)
    console.log(`      - Network ID: ${tx.chainId}`)
    console.log(`      - Block Number: ${tx.blockNumber}`)
    console.log(`      - Block Hash: ${tx.blockHash}`)
    console.log(`\n   Gas`)
    console.log(`      - Gas: ${tx.gas}`)
    console.log(`      - Gas Price: ${tx.gasPrice}`)
    console.log(`      - Max Fee Per Gas: ${tx.maxFeePerGas}`)
    console.log(`      - Max Priority Fee Per Gas: ${tx.maxPriorityFeePerGas}\n`)
}

export const logTxReceipt = (target: string, txReceipt: TransactionReceipt, contractAbi?: Abi) => {
    const txLogs = []

    if (contractAbi != null)
        for (let i = 0; i < txReceipt.logs.length; i++)
            txLogs.push(
                decodeEventLog({
                    abi: contractAbi,
                    data: txReceipt.logs[i].data,
                    topics: txReceipt.logs[i].topics,
                }),
            )

    console.log(`\n- Tx Receipt Log -\n`)
    console.log(`      - Target: ${target}`)
    console.log(`      - Tx Hash: ${txReceipt.transactionHash}`)
    console.log(`      - Tx Status: ${txReceipt.status}`)
    console.log(`\n   Details`)
    console.log(`      - From: ${txReceipt.from}`)
    console.log(`      - To: ${txReceipt.to}`)
    console.log(`      - Contract: ${txReceipt.contractAddress}`)
    if (txLogs.length > 0) console.log(`\n   Logs`)
    for (let i = 0; i < txLogs.length; i++) {
        console.log(`      ${txReceipt.logs[i].logIndex} - ${txLogs[i].eventName}`)
        // @ts-expect-error 'undefined' not assignable to 'object'
        for (const k of Object.keys(txLogs[i].args)) {
            // @ts-expect-error object is possibly undefined
            console.log(`         - ${k}: ${txLogs[i].args[k]}`)
        }
    }
    console.log(`\n   Gas`)
    console.log(`      - Gas Used: ${txReceipt.gasUsed}`)
    console.log(`      - Cumulative Gas Used: ${txReceipt.cumulativeGasUsed}`)
    console.log(`      - Effective Gas Price: ${txReceipt.effectiveGasPrice}\n`)
}
