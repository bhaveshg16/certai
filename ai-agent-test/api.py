from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
from datetime import datetime
import json
import os
import tempfile
import zipfile
from typing import List, Dict, Any

# Import our agent components
from agent import (
    initialize_metta_knowledge_base,
    analyze_vulnerabilities,
    analyze_code_quality,
    analyze_code_metrics,
    generate_ai_analysis,
    is_smart_contract_code
)

app = FastAPI(
    title="Security Analyzer API",
    description="Smart Contract Security Analysis API with MeTTa Knowledge Base",
    version="1.0.0"
)

# Add CORS middleware to allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request/Response models
class CodeAnalysisRequest(BaseModel):
    code: str
    language: str = "solidity"  # Default to solidity, can be extended

class VulnerabilityFinding(BaseModel):
    type: str
    pattern: str
    severity: str
    recommendation: str

class QualityIssue(BaseModel):
    type: str  # "issue" or "optimization"
    description: str

class KnowledgeBaseAnalysis(BaseModel):
    risk_level: str
    evidence: list[str]

class CodeMetrics(BaseModel):
    total_lines: int
    contracts: int
    functions: int
    modifiers: int
    events: int
    require_statements: int
    assert_statements: int
    security_score: float
    files_analyzed: int

class SecurityAnalysisResponse(BaseModel):
    timestamp: str
    is_smart_contract: bool
    code_metrics: CodeMetrics | None = None
    vulnerability_findings: list[VulnerabilityFinding]
    quality_issues: list[QualityIssue]
    knowledge_base_analysis: KnowledgeBaseAnalysis
    ai_analysis: str
    summary: str
    success: bool
    error_message: str | None = None

class FileAnalysisResult(BaseModel):
    filename: str
    is_smart_contract: bool
    code_metrics: CodeMetrics | None = None
    vulnerability_findings: list[VulnerabilityFinding]
    quality_issues: list[QualityIssue]
    knowledge_base_analysis: KnowledgeBaseAnalysis
    ai_analysis: str
    success: bool
    error_message: str | None = None

class CollectiveSecurityAnalysisResponse(BaseModel):
    timestamp: str
    total_files: int
    smart_contract_files: int
    failed_files: int
    file_results: list[FileAnalysisResult]
    collective_metrics: CodeMetrics
    collective_vulnerability_findings: list[VulnerabilityFinding]
    collective_quality_issues: list[QualityIssue]
    collective_knowledge_base_analysis: KnowledgeBaseAnalysis
    collective_ai_analysis: str
    summary: str
    success: bool
    error_message: str = None

# Global variable to store the initialized knowledge base
metta_analyzer = None

def get_metta_analyzer():
    """Get or initialize the MeTTa knowledge base analyzer"""
    global metta_analyzer
    if metta_analyzer is None:
        metta_analyzer = initialize_metta_knowledge_base()
    return metta_analyzer

def parse_vulnerability_findings(vuln_analysis: str) -> list[VulnerabilityFinding]:
    """Parse vulnerability analysis text into structured findings"""
    findings = []
    
    if "No obvious vulnerability patterns detected" in vuln_analysis:
        return findings
    
    # Split by vulnerability sections
    sections = vuln_analysis.split("⚠️")
    
    for section in sections[1:]:  # Skip first empty section
        lines = section.strip().split('\n')
        if len(lines) >= 3:
            vuln_type = lines[0].replace("VULNERABILITY", "").strip()
            severity = lines[1].replace("Severity:", "").strip()
            pattern = lines[2].replace("Pattern:", "").strip()
            recommendation = lines[3].replace("Recommendation:", "").strip() if len(lines) > 3 else ""
            
            findings.append(VulnerabilityFinding(
                type=vuln_type,
                pattern=pattern,
                severity=severity,
                recommendation=recommendation
            ))
    
    return findings

