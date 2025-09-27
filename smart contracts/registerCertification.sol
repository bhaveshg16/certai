// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract AppRegistry is Ownable {
    constructor(address initialOwner) Ownable(initialOwner) {}

    struct Certificate {
        string domain;
        bytes32 resourceHash;     // identifies code/resource
        address developerDID;
        uint256 issuedAt;
        uint256 expiresAt;
        string aiReportCID;       // IPFS/Arweave link
        bool revoked;
        bytes32 previousDeploymentId; // link to previous deployment (0x0 if first)
    }

    // === Identifiers ===
    // AppId => list of deployment IDs
    mapping(bytes32 => bytes32[]) private appDeployments;

    // DeploymentId => Certificate
    mapping(bytes32 => Certificate) public deployments;

    // AppId => latest deploymentId
    mapping(bytes32 => bytes32) public latestDeployment;

    // === Events ===
    event DeploymentIssued(
        bytes32 indexed appId,
        bytes32 indexed deploymentId,
        address indexed developerDID,
        uint256 issuedAt,
        uint256 expiresAt
    );

    event DeploymentRevoked(bytes32 indexed deploymentId);
    event DeploymentRenewed(bytes32 indexed deploymentId, uint256 newExpiry);

    // === Internal Helpers ===
    function _generateDeploymentId(
        bytes32 appId,
        bytes32 resourceHash
    ) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(appId, resourceHash));
    }

    // === Core Functions ===

    /// @notice Register first deployment of an app
    function issueFirstDeployment(
        bytes32 appId,
        string memory domain,
        bytes32 resourceHash,
        address developerDID,
        uint256 expiresAt,
        string memory aiReportCID
    ) external onlyOwner returns (bytes32) {
        require(appDeployments[appId].length == 0, "App already has deployments");

        bytes32 deploymentId = _generateDeploymentId(appId, resourceHash);
        require(deployments[deploymentId].issuedAt == 0, "Deployment exists");

        deployments[deploymentId] = Certificate({
            domain: domain,
            resourceHash: resourceHash,
            developerDID: developerDID,
            issuedAt: block.timestamp,
            expiresAt: expiresAt,
            aiReportCID: aiReportCID,
            revoked: false,
            previousDeploymentId: 0
        });

        appDeployments[appId].push(deploymentId);
        latestDeployment[appId] = deploymentId;

        emit DeploymentIssued(appId, deploymentId, developerDID, block.timestamp, expiresAt);
        return deploymentId;
    }

    /// @notice Register a new deployment (e.g. new version)
    function newDeployment(
        bytes32 appId,
        string memory domain,
        bytes32 resourceHash,
        address developerDID,
        uint256 expiresAt,
        string memory aiReportCID
    ) external onlyOwner returns (bytes32) {
        require(appDeployments[appId].length > 0, "First issue not done yet");

        bytes32 deploymentId = _generateDeploymentId(appId, resourceHash);
        require(deployments[deploymentId].issuedAt == 0, "Deployment already exists");

        bytes32 oldDeploymentId = latestDeployment[appId];

        deployments[deploymentId] = Certificate({
            domain: domain,
            resourceHash: resourceHash,
            developerDID: developerDID,
            issuedAt: block.timestamp,
            expiresAt: expiresAt,
            aiReportCID: aiReportCID,
            revoked: false,
            previousDeploymentId: oldDeploymentId
        });

        appDeployments[appId].push(deploymentId);
        latestDeployment[appId] = deploymentId;

        // Optional: revoke previous deployment when new one arrives
        deployments[oldDeploymentId].revoked = true;

        emit DeploymentIssued(appId, deploymentId, developerDID, block.timestamp, expiresAt);
        return deploymentId;
    }

    /// @notice Revoke a specific deployment
    function revokeDeployment(bytes32 deploymentId) external onlyOwner {
        Certificate storage cert = deployments[deploymentId];
        require(cert.issuedAt != 0, "Not found");
        require(!cert.revoked, "Already revoked");

        cert.revoked = true;
        emit DeploymentRevoked(deploymentId);
    }

    /// @notice Renew a deployment
    function renewDeployment(bytes32 deploymentId, uint256 newExpiry) external onlyOwner {
        Certificate storage cert = deployments[deploymentId];
        require(cert.issuedAt != 0, "Not found");
        require(!cert.revoked, "Revoked");
        require(newExpiry > cert.expiresAt, "Must extend expiry");

        cert.expiresAt = newExpiry;
        emit DeploymentRenewed(deploymentId, newExpiry);
    }

    // === Getters ===

    /// @notice Get all deployment IDs for an app
    function getAllDeployments(bytes32 appId) external view returns (bytes32[] memory) {
        return appDeployments[appId];
    }

    /// @notice Get a single deployment certificate by ID
    function getDeployment(bytes32 deploymentId) external view returns (Certificate memory) {
        return deployments[deploymentId];
    }

    /// @notice Verify the latest deployment of an app
    function verifyApp(bytes32 appId) external view returns (bool valid, string memory reason) {
        bytes32 deploymentId = latestDeployment[appId];
        if (deploymentId == 0) return (false, "No deployment");

        Certificate memory cert = deployments[deploymentId];
        if (cert.revoked) return (false, "Revoked");
        if (block.timestamp > cert.expiresAt) return (false, "Expired");

        return (true, "Valid");
    }

    /// @notice Verify a specific deployment by ID
    function verifyDeployment(bytes32 deploymentId) external view returns (bool valid, string memory reason) {
        Certificate memory cert = deployments[deploymentId];
        if (cert.issuedAt == 0) return (false, "Not found");
        if (cert.revoked) return (false, "Revoked");
        if (block.timestamp > cert.expiresAt) return (false, "Expired");

        return (true, "Valid");
    }
}
