export const contractABI = [
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "initialOwner",
				"type": "address"
			}
		],
		"stateMutability": "nonpayable",
		"type": "constructor"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "owner",
				"type": "address"
			}
		],
		"name": "OwnableInvalidOwner",
		"type": "error"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "account",
				"type": "address"
			}
		],
		"name": "OwnableUnauthorizedAccount",
		"type": "error"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			},
			{
				"indexed": true,
				"internalType": "uint256",
				"name": "deploymentId",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "issuedAt",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "expiresAt",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "bool",
				"name": "revoked",
				"type": "bool"
			}
		],
		"name": "DeploymentIssued",
		"type": "event"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			},
			{
				"indexed": true,
				"internalType": "uint256",
				"name": "deploymentId",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "newExpiry",
				"type": "uint256"
			}
		],
		"name": "DeploymentRenewed",
		"type": "event"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			},
			{
				"indexed": true,
				"internalType": "uint256",
				"name": "deploymentId",
				"type": "uint256"
			}
		],
		"name": "DeploymentRevoked",
		"type": "event"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "address",
				"name": "previousOwner",
				"type": "address"
			},
			{
				"indexed": true,
				"internalType": "address",
				"name": "newOwner",
				"type": "address"
			}
		],
		"name": "OwnershipTransferred",
		"type": "event"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			},
			{
				"internalType": "string",
				"name": "domain",
				"type": "string"
			},
			{
				"internalType": "uint256",
				"name": "expiresAt",
				"type": "uint256"
			},
			{
				"internalType": "string",
				"name": "aiReportCID",
				"type": "string"
			},
			{
				"internalType": "bool",
				"name": "revoked",
				"type": "bool"
			}
		],
		"name": "registerDeployment",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "deploymentId",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "newExpiry",
				"type": "uint256"
			}
		],
		"name": "renewDeployment",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "renounceOwnership",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "deploymentId",
				"type": "uint256"
			}
		],
		"name": "revokeDeployment",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "newOwner",
				"type": "address"
			}
		],
		"name": "transferOwnership",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			}
		],
		"name": "getAllDeployments",
		"outputs": [
			{
				"components": [
					{
						"internalType": "uint256",
						"name": "deploymentId",
						"type": "uint256"
					},
					{
						"internalType": "string",
						"name": "domain",
						"type": "string"
					},
					{
						"internalType": "uint256",
						"name": "issuedAt",
						"type": "uint256"
					},
					{
						"internalType": "uint256",
						"name": "expiresAt",
						"type": "uint256"
					},
					{
						"internalType": "string",
						"name": "aiReportCID",
						"type": "string"
					},
					{
						"internalType": "bool",
						"name": "revoked",
						"type": "bool"
					},
					{
						"internalType": "uint256",
						"name": "previousDeploymentId",
						"type": "uint256"
					}
				],
				"internalType": "struct AppRegistry.Certificate[]",
				"name": "",
				"type": "tuple[]"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "deploymentId",
				"type": "uint256"
			}
		],
		"name": "getDeployment",
		"outputs": [
			{
				"components": [
					{
						"internalType": "uint256",
						"name": "deploymentId",
						"type": "uint256"
					},
					{
						"internalType": "string",
						"name": "domain",
						"type": "string"
					},
					{
						"internalType": "uint256",
						"name": "issuedAt",
						"type": "uint256"
					},
					{
						"internalType": "uint256",
						"name": "expiresAt",
						"type": "uint256"
					},
					{
						"internalType": "string",
						"name": "aiReportCID",
						"type": "string"
					},
					{
						"internalType": "bool",
						"name": "revoked",
						"type": "bool"
					},
					{
						"internalType": "uint256",
						"name": "previousDeploymentId",
						"type": "uint256"
					}
				],
				"internalType": "struct AppRegistry.Certificate",
				"name": "",
				"type": "tuple"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "latestDeployment",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "owner",
		"outputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			}
		],
		"name": "verifyApp",
		"outputs": [
			{
				"internalType": "bool",
				"name": "valid",
				"type": "bool"
			},
			{
				"internalType": "string",
				"name": "reason",
				"type": "string"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "appId",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "deploymentId",
				"type": "uint256"
			}
		],
		"name": "verifyDeployment",
		"outputs": [
			{
				"internalType": "bool",
				"name": "valid",
				"type": "bool"
			},
			{
				"internalType": "string",
				"name": "reason",
				"type": "string"
			}
		],
		"stateMutability": "view",
		"type": "function"
	}
]