def parse_quality_issues(quality_analysis: str) -> list[QualityIssue]:
    """Parse quality analysis text into structured issues"""
    issues = []
    
    lines = quality_analysis.split('\n')
    current_section = None
    
    for line in lines:
        line = line.strip()
        if "IMPROVEMENTS NEEDED:" in line:
            current_section = "issue"
        elif "OPTIMIZATION OPPORTUNITIES:" in line:
            current_section = "optimization"
        elif line.startswith("• ") and current_section:
            description = line[2:].strip()  # Remove "• "
            issues.append(QualityIssue(
                type=current_section,
                description=description
            ))
    
    return issues

def extract_files_from_zip(zip_content: bytes) -> Dict[str, str]:
    """Extract text files from zip content recursively and return filename -> content mapping"""
    extracted_files = {}
    
    # Supported file extensions for smart contract analysis
    SUPPORTED_EXTENSIONS = {'.sol', '.js', '.ts', '.py', '.java', '.go', '.rs'}
    
    def is_supported_file(filename: str) -> bool:
        """Check if file has a supported extension"""
        return any(filename.lower().endswith(ext) for ext in SUPPORTED_EXTENSIONS)
    
    def extract_file_recursive(zip_ref: zipfile.ZipFile, file_info: zipfile.ZipInfo, current_path: str = "") -> None:
        """Recursively extract files from zip, handling nested directories"""
        filename = file_info.filename
        
        # Skip hidden files and system files
        if filename.startswith('.') or filename.startswith('__MACOSX/'):
            return
        
        # Skip directories
        if file_info.is_dir():
            return
        
        # Check if it's a supported file type
        if not is_supported_file(filename):
            return
        
        try:
            # Read file content
            content = zip_ref.read(file_info)
            
            # Try to decode as UTF-8
            try:
                text_content = content.decode('utf-8')
                if text_content.strip():  # Only include non-empty files
                    extracted_files[filename] = text_content
                    print(f"✅ Extracted: {filename} ({len(text_content)} characters)")
                else:
                    print(f"⚠️  Skipped empty file: {filename}")
            except UnicodeDecodeError:
                print(f"⚠️  Skipped non-UTF-8 file: {filename}")
                return
                
        except Exception as e:
            print(f"❌ Error reading file {filename}: {e}")
            return
    
    try:
        with tempfile.NamedTemporaryFile() as temp_file:
            temp_file.write(zip_content)
            temp_file.flush()
            
            with zipfile.ZipFile(temp_file.name, 'r') as zip_ref:
                # Get all file entries
                file_list = zip_ref.infolist()
                print(f"📁 Found {len(file_list)} entries in zip file")
                
                # Process each entry
                for file_info in file_list:
                    extract_file_recursive(zip_ref, file_info)
                
                print(f"📊 Successfully extracted {len(extracted_files)} supported files")
                        
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid zip file: {str(e)}")
    
    return extracted_files

async def analyze_single_file(filename: str, code: str) -> FileAnalysisResult:
    """Analyze a single file and return the result"""
    try:
        # Check if it looks like smart contract code
        is_smart_contract = is_smart_contract_code(code)
        
        if not is_smart_contract:
            return FileAnalysisResult(
                filename=filename,
                is_smart_contract=False,
                code_metrics=None,
                vulnerability_findings=[],
                quality_issues=[],
                knowledge_base_analysis=KnowledgeBaseAnalysis(
                    risk_level="UNKNOWN",
                    evidence=["File does not contain smart contract code"]
                ),
                ai_analysis="File does not appear to contain smart contract code.",
                success=True,
                error_message=None
            )
        
        # Initialize MeTTa knowledge base
        kg_analyzer = get_metta_analyzer()
        
        # Get enhanced analysis from MeTTa knowledge base
        kg_analysis = kg_analyzer.analyze_code(code)
        
        # Perform traditional vulnerability analysis
        vuln_analysis_text = analyze_vulnerabilities(code)
        vulnerability_findings = parse_vulnerability_findings(vuln_analysis_text)
        
        # Perform code quality analysis
        quality_analysis_text = analyze_code_quality(code)
        
        # Analyze code metrics
        code_metrics = analyze_code_metrics(code)
        quality_issues = parse_quality_issues(quality_analysis_text)
        
        # Generate AI-powered detailed analysis with knowledge base insights
        ai_analysis = await generate_ai_analysis(
            code, 
            vuln_analysis_text, 
            quality_analysis_text, 
            kg_analysis
        )
        
        # Create knowledge base analysis response
        kb_analysis = KnowledgeBaseAnalysis(
            risk_level=kg_analysis['risk_assessment']['overall_risk'],
            evidence=kg_analysis['risk_assessment']['evidence']
        )
        
        return FileAnalysisResult(
            filename=filename,
            is_smart_contract=True,
            code_metrics=CodeMetrics(**code_metrics),
            vulnerability_findings=vulnerability_findings,
            quality_issues=quality_issues,
            knowledge_base_analysis=kb_analysis,
            ai_analysis=ai_analysis,
            success=True,
            error_message=None
        )
        
    except Exception as e:
        return FileAnalysisResult(
            filename=filename,
            is_smart_contract=False,
            code_metrics=None,
            vulnerability_findings=[],
            quality_issues=[],
            knowledge_base_analysis=KnowledgeBaseAnalysis(
                risk_level="ERROR",
                evidence=[f"Analysis failed: {str(e)}"]
            ),
            ai_analysis=f"Analysis failed due to an error: {str(e)}",
            success=False,
            error_message=str(e)
        )

