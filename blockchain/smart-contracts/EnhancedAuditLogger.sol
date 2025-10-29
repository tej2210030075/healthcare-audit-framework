// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract EnhancedEHRAuditLogger {
    struct AuditEntry {
        uint256 id;
        string userId;
        string patientId;
        string action;
        string resource;
        string ehrSystem;
        string department;
        uint256 timestamp;
        string ipAddress;
        string userAgent;
        bytes32 dataHash;
        bool isAnomalous;
        string riskLevel;
        string aiExplanation;
        bool verified;
        address verifiedBy;
        uint256 verifiedAt;
        address submitter;
    }
    
    struct PatientAccessSummary {
        uint256 totalAccesses;
        uint256 anomalousAccesses;
        uint256 lastAccessTime;
        mapping(string => bool) accessingUsers;
        string[] userList;
    }
    
    struct DepartmentStats {
        uint256 totalAccesses;
        uint256 anomalousAccesses;
        uint256 lastActivity;
    }
    
    mapping(uint256 => AuditEntry) public auditEntries;
    mapping(string => uint256[]) public userAuditHistory;
    mapping(string => uint256[]) public patientAuditHistory;
    mapping(string => PatientAccessSummary) public patientAccessSummary;
    mapping(string => DepartmentStats) public departmentStats;
    mapping(address => bool) public authorizedSystems;
    mapping(string => bool) public emergencyAccess;
    
    uint256 public auditCounter;
    address public owner;
    address public complianceOfficer;
    
    // Events
    event AuditLogged(
        uint256 indexed id,
        string indexed userId,
        string indexed patientId,
        string action,
        string resource,
        uint256 timestamp,
        bool isAnomalous,
        string riskLevel
    );
    
    event AnomalyDetected(
        uint256 indexed auditId,
        string indexed userId,
        string indexed patientId,
        string riskLevel,
        string explanation,
        uint256 timestamp
    );
    
    event AuditVerified(
        uint256 indexed auditId,
        address indexed verifier,
        uint256 timestamp
    );
    
    event EmergencyAccessGranted(
        string indexed userId,
        string indexed patientId,
        address indexed grantor,
        uint256 timestamp
    );
    
    event SystemAuthorized(
        address indexed system,
        address indexed authorizer,
        uint256 timestamp
    );
    
    event ComplianceAlert(
        string alertType,
        string description,
        uint256 timestamp
    );
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier onlyAuthorized() {
        require(
            msg.sender == owner || 
            authorizedSystems[msg.sender] || 
            msg.sender == complianceOfficer,
            "Unauthorized access"
        );
        _;
    }
    
    modifier onlyComplianceOfficer() {
        require(
            msg.sender == complianceOfficer || msg.sender == owner,
            "Only compliance officer can call this function"
        );
        _;
    }
    
    constructor(address _complianceOfficer) {
        owner = msg.sender;
        complianceOfficer = _complianceOfficer;
        auditCounter = 0;
        authorizedSystems[msg.sender] = true;
    }    
 
   function logEHRAccess(
        string memory _userId,
        string memory _patientId,
        string memory _action,
        string memory _resource,
        string memory _ehrSystem,
        string memory _department,
        string memory _ipAddress,
        string memory _userAgent,
        bytes32 _dataHash,
        bool _isAnomalous,
        string memory _riskLevel,
        string memory _aiExplanation
    ) public onlyAuthorized returns (uint256) {
        auditCounter++;
        
        AuditEntry storage newEntry = auditEntries[auditCounter];
        newEntry.id = auditCounter;
        newEntry.userId = _userId;
        newEntry.patientId = _patientId;
        newEntry.action = _action;
        newEntry.resource = _resource;
        newEntry.ehrSystem = _ehrSystem;
        newEntry.department = _department;
        newEntry.timestamp = block.timestamp;
        newEntry.ipAddress = _ipAddress;
        newEntry.userAgent = _userAgent;
        newEntry.dataHash = _dataHash;
        newEntry.isAnomalous = _isAnomalous;
        newEntry.riskLevel = _riskLevel;
        newEntry.aiExplanation = _aiExplanation;
        newEntry.verified = false;
        newEntry.submitter = msg.sender;
        
        // Update tracking arrays
        userAuditHistory[_userId].push(auditCounter);
        patientAuditHistory[_patientId].push(auditCounter);
        
        // Update patient access summary
        _updatePatientAccessSummary(_patientId, _userId, _isAnomalous);
        
        // Update department statistics
        _updateDepartmentStats(_department, _isAnomalous);
        
        emit AuditLogged(
            auditCounter,
            _userId,
            _patientId,
            _action,
            _resource,
            block.timestamp,
            _isAnomalous,
            _riskLevel
        );
        
        if (_isAnomalous) {
            emit AnomalyDetected(
                auditCounter,
                _userId,
                _patientId,
                _riskLevel,
                _aiExplanation,
                block.timestamp
            );
            
            // Trigger compliance alert for high-risk anomalies
            if (keccak256(bytes(_riskLevel)) == keccak256(bytes("HIGH")) || 
                keccak256(bytes(_riskLevel)) == keccak256(bytes("CRITICAL"))) {
                emit ComplianceAlert(
                    "HIGH_RISK_ACCESS",
                    string(abi.encodePacked("High-risk access detected for patient ", _patientId, " by user ", _userId)),
                    block.timestamp
                );
            }
        }
        
        return auditCounter;
    }
    
    function batchLogAudits(
        string[] memory _userIds,
        string[] memory _patientIds,
        string[] memory _actions,
        string[] memory _resources,
        string[] memory _ehrSystems,
        string[] memory _departments,
        string[] memory _ipAddresses,
        string[] memory _userAgents,
        bytes32[] memory _dataHashes,
        bool[] memory _isAnomalous,
        string[] memory _riskLevels,
        string[] memory _aiExplanations
    ) public onlyAuthorized returns (uint256[] memory) {
        require(_userIds.length == _patientIds.length, "Array length mismatch");
        require(_userIds.length <= 100, "Batch size too large");
        
        uint256[] memory auditIds = new uint256[](_userIds.length);
        
        for (uint256 i = 0; i < _userIds.length; i++) {
            auditIds[i] = logEHRAccess(
                _userIds[i],
                _patientIds[i],
                _actions[i],
                _resources[i],
                _ehrSystems[i],
                _departments[i],
                _ipAddresses[i],
                _userAgents[i],
                _dataHashes[i],
                _isAnomalous[i],
                _riskLevels[i],
                _aiExplanations[i]
            );
        }
        
        return auditIds;
    }
    
    function verifyAudit(uint256 _auditId) public onlyComplianceOfficer {
        require(_auditId > 0 && _auditId <= auditCounter, "Invalid audit ID");
        require(!auditEntries[_auditId].verified, "Audit already verified");
        
        auditEntries[_auditId].verified = true;
        auditEntries[_auditId].verifiedBy = msg.sender;
        auditEntries[_auditId].verifiedAt = block.timestamp;
        
        emit AuditVerified(_auditId, msg.sender, block.timestamp);
    }
    
    function grantEmergencyAccess(string memory _userId, string memory _patientId) public onlyComplianceOfficer {
        string memory accessKey = string(abi.encodePacked(_userId, ":", _patientId));
        emergencyAccess[accessKey] = true;
        
        emit EmergencyAccessGranted(_userId, _patientId, msg.sender, block.timestamp);
    }
    
    function revokeEmergencyAccess(string memory _userId, string memory _patientId) public onlyComplianceOfficer {
        string memory accessKey = string(abi.encodePacked(_userId, ":", _patientId));
        emergencyAccess[accessKey] = false;
    }
    
    function authorizeSystem(address _system) public onlyOwner {
        authorizedSystems[_system] = true;
        emit SystemAuthorized(_system, msg.sender, block.timestamp);
    }
    
    function revokeSystemAuthorization(address _system) public onlyOwner {
        authorizedSystems[_system] = false;
    }
    
    function getAuditEntry(uint256 _id) public view returns (
        uint256 id,
        string memory userId,
        string memory patientId,
        string memory action,
        string memory resource,
        string memory ehrSystem,
        string memory department,
        uint256 timestamp,
        string memory ipAddress,
        bytes32 dataHash,
        bool isAnomalous,
        string memory riskLevel,
        string memory aiExplanation,
        bool verified,
        address verifiedBy,
        uint256 verifiedAt
    ) {
        require(_id > 0 && _id <= auditCounter, "Invalid audit ID");
        AuditEntry memory entry = auditEntries[_id];
        
        return (
            entry.id,
            entry.userId,
            entry.patientId,
            entry.action,
            entry.resource,
            entry.ehrSystem,
            entry.department,
            entry.timestamp,
            entry.ipAddress,
            entry.dataHash,
            entry.isAnomalous,
            entry.riskLevel,
            entry.aiExplanation,
            entry.verified,
            entry.verifiedBy,
            entry.verifiedAt
        );
    }
    
    function getUserAuditHistory(string memory _userId) public view returns (uint256[] memory) {
        return userAuditHistory[_userId];
    }
    
    function getPatientAuditHistory(string memory _patientId) public view returns (uint256[] memory) {
        return patientAuditHistory[_patientId];
    }
    
    function getPatientAccessSummary(string memory _patientId) public view returns (
        uint256 totalAccesses,
        uint256 anomalousAccesses,
        uint256 lastAccessTime,
        string[] memory userList
    ) {
        PatientAccessSummary storage summary = patientAccessSummary[_patientId];
        return (
            summary.totalAccesses,
            summary.anomalousAccesses,
            summary.lastAccessTime,
            summary.userList
        );
    }
    
    function getDepartmentStats(string memory _department) public view returns (
        uint256 totalAccesses,
        uint256 anomalousAccesses,
        uint256 lastActivity
    ) {
        DepartmentStats memory stats = departmentStats[_department];
        return (stats.totalAccesses, stats.anomalousAccesses, stats.lastActivity);
    }
    
    function getTotalAudits() public view returns (uint256) {
        return auditCounter;
    }
    
    function hasEmergencyAccess(string memory _userId, string memory _patientId) public view returns (bool) {
        string memory accessKey = string(abi.encodePacked(_userId, ":", _patientId));
        return emergencyAccess[accessKey];
    }
    
    function _updatePatientAccessSummary(
        string memory _patientId,
        string memory _userId,
        bool _isAnomalous
    ) internal {
        PatientAccessSummary storage summary = patientAccessSummary[_patientId];
        summary.totalAccesses++;
        summary.lastAccessTime = block.timestamp;
        
        if (_isAnomalous) {
            summary.anomalousAccesses++;
        }
        
        // Add user to accessing users if not already present
        if (!summary.accessingUsers[_userId]) {
            summary.accessingUsers[_userId] = true;
            summary.userList.push(_userId);
        }
    }
    
    function _updateDepartmentStats(string memory _department, bool _isAnomalous) internal {
        DepartmentStats storage stats = departmentStats[_department];
        stats.totalAccesses++;
        stats.lastActivity = block.timestamp;
        
        if (_isAnomalous) {
            stats.anomalousAccesses++;
        }
    }
}