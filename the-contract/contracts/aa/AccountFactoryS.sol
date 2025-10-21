// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@account-abstraction/contracts/interfaces/IAccount.sol";

import "./Account.sol";

contract AccountFactoryS {
    function createAccount(address owner) external returns (address) {
        Account account = new Account(owner);
        return address(account);
    }
}
