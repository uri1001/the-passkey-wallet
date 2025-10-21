import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

const AccountFactoryModule = buildModule('AccountFactoryModule', m => {
    const deployer = m.getAccount(0)

    // deploy smart accounts factory with deployer
    const af = m.contract('AccountFactory', [], {
        id: 'AF',
        from: deployer,
    })

    return { af }
})

export default AccountFactoryModule
