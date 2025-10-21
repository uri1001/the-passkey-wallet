// data

export interface BalanceData {
    blockNumber: bigint
    account: string
    balance: bigint
}

export interface ReadData {
    blockNumber: bigint
    inputs: { [key: string]: unknown }
    outputs: { [key: string]: unknown }
}

// requests

export interface reqBalance {
    target: string
    accounts: string[]
    blocks: bigint[]
}

export interface reqBlock {
    target: string
    blocks: bigint[]
}

export interface reqLog {
    contract: string
    contractImpl: string
    instance: string
    target: string
    fromBlock?: bigint
    toBlock?: bigint
}

export interface reqRead {
    contract: string
    contractImpl: string
    instance: string
    target: string
    blocks?: bigint[]
    inputs?: object[]
    outputs?: string[]
}

export interface reqTx {
    target: string
    tos?: string[]
    values?: bigint[]
    wallets?: string[]
}

export interface reqWrite {
    contract: string
    contractImpl: string
    instance: string
    target: string
    executions: number
    inputs?: object[]
    values?: bigint[]
    wallets?: string[]
}
