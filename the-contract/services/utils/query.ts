import { parseUnits } from 'viem'

import {
    type reqBalance,
    type reqBlock,
    type reqLog,
    type reqRead,
    type reqTx,
    type reqWrite,
} from '../types.js'

export const reqSizeLogs = 50000n
export const reqBatchSize = 25n

// localhost - erc721soulboundproxy contracts instance

const erc721SPLocalhostInitBalances: reqBalance = {
    target: 'balance',
    accounts: [
        '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266', // account 0 - hh - deployer
        '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', // account 1 - hh - admin
        '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC', // account 2 - hh - manager
        '0x90F79bf6EB2c4f870365E785982E1f101E93b906', // account 3 - hh - user
        '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65', // account 4 - hh - account
    ],
    blocks: [0n, 0n, 0n, 0n, 0n],
}

const erc721SPLocalhostFundTxs: reqTx = {
    target: 'nativeCurrencyTransfer',
    tos: [
        '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266', // account 0 - hh - deployer
        '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', // account 1 - hh - admin
        '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC', // account 2 - hh - manager
        '0x90F79bf6EB2c4f870365E785982E1f101E93b906', // account 3 - hh - user
        '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65', // account 4 - hh - account
    ],
    values: [
        parseUnits('1', 18),
        parseUnits('1', 18),
        parseUnits('1', 18),
        parseUnits('1', 18),
        parseUnits('1', 18),
    ],
    wallets: ['funder', 'funder', 'funder', 'funder', 'funder'],
}

const erc721SPLocalhostMintWrites: reqWrite = {
    contract: 'TransparentProxyV0',
    contractImpl: 'ERC721SoulboundProxyV0',
    instance: 'TransparentUpgradeableProxy',
    target: 'safeMint',
    executions: 3,
    inputs: [
        {
            to: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC', // account 2 - hh - manager
            tokenURI: 'https://example.com/token/0',
        },
        {
            to: '0x90F79bf6EB2c4f870365E785982E1f101E93b906', // account 3 - hh - user
            tokenURI: 'https://example.com/token/1',
        },
        {
            to: '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65', // account 4 - hh - account
            tokenURI: 'https://example.com/token/2',
        },
    ],
    wallets: ['manager', 'manager', 'manager'],
}

const erc721SPLocalhostTransferManagerWrites: reqWrite = {
    contract: 'TransparentProxyV0',
    contractImpl: 'ERC721SoulboundProxyV0',
    instance: 'TransparentUpgradeableProxy',
    target: 'transferFrom',
    executions: 1,
    inputs: [
        {
            from: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC', // account 2 - hh - manager
            to: '0x90F79bf6EB2c4f870365E785982E1f101E93b906', // account 3 - hh - user
            tokenId: 0n,
        },
    ],
    wallets: ['manager'],
}

const erc721SPLocalhostTransferRoleReads: reqRead = {
    contract: 'TransparentProxyV0',
    contractImpl: 'ERC721SoulboundProxyV0',
    instance: 'TransparentUpgradeableProxy',
    target: 'TRANSFER_ROLE',
    outputs: ['TRANSFER_ROLE'],
}

const erc721SPLocalhostUpdateRoleWrites: reqWrite = {
    contract: 'TransparentProxyV0',
    contractImpl: 'ERC721SoulboundProxyV0',
    instance: 'TransparentUpgradeableProxy',
    target: 'grantRole',
    executions: 1,
    inputs: [
        {
            role: '0x8502233096d909befbda0999bb8ea2f3a6be3c138b9fbf003752a4c8bce86f6c',
            account: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', // account 1 - hh - admin
        },
    ],
    wallets: ['admin'],
}

const erc721SPLocalhostTransferAdminWrites: reqWrite = {
    contract: 'TransparentProxyV0',
    contractImpl: 'ERC721SoulboundProxyV0',
    instance: 'TransparentUpgradeableProxy',
    target: 'transferFrom',
    executions: 1,
    inputs: [
        {
            from: '0x90F79bf6EB2c4f870365E785982E1f101E93b906', // account 3 - hh - user
            to: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC', // account 2 - hh - manager
            tokenId: 0n,
        },
    ],
    wallets: ['admin'],
}

