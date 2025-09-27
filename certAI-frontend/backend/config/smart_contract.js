// Smart Contract Configuration
// Replace this ABI with your actual smart contract ABI when available

const CERTIFICATE_REGISTRY_ABI = [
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
				"internalType": "bytes32",
				"name": "appId",
				"type": "bytes32"
			},
			{
				"indexed": true,
				"internalType": "bytes32",
				"name": "deploymentId",
				"type": "bytes32"
			},
			{
				"indexed": true,
				"internalType": "address",
				"name": "developerDID",
				"type": "address"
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
				"internalType": "bytes32",
				"name": "deploymentId",
				"type": "bytes32"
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
				"internalType": "bytes32",
				"name": "deploymentId",
				"type": "bytes32"
			}
		],
		"name": "DeploymentRevoked",
		"type": "event"
	},
	{
		"inputs": [
			{
				"internalType": "bytes32",
				"name": "appId",
				"type": "bytes32"
			},
			{
				"internalType": "string",
				"name": "domain",
				"type": "string"
			},
			{
				"internalType": "bytes32",
				"name": "resourceHash",
				"type": "bytes32"
			},
			{
				"internalType": "address",
				"name": "developerDID",
				"type": "address"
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
			}
		],
		"name": "issueFirstDeployment",
		"outputs": [
			{
				"internalType": "bytes32",
				"name": "",
				"type": "bytes32"
			}
		],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "bytes32",
				"name": "appId",
				"type": "bytes32"
			},
			{
				"internalType": "string",
				"name": "domain",
				"type": "string"
			},
			{
				"internalType": "bytes32",
				"name": "resourceHash",
				"type": "bytes32"
			},
			{
				"internalType": "address",
				"name": "developerDID",
				"type": "address"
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
			}
		],
		"name": "newDeployment",
		"outputs": [
			{
				"internalType": "bytes32",
				"name": "",
				"type": "bytes32"
			}
		],
		"stateMutability": "nonpayable",
		"type": "function"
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
				"internalType": "bytes32",
				"name": "deploymentId",
				"type": "bytes32"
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
				"internalType": "bytes32",
				"name": "deploymentId",
				"type": "bytes32"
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
				"internalType": "bytes32",
				"name": "",
				"type": "bytes32"
			}
		],
		"name": "deployments",
		"outputs": [
			{
				"internalType": "string",
				"name": "domain",
				"type": "string"
			},
			{
				"internalType": "bytes32",
				"name": "resourceHash",
				"type": "bytes32"
			},
			{
				"internalType": "address",
				"name": "developerDID",
				"type": "address"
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
				"internalType": "bytes32",
				"name": "previousDeploymentId",
				"type": "bytes32"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "bytes32",
				"name": "appId",
				"type": "bytes32"
			}
		],
		"name": "getAllDeployments",
		"outputs": [
			{
				"internalType": "bytes32[]",
				"name": "",
				"type": "bytes32[]"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "bytes32",
				"name": "deploymentId",
				"type": "bytes32"
			}
		],
		"name": "getDeployment",
		"outputs": [
			{
				"components": [
					{
						"internalType": "string",
						"name": "domain",
						"type": "string"
					},
					{
						"internalType": "bytes32",
						"name": "resourceHash",
						"type": "bytes32"
					},
					{
						"internalType": "address",
						"name": "developerDID",
						"type": "address"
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
						"internalType": "bytes32",
						"name": "previousDeploymentId",
						"type": "bytes32"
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
				"internalType": "bytes32",
				"name": "",
				"type": "bytes32"
			}
		],
		"name": "latestDeployment",
		"outputs": [
			{
				"internalType": "bytes32",
				"name": "",
				"type": "bytes32"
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
				"internalType": "bytes32",
				"name": "appId",
				"type": "bytes32"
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
				"internalType": "bytes32",
				"name": "deploymentId",
				"type": "bytes32"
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
];

// Contract deployment configuration
const CONTRACT_CONFIG = {
  // Network configurations
  networks: {
    sepolia: {
      chainId: 11155111,
      name: 'Sepolia Testnet',
      rpcUrls: [
        'https://sepolia.infura.io/v3/YOUR_PROJECT_ID',
        'https://rpc.sepolia.org',
        'https://sepolia.gateway.tenderly.co'
      ],
      blockExplorer: 'https://sepolia.etherscan.io'
    },
    mainnet: {
      chainId: 1,
      name: 'Ethereum Mainnet',
      rpcUrls: [
        'https://mainnet.infura.io/v3/YOUR_PROJECT_ID',
        'https://eth.llamarpc.com',
        'https://rpc.ankr.com/eth'
      ],
      blockExplorer: 'https://etherscan.io'
    },
    polygon: {
      chainId: 137,
      name: 'Polygon Mainnet',
      rpcUrls: [
        'https://polygon-mainnet.infura.io/v3/YOUR_PROJECT_ID',
        'https://polygon-rpc.com'
      ],
      blockExplorer: 'https://polygonscan.com'
    },
    mumbai: {
      chainId: 80001,
      name: 'Polygon Mumbai Testnet',
      rpcUrls: [
        'https://polygon-mumbai.infura.io/v3/YOUR_PROJECT_ID',
        'https://rpc-mumbai.maticvigil.com'
      ],
      blockExplorer: 'https://mumbai.polygonscan.com'
    }
  },
  
  // Gas configuration
  gasConfig: {
    defaultGasLimit: 500000,
    gasMultiplier: 1.2, // 20% buffer
    maxGasPrice: '50', // gwei
    priorityFee: '2' // gwei
  },
  
  // Transaction configuration
  transactionConfig: {
    confirmations: 1, // Number of confirmations to wait
    timeout: 300000, // 5 minutes timeout
    retries: 3
  }
};

// Example contract addresses (replace with actual addresses)
const CONTRACT_ADDRESSES = {
  sepolia: '0x0000000000000000000000000000000000000000', // Replace with actual address
  mainnet: '0x0000000000000000000000000000000000000000', // Replace with actual address
  polygon: '0x0000000000000000000000000000000000000000', // Replace with actual address
  mumbai: '0x0000000000000000000000000000000000000000'  // Replace with actual address
};

module.exports = {
  CERTIFICATE_REGISTRY_ABI,
  CONTRACT_CONFIG,
  CONTRACT_ADDRESSES
};
