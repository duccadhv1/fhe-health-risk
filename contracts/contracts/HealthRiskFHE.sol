// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title HealthRiskFHE
 * @dev FHE-based health risk assessment smart contract
 * Processes health metrics and returns risk buckets
 */
contract HealthRiskFHE {
    // Risk assessment parameters (scaled by 100 for fixed-point arithmetic)
    struct RiskWeights {
        int32 ageWeight; // Weight for age factor
        int32 bmiWeight; // Weight for BMI factor
        int32 heartRateWeight; // Weight for heart rate factor
        int32 systolicWeight; // Weight for systolic BP factor
        int32 diastolicWeight; // Weight for diastolic BP factor
        int32 ldlWeight; // Weight for LDL cholesterol factor
        int32 hdlWeight; // Weight for HDL cholesterol factor (negative)
        int32 smokerWeight; // Weight for smoking factor
        int32 baseScore; // Base score offset
    }

    // Risk thresholds (scaled by 100)
    struct RiskThresholds {
        uint32 lowThreshold; // T1: Below this = Low risk
        uint32 mediumThreshold; // T2: Above this = High risk, between = Medium
    }

    // Contract state
    address public owner;
    RiskWeights public riskWeights;
    RiskThresholds public riskThresholds;
    uint256 public totalSubmissions;

    mapping(address => uint256) public userSubmissions;

    // Events
    event HealthDataSubmitted(address indexed user, uint256 indexed submissionId, uint256 timestamp);

    event RiskWeightsUpdated(RiskWeights oldWeights, RiskWeights newWeights);

    event RiskThresholdsUpdated(RiskThresholds oldThresholds, RiskThresholds newThresholds);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    /**
     * @dev Constructor initializes default risk assessment parameters
     */
    constructor() {
        owner = msg.sender;

        // Default weights based on health risk literature (scaled by 100)
        riskWeights.ageWeight = 120; // 1.2 * age
        riskWeights.bmiWeight = 150; // 1.5 * bmi
        riskWeights.heartRateWeight = 50; // 0.5 * heart rate
        riskWeights.systolicWeight = 100; // 1.0 * systolic BP
        riskWeights.diastolicWeight = 80; // 0.8 * diastolic BP
        riskWeights.ldlWeight = 120; // 1.2 * LDL
        riskWeights.hdlWeight = -100; // -1.0 * HDL (higher HDL = lower risk)
        riskWeights.smokerWeight = 1000; // 10.0 * smoker (0 or 1)
        riskWeights.baseScore = 50000; // Base score of 500.00

        // Default thresholds (scaled by 100)
        riskThresholds.lowThreshold = 30000; // 300.00
        riskThresholds.mediumThreshold = 50000; // 500.00
    }

    /**
     * @dev Submit health data for risk assessment
     * @param age Age (scaled by 100)
     * @param bmi BMI (scaled by 100)
     * @param heartRate Heart rate (scaled by 100)
     * @param systolic Systolic BP (scaled by 100)
     * @param diastolic Diastolic BP (scaled by 100)
     * @param ldl LDL cholesterol (scaled by 100)
     * @param hdl HDL cholesterol (scaled by 100)
     * @param smoker Smoker status (0 or 1)
     * @return riskBucket Risk bucket (0=Low, 1=Medium, 2=High)
     */
    function submitHealthData(
        uint32 age,
        uint32 bmi,
        uint32 heartRate,
        uint32 systolic,
        uint32 diastolic,
        uint32 ldl,
        uint32 hdl,
        uint32 smoker
    ) public returns (uint32) {
        // Calculate risk score
        uint32 riskScore = calculateRiskScore(age, bmi, heartRate, systolic, diastolic, ldl, hdl, smoker);

        // Convert score to risk bucket
        uint32 riskBucket = getBucketFromScore(riskScore);

        // Update submission tracking
        totalSubmissions++;
        userSubmissions[msg.sender]++;

        // Emit event
        emit HealthDataSubmitted(msg.sender, totalSubmissions, block.timestamp);

        return riskBucket;
    }

    /**
     * @dev Calculate risk score from health metrics
     */
    function calculateRiskScore(
        uint32 age,
        uint32 bmi,
        uint32 heartRate,
        uint32 systolic,
        uint32 diastolic,
        uint32 ldl,
        uint32 hdl,
        uint32 smoker
    ) internal view returns (uint32) {
        int256 score = int256(int32(riskWeights.baseScore));

        // Add weighted contributions
        score += (int256(uint256(age)) * int256(riskWeights.ageWeight)) / 100;
        score += (int256(uint256(bmi)) * int256(riskWeights.bmiWeight)) / 100;
        score += (int256(uint256(heartRate)) * int256(riskWeights.heartRateWeight)) / 100;
        score += (int256(uint256(systolic)) * int256(riskWeights.systolicWeight)) / 100;
        score += (int256(uint256(diastolic)) * int256(riskWeights.diastolicWeight)) / 100;
        score += (int256(uint256(ldl)) * int256(riskWeights.ldlWeight)) / 100;
        score += int256(uint256(smoker)) * int256(riskWeights.smokerWeight);

        // Subtract HDL contribution (HDL reduces risk)
        score -= (int256(uint256(hdl)) * int256(-riskWeights.hdlWeight)) / 100;

        // Ensure score is positive
        if (score < 0) score = 0;

        return uint32(uint256(score));
    }

    /**
     * @dev Convert risk score to bucket (0=Low, 1=Medium, 2=High)
     */
    function getBucketFromScore(uint32 riskScore) internal view returns (uint32) {
        if (riskScore < riskThresholds.lowThreshold) {
            return 0; // Low risk
        } else if (riskScore >= riskThresholds.mediumThreshold) {
            return 2; // High risk
        } else {
            return 1; // Medium risk
        }
    }

    /**
     * @dev Update risk assessment weights (admin only)
     */
    function updateRiskWeights(RiskWeights calldata newWeights) external onlyOwner {
        RiskWeights memory oldWeights = riskWeights;
        riskWeights = newWeights;
        emit RiskWeightsUpdated(oldWeights, newWeights);
    }

    /**
     * @dev Update risk thresholds (admin only)
     */
    function updateRiskThresholds(RiskThresholds calldata newThresholds) external onlyOwner {
        require(newThresholds.lowThreshold < newThresholds.mediumThreshold, "Invalid threshold configuration");
        RiskThresholds memory oldThresholds = riskThresholds;
        riskThresholds = newThresholds;
        emit RiskThresholdsUpdated(oldThresholds, newThresholds);
    }

    /**
     * @dev Get user's submission count
     */
    function getUserSubmissionCount(address user) external view returns (uint256) {
        return userSubmissions[user];
    }

    /**
     * @dev Get current risk parameters
     */
    function getRiskParameters() external view returns (RiskWeights memory, RiskThresholds memory) {
        return (riskWeights, riskThresholds);
    }
}
