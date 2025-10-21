import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

const ERC721SoulboundModule = buildModule('ERC721SoulboundModule', m => {
    const deployer = m.getAccount(0)

    const name = m.getParameter('name', 'Token')
    const symbol = m.getParameter('symbol', 'T')

    const admin = m.getParameter('admin', '0x70997970C51812dc3A010C7d01b50e0d17dc79C8') // account 1 - hh
    const pauser = m.getParameter('pauser', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') // account 2 - hh
    const minter = m.getParameter('minter', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') // account 2 - hh
    const transferrer = m.getParameter('transferrer', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') // account 2 - hh

    const erc721 = m.contract(
        'ERC721Soulbound',
        [name, symbol, admin, pauser, minter, transferrer],
        {
            id: symbol.defaultValue,
            from: deployer,
        },
    )

    return { erc721 }
})

export default ERC721SoulboundModule
