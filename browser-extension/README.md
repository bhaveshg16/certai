# DApp Verification Extension

A Chrome extension built with Plasmo that automatically verifies dapps and blocks unverified sites to protect users from scams.

## Features

- **Automatic DApp Detection**: Detects dapps by checking for:
  - `window.ethereum` (MetaMask and other wallets)
  - `window.web3` objects
  - `<meta name="dapp-cert-id">` tags

- **Certificate Verification**: 
  - Verifies dapp certificates via backend API
  - Shows verification status (Verified, Warning, Revoked)

- **Domain Lookup**: 
  - Checks if domains are registered in the verification database
  - Warns users about unregistered sites

- **Interaction Blocking**: 
  - Blocks all user interactions until verification is complete
  - Prevents clicks, scrolling, and form submissions
  - Full-screen overlay with verification status

- **User Controls**:
  - "Back to Safety" - Navigate away from unverified sites
  - "Proceed Anyway" - Allow interaction despite warnings

## Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Development**:
   ```bash
   npm run dev
   ```

3. **Build for Production**:
   ```bash
   npm run build
   ```

4. **Load in Chrome**:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked" and select the `build/chrome-mv3-dev` folder

## Configuration

Update the API endpoints in `lib/verification.ts`:

```typescript
const API_BASE_URL = "https://your-api.com"
```

## API Endpoints

The extension expects these backend endpoints:

### POST /verify
Verify a certificate ID:
```json
{
  "certId": "CERT_123",
  "origin": "https://example.com"
}
```

Response:
```json
{
  "status": "ok" | "warning" | "revoked",
  "message": "Optional message"
}
```

### GET /lookup?domain=example.com
Check domain registration:
```json
{
  "registered": true | false,
  "domain": "example.com",
  "message": "Optional message"
}
```

## Testing

To test the extension:

1. **Test DApp Detection**:
   - Visit a site with `window.ethereum` (like MetaMask's test dapp)
   - Add `<meta name="dapp-cert-id" content="TEST_CERT">` to any page

2. **Test Verification Flow**:
   - Mock the API responses in your backend
   - Test different status responses (ok, warning, revoked)

3. **Test Interaction Blocking**:
   - Verify that clicks and scrolling are blocked during verification
   - Confirm interactions are restored after verification

## File Structure

```
├── background/
│   └── index.ts          # Background script
├── contents/
│   └── verify.tsx        # Main content script
├── ui/
│   └── Overlay.tsx       # React overlay component
├── lib/
│   ├── verification.ts   # API calls and dapp detection
│   └── interaction-blocker.ts # Interaction blocking utilities
├── package.json
├── tsconfig.json
└── plasmo.config.js
```

## Security Considerations

- The extension blocks all interactions until verification is complete
- Users can still proceed at their own risk if they choose
- All API calls are made from the content script context
- No sensitive data is stored in the extension

## Browser Compatibility

- Chrome (Manifest V3)
- Other Chromium-based browsers (Edge, Brave, etc.)

## Development Notes

- Built with Plasmo framework for modern extension development
- Uses React for the overlay UI
- TypeScript for type safety
- Follows Chrome extension best practices
