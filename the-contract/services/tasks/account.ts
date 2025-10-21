import { task } from 'hardhat/config'
import { ArgumentType } from 'hardhat/types/arguments'
import { mnemonicToAccount, privateKeyToAccount } from 'viem/accounts'

import { logAccounts } from '../logs/account.js'

/*
 * Account Tasks
 *
 * Description - Provide Account Keys & State Information
 * Functionality - Provide Account State & Public Address Derivation
 *
 */

task(['account', 'derive:key'], 'Derive account from private key [params: key]')
    .addOption({
        name: 'key',
        description: 'The private key to derive the account from',
        defaultValue: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80', // account 0 - hh
    })
    .setAction(async () => ({
        default: async (taskArgs: { key: string }) => {
            const { key } = taskArgs

            const privateKey = key.startsWith('0x') ? key : `0x${key}`

            const account = privateKeyToAccount(privateKey as `0x${string}`)

            logAccounts([[account]])
        },
    }))
    .build()

task(
    ['account', 'derive:mnemonic'],
    'Derive account from mnemonic key [params: key | accounts | addresses]',
)
    .addOption({
        name: 'key',
        description: 'Mnemonic key to derive the accounts and addresses from',
        defaultValue:
            'hotel obvious agent lecture gadget evil jealous keen fragile before damp clarify', // random account
    })
    .addOption({
        name: 'accounts',
        description: 'The number of accounts to derive from the mnemonic key',
        type: ArgumentType.INT,
        defaultValue: 3,
    })
    .addOption({
        name: 'addresses',
        description: 'The number of addresses per account to derive from the mnemonic key',
        type: ArgumentType.INT,
        defaultValue: 3,
    })
    .setAction(async () => ({
        default: async (taskArgs: { key: string; accounts: number; addresses: number }) => {
            const { key, accounts, addresses } = taskArgs

            const derivedAccounts = Array.from({ length: accounts }, (_, i) =>
                Array.from({ length: addresses }, (_, k) =>
                    mnemonicToAccount(key, {
                        accountIndex: i,
                        addressIndex: k,
                    }),
                ),
            )

            logAccounts(derivedAccounts)
        },
    }))
    .build()
