// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title BountyHunt — Post USDC bounties, anyone can claim
contract BountyHunt {
    enum Status { Open, Claimed, Cancelled }

    struct Bounty {
        uint256 id;
        address creator;
        string title;
        string description;
        uint256 reward;
        address claimer;
        string proof;
        Status status;
        uint256 createdAt;
        uint256 resolvedAt;
    }

    Bounty[] public bounties;
    uint256 public totalVolume;

    event BountyCreated(uint256 indexed id, address indexed creator, uint256 reward, string title);
    event BountyClaimed(uint256 indexed id, address indexed claimer, string proof);
    event BountyCancelled(uint256 indexed id);

    function create(string calldata title, string calldata description) external payable returns (uint256) {
        require(msg.value > 0, "Reward required");
        require(bytes(title).length > 0, "Title required");
        uint256 id = bounties.length;
        bounties.push(Bounty(id, msg.sender, title, description, msg.value, address(0), "", Status.Open, block.timestamp, 0));
        totalVolume += msg.value;
        emit BountyCreated(id, msg.sender, msg.value, title);
        return id;
    }

    function claim(uint256 id, string calldata proof) external {
        require(id < bounties.length, "Not found");
        Bounty storage b = bounties[id];
        require(b.status == Status.Open, "Not open");
        require(b.creator != msg.sender, "Can't claim own bounty");
        require(bytes(proof).length > 0, "Proof required");
        b.claimer = msg.sender;
        b.proof = proof;
        b.status = Status.Claimed;
        b.resolvedAt = block.timestamp;
        (bool ok,) = payable(msg.sender).call{value: b.reward}("");
        require(ok, "Transfer failed");
        emit BountyClaimed(id, msg.sender, proof);
    }

    function cancel(uint256 id) external {
        require(id < bounties.length, "Not found");
        Bounty storage b = bounties[id];
        require(b.creator == msg.sender, "Not creator");
        require(b.status == Status.Open, "Not open");
        b.status = Status.Cancelled;
        b.resolvedAt = block.timestamp;
        (bool ok,) = payable(msg.sender).call{value: b.reward}("");
        require(ok, "Refund failed");
        emit BountyCancelled(id);
    }

    function getAll(uint256 count) external view returns (Bounty[] memory) {
        uint256 len = bounties.length;
        uint256 n = count > len ? len : count;
        Bounty[] memory result = new Bounty[](n);
        for (uint256 i = 0; i < n; i++) result[i] = bounties[len - 1 - i];
        return result;
    }

    function total() external view returns (uint256) { return bounties.length; }
}
