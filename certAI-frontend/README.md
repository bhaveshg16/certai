# CertAI Admin Dashboard

A Next.js 14 admin dashboard for managing dapp verification requests and certification processes.

## Features

### 🏠 Dashboard Overview
- Real-time statistics for pending, in-progress, and completed requests
- Recent activity feed
- Quick navigation to different sections

### 📋 Pending Requests
- View all new verification requests awaiting review
- Detailed table with dapp information, domains, and submission dates
- Click to view detailed pipeline and verification process

### 🔄 In-Progress Verification
- Monitor requests currently undergoing automated verification
- Track pipeline progress in real-time
- View detailed status of each verification step

### ✅ Completed / Verified Dapps
- Browse all successfully verified dapps
- Search and filter functionality
- View blockchain transaction hashes and attestation details

### 🔍 Pipeline / Verification View
- Step-by-step verification process visualization
- Real-time progress tracking with status badges
- Detailed view of each verification stage:
  - **Step 1**: Ownership proof check
  - **Step 2**: Automated AI scan (contracts, frontend, trackers)
  - **Step 3**: Issues found review
  - **Step 4**: Final human verification

### 🚨 Issues Management
- Comprehensive view of AI-detected security issues
- Severity-based categorization (Critical, High, Medium, Low)
- Category-based organization (Smart Contract, Frontend, Tracker, Security, Performance)
- Suggested fixes for each issue

### 🔐 Human Verification
- Final approval workflow for administrators
- One-click blockchain attestation publishing
- Real-time transaction status updates
- Success notifications with transaction hashes

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Styling**: TailwindCSS
- **UI Components**: shadcn/ui
- **TypeScript**: Full type safety
- **Notifications**: Sonner (toast notifications)

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── requests/          # GET /api/requests
│   │   ├── request/[id]/      # GET /api/request/[id]
│   │   └── verify/            # POST /api/verify
│   ├── pending/               # Pending requests page
│   ├── in-progress/           # In-progress requests page
│   ├── completed/             # Completed requests page
│   ├── request/[id]/          # Request detail page
│   └── layout.tsx             # Root layout with sidebar
├── components/
│   ├── layout/
│   │   ├── sidebar.tsx        # Navigation sidebar
│   │   └── header.tsx         # Page header component
│   ├── pipeline/
│   │   └── pipeline-view.tsx  # Pipeline visualization
│   ├── issues/
│   │   └── issues-view.tsx    # Issues display component
│   └── ui/                    # shadcn/ui components
├── types/
│   └── index.ts               # TypeScript type definitions
└── lib/
    └── utils.ts               # Utility functions
```

## API Endpoints

### Core API Routes

#### `GET /api/health`
Health check endpoint for monitoring and testing.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "service": "CertAI Admin Dashboard",
  "version": "1.0.0"
}
```

#### `POST /api/github/webhook`
GitHub webhook handler for receiving repository events with enhanced GitHub App integration.

**Headers:**
- `x-hub-signature-256`: GitHub webhook signature
- `x-github-event`: Event type (push, pull_request, issues, etc.)

**Security:**
- Verifies webhook signature using `WEBHOOK_SECRET` environment variable
- Returns 401 for invalid signatures
- Uses timing-safe comparison to prevent timing attacks

**Enhanced Features:**
- GitHub App authentication using private key
- Automatic installation token generation
- Repository tarball download for push/pull_request events
- Commit SHA extraction and tracking
- Repository size logging and status reporting

**Response:**
```json
{
  "status": "success",
  "eventType": "push",
  "message": "Webhook processed successfully"
}
```

**Environment Variables Required:**
- `WEBHOOK_SECRET`: GitHub webhook signature secret
- `GITHUB_APP_ID`: Your GitHub App ID
- `GITHUB_APP_PRIVATE_KEY_PATH`: Path to your GitHub App private key file

### Mock API Routes

#### `GET /api/requests`
Returns all verification requests with their current status.

**Response:**
```json
[
  {
    "id": "1",
    "name": "Uniswap V3",
    "domain": "app.uniswap.org",
    "ens": "uniswap.eth",
    "submittedAt": "2024-01-15T10:30:00Z",
    "status": "pending",
    "description": "Decentralized exchange protocol"
  }
]
```

#### `GET /api/request/[id]`
Returns detailed information for a specific request including pipeline status and detected issues.

**Response:**
```json
{
  "id": "1",
  "name": "Uniswap V3",
  "domain": "app.uniswap.org",
  "ens": "uniswap.eth",
  "submittedAt": "2024-01-15T10:30:00Z",
  "status": "pending",
  "description": "Decentralized exchange protocol",
  "pipeline": {
    "steps": [
      {
        "id": "ownership",
        "name": "Ownership Proof Check",
        "status": "pending",
        "description": "Verify domain ownership and ENS resolution",
        "completedAt": null
      }
    ]
  },
  "issues": [
    {
      "id": "1",
      "severity": "medium",
      "title": "Potential Reentrancy Vulnerability",
      "description": "The withdraw function may be vulnerable to reentrancy attacks.",
      "category": "smart-contract",
      "suggestedFix": "Implement reentrancy guards"
    }
  ]
}
```

#### `POST /api/verify`
Publishes verification to blockchain and returns transaction details.

**Request:**
```json
{
  "requestId": "1"
}
```

