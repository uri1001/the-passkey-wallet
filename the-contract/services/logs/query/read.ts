import { type ReadData } from '../../types.js'

export const logRead = (target: string, read: ReadData): void => {
    console.log(`\n- Read Log -\n`)
    console.log(`      - Name: ${target}`)
    console.log(`      - Block Number: ${read.blockNumber}`)
    console.log(`\n   Inputs`)
    for (const k of Object.keys(read.inputs)) console.log(`         - ${k}: ${read.inputs[k]}`)
    console.log(`\n   Outputs`)
    for (const k of Object.keys(read.outputs)) console.log(`         - ${k}: ${read.outputs[k]}`)
    console.log()
}