const erc721SPLocalhostTransferLogs: reqLog = {
    contract: 'TransparentProxyV0',
    contractImpl: 'ERC721SoulboundProxyV0',
    instance: 'TransparentUpgradeableProxy',
    target: 'Transfer',
    fromBlock: undefined,
    toBlock: undefined,
}

const erc721SPLocalhostBalanceReads: reqRead = {
    contract: 'TransparentProxyV0',
    contractImpl: 'ERC721SoulboundProxyV0',
    instance: 'TransparentUpgradeableProxy',
    target: 'balanceOf',
    blocks: [9n, 10n, 11n, 12n, 12n, 14n, 14n],
    inputs: [
        { owner: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' }, // account 2 - hh - manager
        { owner: '0x90F79bf6EB2c4f870365E785982E1f101E93b906' }, // account 3 - hh - user
        { owner: '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65' }, // account 4 - hh - account
        { owner: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' }, // account 2 - hh - manager
        { owner: '0x90F79bf6EB2c4f870365E785982E1f101E93b906' }, // account 3 - hh - user
        { owner: '0x90F79bf6EB2c4f870365E785982E1f101E93b906' }, // account 3 - hh - user
        { owner: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' }, // account 2 - hh - manager
    ],
    outputs: ['balance'],
}

const erc721SPLocalhostTotalSupplyReads: reqRead = {
    contract: 'TransparentProxyV0',
    contractImpl: 'ERC721SoulboundProxyV0',
    instance: 'TransparentUpgradeableProxy',
    target: 'totalSupply',
    blocks: [8n, 9n, 10n, 11n, 12n],
    outputs: ['totalSupply'],
}

const erc721SPLocalhostTokenOfOwnerByIndexReads: reqRead = {
    contract: 'TransparentProxyV0',
    contractImpl: 'ERC721SoulboundProxyV0',
    instance: 'TransparentUpgradeableProxy',
    target: 'tokenOfOwnerByIndex',
    blocks: [9n, 10n, 11n, 12n, 12n, 14n, 14n],
    inputs: [
        { owner: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC', index: 0n }, // account 2 - hh - manager
        { owner: '0x90F79bf6EB2c4f870365E785982E1f101E93b906', index: 0n }, // account 3 - hh - user
        { owner: '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65', index: 0n }, // account 4 - hh - account
        { owner: '0x90F79bf6EB2c4f870365E785982E1f101E93b906', index: 0n }, // account 3 - hh - user
        { owner: '0x90F79bf6EB2c4f870365E785982E1f101E93b906', index: 1n }, // account 3 - hh - user
        { owner: '0x90F79bf6EB2c4f870365E785982E1f101E93b906', index: 0n }, // account 3 - hh - user
        { owner: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC', index: 0n }, // account 2 - hh - manager
    ],
    outputs: ['tokenId'],
}

const erc721SPLocalhostBlocks: reqBlock = {
    target: 'blocks',
    blocks: [1n, 2n, 3n, 4n, 5n, 6n, 7n, 8n, 9n, 10n, 11n, 12n, 13n, 14n],
}

const erc721SPLocalhostEndBalances: reqBalance = {
    target: 'balance',
    accounts: [
        '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266', // account 0 - hh - deployer
        '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', // account 1 - hh - admin
        '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC', // account 2 - hh - manager
        '0x90F79bf6EB2c4f870365E785982E1f101E93b906', // account 3 - hh - user
        '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65', // account 4 - hh - account
    ],
    blocks: [14n, 14n, 14n, 14n, 14n],
}

// base sepolia - weth erc20 contract instance

const wethBaseSepoliaBlocks: reqBlock = {
    target: 'blocks',
    blocks: [17605881n, 17607568n, 17607594n, 17612604n, 17612623n, 17615359n],
}

const wethBaseSepoliaTransferLogs: reqLog = {
    contract: 'ERC20Token',
    contractImpl: 'ERC20Token',
    instance: 'WETH',
    target: 'Transfer',
    fromBlock: undefined,
    toBlock: undefined,
}

const wethBaseSepoliaBalanceOfReads: reqRead = {
    contract: 'ERC20Token',
    contractImpl: 'ERC20Token',
    instance: 'WETH',
    target: 'balanceOf',
    blocks: [17605881n, 17607568n, 17607594n, 17612604n, 17612623n, 17615359n],
    inputs: [
        { account: '0x354fb1436A4A258a3345E3Ec355D986e9c30eD19' },
        { account: '0x354fb1436A4A258a3345E3Ec355D986e9c30eD19' },
        { account: '0x354fb1436A4A258a3345E3Ec355D986e9c30eD19' },
        { account: '0x354fb1436A4A258a3345E3Ec355D986e9c30eD19' },
        { account: '0x354fb1436A4A258a3345E3Ec355D986e9c30eD19' },
        { account: '0x354fb1436A4A258a3345E3Ec355D986e9c30eD19' },
    ],
    outputs: ['balance'],
}

const wethBaseSepoliaFundTxs: reqTx = {
    target: 'nativeCurrencyTransfer',
    tos: ['0x953F0801F2433114990CE5b840ecE59604e8128E'],
    values: [parseUnits('0.01', 18)],
    wallets: ['funder'],
}

const wethBaseSepoliaMintWrites: reqWrite = {
    contract: 'ERC20Token',
    contractImpl: 'ERC20Token',
    instance: 'WETH',
    target: 'mint',
    executions: 3,
    inputs: [
        { to: '0x953F0801F2433114990CE5b840ecE59604e8128E', amount: '1' },
        { to: '0x953F0801F2433114990CE5b840ecE59604e8128E', amount: '1' },
        { to: '0x953F0801F2433114990CE5b840ecE59604e8128E', amount: '1' },
    ],
    wallets: ['admin', 'admin', 'admin'],
}

// queries to execute from query task

export const queryBalances = {
    erc721SPLocalhostInitBalances: erc721SPLocalhostInitBalances,
    erc721SPLocalhostEndBalances: erc721SPLocalhostEndBalances,
}

export const queryBlocks = {
    erc721SPLocalhostBlocks: erc721SPLocalhostBlocks,
    wethBaseSepoliaBlocks: wethBaseSepoliaBlocks,
}

export const queryLogs = {
    erc721SPLocalhostTransferLogs: erc721SPLocalhostTransferLogs,
    wethBaseSepoliaTransferLogs: wethBaseSepoliaTransferLogs,
}

export const queryReads = {
    erc721SPLocalhostTransferRoleReads: erc721SPLocalhostTransferRoleReads,
    erc721SPLocalhostBalanceReads: erc721SPLocalhostBalanceReads,
    erc721SPLocalhostTotalSupplyReads: erc721SPLocalhostTotalSupplyReads,
    erc721SPLocalhostTokenOfOwnerByIndexReads: erc721SPLocalhostTokenOfOwnerByIndexReads,
    wethBaseSepoliaBalanceOfReads: wethBaseSepoliaBalanceOfReads,
}

export const queryTxs = {
    erc721SPLocalhostFundTxs: erc721SPLocalhostFundTxs,
    wethBaseSepoliaFundTxs: wethBaseSepoliaFundTxs,
}

export const queryWrites = {
    erc721SPLocalhostMintWrites: erc721SPLocalhostMintWrites,
    erc721SPLocalhostTransferManagerWrites: erc721SPLocalhostTransferManagerWrites,
    erc721SPLocalhostUpdateRoleWrites: erc721SPLocalhostUpdateRoleWrites,
    erc721SPLocalhostTransferAdminWrites: erc721SPLocalhostTransferAdminWrites,
    wethBaseSepoliaMintWrites: wethBaseSepoliaMintWrites,
}
