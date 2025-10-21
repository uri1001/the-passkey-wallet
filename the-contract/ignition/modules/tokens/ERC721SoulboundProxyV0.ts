import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

export const TransparentProxyV0Module = buildModule('TransparentProxyV0Module', m => {
    const deployer = m.getAccount(0)
    const proxyAdminOwner = m.getAccount(1)

    // deploy erc721 soulbound proxy v0 contract with deployer
    const erc721 = m.contract('ERC721SoulboundProxyV0', [], {
        from: deployer,
    })

    // deploy transparent upgradeable contract with deployer
    const proxy = m.contract('TransparentUpgradeableProxy', [erc721, proxyAdminOwner, '0x'], {
        from: deployer,
    })

    // instance proxy admin contract
    const proxyAdminAddress = m.readEventArgument(proxy, 'AdminChanged', 'newAdmin')
    const proxyAdmin = m.contractAt('ProxyAdmin', proxyAdminAddress)

    return { proxy, proxyAdmin }
})

const ERC721SoulboundProxyV0Module = buildModule('ERC721SoulboundProxyV0Module', m => {
    const { proxy, proxyAdmin } = m.useModule(TransparentProxyV0Module)

    const deployer = m.getAccount(0)

    const name = m.getParameter('name', 'Token')
    const symbol = m.getParameter('symbol', 'T')

    const admin = m.getParameter('admin', '0x70997970C51812dc3A010C7d01b50e0d17dc79C8') // account 1 - hh
    const pauser = m.getParameter('pauser', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') // account 2 - hh
    const minter = m.getParameter('minter', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') // account 2 - hh
    const transferrer = m.getParameter('transferrer', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') // account 2 - hh

    // instance erc721 soulbound proxy v0 contract
    const erc721 = m.contractAt('ERC721SoulboundProxyV0', proxy, {
        id: symbol.defaultValue,
    })

    // initialize erc721 soulbound proxy v0 contract with deployer
    m.call(erc721, 'initialize', [name, symbol, admin, pauser, minter, transferrer], {
        from: deployer,
    })

    return { erc721, proxy, proxyAdmin }
})

export default ERC721SoulboundProxyV0Module
