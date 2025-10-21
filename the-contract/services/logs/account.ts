import { type HDAccount, type PrivateKeyAccount } from 'viem'

export const logAccounts = (accounts: (PrivateKeyAccount | HDAccount)[][]): void => {
    console.log(`\n- Accounts Log -`)
    for (let i = 0; i < accounts.length; i++) {
        console.log(`\n   Account - ${i}`)
        for (let k = 0; k < accounts[i].length; k++) {
            console.log(`      Address - ${k}`)
            console.log(`       - Address: ${accounts[i][k].address}`)
            console.log(`       - Source: ${accounts[i][k].source}`)
            console.log(`       - Type: ${accounts[i][k].type}`)
            console.log(`       - Public Key: ${accounts[i][k].publicKey}\n`)
        }
    }
}
