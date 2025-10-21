import { exec as execCallback } from 'child_process'
import { createReadStream, readFileSync } from 'fs'
import path from 'path'
import { createInterface } from 'readline'
import { fileURLToPath } from 'url'
import { promisify } from 'util'
import { formatUnits, isAddress } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

import { type HardhatRuntimeEnvironment } from 'hardhat/types/hre'

import { accounts } from '../config.js'

const exec = promisify(execCallback)
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const root = path.join(__dirname, '../..')

// timeouts

export const timeout = (ms: number): Promise<void> => new Promise(r => setTimeout(r, ms))

/*
 * Block Explorer API Keys
 *
 * MIGRATION NOTE (Hardhat V3):
 * Block explorer API keys are now managed in hardhat.config.ts using the
 * verify.etherscan.apiKey configuration. This follows Hardhat V3 best practices.
 *
 * The old exports have been removed from here to avoid duplication.
 * If you need to access API keys in tasks/scripts, use:
 *   hre.config.verify.etherscan.apiKey
 *
 * See hardhat.config.ts for the current implementation.
 */

// accounts

const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
})

const userInput = async (query: string): Promise<string> =>
    await new Promise(resolve => {
        rl.question(query, resolve)
    })

export const selectWalletClient = async (
    target: string,
    to: string,
    inputs: { [key: string]: unknown },
    value: bigint,
    wallet: `0x${string}` | string,
    hre: HardhatRuntimeEnvironment,
) => {
    // Connect to network to access viem and networkName
    const connection = await hre.network.connect()

    if (isAddress(wallet)) return connection.viem.getWalletClient(wallet)

    if (connection.networkName === 'hardhat')
        throw new Error('selected account not available in selected network')

    let networkType = connection.networkName

    if (networkType !== 'localhost')
        networkType = (await connection.viem.getPublicClient()).chain.testnet ? 'testnet' : 'mainnet'

    const selectedAccount = accounts[networkType].find(a => a.account === wallet)

    if (selectedAccount == null) throw new Error('selected account not found')

    const account = privateKeyToAccount(`0x${selectedAccount.key}`)
    const client = await connection.viem.getWalletClient(account.address)

    const balanceBaseUnits = await (
        await connection.viem.getPublicClient()
    ).getBalance({
        address: account.address,
    })
    const balance = formatUnits(balanceBaseUnits, client.chain.nativeCurrency.decimals)

    const nc = client.chain.nativeCurrency

    console.log(`\n- Operation To Execute -\n`)
    console.log(`      - Target: ${target}`)
    console.log(`      - Network: ${connection.networkName}`)
    console.log(`      - Type: ${networkType}`)
    console.log(`      - To: ${to}`)
    console.log(`      - Value: ${formatUnits(value, nc.decimals)} ${nc.symbol}`)
    if (Object.keys(inputs).length > 0) {
        console.log(`\n   Inputs`)
        for (const k of Object.keys(inputs)) console.log(`         - ${k}: ${inputs[k]}`)
    }
    console.log(`\n- Selected Account -\n`)
    console.log(`      - Account: ${selectedAccount.account}`)
    console.log(`      - Address: ${account.address}`)
    console.log(`      - Balance: ${balance} ${nc.symbol}\n`)

    const op = await userInput(`Proceed Operation [y/n] - `)

    if (op === 'y') return client

    rl.close()
    process.exit(0)
}

// enviroment variables management

const readEnvFile = (): { [key: string]: string } => {
    const path = `${root}/.env`
    const contents = readFileSync(path, 'utf8')
    const lines = contents.split(/\r?\n/)

    const env: { [key: string]: string } = {}

    for (let line of lines) {
        line = line.trim()

        // skip empty lines and comments
        if (!line || line.startsWith('#')) continue

        // split line at the first '=' character
        const index = line.indexOf('=')
        if (index === -1) continue // invalid line format

        const key = line.substring(0, index).trim()
        let value = line.substring(index + 1).trim()

        // remove surrounding quotes from the value if present
        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1)
        }

        env[key] = value
    }

    return env
}

const parseVars = (option: 'clean:global' | 'clean:local' | 'setup', output: string): string[] => {
    const variableNames: string[] = []
    const lines = output.split('\n')

    for (const line of lines) {
        const trimmedLine = line.trim()
        // extract until end
        if (option === 'clean:global' && (!trimmedLine || !trimmedLine.startsWith(''))) break
        // skip unwanted lines
        if (option === 'clean:local' && (!trimmedLine || !/^[A-Z][A-Z0-9_]*$/.test(trimmedLine)))
            continue
        if (option === 'setup' && (!trimmedLine || !trimmedLine.startsWith('npx hardhat vars set')))
            continue

        // remaining lines are variable names
        variableNames.push(trimmedLine)
    }

    return variableNames
}

