const axios = require('axios');

class AIAgentService {
  constructor() {
    this.openaiApiKey = process.env.OPENAI_API_KEY || '';
    this.openaiBaseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
    this.anthropicApiKey = process.env.ANTHROPIC_API_KEY || '';
    this.anthropicBaseUrl = process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1';
    this.model = process.env.AI_MODEL || 'gpt-4';
    this.maxTokens = parseInt(process.env.AI_MAX_TOKENS) || 4000;
    this.temperature = parseFloat(process.env.AI_TEMPERATURE) || 0.7;
    
    this.initialize();
  }

  /**
   * Initialize AI agent service
   */
  initialize() {
    if (!this.openaiApiKey && !this.anthropicApiKey) {
      console.warn('⚠️  AI API keys not configured. Running in mock mode.');
      this.isMockMode = true;
    } else {
      this.isMockMode = false;
      console.log('✅ AI Agent service initialized');
    }
  }

  /**
   * Analyze repository from GitHub URL and generate comprehensive report
   * @param {string} githubUrl - GitHub repository URL
   * @param {Object} developerInfo - Developer information
   * @returns {Object} Comprehensive AI analysis report
   */
  async analyzeRepositoryFromUrl(githubUrl, developerInfo) {
    try {
      console.log(`🤖 Analyzing repository from URL: ${githubUrl}`);
      
      if (this.isMockMode) {
        return this.mockAnalyzeRepositoryFromUrl(githubUrl, developerInfo);
      }

      // Build comprehensive analysis prompt
      const prompt = this.buildComprehensiveAnalysisPrompt(githubUrl, developerInfo);
      
      // Call AI provider for comprehensive analysis
      const response = await this.callAIProvider(prompt, 'comprehensive');
      
      return {
        success: true,
        data: {
          reportType: 'comprehensive',
          githubUrl,
          repository: this.extractRepoNameFromUrl(githubUrl),
          analysisDate: new Date().toISOString(),
          developerInfo,
          overallScore: response.overallScore || 85,
          riskLevel: response.riskLevel || 'low',
          confidence: response.confidence || 0.9,
          summary: response.summary || 'Comprehensive analysis completed',
          findings: response.findings || [],
          recommendations: response.recommendations || [],
          security: response.security || {},
          quality: response.quality || {},
          performance: response.performance || {},
          maintainability: response.maintainability || {},
          aiAnalysis: response.aiAnalysis || {},
          metadata: {
            model: this.model,
            timestamp: new Date().toISOString(),
            version: '2.0.0'
          }
        }
      };
    } catch (error) {
      console.error('❌ Repository analysis failed:', error.message);
      return {
        success: false,
        error: error.message,
        githubUrl
      };
    }
  }

