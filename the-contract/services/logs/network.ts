import { type Chain } from 'viem'

export const logAccount = (
    latestBlock: bigint,
    balance: string,
    txCount: number,
    network: Chain,
): void => {
    console.log(`\n- Account Log -\n`)
    console.log(`      - ID: ${network.id}`)
    console.log(`      - Name: ${network.name}`)
    console.log(`      - Block: ${latestBlock}`)
    console.log(`\n   Details`)
    console.log(`      - Balance: ${balance} ${network.nativeCurrency.symbol}`)
    console.log(`      - Tx Count: ${txCount}\n`)
}

export const logInfo = (
    blockNumber: bigint,
    blockTxCount: number,
    gasPrice: bigint,
    maxFeePerGas: bigint,
    maxPriorityFeePerGas: bigint,
    rpcNodes: number,
    blockExplorers: number,
    contracts: number,
    network: Chain,
    networkName: string,
): void => {
    console.log(`\n- Info Log -\n`)
    console.log(`      - Name: ${network.name}`)
    console.log(`      - ID: ${network.id}`)
    console.log(`\n   Parameters`)
    console.log(`      - Hardhat Name: ${networkName}`)
    console.log(`      - Testnet: ${network.testnet ? 'true' : 'false'}`)
    console.log(`      - Layer 1 Network ID: ${network.sourceId ? network.sourceId : '-'}`)
    console.log(`\n   State`)
    console.log(`      - Block Number: ${blockNumber}`)
    console.log(`      - Block Tx Count: ${blockTxCount}`)
    console.log(`\n   Gas`)
    console.log(`      - Gas Price: ${gasPrice}`)
    console.log(`      - Max Fee Per Gas: ${maxFeePerGas}`)
    console.log(`      - Max Priority Fee Per Gas: ${maxPriorityFeePerGas}`)
    console.log(`\n   Infrastructure`)
    console.log(`      - RPC Nodes: ${rpcNodes}`)
    console.log(`      - Block Explorers: ${blockExplorers}`)
    console.log(`      - Contracts: ${contracts}`)
    console.log(`\n   Native Currency`)
    console.log(`      - Name: ${network.nativeCurrency.name}`)
    console.log(`      - Symbol: ${network.nativeCurrency.symbol}`)
    console.log(`      - Decimals: ${network.nativeCurrency.decimals}\n`)
}