**Response:**
```json
{
  "success": true,
  "requestId": "1",
  "txHash": "0x1234567890abcdef...",
  "attestationHash": "0xabcdef1234567890...",
  "message": "Verification published to blockchain successfully"
}
```

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp env.example .env.local
   ```
   
   Edit `.env.local` and configure your GitHub settings:
   ```bash
   WEBHOOK_SECRET=your_github_webhook_secret_here
   GITHUB_APP_ID=123456
   GITHUB_APP_PRIVATE_KEY_PATH=./private-key.pem
   ```
   
   Generate a secure webhook secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Run the development server:**
```bash
npm run dev
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## GitHub App Setup

### Creating a GitHub App

1. **Go to GitHub Developer Settings:**
   - Navigate to GitHub Settings → Developer settings → GitHub Apps
   - Click "New GitHub App"

2. **Configure your GitHub App:**
   ```
   App Name: CertAI Verifier
   Homepage URL: https://your-domain.com (or localhost for testing)
   Webhook URL: https://your-ngrok-url.ngrok-free.app/api/github/webhook
   Webhook Secret: [Your WEBHOOK_SECRET value]
   ```

3. **Set Repository Permissions:**
   - Contents: Read (to download repository code)
   - Metadata: Read (to access repository information)
   - Pull requests: Read (to receive PR events)

4. **Subscribe to Events:**
   - Push
   - Pull request

5. **Generate Private Key:**
   - Scroll down and click "Generate a private key"
   - Download the `.pem` file
   - Save it as `private-key.pem` in your project root

6. **Install the App:**
   - Click "Install App" in the left sidebar
   - Choose your account/organization
   - Select repositories you want to monitor

7. **Get your App ID:**
   - Note the App ID from the app settings page
   - Add it to your `.env.local` as `GITHUB_APP_ID`

## GitHub Webhook Setup

### Local Development with ngrok

1. **Install ngrok:**
   ```bash
   # macOS
   brew install ngrok
   
   # Or download from https://ngrok.com/download
   ```

2. **Start the Next.js development server:**
   ```bash
   npm run dev
   ```

3. **In a new terminal, expose your local server:**
   ```bash
   ngrok http 3000
   ```

4. **Copy the HTTPS URL** (e.g., `https://abc123.ngrok-free.app`)

5. **Configure GitHub webhook:**
   - Go to your GitHub repository
   - Navigate to Settings → Webhooks
   - Click "Add webhook"
   - Set Payload URL to: `https://your-ngrok-url.ngrok-free.app/api/github/webhook`
   - Set Content type to: `application/json`
   - Set Secret to your `WEBHOOK_SECRET` value
   - Select events you want to receive (e.g., Push, Pull requests, Issues)
   - Click "Add webhook"

6. **Test the webhook:**
   ```bash
   # Test health endpoint
   curl https://your-ngrok-url.ngrok-free.app/api/health
   
   # Should return: {"status":"ok","timestamp":"...","service":"CertAI Admin Dashboard","version":"1.0.0"}
   
   # Test webhook locally (optional)
   node test-webhook.js
   ```

### Webhook Events

The webhook handler processes the following events:

#### All Events:
- Logs event type and essential payload information
- Verifies webhook signature for security
- Records timestamp and sender information

#### Push & Pull Request Events (Enhanced Processing):
- Extracts repository owner, name, and commit SHA
- Generates GitHub App installation token
- Downloads repository as tarball at specific commit
- Logs repository size and download status
- Marks repository as ready for verification pipeline

**Console Output Example:**
```
🔄 Processing push event for owner/repo at commit abc123...
✅ GitHub App authentication successful
📦 Fetching repository tarball for owner/repo at abc123...
✅ Repository tarball downloaded successfully!
📊 Size: 2.45 MB
🚀 Repository owner/repo (abc123) is ready for verification pipeline
```

Check your Next.js console output to see webhook events being processed.

### Testing Webhook Locally

A test script is included to verify webhook functionality:

```bash
# Make sure your server is running and WEBHOOK_SECRET is set
node test-webhook.js
```

This script:
- Tests valid signature verification
- Tests invalid signature rejection
- Simulates a GitHub pull request webhook
- Shows detailed request/response information

## Usage

1. **Dashboard**: Start at the main dashboard to see an overview of all verification requests
2. **Pending Requests**: Review new verification requests and click to view details
3. **Pipeline View**: Monitor the step-by-step verification process
4. **Issues Review**: Examine AI-detected security issues and suggested fixes
5. **Final Verification**: Click "Verify & Publish" to complete the verification and publish to blockchain

## Features in Detail

### Responsive Design
- Mobile-friendly sidebar navigation
- Responsive tables and cards
- Optimized for desktop and tablet use

### Real-time Updates
- Live progress indicators
- Status badges with color coding
- Toast notifications for actions

### Security Focus
- Comprehensive issue categorization
- Severity-based prioritization
- Detailed fix suggestions

### Blockchain Integration
- Mock blockchain transaction simulation
- Transaction hash tracking
- Attestation hash management

## Future Enhancements

- Real blockchain integration (Ethereum, Polygon, etc.)
- Advanced filtering and sorting options
- Bulk operations for multiple requests
- Export functionality for reports
- User authentication and role management
- Audit logging and activity tracking

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is part of the CertAI dapp verification system.