def aggregate_analysis_results(file_results: List[FileAnalysisResult]) -> Dict[str, Any]:
    """Aggregate analysis results from multiple files"""
    smart_contract_files = [r for r in file_results if r.is_smart_contract and r.success]
    failed_files = [r for r in file_results if not r.success]
    
    if not smart_contract_files:
        return {
            "collective_metrics": CodeMetrics(
                total_lines=0,
                contracts=0,
                functions=0,
                modifiers=0,
                events=0,
                require_statements=0,
                assert_statements=0,
                security_score=0.0,
                files_analyzed=0
            ),
            "collective_vulnerability_findings": [],
            "collective_quality_issues": [],
            "collective_knowledge_base_analysis": KnowledgeBaseAnalysis(
                risk_level="UNKNOWN",
                evidence=["No smart contract files found"]
            ),
            "collective_ai_analysis": "No smart contract files were found in the zip archive.",
            "smart_contract_files": 0,
            "failed_files": len(failed_files)
        }
    
    # Aggregate metrics
    total_lines = sum(r.code_metrics.total_lines for r in smart_contract_files if r.code_metrics)
    total_contracts = sum(r.code_metrics.contracts for r in smart_contract_files if r.code_metrics)
    total_functions = sum(r.code_metrics.functions for r in smart_contract_files if r.code_metrics)
    total_modifiers = sum(r.code_metrics.modifiers for r in smart_contract_files if r.code_metrics)
    total_events = sum(r.code_metrics.events for r in smart_contract_files if r.code_metrics)
    total_requires = sum(r.code_metrics.require_statements for r in smart_contract_files if r.code_metrics)
    total_asserts = sum(r.code_metrics.assert_statements for r in smart_contract_files if r.code_metrics)
    
    # Calculate average security score
    security_scores = [r.code_metrics.security_score for r in smart_contract_files if r.code_metrics]
    avg_security_score = sum(security_scores) / len(security_scores) if security_scores else 0.0
    
    collective_metrics = CodeMetrics(
        total_lines=total_lines,
        contracts=total_contracts,
        functions=total_functions,
        modifiers=total_modifiers,
        events=total_events,
        require_statements=total_requires,
        assert_statements=total_asserts,
        security_score=avg_security_score,
        files_analyzed=len(smart_contract_files)
    )
    
    # Aggregate vulnerability findings
    all_vulnerabilities = []
    for result in smart_contract_files:
        for vuln in result.vulnerability_findings:
            # Add filename to vulnerability for context
            vuln_with_context = VulnerabilityFinding(
                type=f"{vuln.type} (in {result.filename})",
                pattern=vuln.pattern,
                severity=vuln.severity,
                recommendation=vuln.recommendation
            )
            all_vulnerabilities.append(vuln_with_context)
    
    # Aggregate quality issues
    all_quality_issues = []
    for result in smart_contract_files:
        for issue in result.quality_issues:
            # Add filename to issue for context
            issue_with_context = QualityIssue(
                type=issue.type,
                description=f"{issue.description} (in {result.filename})"
            )
            all_quality_issues.append(issue_with_context)
    
    # Determine overall risk level
    risk_levels = [r.knowledge_base_analysis.risk_level for r in smart_contract_files]
    risk_priority = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1, "UNKNOWN": 0}
    overall_risk = max(risk_levels, key=lambda x: risk_priority.get(x, 0))
    
    # Aggregate evidence
    all_evidence = []
    for result in smart_contract_files:
        for evidence in result.knowledge_base_analysis.evidence:
            all_evidence.append(f"{evidence} (from {result.filename})")
    
    collective_kb_analysis = KnowledgeBaseAnalysis(
        risk_level=overall_risk,
        evidence=all_evidence
    )
    
    # Create collective AI analysis
    file_summaries = []
    for result in smart_contract_files:
        vuln_count = len(result.vulnerability_findings)
        issue_count = len([q for q in result.quality_issues if q.type == "issue"])
        opt_count = len([q for q in result.quality_issues if q.type == "optimization"])
        score = result.code_metrics.security_score if result.code_metrics else 0
        
        file_summaries.append(
            f"• {result.filename}: {vuln_count} vulnerabilities, {issue_count} issues, {opt_count} optimizations, Security Score: {score}/100"
        )
    
    collective_ai_analysis = f"""
COLLECTIVE ANALYSIS SUMMARY:

Project Overview:
- Total smart contract files analyzed: {len(smart_contract_files)}
- Total lines of code: {total_lines:,}
- Total contracts: {total_contracts}
- Total functions: {total_functions}
- Average security score: {avg_security_score:.1f}/100
- Overall risk level: {overall_risk}

File-by-file breakdown:
{chr(10).join(file_summaries)}

Key Findings:
- Total vulnerabilities found: {len(all_vulnerabilities)}
- Total quality issues: {len(all_quality_issues)}
- Most critical risk level: {overall_risk}

Recommendations:
1. Address all CRITICAL and HIGH severity vulnerabilities first
2. Review and implement quality improvements across all files
3. Consider implementing consistent security patterns across the project
4. Establish code review processes to prevent similar issues in future development
"""
    
    return {
        "collective_metrics": collective_metrics,
        "collective_vulnerability_findings": all_vulnerabilities,
        "collective_quality_issues": all_quality_issues,
        "collective_knowledge_base_analysis": collective_kb_analysis,
        "collective_ai_analysis": collective_ai_analysis,
        "smart_contract_files": len(smart_contract_files),
        "failed_files": len(failed_files)
    }

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "Security Analyzer API",
        "status": "running",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "1.0.0"
    }

