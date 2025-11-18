// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title RentalPropertyToken
 * @dev ERC20 token representing fractional ownership of a rental property.
 *      Includes:
 *        - Access control (ADMIN_ROLE, MINTER_ROLE)
 *        - Pausable transfers
 *        - On-chain rent distribution in ETH
 */
contract RentalPropertyToken is ERC20, AccessControl, Pausable {
    bytes32 public constant ADMIN_ROLE  = keccak256("ADMIN_ROLE");
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    // Metadata URL describing the rental property (JSON)
    string public propertyMetadataURI;

    // ===== Rent distribution state =====
    uint256 public constant PRECISION = 1e18;

    // Cumulative rent per token (scaled by PRECISION)
    uint256 public accRentPerToken;

    // For each holder, the portion of accRentPerToken already accounted
    mapping(address => uint256) public rentDebt;

    // Claimable rent in wei per holder
    mapping(address => uint256) public claimableRent;

    event PropertyMetadataUpdated(string newURI);
    event RentDeposited(address indexed from, uint256 amount);
    event RentClaimed(address indexed to, uint256 amount);

    constructor(
        string memory name_,
        string memory symbol_,
        string memory metadataURI_,
        uint256 initialSupply_
    ) ERC20(name_, symbol_) {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);

        propertyMetadataURI = metadataURI_;

        // Mint initial supply to deployer (typically the property SPV / admin)
        _mint(msg.sender, initialSupply_);
    }

    // ===== Admin controls =====

    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }

    function updatePropertyMetadataURI(string calldata newURI)
        external
        onlyRole(ADMIN_ROLE)
    {
        propertyMetadataURI = newURI;
        emit PropertyMetadataUpdated(newURI);
    }

    function mint(address to, uint256 amount)
        external
        onlyRole(MINTER_ROLE)
    {
        _mint(to, amount);
    }

    // ===== Rent distribution =====

    /**
     * @dev Admin deposits rental income (in ETH) into the contract.
     *      The amount is tracked per token so every holder can later claim.
     */
    function depositRent() external payable onlyRole(ADMIN_ROLE) {
        require(totalSupply() > 0, "No tokens minted");
        require(msg.value > 0, "No ETH sent");

        accRentPerToken += (msg.value * PRECISION) / totalSupply();
        emit RentDeposited(msg.sender, msg.value);
    }

    /**
     * @dev Internal helper to sync a user's rent accounting.
     */
    function _updateAccount(address user) internal {
        if (user == address(0)) return;

        uint256 balance = balanceOf(user);
        uint256 accumulated = (balance * accRentPerToken) / PRECISION;

        uint256 already = rentDebt[user];
        if (accumulated > already) {
            uint256 delta = accumulated - already;
            claimableRent[user] += delta;
        }
        rentDebt[user] = accumulated;
    }

    /**
     * @dev Claim all accumulated rent for the caller.
     */
    function claimRent() external {
        _updateAccount(msg.sender);

        uint256 amount = claimableRent[msg.sender];
        require(amount > 0, "Nothing to claim");

        claimableRent[msg.sender] = 0;

        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "ETH transfer failed");

        emit RentClaimed(msg.sender, amount);
    }

    // ===== ERC20 overrides =====

    function _update(address from, address to, uint256 value)
        internal
        override(ERC20)
    {
        // Before changing balances, sync rent for both addresses
        _updateAccount(from);
        _updateAccount(to);

        require(!paused(), "Token transfers are paused");

        super._update(from, to, value);
    }

    receive() external payable {
        revert("Use depositRent");
    }
}
