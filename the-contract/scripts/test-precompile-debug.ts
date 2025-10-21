import hre from 'hardhat'
import { encodeAbiParameters, parseAbiParameters } from 'viem'

const conn = await hre.network.connect()
const client = await conn.viem.getPublicClient()

console.log('Chain ID:', await client.getChainId())
console.log('Testing RIP-7212 precompile...\n')

const input = encodeAbiParameters(
    parseAbiParameters('bytes32, uint256, uint256, uint256, uint256'),
    [
        '0xbb5a52f42f9c9261ed4361f59422a1e30036e7c32b270c8807a419feca605023',
        19738613187745101558623338726804762177711919211234071563652772152683725073944n,
        34753961278895633991577816754222591531863837041401341770838584739693604822390n,
        18614955573315897657680976650685450080931919913269223958732452353593824192568n,
        90223116347859880166570198725387569567414254547569925327988539833150573990206n,
    ],
)

console.log('Input data length:', input.length)
console.log('Input (first 66 chars):', input.substring(0, 66))

try {
    const result = await client.call({
        to: '0x0000000000000000000000000000000000000100',
        data: input,
    })
    console.log('\\n✅ Call succeeded!')
    console.log('Full result object:', JSON.stringify(result, null, 2))
    console.log('result.data:', result.data)
    console.log('Type of result.data:', typeof result.data)
} catch (e: any) {
    console.log('\\n❌ Call failed!')
    console.log('Error:', e.shortMessage || e.message)
    console.log('Error details:', JSON.stringify(e.details, null, 2))
}