@app.get("/health")
async def health_check():
    """Detailed health check with knowledge base status"""
    try:
        analyzer = get_metta_analyzer()
        return {
            "status": "healthy",
            "knowledge_base": {
                "initialized": analyzer is not None,
                "facts_count": len(analyzer.knowledge_graph.metta.facts) if analyzer else 0,
                "rules_count": len(analyzer.knowledge_graph.metta.rules) if analyzer else 0
            },
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e),
            "timestamp": datetime.utcnow().isoformat()
        }

@app.post("/analyze", response_model=SecurityAnalysisResponse)
async def analyze_code(request: CodeAnalysisRequest):
    """
    Analyze smart contract code for security vulnerabilities and quality issues
    
    - **code**: The smart contract code to analyze
    - **language**: Programming language (default: solidity)
    
    Returns comprehensive security analysis including:
    - Vulnerability findings
    - Code quality issues
    - MeTTa knowledge base analysis
    - AI-powered detailed analysis
    """
    
    try:
        # Validate input
        if not request.code or not request.code.strip():
            raise HTTPException(status_code=400, detail="Code cannot be empty")
        
        # Check if it looks like smart contract code
        is_smart_contract = is_smart_contract_code(request.code)

        print(f"Is smart contract: {is_smart_contract}")
        
        if not is_smart_contract:
            return SecurityAnalysisResponse(
                timestamp=datetime.utcnow().isoformat(),
                is_smart_contract=False,
                vulnerability_findings=[],
                quality_issues=[],
                knowledge_base_analysis=KnowledgeBaseAnalysis(
                    risk_level="UNKNOWN",
                    evidence=["Not recognized as smart contract code"]
                ),
                ai_analysis="The provided code does not appear to be smart contract code. Please provide Solidity, JavaScript, or other dApp code for security analysis.",
                summary="❌ Code not recognized as smart contract code. Please provide valid smart contract code for analysis.",
                success=False,
                error_message="Code not recognized as smart contract code"
            )
        
        # Initialize MeTTa knowledge base
        kg_analyzer = get_metta_analyzer()

        print(f"MeTTa knowledge base analyzer: {kg_analyzer}")
        
        # Get enhanced analysis from MeTTa knowledge base
        kg_analysis = kg_analyzer.analyze_code(request.code)
        
        # Perform traditional vulnerability analysis
        vuln_analysis_text = analyze_vulnerabilities(request.code)
        vulnerability_findings = parse_vulnerability_findings(vuln_analysis_text)
        
        # Perform code quality analysis
        quality_analysis_text = analyze_code_quality(request.code)
        
        # Analyze code metrics
        code_metrics = analyze_code_metrics(request.code)
        quality_issues = parse_quality_issues(quality_analysis_text)
        
        # Generate AI-powered detailed analysis with knowledge base insights
        ai_analysis = await generate_ai_analysis(
            request.code, 
            vuln_analysis_text, 
            quality_analysis_text, 
            kg_analysis
        )
        
        # Create knowledge base analysis response
        kb_analysis = KnowledgeBaseAnalysis(
            risk_level=kg_analysis['risk_assessment']['overall_risk'],
            evidence=kg_analysis['risk_assessment']['evidence']
        )
        
        # Generate summary
        vuln_count = len(vulnerability_findings)
        issue_count = len([q for q in quality_issues if q.type == "issue"])
        opt_count = len([q for q in quality_issues if q.type == "optimization"])
        
        summary = f"✅ Analysis Complete: {vuln_count} vulnerabilities, {issue_count} quality issues, {opt_count} optimizations. Risk Level: {kb_analysis.risk_level}"
        
        return SecurityAnalysisResponse(
            timestamp=datetime.utcnow().isoformat(),
            is_smart_contract=True,
            code_metrics=CodeMetrics(**code_metrics),
            vulnerability_findings=vulnerability_findings,
            quality_issues=quality_issues,
            knowledge_base_analysis=kb_analysis,
            ai_analysis=ai_analysis,
            summary=f"✅ Analysis Complete: {len(vulnerability_findings)} vulnerabilities, {len(quality_issues)} quality issues. Security Score: {code_metrics['security_score']}/100. Risk Level: {kg_analysis['risk_assessment']['overall_risk']}",
            success=True
        )
        
    except HTTPException:
        raise
    except Exception as e:
        return SecurityAnalysisResponse(
            timestamp=datetime.utcnow().isoformat(),
            is_smart_contract=False,
            vulnerability_findings=[],
            quality_issues=[],
            knowledge_base_analysis=KnowledgeBaseAnalysis(
                risk_level="ERROR",
                evidence=[f"Analysis failed: {str(e)}"]
            ),
            ai_analysis=f"Analysis failed due to an error: {str(e)}",
            summary="❌ Analysis failed due to an internal error.",
            success=False,
            error_message=str(e)
        )

