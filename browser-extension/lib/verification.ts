// Configuration for the verification service
const API_BASE_URL = "http://localhost:3001"

// Debug logging helper
const log = (message: string, data?: any) => {
  console.log(`[lib/verification.ts] ${message}`, data || '')
}

export interface VerificationResponse {
  status: "ok" | "warning" | "revoked"
  message?: string
  domain?: string
  certId?: string
}

export interface DomainLookupResponse {
  registered: boolean
  domain: string
  message?: string
}

export interface DappDetectionResult {
  isDapp: boolean
  certId?: string
  detectionMethod: "web3" | "ethereum" | "meta-tag" | "none"
}

/**
 * Detects if the current page is likely a dapp
 * Only returns true for actual dapps with strong indicators
 */
export async function detectDapp(): Promise<DappDetectionResult> {
  log("Starting strict dapp detection from popup")
  
  try {
    // Get the active tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tabs[0] || !tabs[0].url) {
      log("No active tab found")
      return { isDapp: false, detectionMethod: "none" }
    }

    const tab = tabs[0]
    log("Active tab found", { url: tab.url, title: tab.title })

    // Check if it's a web page
    if (!tab.url.startsWith('http://') && !tab.url.startsWith('https://')) {
      log("Not a web page, skipping dapp detection")
      return { isDapp: false, detectionMethod: "none" }
    }

    // Inject a content script to detect dapp indicators
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id! },
      func: () => {
        const result: any = {
          isDapp: false,
          detectionMethod: "none",
          certId: undefined
        }

        // Check for dapp-cert-id meta tag (strongest indicator)
        const metaTag = document.querySelector('meta[name="dapp-cert-id"]')
        if (metaTag) {
          const certId = metaTag.getAttribute("content")
          result.isDapp = true
          result.certId = certId
          result.detectionMethod = "meta-tag"
          return result
        }

        // Check for window.ethereum (MetaMask and other wallets)
        if (window.ethereum && typeof window.ethereum === 'object') {
          if (window.ethereum.isMetaMask || 
              window.ethereum.isCoinbaseWallet || 
              window.ethereum.isBraveWallet ||
              window.ethereum.request) {
            result.isDapp = true
            result.detectionMethod = "ethereum"
            return result
          }
        }

        // Check for other web3 providers (legacy)
        if (window.web3 && typeof window.web3 === 'object') {
          if (window.web3.currentProvider || window.web3.eth) {
            result.isDapp = true
            result.detectionMethod = "web3"
            return result
          }
        }

        // Check for common dapp indicators in the page
        const dappIndicators = [
          'data-dapp',
          'class*="dapp"',
          'id*="dapp"',
          '[data-web3]',
          '[data-wallet]',
          'class*="wallet"',
          'class*="web3"',
          'class*="metamask"',
          'class*="connect-wallet"'
        ]

        for (const selector of dappIndicators) {
          const elements = document.querySelectorAll(selector)
          if (elements.length > 0) {
            result.isDapp = true
            result.detectionMethod = "web3"
            return result
          }
        }

        // Check for common dapp keywords in page content
        const dappKeywords = [
          'connect wallet',
          'connect metamask',
          'web3',
          'blockchain',
          'crypto',
          'nft',
          'defi',
          'wallet connect',
          'ethereum',
          'smart contract'
        ]

        const pageText = document.body.innerText.toLowerCase()
        const foundKeywords = dappKeywords.filter(keyword => pageText.includes(keyword))
        
        if (foundKeywords.length >= 2) {
          result.isDapp = true
          result.detectionMethod = "web3"
          return result
        }

        return result
      }
    })

    if (results && results[0] && results[0].result) {
      const detectionResult = results[0].result
      log("DApp detection result from content script", detectionResult)
      return detectionResult
    }

    log("No detection results from content script")
    return { isDapp: false, detectionMethod: "none" }

  } catch (error) {
    log("Error during dapp detection", error)
    return { isDapp: false, detectionMethod: "none" }
  }
}

/**
 * Verifies a certificate ID with the backend
 */
export async function verifyCertificate(
  certId: string,
  origin: string
): Promise<VerificationResponse> {
  log("Starting certificate verification", { certId, origin })
  
  try {
    const url = `${API_BASE_URL}/verify`
    log("Making POST request to", url)
    
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        certId,
        origin
      })
    })

    log("Certificate verification response status", response.status)
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    log("Certificate verification response data", data)
    return data
  } catch (error) {
    log("Certificate verification failed", error)
    console.error("Certificate verification failed:", error)
    // Return a default warning status if verification fails
    return {
      status: "warning",
      message: "Unable to verify certificate. Proceed with caution."
    }
  }
}

/**
 * Looks up a domain in the backend registry
 */
export async function lookupDomain(domain: string): Promise<DomainLookupResponse> {
  log("Starting domain lookup", { domain })
  
  try {
    const url = `${API_BASE_URL}/lookup?domain=${encodeURIComponent(domain)}`
    log("Making GET request to", url)
    
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      }
    })

    log("Domain lookup response status", response.status)
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    log("Domain lookup response data", data)
    return data
  } catch (error) {
    log("Domain lookup failed", error)
    console.error("Domain lookup failed:", error)
    // Return unregistered if lookup fails
    return {
      registered: false,
      domain,
      message: "Unable to verify domain registration. Proceed with caution."
    }
  }
}

/**
 * Gets the current domain from the active tab
 */
export async function getCurrentDomain(): Promise<string> {
  try {
    // Get the active tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tabs[0] && tabs[0].url) {
      const url = new URL(tabs[0].url)
      const domain = url.hostname
      log("Getting current domain from active tab", domain)
      return domain
    }
  } catch (error) {
    log("Error getting current domain", error)
  }
  
  log("Could not get current domain, returning empty string")
  return ""
}

/**
 * Navigates back to safety (Google homepage)
 */
export function navigateToSafety(): void {
  log("Navigating to safety")
  
  if (typeof window !== "undefined") {
    // Try to go back in history first
    if (window.history.length > 1) {
      log("Going back in history")
      window.history.back()
    } else {
      // If no history, go to Google
      log("No history, navigating to Google")
      window.location.href = "https://google.com"
    }
  } else {
    log("Window not available for navigation")
  }
}

// Extend Window interface for TypeScript
declare global {
  interface Window {
    ethereum?: any
    web3?: any
  }
}
