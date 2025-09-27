import React, { useState, useEffect } from "react"
import {
  detectDapp,
  verifyCertificate,
  lookupDomain,
  getCurrentDomain,
  type VerificationResponse,
  type DomainLookupResponse
} from "~lib/verification"

// Debug logging helper
const log = (message: string, data?: any) => {
  console.log(`[popup.tsx] ${message}`, data || '')
}

type VerificationStatus = "loading" | "verified" | "warning" | "revoked" | "unregistered" | "not-dapp"

const Popup: React.FC = () => {
  const [status, setStatus] = useState<VerificationStatus>("loading")
  const [domain, setDomain] = useState<string>("")
  const [certId, setCertId] = useState<string | undefined>(undefined)
  const [isDapp, setIsDapp] = useState<boolean>(false)

  useEffect(() => {
    log("Popup component mounted")
    
    // Clear any badge when popup opens
    chrome.action.setBadgeText({ text: "" })
    
    const performVerification = async () => {
      try {
        log("Starting verification in popup")
        
        const currentDomain = await getCurrentDomain()
        log("Current domain detected", currentDomain)
        setDomain(currentDomain)

        // Detect if this is a dapp
        log("Detecting if page is a dapp")
        const dappDetection = await detectDapp()
        log("DApp detection result", dappDetection)
        
        setIsDapp(dappDetection.isDapp)
        
        // Only proceed if this is actually a dapp
        if (!dappDetection.isDapp) {
          log("Not a dapp, setting status to not-dapp")
          setStatus("not-dapp")
          return
        }
        
        log("DApp detected, proceeding with verification")
        
        if (dappDetection.certId) {
          // Dapp with certificate ID - verify the certificate
          log("DApp with certificate detected, verifying certificate", dappDetection.certId)
          setCertId(dappDetection.certId)
          
          const verificationResult: VerificationResponse = await verifyCertificate(
            dappDetection.certId,
            window.location.origin
          )
          log("Certificate verification result", verificationResult)
          
          setStatus(verificationResult.status)
        } else {
          // Dapp without certificate ID - check domain registration
          log("DApp without certificate detected, checking domain registration")
          const domainLookup: DomainLookupResponse = await lookupDomain(currentDomain)
          log("Domain lookup result for dapp", domainLookup)
          
          if (domainLookup.registered) {
            log("Domain is registered, setting status to verified")
            setStatus("verified")
          } else {
            log("Domain is not registered, setting status to unregistered")
            setStatus("unregistered")
          }
        }
      } catch (error) {
        log("Verification failed with error", error)
        console.error("Verification failed:", error)
        setStatus("warning")
      }
    }

    performVerification()
  }, [])

  const getStatusConfig = () => {
    switch (status) {
      case "verified":
        return {
          title: "✅ Site Verified",
          message: "This dapp has been verified and is safe to use.",
          bgColor: "#22c55e",
          textColor: "white"
        }
      case "warning":
        return {
          title: "⚠️ Warning",
          message: `This dapp (${domain}) has a certificate but it's marked with a warning. Proceed with caution.`,
          bgColor: "#f59e0b",
          textColor: "white"
        }
      case "revoked":
        return {
          title: "🚫 Certificate Revoked",
          message: `This dapp (${domain}) has a revoked certificate. It may be compromised.`,
          bgColor: "#ef4444",
          textColor: "white"
        }
      case "unregistered":
        return {
          title: "❌ Unregistered DApp",
          message: `This dapp (${domain}) is not registered. It may be a scam.`,
          bgColor: "#ef4444",
          textColor: "white"
        }
      case "not-dapp":
        return {
          title: "ℹ️ Not a DApp",
          message: "This site is not detected as a dapp. No verification needed.",
          bgColor: "#6b7280",
          textColor: "white"
        }
      default:
        return {
          title: "🔍 Verifying...",
          message: "Checking dapp verification status...",
          bgColor: "#3b82f6",
          textColor: "white"
        }
    }
  }

  const config = getStatusConfig()

  return (
    <div
      style={{
        width: "380px",
        minHeight: "280px",
        background: `linear-gradient(135deg, ${config.bgColor} 0%, ${config.bgColor}dd 100%)`,
        color: config.textColor,
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        borderRadius: "16px",
        overflow: "hidden",
        boxShadow: "0 20px 40px rgba(0, 0, 0, 0.15)",
        position: "relative"
      }}
    >
      {/* Header with gradient overlay */}
      <div
        style={{
          background: "rgba(255, 255, 255, 0.1)",
          padding: "24px 24px 20px 24px",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.1)"
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: "32px",
              marginBottom: "12px",
              filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.3))"
            }}
          >
            {status === "verified" && "🛡️"}
            {status === "warning" && "⚠️"}
            {status === "revoked" && "🚫"}
            {status === "unregistered" && "❌"}
            {status === "not-dapp" && "ℹ️"}
            {status === "loading" && "🔍"}
          </div>
          
          <h1
            style={{
              fontSize: "20px",
              fontWeight: "700",
              margin: "0 0 8px 0",
              textShadow: "0 1px 2px rgba(0,0,0,0.3)"
            }}
          >
            {config.title}
          </h1>
        </div>
      </div>

      {/* Content area */}
      <div style={{ padding: "24px" }}>
        <p
          style={{
            fontSize: "15px",
            lineHeight: "1.5",
            margin: "0 0 20px 0",
            textAlign: "center",
            opacity: 0.95
          }}
        >
          {config.message}
        </p>

        {certId && (
          <div
            style={{
              background: "rgba(255, 255, 255, 0.15)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              borderRadius: "12px",
              padding: "16px",
              marginBottom: "20px",
              backdropFilter: "blur(5px)"
            }}
          >
            <div
              style={{
                fontSize: "12px",
                fontWeight: "600",
                marginBottom: "8px",
                opacity: 0.8,
                textTransform: "uppercase",
                letterSpacing: "0.5px"
              }}
            >
              Certificate ID
            </div>
            <div
              style={{
                fontFamily: "'SF Mono', 'Monaco', 'Inconsolata', monospace",
                fontSize: "13px",
                wordBreak: "break-all",
                background: "rgba(0, 0, 0, 0.2)",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid rgba(255, 255, 255, 0.1)"
              }}
            >
              {certId}
            </div>
          </div>
        )}

        {/* Status indicators */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "rgba(255, 255, 255, 0.1)",
            borderRadius: "12px",
            padding: "16px",
            marginBottom: "16px",
            backdropFilter: "blur(5px)"
          }}
        >
          <div>
            <div
              style={{
                fontSize: "12px",
                fontWeight: "600",
                opacity: 0.8,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: "4px"
              }}
            >
              Domain
            </div>
            <div
              style={{
                fontSize: "14px",
                fontWeight: "500"
              }}
            >
              {domain}
            </div>
          </div>
          
          {isDapp && (
            <div style={{ textAlign: "right" }}>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: "600",
                  opacity: 0.8,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "4px"
                }}
              >
                Status
              </div>
              <div
                style={{
                  fontSize: "14px",
                  fontWeight: "500",
                  textTransform: "capitalize"
                }}
              >
                {status}
              </div>
            </div>
          )}
        </div>

        {/* Action buttons for warnings */}
        {(status === "warning" || status === "revoked" || status === "unregistered") && (
          <div
            style={{
              display: "flex",
              gap: "12px",
              marginTop: "20px"
            }}
          >
            <button
              onClick={() => {
                log("Back to Safety clicked")
                chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                  if (tabs[0]) {
                    chrome.tabs.update(tabs[0].id!, { url: "https://google.com" })
                  }
                })
              }}
              style={{
                flex: 1,
                background: "rgba(255, 255, 255, 0.2)",
                color: "white",
                border: "1px solid rgba(255, 255, 255, 0.3)",
                borderRadius: "12px",
                padding: "12px 16px",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease",
                backdropFilter: "blur(5px)"
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.3)"
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)"
              }}
            >
              Back to Safety
            </button>
            
            <button
              onClick={() => {
                log("Proceed Anyway clicked")
                window.close()
              }}
              style={{
                flex: 1,
                background: status === "unregistered" ? "rgba(239, 68, 68, 0.8)" : "rgba(245, 158, 11, 0.8)",
                color: "white",
                border: "none",
                borderRadius: "12px",
                padding: "12px 16px",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease",
                backdropFilter: "blur(5px)"
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = status === "unregistered" ? "rgba(239, 68, 68, 1)" : "rgba(245, 158, 11, 1)"
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = status === "unregistered" ? "rgba(239, 68, 68, 0.8)" : "rgba(245, 158, 11, 0.8)"
              }}
            >
              Proceed Anyway
            </button>
          </div>
        )}

        {/* Continue button for verified */}
        {status === "verified" && (
          <button
            onClick={() => {
              log("Continue clicked")
              window.close()
            }}
            style={{
              width: "100%",
              background: "rgba(34, 197, 94, 0.8)",
              color: "white",
              border: "none",
              borderRadius: "12px",
              padding: "12px 16px",
              fontSize: "14px",
              fontWeight: "600",
              cursor: "pointer",
              transition: "all 0.2s ease",
              backdropFilter: "blur(5px)",
              marginTop: "20px"
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = "rgba(34, 197, 94, 1)"
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = "rgba(34, 197, 94, 0.8)"
            }}
          >
            Continue
          </button>
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          background: "rgba(0, 0, 0, 0.1)",
          padding: "12px 24px",
          borderTop: "1px solid rgba(255, 255, 255, 0.1)",
          textAlign: "center"
        }}
      >
        <div
          style={{
            fontSize: "11px",
            opacity: 0.7,
            fontWeight: "500"
          }}
        >
          DApp Verification Extension
        </div>
      </div>
    </div>
  )
}

export default Popup
