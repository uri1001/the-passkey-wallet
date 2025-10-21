import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

const ERC721TokenModule = buildModule('ERC721TokenModule', m => {
    const deployer = m.getAccount(0)

    const name = m.getParameter('name', 'Token')
    const symbol = m.getParameter('symbol', 'T')
    const initialOwner = m.getParameter('initialOwner', '0x70997970C51812dc3A010C7d01b50e0d17dc79C8') // account 1 - hh

    // deploy erc721 token contract with deployer
    const erc721 = m.contract('ERC721Token', [name, symbol, initialOwner], {
        id: symbol.defaultValue,
        from: deployer,
    })

    return { erc721 }
})

export default ERC721TokenModule
