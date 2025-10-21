import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

const EntryPointModule = buildModule('EntryPointModule', m => {
    const deployer = m.getAccount(0)

    // deploy smart accounts entry points contract with deployer
    const ep = m.contract('EntryPoint', [], {
        id: 'EP',
        from: deployer,
    })

    return { ep }
})

export default EntryPointModule