  /**
   * Analyze repository and generate security report
   * @param {Object} repositoryData - Repository information from GitHub
   * @param {Object} additionalInfo - Additional developer information
   * @returns {Object} AI-generated security report
   */
  async generateSecurityReport(repositoryData, additionalInfo = {}) {
    try {
      const prompt = this.buildSecurityAnalysisPrompt(repositoryData, additionalInfo);
      
      if (this.isMockMode) {
        return this.mockGenerateSecurityReport(repositoryData, additionalInfo);
      }

      const response = await this.callAIProvider(prompt, 'security');
      
      return {
        success: true,
        data: {
          reportType: 'security',
          repository: repositoryData.fullName,
          analysisDate: new Date().toISOString(),
          aiModel: this.model,
          report: response,
          metadata: {
            repositorySize: repositoryData.size,
            language: repositoryData.language,
            stars: repositoryData.stars,
            forks: repositoryData.forks,
            openIssues: repositoryData.openIssues,
            lastUpdated: repositoryData.updatedAt
          }
        },
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to generate security report:', error.message);
      throw error;
    }
  }

  /**
   * Analyze code quality and generate quality report
   * @param {Object} repositoryData - Repository information from GitHub
   * @param {Object} additionalInfo - Additional developer information
   * @returns {Object} AI-generated quality report
   */
  async generateQualityReport(repositoryData, additionalInfo = {}) {
    try {
      const prompt = this.buildQualityAnalysisPrompt(repositoryData, additionalInfo);
      
      if (this.isMockMode) {
        return this.mockGenerateQualityReport(repositoryData, additionalInfo);
      }

      const response = await this.callAIProvider(prompt, 'quality');
      
      return {
        success: true,
        data: {
          reportType: 'quality',
          repository: repositoryData.fullName,
          analysisDate: new Date().toISOString(),
          aiModel: this.model,
          report: response,
          metadata: {
            repositorySize: repositoryData.size,
            language: repositoryData.language,
            stars: repositoryData.stars,
            forks: repositoryData.forks,
            openIssues: repositoryData.openIssues,
            lastUpdated: repositoryData.updatedAt
          }
        },
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to generate quality report:', error.message);
      throw error;
    }
  }

  /**
   * Generate comprehensive certification report
   * @param {Object} repositoryData - Repository information from GitHub
   * @param {Object} additionalInfo - Additional developer information
   * @param {Object} securityReport - Security analysis report
   * @param {Object} qualityReport - Quality analysis report
   * @returns {Object} Comprehensive certification report
   */
  async generateCertificationReport(repositoryData, additionalInfo, securityReport, qualityReport) {
    try {
      const prompt = this.buildCertificationPrompt(repositoryData, additionalInfo, securityReport, qualityReport);
      
      if (this.isMockMode) {
        return this.mockGenerateCertificationReport(repositoryData, additionalInfo, securityReport, qualityReport);
      }

      const response = await this.callAIProvider(prompt, 'certification');
      
      return {
        success: true,
        data: {
          reportType: 'certification',
          repository: repositoryData.fullName,
          analysisDate: new Date().toISOString(),
          aiModel: this.model,
          report: response,
          summary: this.extractSummary(response),
          recommendations: this.extractRecommendations(response),
          riskLevel: this.calculateRiskLevel(response),
          confidence: this.calculateConfidence(securityReport, qualityReport),
          metadata: {
            repositorySize: repositoryData.size,
            language: repositoryData.language,
            stars: repositoryData.stars,
            forks: repositoryData.forks,
            openIssues: repositoryData.openIssues,
            lastUpdated: repositoryData.updatedAt,
            developerInfo: additionalInfo
          }
        },
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to generate certification report:', error.message);
      throw error;
    }
  }

  /**
   * Build security analysis prompt
   * @param {Object} repositoryData - Repository information
   * @param {Object} additionalInfo - Additional information
   * @returns {string} Formatted prompt
   */
  buildSecurityAnalysisPrompt(repositoryData, additionalInfo) {
    return `
Analyze the following GitHub repository for security vulnerabilities and provide a comprehensive security assessment:

Repository Information:
- Name: ${repositoryData.fullName}
- Description: ${repositoryData.description || 'No description'}
- Primary Language: ${repositoryData.language || 'Unknown'}
- Languages: ${JSON.stringify(repositoryData.languages || {})}
- Size: ${repositoryData.size} KB
- Stars: ${repositoryData.stars}
- Forks: ${repositoryData.forks}
- Open Issues: ${repositoryData.openIssues}
- Last Updated: ${repositoryData.updatedAt}
- Topics: ${repositoryData.topics?.join(', ') || 'None'}

Developer Information:
- Name: ${additionalInfo.name || 'Not provided'}
- Email: ${additionalInfo.email || 'Not provided'}
- Organization: ${additionalInfo.organization || 'Not provided'}

Please provide a detailed security analysis covering:
1. Code Security Assessment
2. Dependency Security Analysis
3. Configuration Security Review
4. Access Control Evaluation
5. Data Protection Analysis
6. Vulnerability Assessment
7. Security Best Practices Compliance
8. Risk Level (Low/Medium/High/Critical)
9. Specific Security Recommendations
10. Overall Security Score (1-10)

Format your response as a structured JSON object with clear sections and actionable recommendations.
`;
  }

  /**
   * Build quality analysis prompt
   * @param {Object} repositoryData - Repository information
   * @param {Object} additionalInfo - Additional information
   * @returns {string} Formatted prompt
   */
  buildQualityAnalysisPrompt(repositoryData, additionalInfo) {
    return `
Analyze the following GitHub repository for code quality and provide a comprehensive quality assessment:

Repository Information:
- Name: ${repositoryData.fullName}
- Description: ${repositoryData.description || 'No description'}
- Primary Language: ${repositoryData.language || 'Unknown'}
- Languages: ${JSON.stringify(repositoryData.languages || {})}
- Size: ${repositoryData.size} KB
- Stars: ${repositoryData.stars}
- Forks: ${repositoryData.forks}
- Open Issues: ${repositoryData.openIssues}
- Last Updated: ${repositoryData.updatedAt}
- Topics: ${repositoryData.topics?.join(', ') || 'None'}

Developer Information:
- Name: ${additionalInfo.name || 'Not provided'}
- Email: ${additionalInfo.email || 'Not provided'}
- Organization: ${additionalInfo.organization || 'Not provided'}

Please provide a detailed quality analysis covering:
1. Code Structure and Organization
2. Documentation Quality
3. Testing Coverage Assessment
4. Code Maintainability
5. Performance Considerations
6. Error Handling
7. Code Standards Compliance
8. Best Practices Adherence
9. Quality Score (1-10)
10. Improvement Recommendations

Format your response as a structured JSON object with clear sections and actionable recommendations.
`;
  }

  /**
   * Build certification prompt
   * @param {Object} repositoryData - Repository information
   * @param {Object} additionalInfo - Additional information
   * @param {Object} securityReport - Security report
   * @param {Object} qualityReport - Quality report
   * @returns {string} Formatted prompt
   */
  buildCertificationPrompt(repositoryData, additionalInfo, securityReport, qualityReport) {
    return `
Based on the following analysis reports, provide a comprehensive certification assessment for this GitHub repository:

Repository Information:
- Name: ${repositoryData.fullName}
- Description: ${repositoryData.description || 'No description'}
- Primary Language: ${repositoryData.language || 'Unknown'}
- Stars: ${repositoryData.stars}
- Forks: ${repositoryData.forks}
- Open Issues: ${repositoryData.openIssues}

Developer Information:
- Name: ${additionalInfo.name || 'Not provided'}
- Email: ${additionalInfo.email || 'Not provided'}
- Organization: ${additionalInfo.organization || 'Not provided'}

Security Report Summary:
${JSON.stringify(securityReport, null, 2)}

Quality Report Summary:
${JSON.stringify(qualityReport, null, 2)}

Please provide a comprehensive certification report including:
1. Executive Summary
2. Overall Assessment Score (1-10)
3. Certification Status (APPROVED/PENDING/REJECTED)
4. Key Strengths
5. Critical Issues
6. Risk Assessment
7. Compliance Status
8. Recommendations for Improvement
9. Certification Validity Period
10. Final Certification Decision with Justification

Format your response as a structured JSON object suitable for blockchain storage and verification.
`;
  }

  /**
   * Call AI provider (OpenAI or Anthropic)
   * @param {string} prompt - Prompt to send
   * @param {string} reportType - Type of report being generated
   * @returns {Object} AI response
   */
  async callAIProvider(prompt, reportType) {
    if (this.openaiApiKey) {
      return await this.callOpenAI(prompt, reportType);
    } else if (this.anthropicApiKey) {
      return await this.callAnthropic(prompt, reportType);
    } else {
      throw new Error('No AI provider configured');
    }
  }

  /**
   * Call OpenAI API
   * @param {string} prompt - Prompt to send
   * @param {string} reportType - Type of report
   * @returns {Object} OpenAI response
   */
  async callOpenAI(prompt, reportType) {
    try {
      const response = await axios.post(
        `${this.openaiBaseUrl}/chat/completions`,
        {
          model: this.model,
          messages: [
            {
              role: 'system',
              content: `You are an expert software security and quality analyst. Provide detailed, accurate, and actionable analysis reports. Always respond with valid JSON format.`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: this.maxTokens,
          temperature: this.temperature,
          response_format: { type: 'json_object' }
        },
        {
          headers: {
            'Authorization': `Bearer ${this.openaiApiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 60000
        }
      );

      const content = response.data.choices[0].message.content;
      return JSON.parse(content);
    } catch (error) {
      console.error('❌ OpenAI API call failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Call Anthropic API
   * @param {string} prompt - Prompt to send
   * @param {string} reportType - Type of report
   * @returns {Object} Anthropic response
   */
  async callAnthropic(prompt, reportType) {
    try {
      const response = await axios.post(
        `${this.anthropicBaseUrl}/messages`,
        {
          model: 'claude-3-sonnet-20240229',
          max_tokens: this.maxTokens,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        },
        {
          headers: {
            'x-api-key': this.anthropicApiKey,
            'Content-Type': 'application/json',
            'anthropic-version': '2023-06-01'
          },
          timeout: 60000
        }
      );

      const content = response.data.content[0].text;
      return JSON.parse(content);
    } catch (error) {
      console.error('❌ Anthropic API call failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Extract summary from AI response
   * @param {Object} response - AI response
   * @returns {string} Extracted summary
   */
  extractSummary(response) {
    return response.summary || response.executiveSummary || response.overview || 'Summary not available';
  }

  /**
   * Extract recommendations from AI response
   * @param {Object} response - AI response
   * @returns {Array} Extracted recommendations
   */
  extractRecommendations(response) {
    return response.recommendations || response.improvements || response.suggestions || [];
  }

  /**
   * Calculate risk level from reports
   * @param {Object} response - AI response
   * @returns {string} Risk level
   */
  calculateRiskLevel(response) {
    const riskScore = response.riskScore || response.riskLevel || 'medium';
    if (typeof riskScore === 'number') {
      if (riskScore <= 2) return 'low';
      if (riskScore <= 5) return 'medium';
      if (riskScore <= 8) return 'high';
      return 'critical';
    }
    return riskScore.toLowerCase();
  }

  /**
   * Calculate confidence score
   * @param {Object} securityReport - Security report
   * @param {Object} qualityReport - Quality report
   * @returns {number} Confidence score (0-1)
   */
  calculateConfidence(securityReport, qualityReport) {
    // Simple confidence calculation based on report completeness
    let confidence = 0.5;
    
    if (securityReport && securityReport.data) confidence += 0.2;
    if (qualityReport && qualityReport.data) confidence += 0.2;
    
    // Adjust based on repository metrics
    const repo = securityReport?.data?.metadata || qualityReport?.data?.metadata || {};
    if (repo.stars > 100) confidence += 0.05;
    if (repo.forks > 10) confidence += 0.05;
    
    return Math.min(confidence, 1.0);
  }

  /**
   * Get service status
   * @returns {Object} Service status
   */
  getStatus() {
    return {
      isInitialized: !this.isMockMode,
      isMockMode: this.isMockMode,
      hasOpenAI: !!this.openaiApiKey,
      hasAnthropic: !!this.anthropicApiKey,
      model: this.model,
      maxTokens: this.maxTokens,
      temperature: this.temperature
    };
  }

  // Mock methods for testing/development
  mockGenerateSecurityReport(repositoryData, additionalInfo) {
    console.log('🔧 Mock: Generating security report');
    return {
      success: true,
      data: {
        reportType: 'security',
        repository: repositoryData.fullName,
        analysisDate: new Date().toISOString(),
        aiModel: 'mock-model',
        report: {
          summary: 'Mock security analysis completed',
          riskLevel: 'medium',
          securityScore: 7,
          vulnerabilities: [
            { type: 'dependency', severity: 'low', description: 'Outdated dependency detected' },
            { type: 'configuration', severity: 'medium', description: 'Missing security headers' }
          ],
          recommendations: [
            'Update dependencies to latest versions',
            'Implement security headers',
            'Add input validation'
          ]
        },
        metadata: {
          repositorySize: repositoryData.size,
          language: repositoryData.language,
          stars: repositoryData.stars
        }
      },
      generatedAt: new Date().toISOString()
    };
  }

  mockGenerateQualityReport(repositoryData, additionalInfo) {
    console.log('🔧 Mock: Generating quality report');
    return {
      success: true,
      data: {
        reportType: 'quality',
        repository: repositoryData.fullName,
        analysisDate: new Date().toISOString(),
        aiModel: 'mock-model',
        report: {
          summary: 'Mock quality analysis completed',
          qualityScore: 8,
          strengths: [
            'Good code structure',
            'Comprehensive documentation',
            'Active maintenance'
          ],
          issues: [
            { type: 'testing', severity: 'medium', description: 'Test coverage could be improved' },
            { type: 'documentation', severity: 'low', description: 'Some functions lack JSDoc comments' }
          ],
          recommendations: [
            'Increase test coverage',
            'Add more inline documentation',
            'Implement code linting'
          ]
        },
        metadata: {
          repositorySize: repositoryData.size,
          language: repositoryData.language,
          stars: repositoryData.stars
        }
      },
      generatedAt: new Date().toISOString()
    };
  }

  mockGenerateCertificationReport(repositoryData, additionalInfo, securityReport, qualityReport) {
    console.log('🔧 Mock: Generating certification report');
    return {
      success: true,
      data: {
        reportType: 'certification',
        repository: repositoryData.fullName,
        analysisDate: new Date().toISOString(),
        aiModel: 'mock-model',
        report: {
          summary: 'Mock certification analysis completed',
          certificationStatus: 'APPROVED',
          overallScore: 8,
          riskLevel: 'medium',
          confidence: 0.85,
          strengths: [
            'Good security practices',
            'Active development',
            'Quality codebase'
          ],
          recommendations: [
            'Improve test coverage',
            'Update dependencies'
          ],
          validityPeriod: '12 months'
        },
        summary: 'Repository meets certification standards with minor improvements recommended',
        recommendations: [
          'Improve test coverage',
          'Update dependencies'
        ],
        riskLevel: 'medium',
        confidence: 0.85,
        metadata: {
          repositorySize: repositoryData.size,
          language: repositoryData.language,
          developerInfo: additionalInfo
        }
      },
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Build comprehensive analysis prompt for URL-based analysis
   * @param {string} githubUrl - GitHub repository URL
   * @param {Object} developerInfo - Developer information
   * @returns {string} Analysis prompt
   */
  buildComprehensiveAnalysisPrompt(githubUrl, developerInfo) {
    const repoName = this.extractRepoNameFromUrl(githubUrl);
    
    return `You are an expert software security and quality analyst. Analyze the GitHub repository at ${githubUrl} and provide a comprehensive assessment.

Repository: ${repoName}
Developer: ${developerInfo.name || 'Unknown'}
Organization: ${developerInfo.organization || 'Unknown'}

Please provide a detailed analysis covering:

1. SECURITY ASSESSMENT:
   - Code security vulnerabilities
   - Dependency security issues
   - Authentication and authorization
   - Data protection measures
   - Security best practices compliance

2. CODE QUALITY:
   - Code structure and organization
   - Documentation quality
   - Testing coverage
   - Code maintainability
   - Performance considerations

3. COMPLIANCE & STANDARDS:
   - Industry standards adherence
   - Best practices implementation
   - Regulatory compliance
   - Code review processes

4. RISK ASSESSMENT:
   - Overall risk level (low/medium/high)
   - Critical issues identification
   - Mitigation recommendations

5. CERTIFICATION SCORE:
   - Overall score (0-100)
   - Confidence level (0-1)
   - Key findings summary

Please provide your analysis in JSON format with the following structure:
{
  "overallScore": 85,
  "riskLevel": "low",
  "confidence": 0.9,
  "summary": "Brief summary of findings",
  "findings": ["Finding 1", "Finding 2"],
  "recommendations": ["Recommendation 1", "Recommendation 2"],
  "security": { "vulnerabilities": [], "strengths": [] },
  "quality": { "strengths": [], "improvements": [] },
  "performance": { "metrics": {}, "optimizations": [] },
  "maintainability": { "score": 8, "factors": [] },
  "aiAnalysis": { "insights": [], "predictions": [] }
}`;
  }

  /**
   * Extract repository name from GitHub URL
   * @param {string} url - GitHub repository URL
   * @returns {string} Repository name (owner/repo)
   */
  extractRepoNameFromUrl(url) {
    const patterns = [
      /github\.com\/([^\/]+)\/([^\/]+)(?:\/|$)/,
      /git@github\.com:([^\/]+)\/([^\/]+)(?:\.git)?$/,
      /https:\/\/github\.com\/([^\/]+)\/([^\/]+)(?:\.git)?$/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return `${match[1]}/${match[2].replace('.git', '')}`;
      }
    }

    return 'unknown/repository';
  }

  /**
   * Mock comprehensive analysis for testing
   * @param {string} githubUrl - GitHub repository URL
   * @param {Object} developerInfo - Developer information
   * @returns {Object} Mock analysis result
   */
  mockAnalyzeRepositoryFromUrl(githubUrl, developerInfo) {
    console.log('🔧 Mock: Analyzing repository from URL');
    
    const repoName = this.extractRepoNameFromUrl(githubUrl);
    
    return {
      success: true,
      data: {
        reportType: 'comprehensive',
        githubUrl,
        repository: repoName,
        analysisDate: new Date().toISOString(),
        developerInfo,
        overallScore: Math.floor(Math.random() * 30) + 70, // 70-100
        riskLevel: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
        confidence: Math.random() * 0.3 + 0.7, // 0.7-1.0
        summary: `Comprehensive analysis of ${repoName} completed successfully`,
        findings: [
          'Code follows security best practices',
          'Good test coverage detected',
          'Documentation is comprehensive',
          'Performance optimizations identified'
        ],
        recommendations: [
          'Consider implementing additional security headers',
          'Add more unit tests for edge cases',
          'Update dependencies to latest versions',
          'Implement automated security scanning'
        ],
        security: {
          vulnerabilities: [],
          strengths: ['Secure authentication', 'Input validation', 'HTTPS enforcement']
        },
        quality: {
          strengths: ['Clean code structure', 'Good documentation', 'Consistent naming'],
          improvements: ['Add more comments', 'Improve error handling']
        },
        performance: {
          metrics: { 'loadTime': '2.3s', 'bundleSize': '1.2MB' },
          optimizations: ['Code splitting', 'Image optimization', 'Caching strategies']
        },
        maintainability: {
          score: Math.floor(Math.random() * 3) + 7, // 7-9
          factors: ['Modular architecture', 'Clear separation of concerns', 'Good documentation']
        },
        aiAnalysis: {
          insights: ['Code quality is above average', 'Security posture is strong'],
          predictions: ['Low maintenance overhead expected', 'Scalability concerns minimal']
        },
        metadata: {
          model: this.model,
          timestamp: new Date().toISOString(),
          version: '2.0.0'
        }
      }
    };
  }
}

// Create singleton instance
const aiAgentService = new AIAgentService();

module.exports = aiAgentService;