@app.post("/analyze-file", response_model=SecurityAnalysisResponse)
async def analyze_file(
    file: UploadFile = File(...),
    language: str = Form(default="solidity")
):
    """
    Analyze smart contract code from an uploaded file
    
    - **file**: Smart contract file to analyze (.sol, .js, .ts, .py, etc.)
    - **language**: Programming language (default: solidity)
    
    Returns comprehensive security analysis including:
    - Vulnerability findings
    - Code quality issues
    - MeTTa knowledge base analysis
    - AI-powered detailed analysis
    """
    
    try:
        # Validate file
        if not file.filename:
            raise HTTPException(status_code=400, detail="No file provided")
        
        # Check file size (limit to 10MB)
        file_size = 0
        content = b""
        
        # Read file content
        while True:
            chunk = await file.read(8192)  # Read in 8KB chunks
            if not chunk:
                break
            file_size += len(chunk)
            if file_size > 10 * 1024 * 1024:  # 10MB limit
                raise HTTPException(status_code=413, detail="File too large. Maximum size is 10MB.")
            content += chunk
        
        # Decode file content
        try:
            code = content.decode('utf-8')
        except UnicodeDecodeError:
            raise HTTPException(status_code=400, detail="File must be a text file with UTF-8 encoding")
        
        if not code.strip():
            raise HTTPException(status_code=400, detail="File is empty")
        
        # Check if it looks like smart contract code
        is_smart_contract = is_smart_contract_code(code)
        
        if not is_smart_contract:
            return SecurityAnalysisResponse(
                timestamp=datetime.utcnow().isoformat(),
                is_smart_contract=False,
                code_metrics=None,
                vulnerability_findings=[],
                quality_issues=[],
                knowledge_base_analysis=KnowledgeBaseAnalysis(
                    risk_level="UNKNOWN",
                    evidence=["File does not contain smart contract code"]
                ),
                ai_analysis="The uploaded file does not appear to contain smart contract code. Please upload a Solidity, JavaScript, or other dApp source file.",
                summary=f"❌ File '{file.filename}' not recognized as smart contract code. Please provide valid smart contract source files.",
                success=False,
                error_message="File not recognized as smart contract code"
            )
        
        # Initialize MeTTa knowledge base
        kg_analyzer = get_metta_analyzer()
        
        # Get enhanced analysis from MeTTa knowledge base
        kg_analysis = kg_analyzer.analyze_code(code)
        
        # Perform traditional vulnerability analysis
        vuln_analysis_text = analyze_vulnerabilities(code)
        vulnerability_findings = parse_vulnerability_findings(vuln_analysis_text)
        
        # Perform code quality analysis
        quality_analysis_text = analyze_code_quality(code)
        
        # Analyze code metrics
        code_metrics = analyze_code_metrics(code)
        quality_issues = parse_quality_issues(quality_analysis_text)
        
        # Generate AI-powered detailed analysis with knowledge base insights
        ai_analysis = await generate_ai_analysis(
            code, 
            vuln_analysis_text, 
            quality_analysis_text, 
            kg_analysis
        )
        
        # Create knowledge base analysis response
        kb_analysis = KnowledgeBaseAnalysis(
            risk_level=kg_analysis['risk_assessment']['overall_risk'],
            evidence=kg_analysis['risk_assessment']['evidence']
        )
        
        # Generate summary with file information
        vuln_count = len(vulnerability_findings)
        issue_count = len([q for q in quality_issues if q.type == "issue"])
        opt_count = len([q for q in quality_issues if q.type == "optimization"])
        
        summary = f"✅ File Analysis Complete: '{file.filename}' - {vuln_count} vulnerabilities, {issue_count} quality issues, {opt_count} optimizations. Security Score: {code_metrics['security_score']}/100. Risk Level: {kb_analysis.risk_level}"
        
        return SecurityAnalysisResponse(
            timestamp=datetime.utcnow().isoformat(),
            is_smart_contract=True,
            code_metrics=CodeMetrics(**code_metrics),
            vulnerability_findings=vulnerability_findings,
            quality_issues=quality_issues,
            knowledge_base_analysis=kb_analysis,
            ai_analysis=ai_analysis,
            summary=summary,
            success=True
        )
        
    except HTTPException:
        raise
    except Exception as e:
        return SecurityAnalysisResponse(
            timestamp=datetime.utcnow().isoformat(),
            is_smart_contract=False,
            code_metrics=None,
            vulnerability_findings=[],
            quality_issues=[],
            knowledge_base_analysis=KnowledgeBaseAnalysis(
                risk_level="ERROR",
                evidence=[f"File analysis failed: {str(e)}"]
            ),
            ai_analysis=f"File analysis failed due to an error: {str(e)}",
            summary=f"❌ Analysis of '{file.filename if file else 'file'}' failed due to an internal error.",
            success=False,
            error_message=str(e)
        )