export const cleanVariables = async (option: string): Promise<void> => {
    console.log(`\n- Clean Enviroment Variables -\n`)

    if (option !== 'global' && option !== 'local') throw new Error(`invalid option`)

    const cmd = option === 'global' ? `npx hardhat vars list` : `npx hardhat vars setup`

    const { stdout, stderr } = await exec(cmd)
    if (stderr) throw new Error(`standard error output: ${stderr}`)

    const variableNames = parseVars(`clean:${option}`, stdout)

    for (let i = 0; i < variableNames.length; i++) {
        const { stdout: sstdout, stderr: sstderr } = await exec(
            `npx hardhat vars delete ${variableNames[i]}`,
        )
        if (sstderr) throw new Error(`standard error output: ${sstderr}`)

        console.log(`   - ${variableNames[i]} variable successfully deleted ${sstdout}`)
    }

    console.log()
    return
}

export const setupVariables = async (): Promise<void> => {
    console.log(`\n- Set Up Enviroment Variables -\n`)

    const { stdout, stderr } = await exec(`npx hardhat vars setup`)

    if (stderr) throw new Error(`standard error output: ${stderr}`)

    const envVariables = readEnvFile()
    const variableNames = parseVars('setup', stdout)

    if (variableNames.length === 0) return

    for (let i = 0; i < variableNames.length; i++) {
        const v = variableNames[i].replace('npx hardhat vars set ', '')

        if (!(v in envVariables)) throw new Error(`env variable ${v} not found in .env file`)

        const { stdout: sstdout, stderr: sstderr } = await exec(
            `npx hardhat vars set ${v} ${envVariables[v]}`,
        )
        if (sstderr) throw new Error(`standard error output: ${stderr}`)

        console.log(`   - ${v} variable successfully set ${sstdout}`)
    }

    console.log()
}

export const updateVariables = async (option: string): Promise<void> => {
    console.log(`\n- Update Enviroment Variables -\n`)

    if (option !== 'global' && option !== 'local') throw new Error(`invalid option`)

    const cmd = option === 'global' ? `npx hardhat vars list` : `npx hardhat vars setup`

    const { stdout, stderr } = await exec(cmd)
    if (stderr) throw new Error(`standard error output: ${stderr}`)

    const envVariables = readEnvFile()
    const variableNames = parseVars(`clean:${option}`, stdout)

    for (let i = 0; i < variableNames.length; i++) {
        const v = variableNames[i].replace('npx hardhat vars set ', '')

        if (!(v in envVariables)) throw new Error(`env variable ${v} not found in .env file`)

        const { stdout: gstdout, stderr: gstderr } = await exec(`npx hardhat vars get ${v}`)
        if (gstderr) throw new Error(`standard error output: ${gstderr}`)

        const out = gstdout.split(/\r?\n/)[0]

        if (out !== envVariables[v]) {
            const { stdout: sstdout, stderr: sstderr } = await exec(
                `npx hardhat vars set ${v} ${envVariables[v]}`,
            )
            if (sstderr) throw new Error(`standard error output: ${stderr}`)

            console.log(`   - ${v} variable successfully updated ${sstdout}`)
        }
    }

    console.log()
    return
}

// contract management

interface ContractInfo {
    address: `0x${string}`
    deployBlock: bigint
    deployTxHash: string
}

export const getContractDetails = async (
    name: string,
    instance: string,
    networkId: number,
): Promise<ContractInfo> => {
    console.log(`\n- Get Contract Details -\n`)

    const path = `${root}/ignition/deployments/chain-${networkId}/journal.jsonl`

    const futureId = `${name}Module#${instance}`

    const fileStream = createReadStream(path, 'utf8')

    const rl = createInterface({
        input: fileStream,
        crlfDelay: Infinity,
    })

    for await (const line of rl) {
        const obj = JSON.parse(line)

        if (obj.futureId === futureId && obj.type === 'TRANSACTION_CONFIRM') {
            const { hash } = obj
            const { blockNumber, contractAddress } = obj.receipt

            rl.close()

            console.log(`   - Address: ${contractAddress}`)
            console.log(`   - Deploy Block Number: ${blockNumber}`)
            console.log(`   - Deploy Tx Hash: ${hash}\n`)

            return {
                address: contractAddress,
                deployBlock: BigInt(blockNumber),
                deployTxHash: hash,
            }
        }
    }

    throw new Error('contract journal not found')
}
