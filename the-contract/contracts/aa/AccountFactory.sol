// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@account-abstraction/contracts/interfaces/IAccount.sol";

import "./SimpleAccount.sol";

contract AccountFactory {
    function createAccount(
        address entryPointAddress,
        address owner
    ) external returns (address) {
        // SimpleAccount account = new SimpleAccount(entryPointAddress, owner);
        // return address(account);
    }
}