@app.post("/analyzezip", response_model=CollectiveSecurityAnalysisResponse)
async def analyze_zip_file(
    file: UploadFile = File(...),
    language: str = Form(default="solidity")
):
    """
    Analyze multiple smart contract files from an uploaded zip archive
    
    - **file**: Zip file containing smart contract files (.sol, .js, .ts, .py, etc.)
    - **language**: Programming language (default: solidity)
    
    Returns comprehensive collective security analysis including:
    - Individual file analysis results
    - Aggregated vulnerability findings across all files
    - Collective code quality issues
    - Project-wide MeTTa knowledge base analysis
    - AI-powered detailed analysis with project overview
    """
    
    try:
        # Validate file
        if not file.filename:
            raise HTTPException(status_code=400, detail="No file provided")
        
        if not file.filename.lower().endswith('.zip'):
            raise HTTPException(status_code=400, detail="File must be a zip archive")
        
        # Check file size (limit to 50MB for zip files)
        file_size = 0
        content = b""
        
        # Read file content
        while True:
            chunk = await file.read(8192)  # Read in 8KB chunks
            if not chunk:
                break
            file_size += len(chunk)
            if file_size > 50 * 1024 * 1024:  # 50MB limit for zip files
                raise HTTPException(status_code=413, detail="Zip file too large. Maximum size is 50MB.")
            content += chunk
        
        if not content:
            raise HTTPException(status_code=400, detail="Zip file is empty")
        
        # Extract files from zip
        try:
            extracted_files = extract_files_from_zip(content)
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to extract zip file: {str(e)}")
        
        if not extracted_files:
            return CollectiveSecurityAnalysisResponse(
                timestamp=datetime.utcnow().isoformat(),
                total_files=0,
                smart_contract_files=0,
                failed_files=0,
                file_results=[],
                collective_metrics=CodeMetrics(
                    total_lines=0,
                    contracts=0,
                    functions=0,
                    modifiers=0,
                    events=0,
                    require_statements=0,
                    assert_statements=0,
                    security_score=0.0,
                    files_analyzed=0
                ),
                collective_vulnerability_findings=[],
                collective_quality_issues=[],
                collective_knowledge_base_analysis=KnowledgeBaseAnalysis(
                    risk_level="UNKNOWN",
                    evidence=["No supported files found in zip archive"]
                ),
                collective_ai_analysis="No supported smart contract files (.sol, .js, .ts, .py, .java, .go, .rs) were found in the zip archive.",
                summary="❌ No supported files found in zip archive. Please include smart contract source files.",
                success=False,
                error_message="No supported files found in zip archive"
            )
        
        # Analyze each file
        file_results = []
        analysis_tasks = []
        
        for filename, code in extracted_files.items():
            task = analyze_single_file(filename, code)
            analysis_tasks.append(task)
        
        # Run all analyses concurrently
        file_results = await asyncio.gather(*analysis_tasks)
        
        # Aggregate results
        aggregation_result = aggregate_analysis_results(file_results)
        
        # Generate summary
        total_files = len(extracted_files)
        smart_contract_files = aggregation_result["smart_contract_files"]
        failed_files = aggregation_result["failed_files"]
        vuln_count = len(aggregation_result["collective_vulnerability_findings"])
        issue_count = len([q for q in aggregation_result["collective_quality_issues"] if q.type == "issue"])
        opt_count = len([q for q in aggregation_result["collective_quality_issues"] if q.type == "optimization"])
        avg_score = aggregation_result["collective_metrics"].security_score
        risk_level = aggregation_result["collective_knowledge_base_analysis"].risk_level
        
        summary = f"✅ Zip Analysis Complete: {total_files} files processed, {smart_contract_files} smart contracts analyzed, {failed_files} failed. Found {vuln_count} vulnerabilities, {issue_count} quality issues, {opt_count} optimizations. Average Security Score: {avg_score:.1f}/100. Overall Risk: {risk_level}"
        
        return CollectiveSecurityAnalysisResponse(
            timestamp=datetime.utcnow().isoformat(),
            total_files=total_files,
            smart_contract_files=smart_contract_files,
            failed_files=failed_files,
            file_results=file_results,
            collective_metrics=aggregation_result["collective_metrics"],
            collective_vulnerability_findings=aggregation_result["collective_vulnerability_findings"],
            collective_quality_issues=aggregation_result["collective_quality_issues"],
            collective_knowledge_base_analysis=aggregation_result["collective_knowledge_base_analysis"],
            collective_ai_analysis=aggregation_result["collective_ai_analysis"],
            summary=summary,
            success=True
        )
        
    except HTTPException:
        raise
    except Exception as e:
        return CollectiveSecurityAnalysisResponse(
            timestamp=datetime.utcnow().isoformat(),
            total_files=0,
            smart_contract_files=0,
            failed_files=0,
            file_results=[],
            collective_metrics=CodeMetrics(
                total_lines=0,
                contracts=0,
                functions=0,
                modifiers=0,
                events=0,
                require_statements=0,
                assert_statements=0,
                security_score=0.0,
                files_analyzed=0
            ),
            collective_vulnerability_findings=[],
            collective_quality_issues=[],
            collective_knowledge_base_analysis=KnowledgeBaseAnalysis(
                risk_level="ERROR",
                evidence=[f"Zip analysis failed: {str(e)}"]
            ),
            collective_ai_analysis=f"Zip analysis failed due to an error: {str(e)}",
            summary=f"❌ Analysis of zip file '{file.filename if file else 'zip file'}' failed due to an internal error.",
            success=False,
            error_message=str(e)
        )

