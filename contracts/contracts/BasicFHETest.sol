// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title BasicFHETest
 * @dev Basic test contract to verify compilation without FHEVM imports first
 * This contract will be updated with FHEVM types once import path is resolved
 */
contract BasicFHETest {
    // Test storage for basic values
    uint256 public testValue;
    bool public testBool;

    event TestEvent(uint256 value, bool flag);

    /**
     * @dev Test function to set values
     * @param _value Test value to set
     */
    function setTestValue(uint256 _value) public {
        testValue = _value;
        testBool = _value > 100;
        emit TestEvent(_value, testBool);
    }

    /**
     * @dev Test function to add two values
     * @param _a First value
     * @param _b Second value
     * @return result Sum of the two values
     */
    function addValues(uint256 _a, uint256 _b) public pure returns (uint256) {
        return _a + _b;
    }

    /**
     * @dev Test function to compare two values
     * @param _a First value
     * @param _b Second value
     * @return result True if _a >= _b
     */
    function compareValues(uint256 _a, uint256 _b) public pure returns (bool) {
        return _a >= _b;
    }

    /**
     * @dev Test function for conditional selection
     * @param condition Boolean condition
     * @param _a Value to return if condition is true
     * @param _b Value to return if condition is false
     * @return result Selected value based on condition
     */
    function conditionalSelect(bool condition, uint256 _a, uint256 _b) public pure returns (uint256) {
        return condition ? _a : _b;
    }
}
