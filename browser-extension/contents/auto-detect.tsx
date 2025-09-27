// Debug logging helper
const log = (message: string, data?: any) => {
  console.log(`[contents/auto-detect.tsx] ${message}`, data || '')
}

// Simple dapp detection function
const detectDapp = () => {
  try {
    log("Running dapp detection on page")
    
    // Check for meta tag with dapp-cert-id
    const metaTag = document.querySelector('meta[name="dapp-cert-id"]')
    if (metaTag) {
      const certId = metaTag.getAttribute('content')
      log("Found dapp-cert-id meta tag", certId)
      return {
        isDapp: true,
        detectionMethod: "meta-tag",
        certId: certId || undefined
      }
    }
    
    // Check for window.ethereum
    if (typeof window !== 'undefined' && (window as any).ethereum) {
      log("Found window.ethereum")
      return {
        isDapp: true,
        detectionMethod: "window.ethereum"
      }
    }
    
    // Check for window.web3
    if (typeof window !== 'undefined' && (window as any).web3) {
      log("Found window.web3")
      return {
        isDapp: true,
        detectionMethod: "window.web3"
      }
    }
    
    // Check for dapp-related CSS classes/IDs
    const dappSelectors = [
      '[class*="dapp"]',
      '[class*="web3"]',
      '[class*="ethereum"]',
      '[class*="metamask"]',
      '[id*="dapp"]',
      '[id*="web3"]',
      '[id*="ethereum"]',
      '[id*="metamask"]'
    ]
    
    for (const selector of dappSelectors) {
      if (document.querySelector(selector)) {
        log("Found dapp-related element", selector)
        return {
          isDapp: true,
          detectionMethod: "dapp-selectors"
        }
      }
    }
    
    // Check for dapp keywords in page content
    const dappKeywords = ['dapp', 'decentralized app', 'web3', 'ethereum', 'metamask', 'wallet', 'crypto', 'blockchain', 'defi', 'nft']
    const pageText = document.body.innerText.toLowerCase()
    const keywordCount = dappKeywords.filter(keyword => pageText.includes(keyword)).length
    
    if (keywordCount >= 3) {
      log("Found multiple dapp keywords", keywordCount)
      return {
        isDapp: true,
        detectionMethod: "dapp-keywords"
      }
    }
    
    log("No dapp indicators found")
    return {
      isDapp: false,
      detectionMethod: "none"
    }
  } catch (error) {
    log("Dapp detection error", error)
    return {
      isDapp: false,
      detectionMethod: "error"
    }
  }
}

// Auto-detect dapps and notify background script
const autoDetectDapp = async () => {
  try {
    log("Auto-detecting dapp on page load")
    
    // Wait a bit for page to fully load
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Detect if this is a dapp
    const dappDetection = detectDapp()
    log("Auto-detection result", dappDetection)
    
    if (dappDetection.isDapp) {
      log("DApp detected, notifying background script")
      
      // Send message to background script to open popup
      chrome.runtime.sendMessage({
        type: "DAPP_DETECTED",
        data: {
          isDapp: dappDetection.isDapp,
          detectionMethod: dappDetection.detectionMethod,
          certId: dappDetection.certId,
          url: window.location.href,
          domain: window.location.hostname
        }
      })
    } else {
      log("Not a dapp, no action needed")
    }
  } catch (error) {
    log("Auto-detection failed", error)
  }
}

// Run auto-detection when page loads
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", autoDetectDapp)
} else {
  autoDetectDapp()
}