@app.get("/capabilities")
async def get_capabilities():
    """Get information about the analyzer's capabilities"""
    try:
        analyzer = get_metta_analyzer()
        
        # Get vulnerability patterns from the agent
        from agent import VULNERABILITY_PATTERNS
        
        capabilities = {
            "vulnerability_detection": {
                "patterns": list(VULNERABILITY_PATTERNS.keys()),
                "total_patterns": sum(len(patterns) for patterns in VULNERABILITY_PATTERNS.values())
            },
            "knowledge_base": {
                "facts_count": len(analyzer.knowledge_graph.metta.facts),
                "rules_count": len(analyzer.knowledge_graph.metta.rules),
                "fact_types": ["vulnerability", "severity", "attack_vector", "remediation", "risk_level"]
            },
            "analysis_features": [
                "Vulnerability Detection",
                "Code Quality Analysis",
                "Gas Optimization Recommendations",
                "MeTTa Knowledge Base Integration",
                "AI-Powered Analysis",
                "Risk Assessment",
                "Evidence-based Recommendations",
                "Single File Analysis",
                "Zip Archive Analysis",
                "Collective Project Analysis"
            ],
            "supported_languages": ["solidity", "javascript", "typescript", "python", "java", "go", "rust"],
            "supported_file_types": [".sol", ".js", ".ts", ".py", ".java", ".go", ".rs"],
            "endpoints": {
                "single_code_analysis": "/analyze",
                "single_file_analysis": "/analyze-file", 
                "zip_archive_analysis": "/analyze-zip"
            },
            "supported_vulnerabilities": [
                "Reentrancy attacks",
                "Integer overflow/underflow",
                "Access control bypasses",
                "Unchecked external calls",
                "Front-running vulnerabilities",
                "Flash loan attacks",
                "Sandwich attacks",
                "Denial of Service"
            ]
        }
        
        return capabilities
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get capabilities: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
