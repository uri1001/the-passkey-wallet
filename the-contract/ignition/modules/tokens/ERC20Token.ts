import { buildModule } from '@nomicfoundation/hardhat-ignition/modules'

const ERC20TokenModule = buildModule('ERC20TokenModule', m => {
    const deployer = m.getAccount(0)

    const name = m.getParameter('name', 'Token')
    const symbol = m.getParameter('symbol', 'T')
    const decimals = m.getParameter('decimals', 18)

    // deploy erc20 token contract with deployer
    const erc20 = m.contract('ERC20Token', [name, symbol, decimals], {
        id: symbol.defaultValue,
        from: deployer,
    })

    return { erc20 }
})

export default ERC20TokenModule
