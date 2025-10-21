import { task } from 'hardhat/config'
import { ArgumentType } from 'hardhat/types/arguments'

import {
    cleanVariables,
    getContractDetails,
    setupVariables,
    updateVariables,
} from '../utils/system.js'

/*
 * System Tasks
 *
 * Description - Provide Enviroment Variables & Contract Ignition Details Management
 * Functionality - Enviroment Variables Setup & Clean Management, & Contract Ignition Details Retreival
 *
 */

task(['system', 'clean'], 'Clean enviroment variables from hardhat vars config [params: scope]')
    .addOption({
        name: 'scope',
        description: 'Scope of the variables clean [global | local]',
        defaultValue: 'local',
    })
    .setAction(async () => ({
        default: async (taskArgs: { scope: string }) => {
            const { scope } = taskArgs
            await cleanVariables(scope)
        },
    }))
    .build()

task(['system', 'setup'], 'Set up enviroment variables from .env file [params: -]')
    .setAction(async () => ({
        default: async () => {
            await setupVariables()
        },
    }))
    .build()

task(['system', 'update'], 'Update enviroment variables from hardhat vars config [params: scope]')
    .addOption({
        name: 'scope',
        description: 'Scope of the variables update [global | local]',
        defaultValue: 'local',
    })
    .setAction(async () => ({
        default: async (taskArgs: { scope: string }) => {
            const { scope } = taskArgs
            await updateVariables(scope)
        },
    }))
    .build()

task(['system', 'contract'], 'Retrieve contract details [params: name | instance | networkid]')
    .addOption({
        name: 'name',
        description: 'Name of the contract',
        defaultValue: '',
    })
    .addOption({
        name: 'instance',
        description: 'Instance of the contract',
        defaultValue: '',
    })
    .addOption({
        name: 'networkid',
        description: 'Instance network id',
        type: ArgumentType.INT,
        defaultValue: 0,
    })
    .setAction(async () => ({
        default: async (taskArgs: { name: string; instance: string; networkid: number }) => {
            const { name, instance, networkid } = taskArgs
            await getContractDetails(name, instance, networkid)
        },
    }))
    .build()
