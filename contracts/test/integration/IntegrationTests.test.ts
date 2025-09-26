import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('HealthRiskFHE Integration Tests', function () {
  let healthRisk: any;
  let owner: any;
  let users: any[];

  beforeEach(async function () {
    const signers = await ethers.getSigners();
    owner = signers[0];
    users = signers.slice(1, 11); // Get 10 users for testing

    const HealthRiskFHE = await ethers.getContractFactory('HealthRiskFHE');
    healthRisk = await HealthRiskFHE.deploy();
    await healthRisk.waitForDeployment();
  });

  describe('Multi-User Scenario Tests', function () {
    it('Should handle realistic population health assessment', async function () {
      // Simulate a diverse population with different health profiles
      const populationData = [
        {
          user: users[0],
          data: [2500, 2200, 6000, 11000, 7500, 8000, 6000, 0],
          profile: 'Healthy young adult',
        },
        {
          user: users[1],
          data: [3500, 2500, 6500, 12000, 8000, 9000, 5500, 0],
          profile: 'Middle-aged healthy',
        },
        {
          user: users[2],
          data: [4500, 2800, 7500, 13500, 8500, 12000, 4500, 0],
          profile: 'Pre-diabetic risk',
        },
        {
          user: users[3],
          data: [5500, 3200, 8000, 15000, 9500, 15000, 4000, 1],
          profile: 'High risk smoker',
        },
        {
          user: users[4],
          data: [6500, 3500, 8500, 16500, 10500, 18000, 3500, 1],
          profile: 'Very high risk',
        },
        {
          user: users[5],
          data: [3000, 2300, 6200, 11500, 7800, 8500, 6500, 0],
          profile: 'Athletic profile',
        },
        {
          user: users[6],
          data: [4000, 2600, 7200, 13000, 8200, 11000, 5000, 0],
          profile: 'Moderate risk',
        },
        {
          user: users[7],
          data: [2000, 1900, 5500, 10000, 6500, 7000, 7500, 0],
          profile: 'Very healthy young',
        },
        {
          user: users[8],
          data: [7000, 4000, 9000, 18000, 11000, 20000, 3000, 1],
          profile: 'Severe risk',
        },
        {
          user: users[9],
          data: [3200, 2400, 6800, 12200, 8100, 9500, 5800, 0],
          profile: 'Average adult',
        },
      ];

      // Submit all population data
      const submissions = [];
      for (const person of populationData) {
        submissions.push(healthRisk.connect(person.user).submitHealthData(...person.data));
      }

      await Promise.all(submissions);

      // Verify all submissions were recorded
      expect(await healthRisk.totalSubmissions()).to.equal(populationData.length);

      // Verify individual user counts
      for (const person of populationData) {
        expect(await healthRisk.getUserSubmissionCount(person.user.address)).to.equal(1);
      }

      console.log(
        `        Successfully processed ${populationData.length} diverse health profiles`
      );
    });

    it('Should handle longitudinal health tracking', async function () {
      // Simulate tracking a user's health over time (multiple submissions)
      const user = users[0];
      const timeSeriesData = [
        [3000, 2300, 6500, 12000, 8000, 10000, 6000, 0], // Baseline
        [3000, 2400, 6800, 12500, 8200, 10500, 5800, 0], // Month 3 - slight deterioration
        [3000, 2600, 7200, 13000, 8500, 11000, 5500, 0], // Month 6 - continued decline
        [3000, 2800, 7500, 13500, 8800, 11500, 5200, 1], // Month 9 - started smoking
        [3000, 2500, 7000, 12800, 8300, 10800, 5500, 0], // Month 12 - quit smoking, improving
      ];

      for (let i = 0; i < timeSeriesData.length; i++) {
        await healthRisk.connect(user).submitHealthData(...timeSeriesData[i]);

        // Verify tracking
        expect(await healthRisk.getUserSubmissionCount(user.address)).to.equal(i + 1);
      }

      expect(await healthRisk.getUserSubmissionCount(user.address)).to.equal(timeSeriesData.length);
      console.log(
        `        Successfully tracked ${timeSeriesData.length} health assessments over time`
      );
    });

    it('Should handle corporate wellness program scenario', async function () {
      // Simulate a corporate wellness program with batch processing
      const employeeHealthData = [];
      for (const user of users) {
        employeeHealthData.push({
          user,
          data: [
            2500 + Math.floor(Math.random() * 3000), // Age 25-55
            2000 + Math.floor(Math.random() * 1500), // BMI 20-35
            5500 + Math.floor(Math.random() * 3000), // HR 55-85
            10000 + Math.floor(Math.random() * 6000), // Systolic 100-160
            6500 + Math.floor(Math.random() * 4000), // Diastolic 65-105
            7000 + Math.floor(Math.random() * 13000), // LDL 70-200
            4000 + Math.floor(Math.random() * 6000), // HDL 40-100
            Math.floor(Math.random() * 2), // Smoker 0 or 1
          ],
        });
      }

      // Process all employees
      const batchPromises = employeeHealthData.map(employee =>
        healthRisk.connect(employee.user).submitHealthData(...employee.data)
      );

      await Promise.all(batchPromises);

      // Verify batch processing
      expect(await healthRisk.totalSubmissions()).to.equal(users.length);

      console.log(`        Successfully processed wellness program for ${users.length} employees`);
    });
  });

  describe('Admin Workflow Integration Tests', function () {
    it('Should handle complete admin configuration workflow', async function () {
      // Step 1: Deploy with defaults
      const [initialWeights] = await healthRisk.getRiskParameters();
      expect(initialWeights.baseScore).to.equal(50000);

      // Step 2: Update risk weights based on new medical research
      const updatedWeights = {
        ageWeight: 110,
        bmiWeight: 160,
        heartRateWeight: 45,
        systolicWeight: 105,
        diastolicWeight: 85,
        ldlWeight: 125,
        hdlWeight: -110,
        smokerWeight: 1200,
        baseScore: 48000,
      };

      await healthRisk.connect(owner).updateRiskWeights(updatedWeights);

      // Step 3: Update risk thresholds for different population
      const updatedThresholds = {
        lowThreshold: 28000,
        mediumThreshold: 48000,
      };

      await healthRisk.connect(owner).updateRiskThresholds(updatedThresholds);

      // Step 4: Verify changes took effect
      const [newWeights, newThresholds] = await healthRisk.getRiskParameters();
      expect(newWeights.ageWeight).to.equal(110);
      expect(newWeights.baseScore).to.equal(48000);
      expect(newThresholds.lowThreshold).to.equal(28000);

      // Step 5: Test with updated parameters
      await healthRisk
        .connect(users[0])
        .submitHealthData(3000, 2300, 7000, 12000, 8000, 10000, 6000, 0);

      expect(await healthRisk.totalSubmissions()).to.equal(1);

      console.log('        Successfully completed full admin configuration workflow');
    });

    it('Should handle parameter rollback scenario', async function () {
      // Save original parameters
      const [originalWeights] = await healthRisk.getRiskParameters();

      // Update to experimental parameters
      const experimentalWeights = {
        ageWeight: 200,
        bmiWeight: 300,
        heartRateWeight: 100,
        systolicWeight: 150,
        diastolicWeight: 120,
        ldlWeight: 180,
        hdlWeight: -150,
        smokerWeight: 2000,
        baseScore: 60000,
      };

      await healthRisk.connect(owner).updateRiskWeights(experimentalWeights);

      // Test some submissions with experimental parameters
      await healthRisk
        .connect(users[0])
        .submitHealthData(3000, 2300, 7000, 12000, 8000, 10000, 6000, 0);

      // Rollback to original parameters
      const rollbackWeights = {
        ageWeight: originalWeights.ageWeight,
        bmiWeight: originalWeights.bmiWeight,
        heartRateWeight: originalWeights.heartRateWeight,
        systolicWeight: originalWeights.systolicWeight,
        diastolicWeight: originalWeights.diastolicWeight,
        ldlWeight: originalWeights.ldlWeight,
        hdlWeight: originalWeights.hdlWeight,
        smokerWeight: originalWeights.smokerWeight,
        baseScore: originalWeights.baseScore,
      };
      await healthRisk.connect(owner).updateRiskWeights(rollbackWeights);

      // Verify rollback
      const [rolledBackWeights] = await healthRisk.getRiskParameters();
      expect(rolledBackWeights.ageWeight).to.equal(originalWeights.ageWeight);
      expect(rolledBackWeights.baseScore).to.equal(originalWeights.baseScore);

      console.log('        Successfully completed parameter rollback scenario');
    });
  });

  describe('Performance and Scale Integration Tests', function () {
    it('Should maintain performance with high submission volume', async function () {
      const highVolumeSubmissions = 100;
      const gasUsages: bigint[] = [];

      console.log(`        Processing ${highVolumeSubmissions} submissions...`);

      for (let i = 0; i < highVolumeSubmissions; i++) {
        const userIndex = i % users.length;
        const tx = await healthRisk
          .connect(users[userIndex])
          .submitHealthData(3000 + i, 2300, 7000, 12000, 8000, 10000, 6000, i % 2);
        const receipt = await tx.wait();
        gasUsages.push(receipt?.gasUsed || 0n);

        // Log progress every 25 submissions
        if ((i + 1) % 25 === 0) {
          console.log(`        Processed ${i + 1}/${highVolumeSubmissions} submissions`);
        }
      }

      // Analyze performance
      const totalGas = gasUsages.reduce((sum, gas) => sum + gas, 0n);
      const avgGas = totalGas / BigInt(gasUsages.length);
      const maxGas = gasUsages.reduce((max, gas) => (gas > max ? gas : max), 0n);
      const minGas = gasUsages.reduce((min, gas) => (gas < min ? gas : min), gasUsages[0]);

      console.log(`        Average gas per submission: ${avgGas}`);
      console.log(`        Max gas usage: ${maxGas}`);
      console.log(`        Min gas usage: ${minGas}`);

      // Performance assertions
      expect(avgGas).to.be.lt(200000); // Average should be reasonable
      expect(maxGas).to.be.lt(300000); // No outliers
      expect(await healthRisk.totalSubmissions()).to.equal(highVolumeSubmissions);
    });

    it('Should handle concurrent multi-user load', async function () {
      const concurrentUsers = Math.min(users.length, 8); // Limit concurrent users
      const submissionsPerUser = 10;

      console.log(
        `        Testing ${concurrentUsers} concurrent users with ${submissionsPerUser} submissions each`
      );

      // Create promises for all concurrent operations
      const allPromises: Promise<any>[] = [];

      for (let userIndex = 0; userIndex < concurrentUsers; userIndex++) {
        for (let submission = 0; submission < submissionsPerUser; submission++) {
          allPromises.push(
            healthRisk
              .connect(users[userIndex])
              .submitHealthData(
                3000 + submission,
                2300 + userIndex * 100,
                7000,
                12000,
                8000,
                10000,
                6000,
                submission % 2
              )
          );
        }
      }

      // Execute all operations concurrently
      const startTime = Date.now();
      await Promise.all(allPromises);
      const endTime = Date.now();

      console.log(
        `        Completed ${allPromises.length} concurrent operations in ${endTime - startTime}ms`
      );

      // Verify results
      expect(await healthRisk.totalSubmissions()).to.equal(concurrentUsers * submissionsPerUser);

      for (let i = 0; i < concurrentUsers; i++) {
        expect(await healthRisk.getUserSubmissionCount(users[i].address)).to.equal(
          submissionsPerUser
        );
      }
    });
  });

  describe('Real-World Usage Patterns', function () {
    it('Should simulate insurance underwriting workflow', async function () {
      // Simulate insurance company collecting health data for risk assessment
      const applicants = [
        {
          user: users[0],
          data: [2500, 2200, 6000, 11000, 7500, 8000, 6000, 0],
          expectedRisk: 'low',
        },
        {
          user: users[1],
          data: [4500, 2800, 7500, 13500, 8500, 12000, 4500, 0],
          expectedRisk: 'medium',
        },
        {
          user: users[2],
          data: [6500, 3500, 8500, 16500, 10500, 18000, 3500, 1],
          expectedRisk: 'high',
        },
        {
          user: users[3],
          data: [3000, 2300, 6200, 11500, 7800, 8500, 6500, 0],
          expectedRisk: 'low',
        },
        {
          user: users[4],
          data: [5000, 3000, 8000, 14500, 9000, 14000, 4000, 1],
          expectedRisk: 'high',
        },
      ];

      // Process all applications
      for (const applicant of applicants) {
        const tx = await healthRisk.connect(applicant.user).submitHealthData(...applicant.data);
        const receipt = await tx.wait();

        // In a real scenario, the insurance company would decrypt the result
        // For now, we verify the transaction succeeded
        expect(receipt?.status).to.equal(1);
      }

      expect(await healthRisk.totalSubmissions()).to.equal(applicants.length);
      console.log(`        Successfully processed ${applicants.length} insurance applications`);
    });

    it('Should simulate medical research data collection', async function () {
      // Simulate collecting anonymized health data for research
      const studyParticipants = users.slice(0, 6);
      const baselineData = [];
      const followUpData = [];

      // Baseline measurements
      for (let i = 0; i < studyParticipants.length; i++) {
        const baseline = [
          3000 + i * 500, // Varying ages
          2200 + i * 100, // Varying BMI
          6500 + i * 200, // Varying HR
          11500 + i * 500, // Varying systolic
          7500 + i * 200, // Varying diastolic
          9000 + i * 1000, // Varying LDL
          6000 - i * 300, // Varying HDL
          i % 2, // Some smokers
        ];
        baselineData.push(baseline);
      }

      // Follow-up measurements (6 months later)
      for (let i = 0; i < studyParticipants.length; i++) {
        const followUp = baselineData[i].map((value, index) => {
          if (index === 7) return value; // Smoking status unchanged
          // Simulate small changes over time
          return Math.floor(value * (0.95 + Math.random() * 0.1)); // ±5% variation
        });
        followUpData.push(followUp);
      }

      // Submit baseline data
      for (let i = 0; i < studyParticipants.length; i++) {
        await healthRisk.connect(studyParticipants[i]).submitHealthData(...baselineData[i]);
      }

      // Submit follow-up data
      for (let i = 0; i < studyParticipants.length; i++) {
        await healthRisk.connect(studyParticipants[i]).submitHealthData(...followUpData[i]);
      }

      // Verify study data collection
      expect(await healthRisk.totalSubmissions()).to.equal(studyParticipants.length * 2);

      for (const participant of studyParticipants) {
        expect(await healthRisk.getUserSubmissionCount(participant.address)).to.equal(2);
      }

      console.log(
        `        Successfully collected research data from ${studyParticipants.length} participants over 2 time points`
      );
    });
  });
});
