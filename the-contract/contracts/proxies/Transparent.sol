// SPDX-License-Identifier: MIT
// Compatible with OpenZeppelin Contracts ^5.0.0
pragma solidity ^0.8.28;

import {ProxyAdmin as ProxyAdminOZ} from "@openzeppelin/contracts/proxy/transparent/ProxyAdmin.sol";
import {TransparentUpgradeableProxy as TransparentUpgradeableProxyOZ} from "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol";

/**
 * @dev Concrete implementation of TransparentUpgradeableProxy to create Hardhat artifact
 */
contract TransparentUpgradeableProxy is TransparentUpgradeableProxyOZ {
    constructor(
        address _logic,
        address initialOwner,
        bytes memory _data
    ) TransparentUpgradeableProxyOZ(_logic, initialOwner, _data) {}
}

/**
 * @dev Concrete implementation of ProxyAdmin to create Hardhat artifact
 */
contract ProxyAdmin is ProxyAdminOZ {
    constructor(address initialOwner) ProxyAdminOZ(initialOwner) {}
}
