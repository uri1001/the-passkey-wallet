import { formatUnits, type Chain } from 'viem'

import { type BalanceData } from '../../types.js'

export const logBalance = (balance: BalanceData, network: Chain): void => {
    const nc = network.nativeCurrency

    console.log(`\n- Balance Log -\n`)
    console.log(`      - Account: ${balance.account}`)
    console.log(`      - Block Number: ${balance.blockNumber}`)
    console.log(`      - Balance: ${formatUnits(balance.balance, nc.decimals)} ${nc.symbol}`)
    console.log(`      - Balance Base Units: ${balance.balance}`)
}
