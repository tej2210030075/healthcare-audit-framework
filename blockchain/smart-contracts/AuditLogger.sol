// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract AuditLogger {
    struct AuditEntry {
        uint256 id;
        string userId;
        string patientId;
        string action;
        string resource;
        uint256 timestamp;
        string ipAddress;
        string userAgent;
        bytes32 dataHash;
        bool suspicious;
        string aiExplanation;
    }
    
    mapping(uint256 => AuditEntry) public auditEntries;
    mapping(string => uint256[]) public userAudits;
    mapping(string => uint256[]) public patientAudits;
    
    uint256 public auditCounter;
    address public owner;
    
    event AuditLogged(
        uint256 indexed id,
        string indexed userId,
        string indexed patientId,
        string action,
        uint256 timestamp,
        bool suspicious
    );
    
    event SuspiciousActivity(
        uint256 indexed auditId,
        string userId,
        string explanation
    );
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    constructor() {
        owner = msg.sender;
        auditCounter = 0;
    }
    
    function logAccess(
        string memory _userId,
        string memory _patientId,
        string memory _action,
        string memory _resource,
        string memory _ipAddress,
        string memory _userAgent,
        bytes32 _dataHash,
        bool _suspicious,
        string memory _aiExplanation
    ) public onlyOwner returns (uint256) {
        auditCounter++;
        
        AuditEntry memory newEntry = AuditEntry({
            id: auditCounter,
            userId: _userId,
            patientId: _patientId,
            action: _action,
            resource: _resource,
            timestamp: block.timestamp,
            ipAddress: _ipAddress,
            userAgent: _userAgent,
            dataHash: _dataHash,
            suspicious: _suspicious,
            aiExplanation: _aiExplanation
        });
        
        auditEntries[auditCounter] = newEntry;
        userAudits[_userId].push(auditCounter);
        patientAudits[_patientId].push(auditCounter);
        
        emit AuditLogged(
            auditCounter,
            _userId,
            _patientId,
            _action,
            block.timestamp,
            _suspicious
        );
        
        if (_suspicious) {
            emit SuspiciousActivity(auditCounter, _userId, _aiExplanation);
        }
        
        return auditCounter;
    }
    
    function getAuditEntry(uint256 _id) public view returns (AuditEntry memory) {
        require(_id > 0 && _id <= auditCounter, "Invalid audit ID");
        return auditEntries[_id];
    }
    
    function getUserAudits(string memory _userId) public view returns (uint256[] memory) {
        return userAudits[_userId];
    }
    
    function getPatientAudits(string memory _patientId) public view returns (uint256[] memory) {
        return patientAudits[_patientId];
    }
    
    function getTotalAudits() public view returns (uint256) {
        return auditCounter;
    }
}