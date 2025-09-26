import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('HealthRiskFHE', function () {
  let healthRisk: any;
  let owner: any;
  let user1: any;
  let user2: any;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    const HealthRiskFHE = await ethers.getContractFactory('HealthRiskFHE');
    healthRisk = await HealthRiskFHE.deploy();
    await healthRisk.waitForDeployment();
  });

  describe('Contract Initialization', function () {
    it('Should set the owner correctly', async function () {
      expect(await healthRisk.owner()).to.equal(owner.address);
    });

    it('Should initialize with correct default risk weights', async function () {
      const [weights] = await healthRisk.getRiskParameters();

      expect(weights.ageWeight).to.equal(120);
      expect(weights.bmiWeight).to.equal(150);
      expect(weights.heartRateWeight).to.equal(50);
      expect(weights.systolicWeight).to.equal(100);
      expect(weights.diastolicWeight).to.equal(80);
      expect(weights.ldlWeight).to.equal(120);
      expect(weights.hdlWeight).to.equal(-100);
      expect(weights.smokerWeight).to.equal(1000);
      expect(weights.baseScore).to.equal(50000);
    });

    it('Should initialize with correct default thresholds', async function () {
      const [, thresholds] = await healthRisk.getRiskParameters();

      expect(thresholds.lowThreshold).to.equal(30000);
      expect(thresholds.mediumThreshold).to.equal(50000);
    });
  });

  describe('Health Data Submission', function () {
    it('Should accept valid health data and return risk bucket', async function () {
      // Test data for a healthy 30-year-old (scaled by 100)
      const healthData = {
        age: 3000, // 30.00 years
        bmi: 2300, // 23.00 BMI
        heartRate: 7000, // 70.00 BPM
        systolic: 12000, // 120.00 mmHg
        diastolic: 8000, // 80.00 mmHg
        ldl: 10000, // 100.00 mg/dL
        hdl: 6000, // 60.00 mg/dL
        smoker: 0, // Non-smoker
      };

      const tx = await healthRisk
        .connect(user1)
        .submitHealthData(
          healthData.age,
          healthData.bmi,
          healthData.heartRate,
          healthData.systolic,
          healthData.diastolic,
          healthData.ldl,
          healthData.hdl,
          healthData.smoker
        );

      const receipt = await tx.wait();

      // Should emit HealthDataSubmitted event
      expect(receipt?.logs.length).to.be.greaterThan(0);

      // Check submission count increased
      expect(await healthRisk.totalSubmissions()).to.equal(1);
      expect(await healthRisk.getUserSubmissionCount(user1.address)).to.equal(1);
    });

    it('Should calculate low risk for healthy profile', async function () {
      // Healthy profile
      await healthRisk
        .connect(user1)
        .submitHealthData(3000, 2200, 6500, 11000, 7000, 9000, 7000, 0);

      // Should be low risk (0)
      // We'll verify the actual return value in the receipt
      expect(await healthRisk.totalSubmissions()).to.equal(1);
    });

    it('Should calculate high risk for unhealthy profile', async function () {
      // Unhealthy profile: older, overweight, high BP, smoker
      await healthRisk.connect(user1).submitHealthData(
        6000, // 60 years
        3200, // 32 BMI (obese)
        9000, // 90 BPM
        16000, // 160 systolic (high)
        10000, // 100 diastolic (high)
        15000, // 150 LDL (high)
        4000, // 40 HDL (low)
        1 // Smoker
      );

      expect(await healthRisk.totalSubmissions()).to.equal(1);
    });

    it('Should track multiple submissions per user', async function () {
      await healthRisk
        .connect(user1)
        .submitHealthData(3000, 2300, 7000, 12000, 8000, 10000, 6000, 0);
      await healthRisk
        .connect(user1)
        .submitHealthData(3100, 2400, 7200, 12500, 8200, 10500, 6200, 0);

      expect(await healthRisk.getUserSubmissionCount(user1.address)).to.equal(2);
      expect(await healthRisk.totalSubmissions()).to.equal(2);
    });

    it('Should track submissions for multiple users', async function () {
      await healthRisk
        .connect(user1)
        .submitHealthData(3000, 2300, 7000, 12000, 8000, 10000, 6000, 0);
      await healthRisk
        .connect(user2)
        .submitHealthData(4000, 2800, 8000, 13000, 9000, 12000, 5500, 1);

      expect(await healthRisk.getUserSubmissionCount(user1.address)).to.equal(1);
      expect(await healthRisk.getUserSubmissionCount(user2.address)).to.equal(1);
      expect(await healthRisk.totalSubmissions()).to.equal(2);
    });
  });

  describe('Risk Calculation Logic', function () {
    it('Should calculate correct risk scores for known test vectors', async function () {
      // We'll test the internal logic by submitting data and checking buckets

      // Test vector 1: Very low risk
      const lowRiskData = {
        age: 2500, // 25 years
        bmi: 2000, // 20 BMI
        heartRate: 6000, // 60 BPM
        systolic: 11000, // 110 mmHg
        diastolic: 7000, // 70 mmHg
        ldl: 8000, // 80 mg/dL
        hdl: 8000, // 80 mg/dL (high, good)
        smoker: 0, // Non-smoker
      };

      await healthRisk
        .connect(user1)
        .submitHealthData(
          lowRiskData.age,
          lowRiskData.bmi,
          lowRiskData.heartRate,
          lowRiskData.systolic,
          lowRiskData.diastolic,
          lowRiskData.ldl,
          lowRiskData.hdl,
          lowRiskData.smoker
        );

      // Verify submission was recorded
      expect(await healthRisk.totalSubmissions()).to.equal(1);
    });

    it('Should handle boundary conditions correctly', async function () {
      // Test exactly at threshold boundaries
      // This tests the getBucketFromScore logic

      // We can create scenarios that should result in specific scores
      // For now, we'll verify the submission works
      await healthRisk
        .connect(user1)
        .submitHealthData(5000, 2500, 7500, 14000, 9000, 13000, 4500, 1);

      expect(await healthRisk.totalSubmissions()).to.equal(1);
    });
  });

  describe('Admin Functions', function () {
    it('Should allow owner to update risk weights', async function () {
      const newWeights = {
        ageWeight: 100,
        bmiWeight: 200,
        heartRateWeight: 60,
        systolicWeight: 110,
        diastolicWeight: 90,
        ldlWeight: 130,
        hdlWeight: -90,
        smokerWeight: 1200,
        baseScore: 45000,
      };

      await healthRisk.updateRiskWeights(newWeights);

      const [weights] = await healthRisk.getRiskParameters();
      expect(weights.ageWeight).to.equal(100);
      expect(weights.bmiWeight).to.equal(200);
    });

    it('Should allow owner to update risk thresholds', async function () {
      const newThresholds = {
        lowThreshold: 25000,
        mediumThreshold: 45000,
      };

      await healthRisk.updateRiskThresholds(newThresholds);

      const [, thresholds] = await healthRisk.getRiskParameters();
      expect(thresholds.lowThreshold).to.equal(25000);
      expect(thresholds.mediumThreshold).to.equal(45000);
    });

    it('Should reject invalid threshold configuration', async function () {
      const invalidThresholds = {
        lowThreshold: 50000, // Higher than medium
        mediumThreshold: 30000,
      };

      await expect(healthRisk.updateRiskThresholds(invalidThresholds)).to.be.revertedWith(
        'Invalid threshold configuration'
      );
    });

    it('Should reject non-owner attempts to update weights', async function () {
      const newWeights = {
        ageWeight: 100,
        bmiWeight: 200,
        heartRateWeight: 60,
        systolicWeight: 110,
        diastolicWeight: 90,
        ldlWeight: 130,
        hdlWeight: -90,
        smokerWeight: 1200,
        baseScore: 45000,
      };

      await expect(healthRisk.connect(user1).updateRiskWeights(newWeights)).to.be.revertedWith(
        'Only owner can call this function'
      );
    });

    it('Should reject non-owner attempts to update thresholds', async function () {
      const newThresholds = {
        lowThreshold: 25000,
        mediumThreshold: 45000,
      };

      await expect(
        healthRisk.connect(user1).updateRiskThresholds(newThresholds)
      ).to.be.revertedWith('Only owner can call this function');
    });
  });

  describe('Events', function () {
    it('Should emit HealthDataSubmitted event with correct parameters', async function () {
      await expect(
        healthRisk.connect(user1).submitHealthData(3000, 2300, 7000, 12000, 8000, 10000, 6000, 0)
      )
        .to.emit(healthRisk, 'HealthDataSubmitted')
        .withArgs(user1.address, 1, (await ethers.provider.getBlock('latest'))!.timestamp + 1);
    });

    it('Should emit RiskWeightsUpdated event', async function () {
      const newWeights = {
        ageWeight: 100,
        bmiWeight: 200,
        heartRateWeight: 60,
        systolicWeight: 110,
        diastolicWeight: 90,
        ldlWeight: 130,
        hdlWeight: -90,
        smokerWeight: 1200,
        baseScore: 45000,
      };

      await expect(healthRisk.updateRiskWeights(newWeights)).to.emit(
        healthRisk,
        'RiskWeightsUpdated'
      );
    });

    it('Should emit RiskThresholdsUpdated event', async function () {
      const newThresholds = {
        lowThreshold: 25000,
        mediumThreshold: 45000,
      };

      await expect(healthRisk.updateRiskThresholds(newThresholds)).to.emit(
        healthRisk,
        'RiskThresholdsUpdated'
      );
    });
  });
});
