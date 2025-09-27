// Background script for the DApp Verification Extension

// Debug logging helper
const log = (message: string, data?: any) => {
  console.log(`[background/index.ts] ${message}`, data || '')
}

// Listen for extension installation
chrome.runtime.onInstalled.addListener((details: chrome.runtime.InstalledDetails) => {
  log("Extension installed", details.reason)
  console.log("DApp Verification Extension installed:", details.reason)
  
  if (details.reason === "install") {
    // Set default settings
    log("Setting default settings for new installation")
    chrome.storage.sync.set({
      verificationEnabled: true,
      apiBaseUrl: "https://api.myservice.com",
      showVerifiedOverlay: true
    })
  }
})

// Listen for tab updates to potentially re-run verification
chrome.tabs.onUpdated.addListener((tabId: number, changeInfo: chrome.tabs.TabChangeInfo, tab: chrome.tabs.Tab) => {
  // Only run verification when the page is completely loaded
  if (changeInfo.status === "complete" && tab.url) {
    // Check if the tab is a web page (not chrome:// or extension pages)
    if (tab.url.startsWith("http://") || tab.url.startsWith("https://")) {
      log("Page loaded, verification will run via content script", tab.url)
      console.log("Page loaded, verification will run via content script:", tab.url)
    }
  }
})

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) => {
  log("Background received message", message)
  console.log("Background received message:", message)
  
  switch (message.type) {
    case "DAPP_DETECTED":
      // Auto-open popup when dapp is detected
      log("DApp detected, opening popup automatically", message.data)
      if (sender.tab?.id) {
        // Store dapp detection info
        chrome.storage.local.set({
          [`dapp_detected_${sender.tab.id}`]: {
            ...message.data,
            timestamp: Date.now()
          }
        })
        
        // Show badge to indicate dapp detected (auto-popup is restricted by Chrome)
        chrome.action.setBadgeText({
          text: "!",
          tabId: sender.tab.id
        })
        chrome.action.setBadgeBackgroundColor({
          color: "#ef4444",
          tabId: sender.tab.id
        })
        
        // Try to open popup (may fail due to Chrome restrictions)
        chrome.action.openPopup().catch((error) => {
          log("Could not auto-open popup (this is normal)", error)
        })
      }
      break
      
    case "VERIFICATION_COMPLETE":
      // Store verification result for this tab
      if (sender.tab?.id) {
        chrome.storage.local.set({
          [`verification_${sender.tab.id}`]: {
            status: message.status,
            domain: message.domain,
            certId: message.certId,
            timestamp: Date.now()
          }
        })
      }
      break
      
    case "GET_VERIFICATION_STATUS":
      // Return stored verification status for a tab
      if (sender.tab?.id) {
        chrome.storage.local.get([`verification_${sender.tab.id}`], (result: { [key: string]: any }) => {
          sendResponse(result[`verification_${sender.tab.id}`] || null)
        })
        return true // Keep message channel open for async response
      }
      break
      
    case "NAVIGATE_TO_SAFETY":
      // Handle navigation to safety
      if (sender.tab?.id) {
        chrome.tabs.update(sender.tab.id, {
          url: "https://google.com"
        })
      }
      break
  }
})

// Clean up old verification data periodically
setInterval(() => {
  chrome.storage.local.get(null, (items: { [key: string]: any }) => {
    const now = Date.now()
    const oneHour = 60 * 60 * 1000
    
    Object.keys(items).forEach(key => {
      if (key.startsWith("verification_") && items[key].timestamp) {
        if (now - items[key].timestamp > oneHour) {
          chrome.storage.local.remove(key)
        }
      }
    })
  })
}, 30 * 60 * 1000) // Run every 30 minutes

export {}
