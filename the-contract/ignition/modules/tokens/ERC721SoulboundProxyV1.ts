import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

import { TransparentProxyV0Module } from './ERC721SoulboundProxyV0.js'

const TransparentProxyV1Module = buildModule('TransparentProxyV1Module', m => {
    const deployer = m.getAccount(0)
    const proxyAdminOwner = m.getAccount(1)

    const { proxy, proxyAdmin } = m.useModule(TransparentProxyV0Module)

    // deploy erc721 soulbound proxy v1 contract with deployer
    const erc721 = m.contract('ERC721SoulboundProxyV1', [], {
        from: deployer,
    })

    // upgrade erc721 soulbound proxy to v1 via proxy admin contract with admin
    m.call(proxyAdmin, 'upgradeAndCall', [proxy, erc721, '0x'], {
        from: proxyAdminOwner,
    })

    return { proxy, proxyAdmin }
})

const ERC721SoulboundProxyV1Module = buildModule('ERC721SoulboundProxyV1Module', m => {
    const { proxy, proxyAdmin } = m.useModule(TransparentProxyV1Module)

    const deployer = m.getAccount(0)

    const name = m.getParameter('name', 'Token')
    const symbol = m.getParameter('symbol', 'T')

    const admin = m.getParameter('admin', '0x70997970C51812dc3A010C7d01b50e0d17dc79C8') // account 1 - hh
    const pauser = m.getParameter('pauser', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') // account 2 - hh
    const minter = m.getParameter('minter', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') // account 2 - hh
    const transferrer = m.getParameter('transferrer', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') // account 2 - hh

    // instance erc721 soulbound proxy v1 contract
    const erc721 = m.contractAt('ERC721SoulboundProxyV1', proxy, {
        id: symbol.defaultValue,
    })

    // initialize erc721 soulbound proxy v1 contract with deployer
    m.call(erc721, 'initialize', [name, symbol, admin, pauser, minter, transferrer], {
        from: deployer,
    })

    return { erc721, proxy, proxyAdmin }
})

export default ERC721SoulboundProxyV1Module
