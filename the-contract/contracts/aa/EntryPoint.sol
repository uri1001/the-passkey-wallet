// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {EntryPoint as EntryPointBase} from "@account-abstraction/contracts/core/EntryPoint.sol";

/**
 * @dev Concrete implementation of EntryPoint to create Hardhat artifact
 * This is the ERC-4337 EntryPoint singleton contract
 */
contract EntryPoint is EntryPointBase {}
